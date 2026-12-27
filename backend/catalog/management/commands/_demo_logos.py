# placeholder logos for the seed providers, drawn with Pillow
from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageDraw

S = 256


def _canvas(bg):
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=56, fill=bg)
    return img, d


def harmony():
    img, d = _canvas("#0f766e")
    # heart
    d.ellipse([58, 70, 132, 144], fill="white")
    d.ellipse([124, 70, 198, 144], fill="white")
    d.polygon([(64, 122), (192, 122), (128, 200)], fill="white")
    return img


def evergreen():
    img, d = _canvas("#166534")
    for i, (top, w) in enumerate([(48, 60), (90, 80), (132, 100)]):
        d.polygon([(128, top), (128 - w, top + 70), (128 + w, top + 70)], fill="#bbf7d0" if i % 2 else "white")
    d.rectangle([116, 200, 140, 224], fill="#fde68a")
    return img


def unity():
    img, d = _canvas("#6d28d9")
    d.ellipse([46, 70, 150, 174], outline="white", width=18)
    d.ellipse([106, 70, 210, 174], outline="#f5d0fe", width=18)
    d.rectangle([56, 196, 200, 210], fill="white")
    return img


def bridgeway():
    img, d = _canvas("#1e3a8a")
    d.arc([40, 70, 216, 246], start=180, end=360, fill="#fbbf24", width=20)
    d.rectangle([36, 150, 220, 166], fill="white")
    for x in (64, 100, 136, 172):
        d.rectangle([x, 110, x + 10, 150], fill="white")
    return img


def sunrise():
    img, d = _canvas("#c2410c")
    d.pieslice([48, 78, 208, 238], start=180, end=360, fill="#fde68a")
    for x0, y0, x1, y1 in [(124, 40, 132, 70), (60, 80, 80, 98), (176, 80, 196, 98)]:
        d.rectangle([x0, y0, x1, y1], fill="#fde68a")
    d.rectangle([40, 166, 216, 180], fill="white")
    return img


LOGOS = {
    "Sunrise Sample Life Assurance": sunrise,
    "Harmony Demo Funeral Assurance": harmony,
    "Evergreen Sample Life Assurance": evergreen,
    "Unity Sample Funeral Services": unity,
    "Bridgeway Demo Brokers": bridgeway,
}


def attach_logo(provider):
    draw = LOGOS.get(provider.name)
    if not draw:
        return
    buf = BytesIO()
    draw().save(buf, format="PNG")
    slug = provider.name.split()[0].lower()
    provider.logo.save(f"demo-{slug}.png", ContentFile(buf.getvalue()), save=True)
