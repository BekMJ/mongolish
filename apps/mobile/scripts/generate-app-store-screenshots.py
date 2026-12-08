#!/usr/bin/env python3
from __future__ import annotations

import math
from pathlib import Path
from textwrap import wrap

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "assets"
OUTPUT_ROOT = ROOT / "store-assets" / "screenshots"
ICON_PATH = ASSET_DIR / "icon.png"
RESAMPLE_LANCZOS = getattr(Image, "Resampling", Image).LANCZOS

IPHONE_65 = (1242, 2688)
IPAD_13 = (2048, 2732)

BLUE = (49, 129, 255)
INDIGO = (70, 81, 255)
PURPLE = (132, 92, 255)
INK = (25, 31, 55)
MUTED = (91, 103, 132)
WHITE = (255, 255, 255)
CREAM = (250, 252, 255)
YELLOW = (255, 188, 42)
GREEN = (43, 179, 132)
RED = (231, 88, 116)


SCREENS = [
    {
        "slug": "01-welcome",
        "headline": "Learn English or Mongolian",
        "subhead": "Choose your path and get a course built for your starting level.",
        "phone_title": "Welcome to Mongolish",
        "chips": ["I speak Mongolian", "I speak English"],
        "mode": "welcome",
    },
    {
        "slug": "02-mn-to-en",
        "headline": "English for Mongolian speakers",
        "subhead": "Mongolian instructions guide beginners from first words to A2 confidence.",
        "phone_title": "Англи хэл суръя",
        "chips": ["A0 Foundations", "A1 Survival", "A2 Independence"],
        "mode": "path",
    },
    {
        "slug": "03-en-to-mn",
        "headline": "Mongolian with Cyrillic + Romanization",
        "subhead": "See Mongolian words in both scripts while you build recognition.",
        "phone_title": "Learn Mongolian",
        "chips": ["Сайн уу", "Sain uu", "Hello"],
        "mode": "script",
    },
    {
        "slug": "04-placement",
        "headline": "Start at the right level",
        "subhead": "Adaptive placement checks vocabulary, grammar, listening, reading, and writing.",
        "phone_title": "Placement check",
        "chips": ["Vocabulary", "Grammar", "Listening", "Writing"],
        "mode": "quiz",
    },
    {
        "slug": "05-grammar",
        "headline": "Grammar explained in Mongolian",
        "subhead": "Short rules, examples, common mistakes, and a quick check in each lesson.",
        "phone_title": "Дүрмийн дүрэм",
        "chips": ["Rule", "Examples", "Quick check"],
        "mode": "grammar",
    },
    {
        "slug": "06-listen-speak",
        "headline": "Practice listening and speaking",
        "subhead": "Listen, type what you hear, then repeat phrases out loud.",
        "phone_title": "Listen & Speak",
        "chips": ["Replay", "0.75x", "Record"],
        "mode": "audio",
    },
    {
        "slug": "07-writing",
        "headline": "Write and reply in real situations",
        "subhead": "Guided writing and conversation replies build practical communication.",
        "phone_title": "Conversation reply",
        "chips": ["I need help.", "Can you repeat?", "Thank you."],
        "mode": "writing",
    },
    {
        "slug": "08-progress",
        "headline": "Follow a clear learning path",
        "subhead": "Unlock lessons, reviews, checkpoints, XP, streaks, and practice nodes.",
        "phone_title": "Your path",
        "chips": ["XP 240", "Streak 5", "Hearts 5"],
        "mode": "progress",
    },
    {
        "slug": "09-review",
        "headline": "Review weak skills automatically",
        "subhead": "Spaced review tracks mistakes across vocabulary, grammar, listening, speaking, and writing.",
        "phone_title": "Personalized review",
        "chips": ["Due today", "Weak grammar", "Listening"],
        "mode": "review",
    },
    {
        "slug": "10-privacy",
        "headline": "Built for safe testing and review",
        "subhead": "Works with guest mode, privacy access, account deletion, and offline lesson packs.",
        "phone_title": "Account & privacy",
        "chips": ["Privacy policy", "Delete account", "Offline lessons"],
        "mode": "privacy",
    },
]


