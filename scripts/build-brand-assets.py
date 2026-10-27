"""Package reviewed brand art for the web and Android; no generation/API calls."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "branding"
WEB = ROOT / "assets/branding"
RES = ROOT / "android/app/src/main/res"
BACKGROUND = "#fff0ec"

def fit_symbol(source, size, fraction):
    symbol = source.crop(source.getbbox())
    symbol.thumbnail((round(size*fraction), round(size*fraction)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size))
    canvas.alpha_composite(symbol, ((size-symbol.width)//2, (size-symbol.height)//2))
    return canvas

def main():
    WEB.mkdir(parents=True, exist_ok=True)
    source = Image.open(SOURCE / "hanok-sign-source.png").convert("RGBA")
    legacy = Image.new("RGBA", (1024, 1024), BACKGROUND)
    legacy.alpha_composite(fit_symbol(source, 1024, .78))
    legacy.save(WEB / "icon-square.png", optimize=True)
    foreground = fit_symbol(source, 432, .55)
    # 59.4dp artwork fits the central 66dp adaptive-icon safe zone.
    foreground.save(WEB / "icon-foreground.png", optimize=True)
    for density, size, fg in [("mdpi",48,108),("hdpi",72,162),("xhdpi",96,216),("xxhdpi",144,324),("xxxhdpi",192,432)]:
        folder = RES / ("mipmap-" + density)
        folder.mkdir(parents=True, exist_ok=True)
        square = legacy.resize((size,size), Image.Resampling.LANCZOS)
        square.save(folder / "ic_launcher.png", optimize=True)
        mask = Image.new("L", (size,size))
        ImageDraw.Draw(mask).ellipse((0,0,size-1,size-1), fill=255)
        circle = square.copy()
        circle.putalpha(mask)
        circle.save(folder / "ic_launcher_round.png", optimize=True)
        foreground.resize((fg,fg), Image.Resampling.LANCZOS).save(folder / "ic_launcher_foreground.png", optimize=True)
    (RES / "drawable-nodpi").mkdir(exist_ok=True)
    foreground.save(RES / "drawable-nodpi/brand_splash_logo.png", optimize=True)
    art = Image.open(SOURCE / "launch-art-source.png").convert("RGB")
    art.thumbnail((1000,1500), Image.Resampling.LANCZOS)
    art.save(WEB / "launch-art.webp", quality=88, method=6)
    print("Brand assets packaged; learning media unchanged.")

if __name__ == "__main__":
    main()
