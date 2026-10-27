/* Android local study reminders. No network, account or browser notification fallback. */
(() => {
  'use strict';
  const DAILY_ID=730001, TEST_ID=730002, CHANNEL='signkorean-study';
  const validTime=value=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  window.SignKoreanReminders={DAILY_ID,TEST_ID,create({getData,save,translate,onChange=()=>{},onOpen=()=>{},plugin,platform,zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone}){
    const cap=window.Capacitor;
    const android=(platform||cap?.getPlatform?.())==='android';
    const native=android?(plugin||cap?.Plugins?.LocalNotifications||cap?.registerPlugin?.('LocalNotifications')):null;
    const status={supported:!!native,busy:false,permission:'unknown',scheduled:false,error:null,testScheduled:false};
    let queue=Promise.resolve(),listener;
    const desired=()=>getData().remindersVersion===1&&getData().reminders===true;
    const time=()=>getData().remindersVersion===1&&validTime(getData().remindTime)?getData().remindTime:'20:00';
    const emit=()=>onChange({...status});
    function write(enabled,newTime=time()){
      const data=getData();data.remindersVersion=1;data.reminders=enabled;data.remindTime=newTime;save();
    }
    function run(task){
      const result=queue.then(async()=>{
        status.busy=true;status.error=null;emit();
        try{if(!native){status.error='unsupported';return false;}return await task();}
        catch(_){status.error='failed';return false;}
        finally{status.busy=false;emit();}
      });
      queue=result.catch(()=>{});return result;
    }
    async function permission(request=false){
      let value=(await native.checkPermissions()).display;
      if(value!=='granted'&&request)value=(await native.requestPermissions()).display;
      status.permission=value;
      if(value!=='granted'){status.scheduled=false;status.testScheduled=false;status.error='denied';return false;}
      await native.createChannel({id:CHANNEL,name:translate('Study reminders'),description:translate('A daily moment for Korean signs.'),importance:3,visibility:1});
      const channels=await native.listChannels();
      if(channels.channels?.some(c=>c.id===CHANNEL&&c.importance===0)){status.permission='denied';status.scheduled=false;status.testScheduled=false;status.error='denied';return false;}
      const enabled=await native.areEnabled();
      if(!enabled.value){status.permission='denied';status.scheduled=false;status.testScheduled=false;status.error='denied';return false;}
      return true;
    }
    const pending=async()=> (await native.getPending()).notifications||[];
    const config=newTime=>JSON.stringify({time:newTime,language:getData().language||'en',zone:zone()});
    function notification(id){return {id,title:'SignKorean',body:translate('Ready to learn 10 Korean signs today?'),channelId:CHANNEL,smallIcon:'ic_stat_signkorean',iconColor:'#e6697c',autoCancel:true,isExactNotification:false,extra:{kind:'signkorean-study',screen:'home'}};}
    async function cancel(ids){await native.cancel({notifications:ids.map(id=>({id}))});}
    async function scheduleDaily(newTime){
      const [hour,minute]=newTime.split(':').map(Number);
      status.scheduled=false;
      await cancel([DAILY_ID]);
      const n=notification(DAILY_ID);n.schedule={on:{hour,minute},repeats:true,allowWhileIdle:false};n.extra.config=config(newTime);
      await native.schedule({notifications:[n]});
      const actual=(await pending()).find(n=>n.id===DAILY_ID);
      if(!actual)throw Error('No OS schedule');
      status.scheduled=true;
    }
    async function sync(){
      if(!desired()){
        // Old demo booleans are never consent. Cancel any orphan from this controller only.
        if((await pending()).some(n=>n.id===DAILY_ID))await cancel([DAILY_ID]);
        status.scheduled=false;status.testScheduled=(await pending()).some(n=>n.id===TEST_ID);
        status.permission=(await native.checkPermissions()).display;return true;
      }
      if(!await permission()){
        status.scheduled=false;status.testScheduled=false;await cancel([DAILY_ID,TEST_ID]);return false;
      }
      const active=(await pending()).find(n=>n.id===DAILY_ID);
      if(active?.extra?.config!==config(time()))await scheduleDaily(time());
      else status.scheduled=true;
      return true;
    }
    return {
      status,time,desired,
      async init(){
        if(native){
          try{listener=await native.addListener('localNotificationActionPerformed',event=>{
            const n=event.notification;
            if([DAILY_ID,TEST_ID].includes(n?.id)&&n?.extra?.kind==='signkorean-study')onOpen();
          });}catch(_){status.error='failed';emit();return false;}
        }
        return this.refresh();
      },
      refresh(){return run(sync);},
      setEnabled(enabled){return run(async()=>{
        if(!enabled){await cancel([DAILY_ID,TEST_ID]);status.scheduled=false;status.testScheduled=false;write(false);return true;}
        if(!await permission(true)){
          await cancel([DAILY_ID,TEST_ID]);status.scheduled=false;status.testScheduled=false;write(false);return false;
        }
        try{await scheduleDaily(time());write(true);return true;}
        catch(error){status.scheduled=false;write(false);throw error;}
      });},
      setTime(newTime){return run(async()=>{
        if(!validTime(newTime)){status.error='invalid-time';return false;}
        if(desired()){
          if(!await permission())return false;
          try{await scheduleDaily(newTime);write(true,newTime);}
          catch(error){status.scheduled=false;write(false);throw error;}
        }else write(false,newTime);
        return true;
      });},
      test(){return run(async()=>{
        // Testing alone never enables the daily reminder or requests a permission.
        if(!await permission())return false;
        await cancel([TEST_ID]);status.testScheduled=false;
        const n=notification(TEST_ID);n.schedule={at:new Date(Date.now()+12000),allowWhileIdle:false};
        await native.schedule({notifications:[n]});
        status.testScheduled=(await pending()).some(n=>n.id===TEST_ID);
        if(!status.testScheduled)throw Error('No test schedule');return true;
      });},
      clear(){return run(async()=>{await cancel([DAILY_ID,TEST_ID]);status.scheduled=false;status.testScheduled=false;write(false);return true;});},
      async dispose(){await listener?.remove();}
    };
  }};
})();