def font(size: int, weight: str = "regular") -> ImageFont.FreeTypeFont:
    candidates = {
        "bold": [
            "/System/Library/Fonts/Supplemental/Avenir Next Bold.ttf",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        ],
        "heavy": [
            "/System/Library/Fonts/Supplemental/Avenir Next Heavy.ttf",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        ],
        "regular": [
            "/System/Library/Fonts/Supplemental/Avenir Next Regular.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
        ],
        "medium": [
            "/System/Library/Fonts/Supplemental/Avenir Next Medium.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
        ],
    }
    for path in candidates[weight]:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def rounded(draw: ImageDraw.ImageDraw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def gradient(size, top, bottom):
    width, height = size
    small_w, small_h = 96, 160
    image = Image.new("RGB", (small_w, small_h), top)
    px = image.load()
    for y in range(small_h):
        t = y / max(1, small_h - 1)
        for x in range(small_w):
            wave = 0.08 * math.sin((x / small_w) * math.pi * 2 + t * 3)
            mix = min(1, max(0, t + wave))
            px[x, y] = tuple(int(top[i] * (1 - mix) + bottom[i] * mix) for i in range(3))
    return image.resize((width, height), RESAMPLE_LANCZOS).convert("RGBA")


def paste_icon(canvas, center, size):
    icon = Image.open(ICON_PATH).convert("RGBA").resize((size, size), RESAMPLE_LANCZOS)
    shadow = Image.new("RGBA", (size + 50, size + 50), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    rounded(shadow_draw, (25, 25, size + 25, size + 25), int(size * 0.22), (0, 38, 99, 75))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    canvas.alpha_composite(shadow, (center[0] - size // 2 - 25, center[1] - size // 2 - 20))
    canvas.alpha_composite(icon, (center[0] - size // 2, center[1] - size // 2))


def draw_wrapped(draw, text, xy, width, fnt, fill, spacing=8, align="left"):
    avg = max(8, fnt.size * 0.55)
    lines = []
    for paragraph in text.split("\n"):
        lines.extend(wrap(paragraph, max(8, int(width / avg))) or [""])
    x, y = xy
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=fnt)
        line_width = bbox[2] - bbox[0]
        draw_x = x + (width - line_width) // 2 if align == "center" else x
        draw.text((draw_x, y), line, font=fnt, fill=fill)
        y += fnt.size + spacing
    return y


def draw_phone_mock(canvas, box, screen):
    draw = ImageDraw.Draw(canvas)
    x1, y1, x2, y2 = box
    w, h = x2 - x1, y2 - y1
    shadow = Image.new("RGBA", (w + 90, h + 90), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    rounded(shadow_draw, (45, 45, w + 45, h + 45), int(w * 0.12), (0, 36, 102, 105))
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    canvas.alpha_composite(shadow, (x1 - 45, y1 - 35))

    rounded(draw, box, int(w * 0.12), (248, 252, 255), outline=(206, 219, 255), width=max(3, w // 140))
    inner = (x1 + w * 0.055, y1 + h * 0.045, x2 - w * 0.055, y2 - h * 0.04)
    rounded(draw, inner, int(w * 0.09), (255, 255, 255))
    ix1, iy1, ix2, iy2 = map(int, inner)
    header_h = int(h * 0.18)
    rounded(draw, (ix1, iy1, ix2, iy1 + header_h), int(w * 0.09), (64, 99, 255))
    draw.text((ix1 + 42, iy1 + 54), "✦ 120", font=font(max(18, w // 30), "bold"), fill=WHITE)
    draw.text((ix2 - 160, iy1 + 54), "● 5", font=font(max(18, w // 30), "bold"), fill=(255, 228, 125))
    draw.text((ix1 + 42, iy1 + header_h - 70), screen["phone_title"], font=font(max(24, w // 18), "heavy"), fill=WHITE)

    content_top = iy1 + header_h + 32
    mode = screen["mode"]
    if mode in {"welcome", "quiz", "privacy"}:
        card_h = int(h * 0.16)
        for index, chip in enumerate(screen["chips"]):
            cy = content_top + index * (card_h + 24)
            rounded(draw, (ix1 + 42, cy, ix2 - 42, cy + card_h), 38, (246, 249, 255), outline=(214, 224, 255), width=3)
            draw.ellipse((ix1 + 70, cy + 36, ix1 + 132, cy + 98), fill=[BLUE, PURPLE, GREEN][index % 3])
            draw.text((ix1 + 160, cy + 38), chip, font=font(max(24, w // 20), "bold"), fill=INK)
            draw.text((ix1 + 160, cy + 84), "Tap to continue", font=font(max(16, w // 34), "medium"), fill=MUTED)
    elif mode in {"path", "progress", "review"}:
        center_x = (ix1 + ix2) // 2
        for index in range(7):
            cy = content_top + index * int(h * 0.095)
            offset = int(math.sin(index * 1.2) * w * 0.2)
            draw.line((center_x, cy - 30, center_x + offset, cy + 50), fill=(177, 195, 255), width=5)
            fill = [YELLOW, BLUE, GREEN, PURPLE, RED, BLUE, YELLOW][index]
            draw.ellipse((center_x + offset - 46, cy, center_x + offset + 46, cy + 92), fill=fill, outline=WHITE, width=6)
            draw.text((center_x + offset - 12, cy + 24), str(index + 1), font=font(max(22, w // 22), "heavy"), fill=WHITE)
        draw_badges(draw, ix1 + 44, iy2 - 150, screen["chips"], w)
    elif mode == "script":
        rows = [("Сайн уу", "Sain uu", "Hello"), ("Баярлалаа", "Bayarlalaa", "Thank you"), ("Ус", "Us", "Water")]
        for index, row in enumerate(rows):
            cy = content_top + index * int(h * 0.14)
            rounded(draw, (ix1 + 44, cy, ix2 - 44, cy + int(h * 0.11)), 34, (246, 249, 255), outline=(214, 224, 255), width=3)
            draw.text((ix1 + 76, cy + 28), row[0], font=font(max(30, w // 17), "heavy"), fill=INK)
            draw.text((ix1 + 76, cy + 78), row[1], font=font(max(19, w // 28), "medium"), fill=PURPLE)
            draw.text((ix2 - 220, cy + 50), row[2], font=font(max(18, w // 29), "bold"), fill=MUTED)
    elif mode == "grammar":
        rounded(draw, (ix1 + 44, content_top, ix2 - 44, content_top + int(h * 0.36)), 34, (246, 249, 255), outline=(214, 224, 255), width=3)
        draw.text((ix1 + 76, content_top + 38), "Англи өгүүлбэр:", font=font(max(22, w // 22), "bold"), fill=PURPLE)
        draw.text((ix1 + 76, content_top + 92), "Subject + verb + object", font=font(max(27, w // 18), "heavy"), fill=INK)
        draw.text((ix1 + 76, content_top + 160), "I need water.", font=font(max(25, w // 20), "bold"), fill=BLUE)
        draw.text((ix1 + 76, content_top + 220), "Common mistake: Water need I.", font=font(max(17, w // 32), "medium"), fill=RED)
        draw_badges(draw, ix1 + 44, content_top + int(h * 0.43), screen["chips"], w)
    elif mode == "audio":
        cx = (ix1 + ix2) // 2
        cy = content_top + int(h * 0.19)
        draw.ellipse((cx - 110, cy - 110, cx + 110, cy + 110), fill=(237, 242, 255), outline=(198, 213, 255), width=6)
        draw.polygon([(cx - 35, cy - 58), (cx - 35, cy + 58), (cx + 70, cy)], fill=BLUE)
        for index, chip in enumerate(screen["chips"]):
            rounded(draw, (ix1 + 58 + index * int(w * 0.27), cy + 170, ix1 + 58 + index * int(w * 0.27) + int(w * 0.22), cy + 230), 30, [BLUE, PURPLE, GREEN][index], None)
            draw.text((ix1 + 82 + index * int(w * 0.27), cy + 185), chip, font=font(max(16, w // 32), "bold"), fill=WHITE)
    else:
        rounded(draw, (ix1 + 44, content_top, ix2 - 44, content_top + int(h * 0.18)), 34, (239, 244, 255), outline=(214, 224, 255), width=3)
        draw.text((ix1 + 74, content_top + 44), "Can I help you?", font=font(max(26, w // 19), "heavy"), fill=INK)
        rounded(draw, (ix1 + 44, content_top + int(h * 0.23), ix2 - 44, content_top + int(h * 0.43)), 34, (255, 255, 255), outline=(214, 224, 255), width=3)
        draw.text((ix1 + 74, content_top + int(h * 0.28)), "I need help, please.", font=font(max(24, w // 20), "bold"), fill=BLUE)
        draw_badges(draw, ix1 + 44, content_top + int(h * 0.50), screen["chips"], w)


def draw_badges(draw, x, y, chips, width):
    cursor = x
    for chip in chips:
        chip_w = max(int(width * 0.22), int(len(chip) * width * 0.018))
        rounded(draw, (cursor, y, cursor + chip_w, y + 66), 32, (238, 244, 255), outline=(205, 218, 255), width=2)
        draw.text((cursor + 22, y + 18), chip, font=font(max(15, width // 34), "bold"), fill=INK)
        cursor += chip_w + 18


def render(size, screen, output_path):
    width, height = size
    canvas = gradient(size, (238, 244, 255), (214, 233, 255))
    draw = ImageDraw.Draw(canvas)
    for i in range(7):
        cx = int(width * (0.1 + i * 0.16))
        cy = int(height * (0.08 + (i % 3) * 0.12))
        radius = int(width * (0.10 + (i % 2) * 0.04))
        draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=(255, 255, 255, 35))

    is_ipad = width > 1600
    margin_x = int(width * 0.08)
    icon_size = int(width * (0.12 if is_ipad else 0.17))
    paste_icon(canvas, (margin_x + icon_size // 2, int(height * 0.105)), icon_size)
    draw.text((margin_x, int(height * 0.19)), "Mongolish", font=font(int(width * 0.045), "heavy"), fill=INK)
    headline_size = int(width * (0.060 if is_ipad else 0.068))
    subhead_size = int(width * (0.027 if is_ipad else 0.034))
    text_width = int(width * (0.42 if is_ipad else 0.74))
    draw_wrapped(draw, screen["headline"], (margin_x, int(height * 0.25)), text_width, font(headline_size, "heavy"), INK, spacing=10)
    draw_wrapped(draw, screen["subhead"], (margin_x, int(height * 0.39)), text_width, font(subhead_size, "medium"), MUTED, spacing=8)

    if is_ipad:
        phone_w = int(width * 0.42)
        phone_h = int(height * 0.70)
        phone_x = width - margin_x - phone_w
        phone_y = int(height * 0.16)
    else:
        phone_w = int(width * 0.70)
        phone_h = int(height * 0.55)
        phone_x = (width - phone_w) // 2
        phone_y = int(height * 0.43)

    draw_phone_mock(canvas, (phone_x, phone_y, phone_x + phone_w, phone_y + phone_h), screen)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(output_path, "PNG", optimize=True)


def main():
    for screen in SCREENS:
        render(IPHONE_65, screen, OUTPUT_ROOT / "iphone-6.5" / f"{screen['slug']}.png")
        render(IPAD_13, screen, OUTPUT_ROOT / "ipad-13" / f"{screen['slug']}.png")


if __name__ == "__main__":
    main()
