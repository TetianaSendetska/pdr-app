import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def draw_icon(size, maskable):
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, s, s], fill=(37, 99, 235))
        pad = s * 0.2
    else:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=s * 0.22, fill=(37, 99, 235))
        pad = s * 0.12
    inner = s - 2 * pad
    cx = s / 2
    top = pad + inner * 0.06
    bottom = pad + inner * 0.72
    half = (bottom - top) / 1.732 * 1.0
    tri = [(cx, top), (cx + half, bottom), (cx - half, bottom)]
    d.polygon(tri, fill=(255, 255, 255))
    k = 0.2
    in_top = top + (bottom - top) * k * 1.25
    in_bottom = bottom - (bottom - top) * k * 0.55
    in_half = (in_bottom - in_top) / 1.732
    d.polygon([(cx, in_top), (cx + in_half, in_bottom), (cx - in_half, in_bottom)], fill=(220, 38, 38))
    d.polygon(
        [(cx, in_top + (in_bottom - in_top) * 0.28), (cx + in_half * 0.55, in_bottom - (in_bottom - in_top) * 0.12), (cx - in_half * 0.55, in_bottom - (in_bottom - in_top) * 0.12)],
        fill=(255, 255, 255),
    )
    font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", int(inner * 0.2))
    text = "ПДР"
    box = d.textbbox((0, 0), text, font=font)
    tw = box[2] - box[0]
    d.text((cx - tw / 2 - box[0], pad + inner * 0.78 - box[1]), text, font=font, fill=(255, 255, 255))
    return img.resize((size, size), Image.LANCZOS)


BLUE = (37, 99, 235)


def foreground(size):
    full = draw_icon(size * 2, True)
    px = full.load()
    w, h = full.size
    for y in range(h):
        for x in range(w):
            if px[x, y][:3] == BLUE:
                px[x, y] = (0, 0, 0, 0)
    full = full.resize((size, size), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    inner = round(size * 0.82)
    canvas.paste(full.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
    return canvas


def android(res):
    legacy = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    for density, size in legacy.items():
        folder = res / f"mipmap-{density}"
        icon = draw_icon(size, False)
        icon.save(folder / "ic_launcher.png")
        round_icon = draw_icon(size, True)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
        round_icon.putalpha(mask)
        round_icon.save(folder / "ic_launcher_round.png")
        foreground(round(size * 108 / 48)).save(folder / "ic_launcher_foreground.png")
    bg = res / "values" / "ic_launcher_background.xml"
    bg.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#2563EB</color>\n</resources>\n',
        encoding="utf-8",
    )
    for splash in res.glob("drawable*/splash.png"):
        w, h = Image.open(splash).size
        img = Image.new("RGB", (w, h), BLUE)
        logo_size = round(min(w, h) * 0.6)
        logo = foreground(logo_size)
        img.paste(logo, ((w - logo_size) // 2, (h - logo_size) // 2), logo)
        img.save(splash)


def main():
    if len(sys.argv) > 2 and sys.argv[1] == "--android":
        android(Path(sys.argv[2]))
        return
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    draw_icon(192, False).save(out / "icon-192.png")
    draw_icon(512, False).save(out / "icon-512.png")
    draw_icon(512, True).save(out / "icon-maskable-512.png")
    draw_icon(180, True).save(out / "apple-touch-icon.png")
    draw_icon(64, False).save(out / "favicon.png")


if __name__ == "__main__":
    main()
