// Local-only read-only review server; deliberately never serves .env or workspace tools.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const staticFiles=new Set(['index.html','app.js', 'reminders.js','i18n.js','street-content.js','theme.css','learn.css']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'};
http.createServer(async(req,res)=>{
 try{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';
  const path=resolve(root,name);
  if(!path.startsWith(root+sep)||name.split('/').some(x=>x.startsWith('.'))||!(staticFiles.has(name)||name.startsWith('assets/')||name.startsWith('reports/photo-first-pilot/')||name.startsWith('reports/photo-first-120/')||name.startsWith('reports/brand-ui-review/')))throw Error('Not public');
  const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(name)]||'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(Number(process.env.SIGNKOREAN_REVIEW_PORT||8771),'127.0.0.1',()=>console.log('Local review server ready (loopback only).'));
