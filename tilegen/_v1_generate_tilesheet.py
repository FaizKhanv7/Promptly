"""Build a 32px Driftfall terrain atlas. Requires Pillow and NumPy.

Run: python generate_tilesheet.py --out-dir <directory>
The clean PNGs embed a tile_index JSON text chunk. N/E/S/W adjacency is
1/2/4/8 and NE/SE/SW/NW is 16/32/64/128. A diagonal counts only if both
adjacent cardinal neighbors exist. Composite wall and prop tiles over floor.
The animation PNG embeds animation_index JSON with frame spacing and anchors.
Advance river cells together. Tree and prop instances may start on any frame.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont, PngImagePlugin


SIZE = 32
SCALE = 4
COLS = 10
FRAME_COUNT = 8
FRAME_MS = 125
PALETTE = {
    "ink": "#201c30", "shadow": "#28233a", "deep": "#332d48",
    "slate": "#49405c", "cap_low": "#574a63", "stone": "#61536b",
    "cap_high": "#695b71", "rim": "#8e7584",
    "shine": "#c5a191", "chalk": "#ecd3ae",
    "floor_low": "#393449", "floor": "#41394d", "floor_high": "#4b4053",
    "soil_low": "#263e42", "soil": "#334d49", "soil_high": "#40594c",
    "moss": "#647951", "leaf": "#93a468",
    "water_low": "#24364e", "water": "#2f4760", "water_high": "#3c5a70",
    "current": "#528991", "teal": "#247173", "mint": "#65cdb4",
    "glow": "#b9e8ba", "plum": "#563c62", "purple": "#896289",
    "lilac": "#c093ad", "gold": "#e1a46c",
    "grass_dark": "#245645", "grass": "#347353", "grass_light": "#4e8a58",
    "grass_sun": "#76a461", "field_dark": "#525b39", "field": "#707b43",
    "field_light": "#87934d", "field_sun": "#a6ab62",
    "bank_dark": "#53584b", "bank": "#8a7962", "bank_light": "#b3a17c",
    "river_dark": "#284a68", "river": "#35688b", "river_lit": "#457e9f",
    "shoal": "#6094a3", "foam": "#a4c4b6",
    "mortar": "#495257", "paver_dark": "#6a7371", "paver": "#848e85",
    "paver_light": "#9da798", "paver_rim": "#abb3a0",
    "bark_dark": "#403039", "bark": "#66483f", "bark_light": "#946d4b",
    "oak_dark": "#20443f", "oak_low": "#285a46", "oak": "#3b7550",
    "oak_lit": "#568e56", "oak_high": "#86a65f", "oak_tip": "#b1bd78",
    "amber_dark": "#554839", "amber_low": "#78603b", "amber": "#a78342",
    "amber_lit": "#c2a252", "amber_high": "#dbbb65", "amber_tip": "#e8cf82",
    "pine_dark": "#213b3c", "pine_low": "#265149", "pine": "#326b57",
    "pine_lit": "#448568", "pine_high": "#6ba37a", "pine_tip": "#96ba85",
    "ember_dark": "#603c40", "ember": "#875447", "ember_lit": "#ac7151",
    "ember_sun": "#d0925d", "flame": "#f2a15c", "flame_core": "#ffe4a6",
    "rift_dark": "#292c49", "rift": "#373e62", "rift_lit": "#49577d",
    "rift_sun": "#6784a7", "ice_deep": "#39537e", "ice": "#578dae",
    "ice_lit": "#8ec3c6", "ice_tip": "#cce2ce",
    "shard_dark": "#413751", "shard": "#594867", "shard_lit": "#705b7e",
    "shard_sun": "#a887a4",
}
RGBA = {key: (*ImageColor.getrgb(value), 255) for key, value in PALETTE.items()}
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])
Y, X = np.indices((SIZE, SIZE))


class PixelTile:
    def __init__(self, image=None):
        self.image = image if image is not None else Image.new("RGBA", (SIZE, SIZE))
        self.draw = ImageDraw.Draw(self.image)

    def poly(self, color, *points):
        self.draw.polygon(points, fill=RGBA[color])

    def line(self, color, *points):
        self.draw.line(points, fill=RGBA[color])

    def rect(self, color, box):
        self.draw.rectangle(box, fill=RGBA[color])

    def dot(self, color, x, y):
        self.draw.point((x, y), fill=RGBA[color])


def periodic_surface(low, mid, high, material):
    """Sample broad periodic fields with ordered dithering near color breaks."""
    x = X * (2 * np.pi / SIZE)
    y = Y * (2 * np.pi / SIZE)
    if material == "water":
        field = np.sin(3 * y + 0.8 * np.cos(x - y)) + 0.42 * np.sin(2 * x + y)
    elif material == "moss":
        field = np.cos(x + y + 2) + 0.55 * np.sin(2 * x - y) + 0.36 * np.cos(4 * y - x)
    elif material == "cliff":
        field = np.sin(2 * y + 0.7 * np.cos(x)) + 0.45 * np.cos(3 * x + y)
    else:
        field = np.cos(x + 2 * y) + 0.47 * np.sin(3 * x - y) + 0.31 * np.sin(2 * x + 4 * y)
    field += (BAYER[Y % 4, X % 4] / 15 - 0.5) * 0.18
    pixels = np.full((SIZE, SIZE, 4), RGBA[mid], dtype=np.uint8)
    pixels[field < -0.95] = RGBA[low]
    pixels[field > 1.08] = RGBA[high]
    return Image.fromarray(pixels)


def floor(variant=0):
    tile = PixelTile(periodic_surface("floor_low", "floor", "floor_high", "basalt"))
    if variant == 1:
        tile.line("deep", (7, 18), (11, 16), (15, 17), (18, 15), (23, 15))
        tile.line("floor_high", (12, 17), (15, 18), (18, 16), (21, 16))
        tile.line("deep", (16, 17), (16, 20), (19, 22))
        tile.dot("stone", 23, 12)
    elif variant == 2:
        for x, y in ((8, 10), (20, 15), (12, 24)):
            tile.poly("deep", (x, y), (x + 4, y - 1), (x + 6, y + 1), (x + 3, y + 3), (x, y + 2))
            tile.line("stone", (x + 1, y), (x + 4, y - 1))
            tile.line("slate", (x + 1, y + 1), (x + 4, y + 1))
    return tile.image


def tuft(tile, x, y):
    tile.line("soil_low", (x - 2, y + 1), (x + 4, y + 1))
    tile.line("moss", (x - 2, y - 1), (x + 1, y), (x + 3, y - 3))
    tile.line("leaf", (x, y - 4), (x + 1, y - 2))
    tile.dot("moss", x + 1, y - 1)


def moss(variant=0):
    tile = PixelTile(periodic_surface("soil_low", "soil", "soil_high", "moss"))
    for x, y in ([(8, 10), (22, 21)] if variant == 0 else [(21, 9), (10, 23), (17, 17)]):
        tuft(tile, x, y)
    return tile.image


def water(variant=0):
    tile = PixelTile(periodic_surface("water_low", "water", "water_high", "water"))
    glints = ((5, 11), (16, 23)) if variant == 0 else ((14, 9), (7, 23))
    for x, y in glints:
        tile.line("water_low", (x, y + 1), (x + 3, y + 2), (x + 7, y + 2))
        tile.line("current", (x, y), (x + 3, y + 1), (x + 6, y + 1))
        tile.line("water_high", (x + 9, y + 1), (x + 12, y))
    return tile.image


NEIGHBORS = ((1, 0, -1), (2, 1, 0), (4, 0, 1), (8, -1, 0),
             (16, 1, -1), (32, 1, 1), (64, -1, 1), (128, -1, -1))
DIAGONALS = ((16, 3), (32, 6), (64, 12), (128, 9))


def normalize_mask(mask):
    for diagonal, sides in DIAGONALS:
        if mask & sides != sides:
            mask &= ~diagonal
    return mask


def wall(mask):
    """Render a cap and a south-facing cliff from the surrounding occupancy."""
    occupied = np.zeros((SIZE * 3, SIZE * 3), dtype=bool)
    occupied[SIZE:2 * SIZE, SIZE:2 * SIZE] = True
    for bit, dx, dy in NEIGHBORS:
        if mask & bit:
            x, y = (1 + dx) * SIZE, (1 + dy) * SIZE
            occupied[y:y + SIZE, x:x + SIZE] = True

    def sample(dx, dy):
        return occupied[SIZE + dy:2 * SIZE + dy, SIZE + dx:2 * SIZE + dx]

    def inset(radius, dy=0):
        result = np.ones((SIZE, SIZE), dtype=bool)
        for y in range(-radius, radius + 1):
            for x in range(-radius, radius + 1):
                if abs(x) + abs(y) <= radius:
                    result &= sample(x, y + dy)
        return result

    body = inset(2)
    top = inset(3) & inset(2, 7)
    north = ~sample(0, -4) | ~sample(-4, 0)
    left_rock = (X + (Y // 4) * 2) % 16
    strata = (Y + ((X + 4) % SIZE // 8 == 2) * 2) % 8
    pixels = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    pixels[body] = RGBA["ink"]
    face = body & inset(3) & ~top
    pixels[face] = RGBA["slate"]
    pixels[face & ((strata == 1) | (left_rock == 0))] = RGBA["deep"]
    pixels[face & (strata == 2) & (left_rock < 12)] = RGBA["stone"]
    cap_tile = PixelTile(periodic_surface("cap_low", "stone", "cap_high", "cliff"))
    cap_tile.line("slate", (4, 12), (11, 12), (14, 15), (21, 15), (25, 18))
    cap_tile.line("cap_high", (14, 16), (20, 16), (22, 17))
    cap_tile.line("cap_low", (10, 12), (12, 9), (16, 8))
    cap_tile.line("slate", (17, 26), (21, 24), (27, 24))
    cap = np.array(cap_tile.image)
    pixels[top] = cap[top]
    pixels[top & ~inset(4)] = RGBA["slate"]
    pixels[top & north] = RGBA["rim"]
    pixels[top & north & (((X + Y) % 16) < 5)] = RGBA["shine"]
    pixels[top & ~inset(2, 8)] = RGBA["rim"]
    pixels[top & ~inset(2, 9) & (left_rock < 7)] = RGBA["shine"]
    for x, y in ((7, 9), (19, 14), (11, 25), (27, 21)):
        if np.all(top[y:y + 2, x:x + 3]):
            pixels[y, x:x + 2] = RGBA["rim"]
            pixels[y + 1, x + 1:x + 3] = RGBA["slate"]
    return Image.fromarray(pixels)


def door(opened=False):
    tile = PixelTile()
    tile.poly("shadow", (1, 28), (5, 24), (26, 24), (31, 28), (28, 30), (4, 30))
    tile.poly("ink", (3, 26), (3, 10), (9, 4), (23, 4), (29, 10), (29, 27))
    tile.poly("slate", (5, 25), (5, 10), (10, 5), (22, 5), (27, 10), (27, 25))
    tile.line("shine", (5, 24), (5, 10), (10, 5), (20, 5))
    tile.poly("ink", (9, 24), (9, 12), (13, 8), (19, 8), (23, 12), (23, 24))
    if opened:
        tile.poly("floor_low", (10, 24), (13, 20), (19, 20), (22, 24))
        tile.line("teal", (10, 22), (10, 12), (13, 9), (19, 9))
        tile.dot("glow", 8, 15)
        tile.line("mint", (13, 22), (16, 20), (19, 22))
    else:
        tile.poly("plum", (10, 23), (10, 12), (13, 9), (19, 9), (22, 12), (22, 23))
        tile.line("purple", (11, 21), (11, 13), (14, 10), (18, 10))
        tile.line("deep", (16, 10), (16, 23))
        tile.line("gold", (14, 17), (15, 18), (16, 17))
        tile.dot("gold", 8, 15)
    tile.line("rim", (8, 25), (23, 25))
    tile.line("deep", (7, 27), (25, 27))
    return tile.image


def crystal():
    tile = PixelTile()
    tile.poly("shadow", (2, 26), (10, 22), (23, 22), (29, 26), (24, 29), (7, 29))
    for x, y, width, height in ((6, 25, 8, 12), (19, 25, 8, 14), (10, 27, 12, 23)):
        tip = x + width // 3
        center = x + width // 2
        tile.poly("plum", (x, y - 3), (tip, y - height), (x + width, y - height + 6),
                  (x + width, y - 5), (center, y))
        tile.poly("purple", (x, y - 3), (tip, y - height), (center, y - height + 7), (center, y))
        tile.line("lilac", (x + 1, y - 5), (tip, y - height + 1), (center, y - height + 7))
        tile.dot("chalk", tip, y - height + 1)
    return tile.image


def relay():
    tile = PixelTile()
    tile.poly("shadow", (2, 27), (7, 23), (25, 23), (29, 28), (20, 30), (5, 30))
    tile.poly("deep", (5, 25), (7, 22), (23, 22), (26, 26), (23, 28), (5, 28))
    tile.poly("slate", (8, 24), (8, 10), (13, 5), (23, 5), (25, 10), (25, 23), (21, 25))
    tile.poly("stone", (7, 10), (12, 5), (24, 5), (21, 13), (8, 13))
    tile.poly("ink", (9, 10), (13, 6), (21, 6), (18, 11), (9, 11))
    tile.line("mint", (11, 9), (13, 9), (14, 7), (16, 9), (18, 8))
    tile.line("shine", (7, 10), (12, 5), (22, 5))
    tile.rect("deep", (10, 16, 19, 21))
    tile.line("teal", (22, 13), (22, 21))
    tile.dot("gold", 12, 18)
    tile.dot("mint", 15, 18)
    tile.line("rim", (9, 24), (20, 24))
    return tile.image


def fissure(style="rift", frame=0):
    tile = PixelTile()
    warm = style == "ember"
    deep, main, bright, core = ("ember_dark", "ember_lit", "flame", "flame_core") if warm else (
        "plum", "teal", "mint", "glow")
    tile.poly("shadow", (3, 23), (9, 17), (13, 16), (17, 11), (26, 9),
              (24, 14), (27, 17), (20, 20), (15, 20), (12, 25), (6, 27))
    tile.line(deep, (5, 24), (11, 22), (15, 17), (20, 18), (24, 15))
    tile.line(main, (7, 24), (12, 22), (15, 17), (19, 16), (23, 16), (24, 12))
    tile.line(bright, (9, 23), (12, 22), (15, 17), (18, 17), (21, 15))
    tile.line(main, (15, 17), (14, 14), (17, 12))
    tile.dot(bright, 22, 10)
    hot_spots = ((14, 19), (15, 17), (17, 17), (19, 16),
                 (21, 15), (23, 16), (24, 14), (12, 22))
    x, y = hot_spots[frame % FRAME_COUNT]
    tile.dot(core, x, y)
    if warm:
        tile.dot(bright, x - 1, y - 2)
    return tile.image


MEADOW = {
    "green": ("grass_dark", "grass", "grass_light", "grass_sun"),
    "amber": ("field_dark", "field", "field_light", "field_sun"),
    "shard": ("shard_dark", "shard", "shard_lit", "shard_sun"),
    "ember": ("ember_dark", "ember", "ember_lit", "ember_sun"),
    "breach": ("rift_dark", "rift", "rift_lit", "rift_sun"),
}


def meadow(biome, variant=0, field=None):
    """Solid ground tile, optionally sampling a continuous field for the map."""
    dark, base, light, accent = MEADOW[biome]
    if field is None:
        tile = PixelTile(periodic_surface(dark, base, light, "moss"))
    else:
        pixels = np.full((SIZE, SIZE, 4), RGBA[base], dtype=np.uint8)
        field = field + (BAYER[Y % 4, X % 4] / 15 - 0.5) * 0.32
        pixels[field < -0.57] = RGBA[dark]
        pixels[field > 0.52] = RGBA[light]
        tile = PixelTile(Image.fromarray(pixels))
    clusters = ((), ((9, 11), (21, 24)), ((23, 9), (10, 19)),
                ((8, 24), (19, 12), (25, 21)))
    for x, y in clusters[variant]:
        tile.line(dark, (x - 2, y + 1), (x + 2, y + 1))
        tile.line(light, (x - 2, y - 1), (x, y), (x + 2, y - 2))
        tile.line(accent, (x - 1, y - 3), (x, y - 1))
        if variant == 3:
            tile.dot("chalk", x + 2, y - 3)
    return tile.image


def ground_mask(mask, material, frame=0):
    """Marching squares overlay, with bits NW, NE, SE, SW in that order."""
    nw, ne, se, sw = (1 if mask & bit else -1 for bit in (1, 2, 4, 8))
    u, v = (X + 0.5) / SIZE, (Y + 0.5) / SIZE
    edge = (nw * (1 - u) + ne * u) * (1 - v) + (sw * (1 - u) + se * u) * v
    warp = 1 if material == "river" else 0.55
    edge += warp * (0.12 * np.sin(2 * np.pi * (u + v)) +
                    0.05 * np.sin(2 * np.pi * (2 * u - v)))
    pixels = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    if material == "river":
        pixels[edge >= 0] = RGBA["bank_dark"]
        pixels[edge > 0.10] = RGBA["bank"]
        pixels[edge > 0.20] = RGBA["bank_light"]
        pixels[edge > 0.29] = RGBA["shoal"]
        pixels[edge > 0.48] = RGBA["river_lit"]
        water_body = edge > 0.65
        flow_y = (Y - frame * SIZE // FRAME_COUNT) % SIZE
        current = np.cos(2 * np.pi * (flow_y / 32 + 0.09 * np.sin(X * np.pi / 16)))
        depth = current + 0.5 * np.cos(2 * np.pi * (X + 2 * flow_y) / 32)
        pixels[water_body] = RGBA["river"]
        pixels[water_body & (depth < -1.16)] = RGBA["river_dark"]
        pixels[water_body & (depth > 1.24)] = RGBA["river_lit"]
        for x, y, length in ((5, 9, 10), (14, 24, 8), (25, 16, 4)):
            for offset in range(length):
                yy = (y + offset // 4 - offset // 6 + frame * SIZE // FRAME_COUNT) % SIZE
                if water_body[yy, x + offset]:
                    pixels[yy, x + offset] = RGBA["shoal" if offset < length - 2 else "river_lit"]
        foam = (edge > 0.30) & (edge < 0.36) & ((X + Y) % 16 < 7)
        pixels[foam] = RGBA["foam"]
    else:
        px = (X + (Y // 8 % 2) * 8) % 16
        py = Y % 8
        stone = (px > 0) & (py > 0) & ~((px == 1) & (py == 1))
        pixels[edge >= 0] = RGBA["bank_dark"]
        inside = edge > 0.13
        pixels[inside] = RGBA["mortar"]
        pixels[inside & stone] = RGBA["paver"]
        pixels[inside & stone & ((X // 8 + Y // 8 * 3) % 4 == 0)] = RGBA["paver_light"]
        pixels[inside & stone & (py == 1) & (px > 2)] = RGBA["paver_rim"]
        pixels[inside & stone & ((py == 7) | (px == 15))] = RGBA["paver_dark"]
    return Image.fromarray(pixels)


def bridge():
    tile = PixelTile()
    tile.rect("bark_dark", (0, 4, 31, 28))
    for x in range(0, SIZE, 8):
        tile.rect("bark", (x + 1, 6, x + 7, 26))
        tile.line("bark_light", (x + 1, 7), (x + 1, 25))
        tile.line("bark_dark", (x + 5, 13), (x + 5, 17), (x + 6, 19))
        tile.dot("gold", x + 3, 9)
        tile.dot("gold", x + 3, 24)
    for y in (4, 27):
        tile.line("bark_light", (0, y), (31, y))
        for x in (3, 20):
            tile.rect("bark_dark", (x, y - 2, x + 3, y + 2))
            tile.line("gold", (x, y - 2), (x + 2, y - 2))
    return tile.image


def wayfinder_lantern(frame=0):
    tile = PixelTile()
    tile.draw.ellipse((4, 23, 29, 30), fill=(28, 28, 32, 115))
    tile.poly("deep", (4, 26), (7, 23), (13, 23), (17, 26), (15, 29), (5, 29))
    tile.line("rim", (5, 26), (8, 24), (13, 24))
    tile.poly("bark_dark", (7, 24), (7, 6), (10, 3), (23, 3),
              (25, 5), (24, 7), (11, 7), (11, 24))
    tile.line("bark_light", (8, 23), (8, 7), (11, 4), (23, 4))
    tile.line("bark", (11, 16), (17, 7))
    tile.line("gold", (20, 7), (20, 9))
    tile.poly("ink", (15, 12), (19, 9), (22, 9), (26, 12),
              (25, 20), (23, 22), (18, 22), (16, 20))
    tile.poly("ember_dark", (17, 13), (24, 13), (23, 20), (18, 20))
    tip = (20, 19, 20, 21, 20, 19, 21, 20)[frame % FRAME_COUNT]
    tile.poly("flame", (18, 18), (tip, 14 + frame % 2), (23, 17), (22, 19), (19, 19))
    tile.dot("flame_core", 20, 18)
    tile.line("gold", (16, 12), (19, 10), (22, 10))
    tile.line("bark_light", (17, 20), (23, 20))
    tile.dot("gold", 8, 17)
    return tile.image


def reeds():
    tile = PixelTile()
    tile.draw.ellipse((5, 22, 28, 28), fill=(26, 52, 44, 100))
    for x, tip_x, tip_y in ((9, 6, 16), (12, 10, 11), (14, 14, 7), (17, 21, 8),
                            (19, 25, 13), (21, 27, 18)):
        tile.line("grass_dark", (x, 24), (x + 1, 18), (tip_x + 1, tip_y + 1))
        tile.line("grass_sun", (x, 22), (x, 18), (tip_x, tip_y))
        if tip_y < 12:
            tile.line("bank_light", (tip_x, tip_y), (tip_x, tip_y + 2))
    return tile.image


# Drawn from back to front. Each crown has its own branch structure and
# lobe layout, so broad trees, spires, and saplings have independent silhouettes.
TREE_SIZE = 64
TREE_ANCHOR = (31, 56)
TREES = {
    "Broadbank oak": ("oak", (30, 27), ((16, 33), (46, 31)), (
        (22, 23, 15, 14), (36, 19, 17, 16), (46, 30, 14, 14),
        (14, 33, 12, 10), (22, 34, 15, 12), (35, 33, 17, 14), (29, 21, 13, 12))),
    "Split crown oak": ("oak", (33, 23), ((14, 32), (44, 23)), (
        (16, 23, 13, 11), (23, 28, 12, 10), (45, 19, 13, 12),
        (39, 12, 10, 9), (42, 25, 12, 9), (15, 32, 11, 9))),
    "Needle spire": ("pine", (31, 15), ((20, 39), (40, 35)), (
        (31, 37, 15, 8), (30, 30, 12, 9), (33, 22, 10, 9),
        (29, 15, 8, 9), (31, 11, 5, 8))),
    "River sapling": ("pine", (28, 35), ((22, 41), (37, 39)), (
        (29, 31, 8, 9), (35, 37, 9, 8), (23, 40, 7, 6), (29, 36, 8, 7))),
    "Amber fan": ("amber", (28, 29), ((13, 35), (48, 31)), (
        (15, 29, 12, 10), (24, 21, 12, 10), (37, 20, 13, 11),
        (48, 26, 12, 11), (17, 36, 13, 9), (32, 32, 15, 12), (44, 34, 12, 10))),
    "Tall lanternwood": ("amber", (30, 18), ((20, 33), (43, 32)), (
        (30, 12, 9, 10), (23, 23, 10, 11), (38, 21, 10, 10),
        (40, 32, 10, 10), (26, 34, 11, 9), (31, 24, 10, 13))),
}


def crown_lobe(pixels, palette, lobe, phase, spire):
    x, y, width, height = lobe
    yy, xx = np.indices(pixels.shape[:2])
    u, v = (xx - x) / width, (yy - y) / height
    angle = np.arctan2(v, u)
    if spire:
        # Taper needle tiers toward their tips, with scalloped lower skirts.
        distance = np.sqrt((u / np.clip(0.72 + v * 0.56, 0.30, 1.3)) ** 2 + (v * 0.89) ** 2)
    else:
        distance = np.sqrt(u**2 + v**2)
    edge = distance + 0.09 * np.sin(5 * angle + phase) + 0.055 * np.cos(9 * angle - phase)
    light = 0.65 * (-u - v) - 0.15 * distance
    light += 0.22 * np.cos(5 * u - 3 * v + phase) + 0.14 * np.cos(4 * v + 2 * u)
    light += 0.055 * (BAYER[yy % 4, xx % 4] / 15 - 0.5)
    tone = np.digitize(light, (-0.68, -0.30, 0.13, 0.47, 0.88))
    tone[(edge > 0.93) & (light < 0.23)] = 0
    tone[(edge > 0.96) & (light > 0.55)] = 4
    rgba = np.array([RGBA[palette + "_" + key] if key else RGBA[palette]
                     for key in ("dark", "low", "", "lit", "high", "tip")], dtype=np.uint8)
    pixels[edge <= 1] = rgba[tone[edge <= 1]]


def tree(name):
    palette, top, forks, lobes = TREES[name]
    tile = PixelTile(Image.new("RGBA", (TREE_SIZE, TREE_SIZE)))
    root_x, root_y = TREE_ANCHOR
    slender = name in ("River sapling", "Needle spire", "Tall lanternwood")
    half_width = 2 if slender else 4
    shade_width = max(lobe[2] for lobe in lobes)
    tile.draw.ellipse((root_x - shade_width, root_y - 5,
                       root_x + shade_width + 8, root_y + 5), fill=(24, 34, 39, 100))
    tile.poly("bark_dark", (root_x - half_width - 4, root_y), (root_x - half_width, root_y - 6),
              (top[0] - 2, top[1]), (top[0] + 2, top[1]), (root_x + half_width, root_y - 4),
              (root_x + half_width + 5, root_y + 1), (root_x + 1, root_y))
    for tip in forks:
        bend = (root_x + (tip[0] - root_x) // 2, tip[1] + 9)
        tile.draw.line(((root_x, root_y - 5), bend, tip), fill=RGBA["bark_dark"], width=4)
        tile.line("bark", (root_x - 1, root_y - 6), (bend[0] - 1, bend[1]), tip)
    tile.line("bark_light", (root_x - half_width, root_y - 2), (root_x - 1, root_y - 7), top)
    tile.line("bark", (root_x + 1, root_y - 3), (root_x + 1, root_y - 11))
    pixels = np.array(tile.image)
    for number, lobe in enumerate(lobes):
        crown_lobe(pixels, palette, lobe, number * 1.78 + top[0], name == "Needle spire")
    return Image.fromarray(pixels)


def breeze(sprite, frame, root_y, strength):
    """Bend upper rows with integer offsets while the base stays planted."""
    source = np.array(sprite)
    result = np.zeros_like(source)
    sway = np.sin(frame * 2 * np.pi / FRAME_COUNT)
    for y, row in enumerate(source):
        height = max(0, (root_y - 8 - y) / (root_y - 8))
        shift = round(strength * sway * height**1.65)
        if shift > 0:
            result[y, shift:] = row[:-shift]
        elif shift < 0:
            result[y, :shift] = row[-shift:]
        else:
            result[y] = row
    return Image.fromarray(result)


def atlas_entries():
    entries = [
        ("Basalt", floor()), ("Fractured basalt", floor(1)), ("Basalt chips", floor(2)),
        ("Moss", moss()), ("Moss tufts", moss(1)), ("Rift water", water()),
        ("Rift ripples", water(1)), ("Closed gate", door()), ("Open gate", door(True)),
        ("Crystal cluster", crystal()), ("Field relay", relay()), ("Rift fissure", fissure()),
    ]
    entries.extend((f"Cliff {mask:02X}", wall(mask)) for mask in range(256)
                   if normalize_mask(mask) == mask)
    for biome in ("green", "amber"):
        entries.extend((f"{biome.title()} grass {variant + 1}", meadow(biome, variant)) for variant in range(4))
    entries.extend((f"River {mask:X}", ground_mask(mask, "river")) for mask in range(1, 16))
    entries.extend((f"Pavers {mask:X}", ground_mask(mask, "path")) for mask in range(1, 16))
    entries.extend((("Timber bridge", bridge()), ("Wayfinder lantern", wayfinder_lantern()), ("Bank reeds", reeds())))
    return entries


def coordinate(index):
    return f"{chr(ord('A') + index % COLS)}{index // COLS + 1}"


def enlarged(image):
    return scaled(image, SCALE)


def scaled(image, factor):
    return image.resize((image.width * factor, image.height * factor), Image.Resampling.NEAREST)


def world_prop(width=96, height=64):
    return PixelTile(Image.new("RGBA", (width, height)))


def facility(kind):
    tile = world_prop()
    tile.draw.ellipse((3, 45, 90, 62), fill=(25, 26, 35, 105))
    if kind == "Warden dome":
        tile.poly("ink", (10, 50), (10, 39), (16, 23), (31, 10), (45, 6),
                  (60, 9), (76, 20), (83, 38), (83, 54), (73, 58), (22, 58))
        tile.poly("rift_lit", (13, 41), (18, 24), (32, 12), (45, 8), (61, 12),
                  (74, 22), (81, 41), (72, 49), (19, 49))
        tile.poly("ice_deep", (36, 11), (45, 8), (61, 12), (74, 22), (81, 41),
                  (61, 44), (58, 26), (53, 16))
        tile.line("ice_lit", (14, 38), (19, 24), (32, 13), (45, 9), (57, 12))
        tile.line("rift_dark", (17, 33), (33, 29), (55, 28), (75, 33))
        tile.line("rift_dark", (29, 42), (31, 22), (40, 10))
        tile.line("rift_dark", (67, 43), (64, 22), (53, 10))
        tile.poly("ink", (36, 55), (36, 42), (42, 34), (53, 34), (60, 43), (60, 55))
        tile.line("mint", (38, 51), (38, 43), (43, 36), (52, 36))
        tile.rect("gold", (46, 26, 49, 29))
        return tile.image

    if kind == "Trader kiosk":
        tile.rect("ink", (15, 22, 77, 57))
        tile.rect("bark", (18, 32, 75, 54))
        tile.rect("deep", (23, 32, 70, 44))
        for x, color in ((28, "mint"), (42, "lilac"), (58, "gold")):
            tile.poly(color, (x, 42), (x + 3, 36), (x + 6, 42))
        tile.line("bark_light", (18, 46), (74, 46))
        tile.poly("ink", (9, 32), (19, 14), (72, 14), (83, 31), (79, 35), (12, 35))
        for x, color in ((14, "ember"), (26, "chalk"), (38, "ember"),
                         (50, "chalk"), (62, "ember")):
            tile.poly(color, (x, 30), (x + 5, 16), (x + 15, 16), (x + 9, 32), (x, 32))
        tile.line("gold", (19, 15), (71, 15))
        return tile.image

    glass = kind == "Lumen greenhouse"
    server = kind == "Data annex"
    tile.poly("ink", (9, 50), (9, 25), (22, 12), (75, 12), (87, 25),
              (87, 51), (80, 57), (14, 57))
    tile.poly("teal" if glass else "stone", (12, 28), (24, 15), (73, 15), (84, 28),
              (82, 32), (13, 32))
    tile.poly("slate", (12, 32), (83, 32), (83, 50), (77, 55), (12, 55))
    tile.line("glow" if glass else "shine", (12, 28), (24, 15), (72, 15))
    tile.line("deep", (13, 52), (78, 52))
    if glass:
        for x in (23, 36, 49, 62, 75):
            tile.line("mint", (x - 6, 28), (x, 17))
            tile.rect("soil_low", (x - 8, 34, x + 3, 48))
            tile.poly("moss", (x - 7, 48), (x - 4, 39), (x - 2, 43), (x + 1, 38), (x + 2, 48))
            tile.line("ice", (x - 8, 34), (x + 3, 34))
    elif server:
        for x in (18, 34, 50, 66):
            tile.rect("deep", (x, 33, x + 12, 49))
            tile.line("rim", (x + 1, 35), (x + 10, 35))
            for y in (39, 43, 47):
                tile.line("slate", (x + 2, y), (x + 8, y))
                tile.dot("mint", x + 10, y)
    else:
        tile.poly("ink", (37, 55), (37, 36), (41, 32), (55, 32), (59, 36), (59, 55))
        tile.line("gold", (39, 51), (39, 37), (43, 34), (53, 34))
        for x in (18, 65):
            tile.rect("deep", (x, 35, x + 12, 44))
            tile.line("mint", (x + 2, 37), (x + 10, 37))
        tile.poly("deep", (32, 27), (38, 20), (54, 20), (59, 27))
        tile.line("glow", (39, 24), (52, 24))
    return tile.image


def solar_rack():
    tile = world_prop()
    tile.draw.ellipse((8, 48, 82, 60), fill=(24, 30, 28, 105))
    for x in (20, 65):
        tile.rect("deep", (x, 31, x + 5, 53))
        tile.line("rim", (x, 34), (x, 51))
    tile.poly("ink", (8, 41), (24, 17), (84, 17), (71, 42), (66, 46), (8, 46))
    tile.poly("ice_deep", (11, 41), (25, 19), (81, 19), (69, 41))
    for x in (33, 45, 57, 69):
        tile.line("rift_dark", (x, 20), (x - 13, 40))
    tile.line("ice", (18, 30), (73, 30))
    tile.line("ice_lit", (11, 40), (25, 19), (80, 19))
    tile.line("slate", (10, 43), (69, 43))
    return tile.image


def rock_spires(kind):
    tile = world_prop(64, 64)
    tile.draw.ellipse((4, 47, 59, 60), fill=(24, 26, 37, 108))
    ramps = {
        "Shardwood geode": ("plum", "purple", "lilac", "chalk"),
        "Ember outcrop": ("ember_dark", "ember", "ember_lit", "flame"),
        "Breach needles": ("rift_dark", "ice_deep", "ice", "ice_lit"),
    }
    dark, mid, lit, tip = ramps[kind]
    shapes = {
        "Shardwood geode": ((19, 11, 16, 22), (40, 20, 13, 17), (31, 4, 14, 42)),
        "Ember outcrop": ((20, 27, 16, 12), (42, 32, 14, 13), (33, 20, 17, 17)),
        "Breach needles": ((17, 9, 9, 46), (47, 13, 9, 39), (32, 3, 8, 51)),
    }
    for x, y, width, height in shapes[kind]:
        base = min(57, y + height + 11)
        tile.poly(dark, (x - width, base - 5), (x, y), (x + width, base - 7), (x + 3, base))
        tile.poly(mid, (x - width + 1, base - 6), (x, y + 1), (x - 1, base - 4))
        tile.poly(lit, (x - width // 2, base - 10), (x, y + 2), (x - 1, base - 15))
        tile.line(tip, (x, y + 2), (x - 2, min(base - 7, y + 11)))
    return tile.image


def cache():
    tile = PixelTile()
    tile.draw.ellipse((4, 22, 28, 29), fill=(28, 28, 37, 115))
    tile.poly("ink", (5, 12), (9, 8), (23, 8), (27, 13), (27, 25), (5, 25))
    tile.poly("bark", (6, 14), (10, 9), (23, 9), (26, 14), (26, 23), (6, 23))
    tile.line("bark_light", (7, 13), (10, 9), (22, 9))
    tile.line("deep", (6, 16), (26, 16))
    tile.rect("gold", (14, 14, 18, 19))
    tile.dot("chalk", 15, 15)
    return tile.image


def waypad():
    tile = PixelTile()
    for box, color in (((2, 11, 30, 28), "ink"), ((3, 9, 29, 26), "stone"),
                       ((6, 11, 26, 23), "deep"), ((9, 13, 23, 21), "teal"),
                       ((12, 15, 20, 19), "mint")):
        tile.draw.ellipse(box, fill=RGBA[color])
    tile.line("shine", (5, 14), (9, 11), (14, 10))
    tile.line("glow", (13, 16), (17, 15), (19, 16))
    return tile.image


def small_scenery(kind):
    tile = PixelTile()
    tile.draw.ellipse((3, 22, 30, 30), fill=(26, 33, 33, 105))
    if kind == "Trail noticeboard":
        for x in (7, 23):
            tile.rect("bark_dark", (x, 13, x + 2, 27))
            tile.line("bark_light", (x, 18), (x, 25))
        tile.poly("ink", (3, 9), (7, 5), (25, 5), (29, 9), (29, 21), (3, 21))
        tile.rect("bark", (5, 8, 27, 19))
        tile.line("gold", (5, 8), (26, 8))
        for y, length in ((11, 15), (14, 10), (17, 7)):
            tile.line("chalk", (8, y), (8 + length, y))
    elif kind == "Waystation planter":
        tile.poly("ember_dark", (7, 17), (24, 17), (22, 26), (9, 26))
        tile.line("ember_lit", (8, 20), (10, 25), (20, 25))
        tile.draw.ellipse((6, 13, 25, 20), fill=RGBA["bark_dark"])
        for x, y, color in ((10, 13, "moss"), (16, 10, "grass_light"), (21, 14, "moss")):
            tile.draw.ellipse((x - 4, y - 4, x + 4, y + 4), fill=RGBA[color])
            tile.dot("chalk", x - 1, y - 2)
        tile.line("gold", (7, 19), (24, 19))
    elif kind == "Broken masonry":
        tile.poly("ink", (4, 24), (9, 13), (13, 12), (14, 8), (24, 8), (25, 15), (28, 17), (28, 24))
        tile.poly("stone", (6, 22), (10, 15), (15, 14), (15, 10), (22, 10), (23, 17), (26, 18), (26, 22))
        tile.line("rim", (8, 18), (11, 15), (15, 15))
        tile.line("deep", (17, 11), (18, 17), (14, 20), (15, 22))
    else:
        tile.rect("deep", (7, 8, 24, 26))
        tile.line("rim", (7, 25), (7, 8), (23, 8))
        tile.rect("ink", (10, 11, 21, 19))
        light = {"Power panel": "mint", "Security panel": "gold", "Blackout panel": "lilac"}[kind]
        tile.line(light, (12, 16), (15, 13), (16, 17), (19, 14))
        tile.line("stone", (10, 22), (21, 22))
    return tile.image


def sheet_preview(entries, trees):
    cell = SIZE * SCALE
    pitch_x, pitch_y = cell + 12, cell + 28
    rows = (len(entries) + COLS - 1) // COLS
    preview = Image.new("RGBA", (COLS * pitch_x + 28, rows * pitch_y + 76), RGBA["ink"])
    draw = ImageDraw.Draw(preview)
    title = ImageFont.load_default(size=26)
    label = ImageFont.load_default(size=13)
    draw.text((20, 13), "DRIFTFALL  /  SHATTERED REACH", font=title, fill=RGBA["chalk"])
    draw.text((22, 47), "32 PX TERRAIN ATLAS    /    4X VIEW    /    CLIFF NAMES SHOW HEX ADJACENCY MASKS",
              font=label, fill=RGBA["lilac"])
    chip_x = preview.width - 11 * len(RGBA) - 22
    for color in RGBA.values():
        draw.rectangle((chip_x, 41, chip_x + 7, 48), fill=color)
        chip_x += 11
    for index, (name, tile) in enumerate(entries):
        x = 20 + (index % COLS) * pitch_x
        y = 69 + (index // COLS) * pitch_y
        for row in range(8):
            for col in range(8):
                px, py = x + col * 16, y + row * 16
                color = "#302b40" if (col + row) % 2 else "#383146"
                draw.rectangle((px, py, px + 15, py + 15), fill=color)
        preview.alpha_composite(enlarged(tile), (x, y))
        draw.text((x, y + cell + 5), f"{coordinate(index)}  {name}", font=label, fill=RGBA["chalk"])
    # Put the canopy silhouettes first so the main change is easy to compare.
    tree_panel = Image.new("RGBA", (preview.width, 2 * cell + 94), RGBA["ink"])
    tree_draw = ImageDraw.Draw(tree_panel)
    tree_draw.text((20, 13), "DRIFTFALL  /  RIVERSIDE CANOPIES", font=title, fill=RGBA["chalk"])
    tree_draw.text((22, 49), "64 PX SPRITE CELLS    /    ROOT ANCHORS MATCH ACROSS ALL SIX TREES",
                   font=label, fill=RGBA["lilac"])
    # The transparent margins in the large cells may overlap in this preview.
    pitch = (preview.width - 40) // len(trees)
    for i, (name, sprite) in enumerate(trees.items()):
        center = 20 + i * pitch + pitch // 2
        tree_draw.line((center - pitch // 2 + 8, 288, center + pitch // 2 - 8, 288),
                       fill=RGBA["slate"])
        tree_panel.alpha_composite(enlarged(sprite), (center - TREE_ANCHOR[0] * SCALE, 64))
        slot = rows * COLS + i // (COLS // 2) * COLS * 2 + (i % (COLS // 2)) * 2
        tree_draw.text((center, 324), f"{coordinate(slot)}  {name}", font=label,
                       fill=RGBA["chalk"], anchor="mt")
    combined = Image.new("RGBA", (preview.width, tree_panel.height + preview.height), RGBA["ink"])
    combined.alpha_composite(tree_panel)
    combined.alpha_composite(preview, (0, tree_panel.height))
    return combined


def mockup(entries, animations, frame=0):
    tiles = dict(entries)
    cols, rows = 19, 12
    world = Image.new("RGBA", (cols * SIZE, rows * SIZE))
    river_center = (8.0, 8.2, 8.8, 9.1, 9.8, 10.0, 10.0,
                    10.2, 10.8, 11.3, 12.1, 12.7, 13.1)

    def river_vertex(x, y):
        return abs(x - river_center[y]) < 1.4 or (y >= 9 and x >= 23 - y)

    def path_vertex(x, y):
        return y == 6 or (x == 4 and y < 6) or (x == 15 and 2 < y < 6)

    def sample_mask(x, y, predicate):
        return sum(bit for bit, dx, dy in ((1, 0, 0), (2, 1, 0), (4, 1, 1), (8, 0, 1))
                   if predicate(x + dx, y + dy))

    for y in range(rows):
        for x in range(cols):
            pos = (x * SIZE, y * SIZE)
            px, py = X + pos[0], Y + pos[1]
            field = 0.66 * np.sin(px / 17 + np.cos(py / 28))
            field += 0.58 * np.cos(py / 18 - np.sin(px / 24)) + 0.18 * np.sin((px - py) / 8)
            variant = (x * 29 + y * 17 + x * y * 5) % 7
            biome = "green" if x + 0.5 < (river_center[y] + river_center[y + 1]) / 2 else "amber"
            world.alpha_composite(meadow(biome, min(variant, 3) if variant < 4 else 0, field), pos)
            river = sample_mask(x, y, river_vertex)
            path = sample_mask(x, y, path_vertex)
            if path:
                world.alpha_composite(tiles[f"Pavers {path:X}"], pos)
            if river:
                world.alpha_composite(animations[f"River {river:X}"][frame], pos)

    for x in (273, 305, 337):
        world.alpha_composite(tiles["Timber bridge"], (x, 6 * SIZE - 16))

    props = (
        ("Wayfinder lantern", 156, 174), ("Wayfinder lantern", 269, 175),
        ("Wayfinder lantern", 403, 175), ("Wayfinder lantern", 537, 175),
        ("Wayfinder lantern", 146, 224), ("Wayfinder lantern", 427, 224),
        ("Crystal cluster", 224, 66), ("Crystal cluster", 265, 281),
        ("Crystal cluster", 553, 236), ("Field relay", 203, 153),
        ("Open gate", 484, 127), ("Field relay", 516, 242),
        ("Bank reeds", 210, 29), ("Bank reeds", 241, 80), ("Bank reeds", 261, 140),
        ("Bank reeds", 318, 313), ("Bank reeds", 447, 282), ("Bank reeds", 506, 278),
        ("Bank reeds", 577, 279), ("Bank reeds", 374, 213), ("Bank reeds", 389, 237),
    )
    planted = (
        ("Broadbank oak", 49, 79), ("Needle spire", 82, 72),
        ("River sapling", 95, 110), ("Split crown oak", 187, 98),
        ("Broadbank oak", 39, 155), ("River sapling", 232, 123),
        ("Needle spire", 214, 47), ("Amber fan", 408, 68),
        ("Tall lanternwood", 445, 104), ("Amber fan", 542, 85),
        ("Tall lanternwood", 571, 69), ("Amber fan", 584, 150),
        ("Split crown oak", 71, 277), ("Needle spire", 40, 306),
        ("Broadbank oak", 112, 333), ("River sapling", 170, 293),
        ("Split crown oak", 226, 338), ("River sapling", 263, 354),
        ("Amber fan", 423, 288), ("Tall lanternwood", 457, 258),
    )
    for name, x, y in sorted(props + planted, key=lambda placement: placement[2]):
        if name in animations:
            frames = animations[name]
            sprite = frames[(frame + (x // 19 + y // 23) % FRAME_COUNT) % FRAME_COUNT]
            anchor = TREE_ANCHOR if name in TREES else (16, 27)
        else:
            sprite, anchor = tiles[name], (16, 27)
        world.alpha_composite(sprite, (x - anchor[0], y - anchor[1]))
    return world


def animation_entries(trees):
    animations = {
        f"River {mask:X}": [ground_mask(mask, "river", frame) for frame in range(FRAME_COUNT)]
        for mask in range(1, 16)
    }
    for name, sprite in trees.items():
        # Broad crowns keep a little more still than narrow trees.
        strength = 4 if name in ("Needle spire", "Tall lanternwood") else 2
        animations[name] = [breeze(sprite, frame, TREE_ANCHOR[1], strength)
                            for frame in range(FRAME_COUNT)]
    animations["Bank reeds"] = [breeze(reeds(), frame, 24, 3) for frame in range(FRAME_COUNT)]
    animations["Wayfinder lantern"] = [wayfinder_lantern(frame) for frame in range(FRAME_COUNT)]
    animations["Rift fissure"] = [fissure("rift", frame) for frame in range(FRAME_COUNT)]
    animations["Ember vent"] = [fissure("ember", frame) for frame in range(FRAME_COUNT)]
    return animations


def save_animation_atlas(out_dir, animations):
    atlas = Image.new("RGBA", (FRAME_COUNT * TREE_SIZE, len(animations) * TREE_SIZE))
    index = {}
    for row, (name, frames) in enumerate(animations.items()):
        width, height = frames[0].size
        y = row * TREE_SIZE
        for frame, sprite in enumerate(frames):
            atlas.alpha_composite(sprite, (frame * TREE_SIZE, y))
        index[name] = {"x": 0, "y": y, "width": width, "height": height, "stride_x": TREE_SIZE,
                       "anchor": TREE_ANCHOR if name in TREES else (16, 27) if not name.startswith("River ") else (0, 0)}
    metadata = {"frame_count": FRAME_COUNT, "frame_ms": FRAME_MS, "loop": True, "animations": index}
    save_indexed_png(atlas, out_dir / "animation_atlas.png", "animation_index", metadata)


def district_entries():
    entries = {}
    facilities = ("Waystation lab", "Trader kiosk", "Data annex", "Lumen greenhouse", "Warden dome")
    for kind in facilities:
        entries[kind] = facility(kind), (48, 53)
    entries["Solar rack"] = solar_rack(), (44, 52)
    for kind in ("Shardwood geode", "Ember outcrop", "Breach needles"):
        entries[kind] = rock_spires(kind), (32, 54)
    for kind in ("Trail noticeboard", "Waystation planter", "Broken masonry",
                 "Power panel", "Security panel", "Blackout panel"):
        entries[kind] = small_scenery(kind), (16, 26)
    entries["Data cache"] = cache(), (16, 24)
    entries["Waypad"] = waypad(), (16, 22)
    entries["Ember vent"] = fissure("ember"), (16, 27)
    return entries


def save_district_atlas(out_dir, entries):
    # Large assets occupy 96x64 cells. Pack small assets separately on 32px cells.
    large = [(name, value) for name, value in entries.items() if value[0].width > SIZE]
    small = [(name, *value) for name, value in entries.items() if value[0].width == SIZE]
    small += [(f"{biome.title()} ground {variant + 1}", meadow(biome, variant), (0, 0))
              for biome in ("shard", "ember", "breach") for variant in range(4)]
    width = SIZE * 9
    large_rows = (len(large) + 2) // 3
    small_rows = (len(small) + 8) // 9
    atlas = Image.new("RGBA", (width, large_rows * 64 + small_rows * SIZE))
    index = {}
    for i, (name, (sprite, anchor)) in enumerate(large):
        x, y = (i % 3) * 96, (i // 3) * 64
        atlas.alpha_composite(sprite, (x, y))
        index[name] = dict(x=x, y=y, width=sprite.width, height=sprite.height, anchor=anchor)
    for i, (name, sprite, anchor) in enumerate(small):
        x, y = (i % 9) * SIZE, large_rows * 64 + (i // 9) * SIZE
        atlas.alpha_composite(sprite, (x, y))
        index[name] = dict(x=x, y=y, width=SIZE, height=SIZE, anchor=anchor)
    save_indexed_png(atlas, out_dir / "district_atlas.png", "tile_index", {"tiles": index})
    return index


DISTRICT_SCENES = {
    "Waystation Deck": ("green", (
        ("Waystation lab", 87, 98), ("Trader kiosk", 219, 90), ("Wayfinder lantern", 48, 120),
        ("Wayfinder lantern", 250, 116), ("Waystation planter", 130, 101),
        ("Waypad", 96, 169), ("Trail noticeboard", 201, 163), ("Power panel", 232, 174),
        ("Broadbank oak", 27, 185), ("River sapling", 267, 185))),
    "Shardwood": ("shard", (
        ("Split crown oak", 32, 113), ("Needle spire", 62, 70), ("Needle spire", 243, 76),
        ("Shardwood geode", 95, 96), ("Shardwood geode", 201, 172),
        ("Crystal cluster", 62, 154), ("Crystal cluster", 247, 158),
        ("Data annex", 188, 94), ("Data cache", 101, 167), ("Waypad", 144, 95))),
    "Lumen Flats": ("amber", (
        ("Lumen greenhouse", 172, 98), ("Solar rack", 67, 91),
        ("Amber fan", 246, 106), ("Tall lanternwood", 261, 74), ("Amber fan", 23, 184),
        ("Tall lanternwood", 214, 174), ("Waypad", 139, 155),
        ("Wayfinder lantern", 110, 113), ("Bank reeds", 255, 173))),
    "Ember Reach": ("ember", (
        ("Closed gate", 140, 105), ("Security panel", 171, 102), ("Ember outcrop", 52, 98),
        ("Ember outcrop", 235, 86), ("Ember outcrop", 236, 181),
        ("Broken masonry", 103, 84), ("Broken masonry", 196, 162),
        ("Data cache", 137, 167), ("Ember vent", 65, 165), ("Ember vent", 97, 182))),
    "The Breach": ("breach", (
        ("Warden dome", 145, 106), ("Breach needles", 47, 109),
        ("Breach needles", 241, 107), ("Breach needles", 264, 179),
        ("Breach needles", 23, 185), ("Blackout panel", 193, 119),
        ("Rift fissure", 71, 166), ("Rift fissure", 213, 177),
        ("Waypad", 144, 166), ("Broken masonry", 102, 179))),
}


def district_view(name, entries, animations, frame):
    biome, props = DISTRICT_SCENES[name]
    world = Image.new("RGBA", (SIZE * 9, SIZE * 6))
    rocky = biome in ("ember", "breach")
    phase = {"green": 0, "shard": 2, "amber": 4, "ember": 5, "breach": 7}[biome]
    for y in range(6):
        for x in range(9):
            pos = x * SIZE, y * SIZE
            px, py = X + pos[0], Y + pos[1]
            field = np.sin((px + 14 * np.cos(py / 18 + phase)) / 24 + phase)
            field += 0.58 * np.cos(py / 16 + px / 29 - phase)
            variant = (x * 3 + y * 13 + x * y + phase) % 4
            world.alpha_composite(meadow(biome, variant, field), pos)
            mask = (3 if y == 4 else 12 if y == 3 else 0)
            if not rocky and mask:
                world.alpha_composite(entries[f"Pavers {mask:X}"][0], pos)
            if rocky and y in (1, 2) and x in (0, 1, 7, 8):
                walls = {0: 2, 1: 8, 7: 2, 8: 8}
                wall_mask = walls[x] | (4 if y == 1 else 1)
                wall_mask |= {2: 32, 8: 64}[walls[x]] if y == 1 else {2: 16, 8: 128}[walls[x]]
                world.alpha_composite(entries[f"Cliff {wall_mask:02X}"][0], pos)
    for asset, x, y in sorted(props, key=lambda value: value[2]):
        sprite, anchor = entries[asset]
        if asset in animations:
            offset = (x // 17 + y // 29) % FRAME_COUNT
            sprite = animations[asset][(frame + offset) % FRAME_COUNT]
        world.alpha_composite(sprite, (x - anchor[0], y - anchor[1]))
    return scaled(world, 2)


def district_preview(entries, extra, trees, animations, frame=0):
    lookup = {name: (sprite, (16, 27)) for name, sprite in entries}
    lookup.update(extra)
    lookup.update({name: (sprite, TREE_ANCHOR) for name, sprite in trees.items()})
    panel = Image.new("RGBA", (1200, 1366), RGBA["ink"])
    draw = ImageDraw.Draw(panel)
    heading = ImageFont.load_default(size=26)
    label = ImageFont.load_default(size=18)
    draw.text((16, 14), "DRIFTFALL  /  FIVE DISTRICTS OF THE SHATTERED REACH", font=heading,
              fill=RGBA["chalk"])
    for i, name in enumerate(DISTRICT_SCENES):
        x, y = 16 + i % 2 * 592, 74 + i // 2 * 430
        draw.text((x, y - 24), name, fill=RGBA["chalk"], font=label)
        panel.alpha_composite(district_view(name, lookup, animations, frame), (x, y))
    x, y = 608, 946
    draw.text((x, y - 36), "EXPLORATION PROPS", fill=RGBA["chalk"], font=label)
    details = ("Wayfinder lantern", "Trail noticeboard", "Waystation planter", "Data cache",
               "Field relay", "Open gate", "Power panel", "Security panel", "Blackout panel",
               "Waypad", "Bank reeds", "Broken masonry")
    for i, name in enumerate(details):
        px, py = x + (i % 4) * 144, y + (i // 4) * 108
        panel.alpha_composite(scaled(lookup[name][0], 2), (px + 35, py))
        draw.text((px + 67, py + 68), name, fill=RGBA["lilac"],
                  font=ImageFont.load_default(size=12), anchor="mt")
    return panel


def save_indexed_png(image, path, key, data):
    metadata = PngImagePlugin.PngInfo()
    metadata.add_text(key, json.dumps(data))
    image.save(path, pnginfo=metadata)


def save_preview_loop(frames, path):
    # Use a common palette so unchanged terrain never flickers between frames.
    palette = frames[0].convert("RGB").quantize(colors=256)
    gif_frames = [frame.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE)
                  for frame in frames]
    # GIF stores delays in hundredths of a second. Alternate 120/130 ms.
    boundaries = [(i * FRAME_MS // 10) * 10 for i in range(len(frames) + 1)]
    delays = [end - start for start, end in zip(boundaries, boundaries[1:])]
    gif_frames[0].save(path, save_all=True, append_images=gif_frames[1:],
                       duration=delays, loop=0, disposal=1)


def export(out_dir):
    out_dir.mkdir(parents=True, exist_ok=True)
    entries = atlas_entries()
    trees = {name: tree(name) for name in TREES}
    rows = (len(entries) + COLS - 1) // COLS
    trees_per_row = COLS // 2
    tree_rows = (len(trees) + trees_per_row - 1) // trees_per_row
    sheet = Image.new("RGBA", (COLS * SIZE, rows * SIZE + tree_rows * TREE_SIZE))
    index = {}
    for number, (name, tile) in enumerate(entries):
        x, y = number % COLS * SIZE, number // COLS * SIZE
        sheet.alpha_composite(tile, (x, y))
        index[coordinate(number)] = {"tile": name, "x": x, "y": y}
    for number, (name, sprite) in enumerate(trees.items()):
        tree_row, column = divmod(number, trees_per_row)
        x, y = column * TREE_SIZE, rows * SIZE + tree_row * TREE_SIZE
        sheet.alpha_composite(sprite, (x, y))
        slot = coordinate(y // SIZE * COLS + x // SIZE)
        index[slot] = {"tile": name, "x": x, "y": y, "width": TREE_SIZE,
                       "height": TREE_SIZE, "anchor": TREE_ANCHOR}
    save_indexed_png(sheet, out_dir / "tilesheet.png", "tile_index",
                     {"tile_size": SIZE, "tiles": index})
    sheet_preview(entries, trees).convert("RGB").save(out_dir / "preview_sheet_4x.png")
    extra = district_entries()
    district_index = save_district_atlas(out_dir, extra)
    animations = animation_entries(trees)
    save_animation_atlas(out_dir, animations)
    frames = [mockup(entries, animations, frame) for frame in range(FRAME_COUNT)]
    enlarged(frames[0]).convert("RGB").save(out_dir / "preview_mockup_4x.png")
    save_preview_loop([scaled(frame, 2) for frame in frames], out_dir / "preview_riverside_loop.gif")
    districts = [district_preview(entries, extra, trees, animations, frame)
                 for frame in range(FRAME_COUNT)]
    districts[0].convert("RGB").save(out_dir / "preview_districts_2x.png")
    save_preview_loop(districts, out_dir / "preview_districts_loop.gif")
    for start in range(0, len(entries), COLS):
        print(" | ".join(f"{coordinate(i)} {entries[i][0]}"
                         for i in range(start, min(start + COLS, len(entries)))))
    print(" | ".join(f"{slot} {entry['tile']}" for slot, entry in index.items() if "anchor" in entry))
    print(f"District atlas: {len(district_index)} cells. Animation atlas: {len(animations)} loops, "
          f"{FRAME_COUNT} frames at {1000 / FRAME_MS:g} fps.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out-dir", type=Path, default=Path("tilesheet-output"))
    export(parser.parse_args().out_dir)
