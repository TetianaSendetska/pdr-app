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


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    draw_icon(192, False).save(out / "icon-192.png")
    draw_icon(512, False).save(out / "icon-512.png")
    draw_icon(512, True).save(out / "icon-maskable-512.png")
    draw_icon(180, True).save(out / "apple-touch-icon.png")
    draw_icon(64, False).save(out / "favicon.png")


if __name__ == "__main__":
    main()
