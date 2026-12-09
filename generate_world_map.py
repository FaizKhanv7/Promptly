"""Draw the Driftfall world plan using Pillow, NumPy, and the generated tile atlas.

Pass --reach-map <PNG> to use a specific 2304x1408 render as the playable map.
The zone illustrations are original procedural pixel art at 2x nearest neighbor.
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
DEFAULT_ASSETS = ROOT / "tilesheet-output"
P = {
    "ink": "#2e222f", "metal": "#3e3546", "steel": "#625565", "silver": "#9babb2",
    "snow": "#c7dcd0", "white": "#ffffff", "violet": "#905ea9", "plum": "#45293f",
    "lilac": "#a884f3", "void": "#323353", "shadow": "#484a77", "blue": "#4d65b4",
    "ice": "#4d9be6", "frost": "#8fd3ff", "teal": "#0b5e65", "lagoon": "#0b8a8f",
    "mint": "#30e1b9", "bluewhite": "#8ff8e2", "forest": "#165a4c", "grass": "#239063",
    "newleaf": "#91db69", "pollen": "#cddf6c", "moss": "#374e4a", "stone": "#547e64",
    "olive": "#676633", "oldgold": "#9e4539", "rust": "#cd683d", "amber": "#fbb954",
    "gold": "#f9c22b", "orange": "#f57d4a", "coal": "#6e2727", "sand": "#ab947a",
    "rose": "#ed8099",
}
PAGE = "#1a202b"
PANEL = "#232c39"
BORDER = "#414d58"
PAPER = "#f2eedf"
MUTED = "#a8b8bc"
FONT_ROOT = Path("C:/Windows/Fonts")


class Atlas:
    def __init__(self, directory):
        self.image = Image.open(directory / "tilesheet.png").convert("RGBA")
        raw = json.loads((directory / "tilesheet_index.json").read_text(encoding="utf-8"))
        self.entries = {item["name"]: item for item in raw["tiles"].values()}

    def stamp(self, scene, name, x, y, foot=None):
        item = self.entries[name]
        a, b, w, h = (item[k] for k in ("x", "y", "w", "h"))
        sprite = self.image.crop((a, b, a + w, b + h))
        scene.alpha_composite(sprite, (x - w // 2, y - (h - 4 if foot is None else foot)))


class Art:
    def __init__(self, size, background, seed):
        self.image = Image.new("RGBA", size, P[background])
        self.draw = ImageDraw.Draw(self.image)
        self.rng = np.random.default_rng(seed)

    def poly(self, color, *points):
        self.draw.polygon(points, fill=P[color])

    def rect(self, color, box):
        self.draw.rectangle(box, fill=P[color])

    def line(self, color, points, width=1):
        self.draw.line(points, fill=P[color], width=width)

    def dot(self, color, x, y):
        self.draw.point((x, y), fill=P[color])

    def texture(self, low, mid, high, frequency, phase=0):
        """Layer broad color clusters and ordered dithering at their edges."""
        w, h = self.image.size
        y, x = np.indices((h, w))
        field = np.sin(x / frequency + np.cos(y / (frequency * 0.68)))
        field += 0.52 * np.cos(y / (frequency * 0.58) + x / (frequency * 1.1) + phase)
        bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])
        field += (bayer[y % 4, x % 4] / 16 - 0.5) * 0.3
        for mask, tone in ((field < -0.86, low), (field > 0.86, high)):
            self.image.paste(P[tone], (0, 0, w, h), Image.fromarray((mask * 255).astype("uint8")))

    def specks(self, colors, count, box):
        x0, y0, x1, y1 = box
        for x, y in zip(self.rng.integers(x0, x1, count), self.rng.integers(y0, y1, count)):
            color = self.rng.choice(colors)
            self.dot(color, int(x), int(y))


def crystal(art, x, y, h, w, colors):
    deep, mid, light = colors
    art.poly("ink", (x - w, y), (x - w + 2, y - 7), (x, y - h), (x + w, y - 5), (x + w, y + 1))
    art.poly(deep, (x - w + 1, y - 1), (x, y - h + 2), (x + w - 1, y - 2), (x + 3, y + 1))
    art.poly(mid, (x - w + 2, y - 2), (x, y - h + 2), (x + 1, y - 2))
    art.line(light, ((x - w + 2, y - 6), (x, y - h + 3), (x + 1, y - h + 8)))


def stone_path(art, x0, y0, width, height, trims=("metal", "steel", "silver")):
    edge, face, rim = trims
    art.rect("ink", (x0 + 2, y0 + 3, x0 + width, y0 + height + 3))
    art.rect(edge, (x0, y0, x0 + width - 1, y0 + height - 1))
    for dy in range(0, height, 7):
        for dx in range(-7 if dy % 14 else 0, width, 15):
            x, y = x0 + max(0, dx), y0 + dy
            right, bottom = x0 + min(width - 1, dx + 13), y0 + min(height - 1, dy + 5)
            art.rect(face, (x, y, right, bottom))
            art.line(rim, ((x, y), (right, y)))


def frost_tower(art, x, y, h, w):
    art.poly("ink", (x - w - 2, y), (x - w + 2, y - h + 10), (x, y - h),
             (x + w - 3, y - h + 13), (x + w + 2, y + 3), (x - w, y + 4))
    art.poly("blue", (x - w, y), (x - w + 3, y - h + 10), (x, y - h + 2),
             (x + w - 4, y - h + 15), (x + w, y))
    art.poly("ice", (x - w + 1, y - 3), (x - w + 4, y - h + 14),
             (x, y - h + 2), (x + 3, y - h + 12), (x + 1, y - 3))
    art.line("frost", ((x - w + 3, y - 5), (x - w + 5, y - h + 14), (x, y - h + 3)))
    for dy in range(22, h - 3, 17):
        art.line("shadow", ((x - w + 1, y - dy), (x + 1, y - dy - 2), (x + w - 3, y - dy + 1)))
        art.rect("bluewhite", (x - 2, y - dy + 2, x + 1, y - dy + 7))
        art.line("frost", ((x - w + 3, y - dy + 1), (x - 5, y - dy + 1)))
        art.line("shadow", ((x + w - 4, y - dy + 4), (x + w - 4, y - dy + 12)))
    art.poly("void", (x - 5, y + 1), (x - 5, y - 8), (x, y - 13), (x + 5, y - 8), (x + 5, y + 1))


def frostspire(size, atlas):
    art = Art(size, "void", 83)
    art.texture("ink", "void", "shadow", 47, 1.8)
    art.specks(("blue", "ice", "frost"), 106, (1, 1, size[0] - 1, size[1] - 1))
    for x, y, r in ((25, 113, 6), (90, 140, 5), (197, 150, 9), (374, 144, 6), (474, 149, 8)):
        art.poly("blue", (x - r, y), (x + 1, y - 3), (x + r, y + 1), (x, y + r))
        art.line("ice", ((x - r, y), (x + 1, y - 3), (x + r, y + 1)))
    for x, y, w, h in ((62, 79, 38, 29), (157, 114, 62, 37), (288, 97, 76, 43), (426, 118, 55, 29)):
        art.poly("ink", (x - w, y), (x + w, y), (x + w - 13, y + 15),
                 (x + w // 3, y + h), (x - 10, y + h + 8), (x - w + 13, y + 20))
        art.poly("shadow", (x - w, y), (x + w, y), (x + w - 14, y + 15),
                 (x + w // 3, y + h - 5), (x - 10, y + h + 4))
        art.poly("blue", (x - w + 8, y + 1), (x + 9, y + 7), (x - 10, y + h + 4),
                 (x - w + 17, y + 16))
        art.poly("ice", (x - w, y), (x - w + 15, y - 14), (x - 5, y - 20),
                 (x + w - 21, y - 15), (x + w, y), (x + w - 22, y + 9), (x - 13, y + 13))
        art.line("frost", ((x - w + 1, y), (x - w + 15, y - 13),
                          (x - 5, y - 19), (x + w - 21, y - 14)))
        art.poly("frost", (x - w + 8, y - 1), (x - w + 20, y - 10),
                 (x - 15, y - 14), (x - 23, y - 8), (x - 14, y - 4),
                 (x - w + 27, y + 3))
        art.line("frost", ((x + 11, y + 4), (x + 24, y + 2), (x + 30, y - 2),
                           (x + w - 8, y - 1)))
        art.line("ice", ((x - 12, y + 15), (x - 17, y + 24), (x - 13, y + 33)))
        art.line("blue", ((x + w // 2, y + 10), (x + w // 3, y + 20),
                          (x + w // 3 - 2, y + h - 6)))
        for dx, dy in ((-w + 18, 0), (w - 25, 1), (-17, 8)):
            crystal(art, x + dx, y + dy, 15 + dx % 12, 4, ("blue", "ice", "frost"))
    for a,b in (((81, 82), (112, 105)), ((195, 109), (235, 105)), ((348, 97), (388, 114))):
        art.line("ink", (a, b), 8)
        art.line("silver", (a, b), 4)
        for t in np.linspace(0.08, 0.92, 6):
            x, y = (round(p + (q - p) * t) for p, q in zip(a, b))
            art.line("frost", ((x, y - 4), (x, y + 2)))
    for x,y,h,w in ((64, 69, 32, 9), (147, 108, 62, 14), (277, 92, 77, 18),
                    (307, 94, 51, 13), (439, 114, 47, 13)):
        frost_tower(art, x, y, h, w)
    return art.image


def gantry(art, x, y, w, h):
    art.poly("ink", (x, y), (x + 12, y - h), (x + w - 14, y - h),
             (x + w, y - h + 10), (x + w, y + 5), (x, y + 5))
    art.rect("steel", (x + 3, y - h + 13, x + w - 4, y))
    art.poly("metal", (x + 2, y - h + 13), (x + 13, y - h + 2),
             (x + w - 15, y - h + 2), (x + w - 3, y - h + 13))
    art.line("silver", ((x + 2, y - h + 13), (x + 13, y - h + 2), (x + w - 15, y - h + 2)))
    for col in range(x + 9, x + w - 12, 17):
        art.rect("metal", (col, y - h + 16, col + 12, y - 4))
        for row in range(y - h + 20, y - 8, 5):
            art.line("ink", ((col + 2, row), (col + 10, row)))
        art.dot("amber", col + 10, y - 6)


def undercity(size, atlas):
    art = Art(size, "metal", 28)
    art.texture("ink", "metal", "steel", 46)
    art.specks(("steel", "sand", "ink"), 90, (1, 1, size[0]-1, size[1]-1))
    for y in (51, 90, 136):
        art.rect("ink", (0, y, size[0], y + 12))
        art.line("steel", ((0, y + 2), (size[0], y + 2)), 2)
        art.line("oldgold", ((0, y + 5), (size[0], y + 5)), 4)
        art.line("orange", ((0, y + 4), (size[0], y + 4)))
        for x in range(10, size[0], 38):
            art.rect("ink", (x, y + 1, x + 4, y + 10))
            art.line("sand", ((x, y + 2), (x, y + 8)))
    stone_path(art, 0, 112, size[0], 22)
    for x in range(2, size[0], 10):
        art.line("sand", ((x, 115), (x, 129)))
    for y in (117, 126):
        art.line("ink", ((0, y + 2), (size[0], y + 2)), 2)
        art.line("silver", ((0, y), (size[0], y)))
    for x, y, radius in ((64, 51, 25), (246, 67, 39), (417, 52, 26)):
        art.draw.ellipse((x-radius-3, y-radius, x+radius+3, y+radius+5), fill=P["ink"])
        art.draw.ellipse((x-radius, y-radius+2, x+radius, y+radius+1), fill=P["oldgold"])
        art.draw.ellipse((x-radius+4, y-radius+6, x+radius-4, y+radius-3), fill=P["void"])
        for i in range(5):
            angle = i * 2 * math.pi / 5
            points = [(int(x+math.cos(angle+a)*radius*b), int(y+math.sin(angle+a)*radius*b))
                      for a,b in ((0,.12), (.35,.7), (.8,.81), (1.25,.47))]
            art.poly("steel", *points)
            art.line("silver", points[:2])
        art.rect("amber", (x-2, y-2, x+2, y+2))
    for x,y,w,h in ((96, 99, 79, 45), (328, 93, 71, 42), (49, 169, 77, 37), (369, 169, 83, 37)):
        gantry(art, x, y, w, h)
    for x, y, name in ((34, 99, "crates_a"), (192, 165, "rack_a"), (300, 153, "cable_spool"),
                       (464, 161, "scrap_b"), (289, 101, "crates_b")):
        atlas.stamp(art.image, name, x, y)
    return art.image


def sanctum(size, atlas):
    art = Art(size, "plum", 81)
    art.texture("ink", "plum", "violet", 46, 1.7)
    w, h = size
    center = w // 2
    stone_path(art, 42, 33, w - 84, 122, ("metal", "steel", "silver"))
    for left in (76, w - 198):
        art.rect("ink", (left, 46, left + 117, 133))
        art.rect("teal", (left + 3, 49, left + 114, 130))
        art.rect("shadow", (left + 7, 53, left + 110, 126))
        art.line("mint", ((left + 8, 54), (left + 110, 54)))
        for j in range(11):
            x, y = left + 10 + (j * 41) % 88, 60 + (j * 23) % 63
            art.line("violet", ((x, y), (x + 9, y), (x + 12, y + 1)))
        for offset in (19, 59, 97):
            x = left + offset
            art.poly("violet", (x - 4, 54), (x + 4, 54), (x + 2, 79), (x - 1, 83))
            art.line("lilac", ((x - 4, 54), (x - 1, 73)))
            crystal(art, x, 50, 30, 5, ("shadow", "violet", "lilac"))
    stone_path(art, center - 33, 64, 66, h - 66, ("metal", "steel", "sand"))
    for y in (102, 131, 154):
        art.poly("plum", (center - 11, y), (center, y - 7), (center + 11, y), (center, y + 7))
        art.line("lilac", ((center - 9, y), (center, y - 5), (center + 9, y)))
    art.poly("ink", (center - 33, 77), (center - 31, 37), (center, 10),
             (center + 31, 37), (center + 33, 77))
    art.poly("shadow", (center - 29, 74), (center - 28, 39), (center, 15),
             (center + 28, 39), (center + 29, 74))
    art.poly("plum", (center - 19, 75), (center - 18, 43), (center, 26),
             (center + 18, 43), (center + 19, 75))
    art.line("snow", ((center - 29, 73), (center - 28, 39), (center, 15), (center + 21, 33)))
    art.line("mint", ((center, 28), (center, 74)))
    art.poly("lilac", (center - 5, 50), (center, 44), (center + 5, 50), (center, 57))
    for x, y in ((49, 142), (w - 48, 142), (202, 104), (w - 201, 104)):
        atlas.stamp(art.image, "lamp", x, y, 60)
    return art.image


def field_site(size, atlas, site):
    recipes = {
        "orchard": ("forest", "olive", "stone", [
            ("oak_a", 37, 99), ("oak_b", 88, 74), ("oak_c", 149, 92),
            ("amber_a", 386, 99), ("oak_d", 508, 103), ("sapling_a", 439, 62),
            ("pylon_dead", 187, 78), ("pylon_live_f0", 313, 85), ("relay", 250, 84),
            ("fireflies_f0", 339, 97), ("chest_closed", 456, 104),
        ]),
        "archive": ("plum", "violet", "shadow", [
            ("shard_a", 38, 101), ("glowcap_a", 80, 116), ("shard_b", 481, 114),
            ("vault_dome", 264, 96), ("terminal", 165, 103), ("terminal", 367, 103),
            ("lamp", 202, 90), ("lamp", 329, 90), ("boulder_purple_2", 423, 105),
            ("glint_f0", 125, 105), ("glowcap_b", 515, 86),
        ]),
        "salvage": ("moss", "stone", "olive", [
            ("crates_a", 38, 105), ("cable_spool", 106, 89), ("rack_a", 167, 105),
            ("pylon_dead", 236, 79), ("scrap_a", 394, 97), ("scrap_b", 446, 109),
            ("ruin", 493, 83), ("chest_closed", 366, 61),
        ]),
    }
    low, mid, high, objects = recipes[site]
    art = Art(size, mid, len(site) * 39)
    art.texture(low, mid, high, 33, 1.3)
    art.specks((low, high), 155, (0, 0, size[0] - 1, size[1] - 1))
    if site == "salvage":
        art.poly("ink", (260, 0), (333, 0), (324, size[1]), (255, size[1]))
        art.poly("sand", (261, 0), (331, 0), (323, size[1]), (256, size[1]))
        art.poly("ice", (264, 0), (328, 0), (320, size[1]), (259, size[1]))
        art.poly("blue", (269, 0), (324, 0), (316, size[1]), (264, size[1]))
        for y in range(6, size[1], 11):
            x = 270 + (y * 17) % 26
            art.line("ice", ((x, y), (x + 11, y), (x + 15, y - 2)))
        for x in (235, 265, 295, 325):
            art.rect("ink", (x, 54, x + 29, 78))
            art.rect("oldgold", (x + 1, 56, x + 28, 76))
            for dx in (1, 7, 13, 19, 25):
                art.line("sand", ((x + dx, 56), (x + dx, 76)))
            art.line("amber", ((x, 56), (x + 29, 56)))
    elif site == "archive":
        stone_path(art, 128, 86, size[0] - 256, 18)
        stone_path(art, size[0] // 2 - 17, 84, 34, 40)
    else:
        art.line("moss", ((41, 105), (128, 111), (190, 82), (251, 86), (311, 87), (372, 112), (495, 91)), 5)
        art.line("mint", ((251, 86), (311, 87), (372, 112), (495, 91)), 1)
    for name, x, y in sorted(objects, key=lambda item: item[2]):
        atlas.stamp(art.image, name, x, y)
    return art.image


def font(size, bold=False):
    name = "segoeuib.ttf" if bold else "segoeui.ttf"
    path = FONT_ROOT / name
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default(size=size)


def text(draw, xy, value, size, color=PAPER, bold=False, anchor="lt"):
    draw.text(xy, value, font=font(size, bold), fill=color, anchor=anchor)


def paste2x(canvas, illustration, xy):
    canvas.alpha_composite(illustration.resize((illustration.width * 2, illustration.height * 2),
                                               Image.Resampling.NEAREST), xy)


def badge(draw, x, y, value, color):
    face = font(21, True)
    width = round(draw.textlength(value, font=face)) + 27
    draw.rounded_rectangle((x, y, x + width, y + 34), radius=5, fill=PAGE, outline=color, width=1)
    text(draw, (x + 13, y + 7), value, 21, color, True)


def map_label(draw, x, y, value, color):
    face = font(25, True)
    width = round(draw.textlength(value, font=face)) + 36
    draw.rounded_rectangle((x, y, x + width, y + 40), radius=5, fill=PAGE, outline=BORDER, width=2)
    draw.rectangle((x + 7, y + 9, x + 10, y + 31), fill=color)
    text(draw, (x + 19, y + 7), value, 25, PAPER, True)


COMING = (
    ("02", "Frostspire", "Frost Vortex", "Ice towers and exposed bridges over the void.", "frost", frostspire),
    ("03", "The Undercity", "Iron Golem", "An old machine network beneath the broken world.", "amber", undercity),
    ("04", "The Sanctum", "Mirror Hydra", "Reflecting pools and a sealed gate in a silent city.", "lilac", sanctum),
)
SITES = (
    ("A", "Signal Orchard", "Lumen Flats", "Rewire dormant relays and bring a grove back online.",
     "orchard", "newleaf", (1467, 886)),
    ("B", "Echo Archive", "Shardwood", "Cross-check fractured recordings to recover Pip’s log.",
     "archive", "lilac", (795, 338)),
    ("C", "Salvage Locks", "Rift crossing", "Divert the current and haul out repair parts.",
     "salvage", "amber", (1146, 1175)),
)


def world_plan(reach, atlas):
    if reach.size != (2304, 1408):
        raise ValueError(f"Expected a 2304x1408 Reach map. Got {reach.width}x{reach.height}.")

    canvas = Image.new("RGBA", (3488, 2140), PAGE)
    draw = ImageDraw.Draw(canvas)
    text(draw, (56, 29), "DRIFTFALL  /  EXPLORATION ATLAS", 22, P["mint"], True)
    text(draw, (52, 62), "The Fractured Dimension", 66, PAPER, True)
    text(draw, (58, 138), "Four zones. Four lost Power Cores. One dimension to repair.", 29, MUTED)
    draw.line((56, 183, 3432, 183), fill=BORDER, width=2)

    x0, y0 = 56, 250
    text(draw, (54, 202), "01   The Shattered Reach", 35, PAPER, True)
    badge(draw, 515, 203, "PLAYABLE", P["mint"])
    text(draw, (2358, 215), "Breach Warden", 25, MUTED, anchor="rt")
    canvas.alpha_composite(reach.convert("RGBA"), (x0, y0))
    draw.rectangle((x0 - 1, y0 - 1, x0 + reach.width, y0 + reach.height), outline=BORDER, width=2)
    labels = (
        (43, 32, "Shardwood", "lilac"), (1222, 31, "Ember Reach", "orange"),
        (44, 787, "Waystation Deck", "mint"), (1190, 776, "Lumen Flats", "pollen"),
        (2056, 616, "The Breach", "frost"),
    )
    for x, y, label, color in labels:
        map_label(draw, x0 + x, y0 + y, label, P[color])
    for letter, _, _, _, _, color, (x, y) in SITES:
        x, y = x + x0, y + y0
        draw.ellipse((x - 24, y - 23, x + 24, y + 25), fill=P["ink"], outline=P[color], width=3)
        text(draw, (x, y - 11), letter, 25, P[color], True, anchor="mt")

    sidebar_x = 2392
    text(draw, (sidebar_x, 205), "Across the Fracture", 33, PAPER, True)
    text(draw, (3432, 215), "COMING ZONES  /  CONCEPT ART", 22, MUTED, True, anchor="rt")
    for i, (number, title, boss, blurb, color, render) in enumerate(COMING):
        y = 250 + 478 * i
        draw.rectangle((sidebar_x, y, sidebar_x + 1040, y + 452), fill=PANEL, outline=BORDER, width=2)
        text(draw, (sidebar_x + 17, y + 15), number, 25, P[color], True)
        text(draw, (sidebar_x + 63, y + 11), title, 34, PAPER, True)
        text(draw, (sidebar_x + 1024, y + 21), boss, 24, P[color], True, anchor="rt")
        paste2x(canvas, render((504, 174), atlas), (sidebar_x + 16, y + 56))
        text(draw, (sidebar_x + 17, y + 419), blurb, 25, MUTED)

    y = 1710
    text(draw, (56, y), "Proposed side areas", 39, PAPER, True)
    text(draw, (3432, y + 10), "A–C MARK SUGGESTED LOCATIONS IN THE REACH", 23, MUTED, True, anchor="rt")
    for i, (letter, title, district, blurb, site, color, _) in enumerate(SITES):
        x, y = 56 + 1132 * i, 1768
        draw.rectangle((x, y, x + 1112, y + 313), fill=PANEL, outline=BORDER, width=2)
        text(draw, (x + 16, y + 15), letter, 24, P[color], True)
        text(draw, (x + 55, y + 11), title, 31, PAPER, True)
        text(draw, (x + 1096, y + 17), district, 22, P[color], True, anchor="rt")
        paste2x(canvas, field_site((540, 106), atlas, site), (x + 16, y + 53))
        text(draw, (x + 16, y + 277), blurb, 25, MUTED)
    draw.line((56, 2104, 3432, 2104), fill=BORDER, width=2)
    text(draw, (56, 2115), "DRIFTFALL FIELD MAP", 16, MUTED, True)
    text(draw, (3432, 2115), "Reach at 1:1  /  Concept scenes at 2×", 16, MUTED, anchor="rt")
    return canvas.convert("RGB")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reach-map", type=Path, default=DEFAULT_ASSETS / "world_map_1x.png")
    parser.add_argument("--asset-dir", type=Path, default=DEFAULT_ASSETS)
    parser.add_argument("--output", type=Path, default=DEFAULT_ASSETS / "driftfall_world_plan.png")
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(args.reach_map) as reach:
        result = world_plan(reach, Atlas(args.asset_dir))
    result.save(args.output, optimize=True)
    print(f"Saved {result.width}x{result.height} map to {args.output}")


if __name__ == "__main__":
    main()
