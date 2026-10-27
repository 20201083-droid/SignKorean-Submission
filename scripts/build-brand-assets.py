"""Package only the approved Android icon and Splash logo; leave web UI assets intact."""
from pathlib import Path
import hashlib
import json
import math
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "branding"
RES = ROOT / "android/app/src/main/res"
REPORT = ROOT / "reports/icon-correction"
SCALE = .64
TOP = (255, 224, 222)
BOTTOM = (255, 180, 192)
# Visually reviewed extremities of the wooden sign in the transparent master.
# Decorative flowers may enter the outer mask area; the complete sign must not.
SIGN_POINTS = [(.50,.065),(.15,.30),(.85,.30),(.22,.75),(.78,.75),(.46,.965),(.54,.965)]

def foreground_canvas(source, size=432):
    # Keep the original canvas positions; cropping the alpha bounds changes composition.
    side = round(size * SCALE)
    fg = source.resize((side,side), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size,size))
    canvas.alpha_composite(fg, ((size-side)//2,(size-side)//2))
    return canvas

def gradient(size):
    im = Image.new("RGBA",(size,size))
    draw = ImageDraw.Draw(im)
    for y in range(size):
        t = y / max(1,size-1)
        color = tuple(round(a+(b-a)*t) for a,b in zip(TOP,BOTTOM)) + (255,)
        draw.line((0,y,size,y),fill=color)
    return im

def masked(im, shape):
    mask=Image.new("L",im.size)
    draw=ImageDraw.Draw(mask)
    box=(0,0,im.width-1,im.height-1)
    if shape=="circle": draw.ellipse(box,fill=255)
    else: draw.rounded_rectangle(box,radius=round(im.width*.24),fill=255)
    result=im.copy()
    result.putalpha(mask)
    return result

def font(size):
    return ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf",size)

def preview(master,fg):
    canvas=Image.new("RGBA",(1000,940),"#fff9f6")
    draw=ImageDraw.Draw(canvas)
    draw.text((30,20),"SignKorean - approved reference icon",font=font(28),fill="#3b2b31")
    draw.text((30,62),"Android resource compositing preview - not a Galaxy screenshot",font=font(17),fill="#806b75")
    composed=gradient(432)
    composed.alpha_composite(fg)
    # Android's nominal 72dp mask in a 108dp adaptive canvas.
    adaptive=composed.crop((72,72,360,360))
    reference=Image.open(BRAND/"reference-02-icon-crop.png").convert("RGBA")
    tiles=[
        ("Reference 02 crop (206 x 196)",reference,(32,132)),
        ("New 1024px master",masked(master,"rounded"),(365,132)),
        ("Adaptive - circular mask",masked(adaptive,"circle"),(698,132)),
        ("Adaptive - rounded mask",masked(adaptive,"rounded"),(32,440)),
        ("Legacy circular launcher",masked(master,"circle"),(365,440)),
    ]
    for label,im,(x,y) in tiles:
        draw.text((x,y-28),label,font=font(16),fill="#65515d")
        im.thumbnail((256,256),Image.Resampling.LANCZOS)
        canvas.alpha_composite(im,(x+(256-im.width)//2,y))
    draw.text((698,412),"System Splash logo",font=font(16),fill="#65515d")
    draw.rounded_rectangle((698,440,954,696),radius=24,fill="#ffe0e1")
    logo=fg.resize((256,256),Image.Resampling.LANCZOS)
    canvas.alpha_composite(logo,(698,440))
    draw.text((32,747),"Actual pixel sizes (no enlargement):",font=font(20),fill="#65515d")
    for x,size in [(32,48),(172,72),(335,96),(520,144)]:
        tile=masked(adaptive,"rounded").resize((size,size),Image.Resampling.LANCZOS)
        canvas.alpha_composite(tile,(x,795))
        draw.text((x,767),str(size)+"px",font=font(16),fill="#806b75")
    canvas.convert("RGB").save(REPORT/"launcher-preview.png",optimize=True)

def main():
    REPORT.mkdir(parents=True,exist_ok=True)
    master=Image.open(BRAND/"android-icon-reference02-source.png").convert("RGBA")
    source=Image.open(BRAND/"android-icon-reference02-foreground.png").convert("RGBA")
    assert master.size==source.size and master.width==master.height and master.width>=1024
    assert source.getextrema()[3][0]==0, "Foreground must have real transparency"
    master=master.resize((1024,1024),Image.Resampling.LANCZOS)
    master_path=BRAND/"SignKorean_app_icon_reference02_1024.png"
    master.save(master_path,optimize=True)
    fg=foreground_canvas(source)
    outputs=[master_path]
    for density,size,fg_size in [("mdpi",48,108),("hdpi",72,162),("xhdpi",96,216),("xxhdpi",144,324),("xxxhdpi",192,432)]:
        folder=RES/("mipmap-"+density)
        for name,im in [
            ("ic_launcher",master.resize((size,size),Image.Resampling.LANCZOS)),
            ("ic_launcher_round",masked(master.resize((size,size),Image.Resampling.LANCZOS),"circle")),
            ("ic_launcher_foreground",fg.resize((fg_size,fg_size),Image.Resampling.LANCZOS)),
        ]:
            path=folder/(name+".png")
            im.save(path,optimize=True)
            outputs.append(path)
    splash=RES/"drawable-nodpi/brand_splash_logo.png"
    fg.save(splash,optimize=True)
    outputs.append(splash)
    points=[((.5+(x-.5)*SCALE)*432,(.5+(y-.5)*SCALE)*432) for x,y in SIGN_POINTS]
    safe_radius=432*33/108
    assert all(math.hypot(x-216,y-216)<safe_radius for x,y in points)
    manifest={
        "brandText":"SignKorean","textReview":"Visual review of master and transparent foreground; not automated OCR",
        "reference":"branding/SignKorean_Reference_02_Overall.png",
        "referenceCrop":[16,42,222,238],"foregroundScale":SCALE,
        "adaptiveCanvas":432,"safeRadius":safe_radius,"protectedSignPoints":points,
        "outputs":[{"path":str(p.relative_to(ROOT)).replace("\\","/"),"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"size":list(Image.open(p).size)} for p in outputs],
    }
    (BRAND/"android-icon-reference02-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
    preview(master,fg)
    print("Android icon and Splash logo packaged. Web UI, launch illustration and learning assets unchanged.")

if __name__=="__main__":
    main()
