"""Driftfall overworld: the Shattered Reach plus Frostspire, the Undercity and the Sanctum as one
connected, fractured world, as ART and as PLAYABLE GAME DATA. Everything is built from the EDITABLE
config blocks below.

    python generate_overworld.py                 # art: overworld-output/overworld.png (+ labeled, thumb)
    python generate_overworld.py --export-game   # also writes the game's world data, ground bake and prop sprites

Tile coordinates are world tiles (32 px). The original Reach grid (arena_map.json, a frozen dump of the
game's own 72x44 map) sits at REACH_AT. Fixed SEED => repeatable: change one polygon / route / bridge /
terrace / placement and re-run; nothing else needs touching.
"""
from __future__ import annotations

import json
import math
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from . import islands
from . import overworld_art as art
from . import world as W_
from .engine import Sprite, bayer, dilate, fbm, line_m, shift, tnoise
from .palette import P
from .terrain import BIOMES

T = 32
SEED = 7
TW, TH = 118, 76                      # world size in tiles
REACH_AT = (23, 23)                   # where the original 72x44 Reach grid is placed
BIOME_IDS = list(BIOMES)              # green shard amber ember breach ice steel sanctum
BID = {b: i for i, b in enumerate(BIOME_IDS)}

# ====================================================================== EDIT ME: land (tile coords)
REGIONS = [
    ("Shardwood West", "shard", [(23, 43), (14, 41), (9, 34), (9.5, 25), (13, 19.5), (20, 19.5), (26, 15.5), (34, 17.5),
                                 (41, 21.5), (48, 23.2), (57, 24), (57, 30), (40, 34), (30, 40)]),
    ("Ember Heights", "ember", [(56, 24), (60, 17), (67, 16), (73, 16.5), (77.5, 17.5), (86, 16), (94.6, 17.6), (102, 20),
                                (107.5, 26), (107.5, 33), (102, 39), (94.6, 40.5), (94, 30), (70, 30)]),
    ("Waystation Shelf", "green", [(22.5, 44.7), (20.5, 52.5), (22, 60), (25.8, 67), (21, 71.5), (38.7, 70.5), (55, 69.7),
                                   (56, 67), (56, 50), (30, 50)]),
    ("Lumen South", "amber", [(58, 66), (62, 70.5), (71, 70), (82, 71.5), (82, 68), (80, 65), (70, 60)]),
    ("Breach Spur", "breach", [(93.7, 40.4), (100.6, 43), (101.5, 51.6), (95.5, 60.2), (97.2, 68), (99, 73), (86, 73),
                               (85, 70.5), (85, 50)]),
    ("River Outlet", "green", [(56, 66), (59.5, 66), (59.5, 70.5), (56, 70.5)]),
]
ISLANDS = [
    ("Frostspire Main", "ice", [(41, 9), (44, 4), (51, 2.5), (58, 3.5), (62, 8), (60, 14), (54, 17.5), (46, 16.5)]),
    ("Frostspire West", "ice", [(26, 10), (29, 7), (36, 6.5), (40, 9), (38, 13), (31, 14)]),
    ("Frostspire East", "ice", [(69, 8), (73, 4.5), (80, 5), (84, 9), (81, 12.2), (73, 12.2)]),
    ("Frostspire Step", "ice", [(38, 18), (41, 16.5), (46, 17.5), (46.5, 20.5), (42, 21.5), (38.5, 21)]),
    ("Undercity", "steel", [(1.5, 49), (3.5, 46.5), (16.5, 46.5), (18.5, 49), (18.5, 66), (16.5, 69.5), (3.5, 69.5), (1.5, 67)]),
    ("Sanctum", "sanctum", [(104, 48), (108, 44), (114, 45), (117, 52), (117, 62), (114, 70), (108, 71), (104, 67), (102.5, 56)]),
    ("Drift Fragment A", "shard", [(6, 22), (9, 20), (12, 22), (10, 25), (7, 25)]),
    ("Drift Fragment B", "ember", [(98, 10), (101, 8), (104, 10), (102, 13)]),
]
# game district id letter for each landmass (expansions belong to their parent district)
ZONE_OF = {"Shardwood West": "f", "Ember Heights": "d", "Waystation Shelf": "p", "Lumen South": "k", "Breach Spur": "c",
           "River Outlet": "p", "Frostspire Main": "r", "Frostspire West": "r", "Frostspire East": "r", "Frostspire Step": "r",
           "Undercity": "u", "Sanctum": "s", "Drift Fragment A": "f", "Drift Fragment B": "d"}
DIST_ZONE = {"plaza": "p", "farm": "f", "park": "k", "den": "d", "core": "c"}
# Rectangles (x0, y0, x1, y1 cells) that are always land, so a hand-laid layout can't be eaten by the rough edge.
CORES = {"Undercity": (2, 47, 18, 69)}
# Fractures cut out of the land: polylines + width in tiles. The Breach Moat and Cinder Cut also keep the
# gated areas sealed: nothing may let you walk around the Ember / Breach barriers.
CARVES = [
    ("Ember Ravine", [(84, 14), (86, 20), (84.5, 26)], 2.4),
    ("Salvage Bay", [(55.5, 71), (57, 69), (58.5, 71)], 2.2),
    ("North Notch", [(62, 22), (64, 25)], 2.0),
    ("Cinder Cut", [(93.5, 40.5), (99, 39.5), (104, 37.5), (108, 34)], 2.6),
    ("Breach Moat", [(82.5, 64), (83.5, 68), (83.5, 74)], 2.6),
    ("River North", [(57.5, 14), (57.5, 24)], 3.2),
    ("Shelf Bite", [(21, 60), (25, 63)], 2.0),
]

# ====================================================================== EDIT ME: routes (tile coords)
ROUTES = [
    ("Frostspire Climb", [(43, 27), (43, 18), (46, 15), (50, 11), (52, 8)]),
    ("Frost West Road", [(41, 9), (35, 9)]),
    ("Frost East Road", [(62, 8), (70, 8), (76, 8)]),
    ("Freight Gantry Road", [(26, 57), (21, 57)]),
    ("Undercity Spine", [(17, 57), (4, 57)]),
    ("Reactor Stairs", [(14, 57), (14, 53), (12, 53)]),
    ("Breach Route", [(85, 57), (94, 57), (97, 60), (103, 60)]),
    ("Sanctum Court Road", [(104, 60), (110, 60), (110, 50)]),
    ("Ember Ascent", [(75, 39), (75, 34), (78, 30), (80, 26), (80, 20)]),
    ("Ember Heights Road", [(90, 20), (96, 22), (100, 26)]),
    ("Shelf Stairs Road", [(37, 58), (37, 68), (46, 69), (53, 68)]),
    ("Salvage Road East", [(60, 58), (60, 63)]),
    ("Salvage Road West", [(55, 63), (52, 64), (47, 65)]),
]
BRIDGES = [  # (style, y tile, x0, x1): only the void/water between is bridged; cells become walkable spans
    ("ice", 9, 39, 42), ("ice", 8, 62, 70), ("steel", 57, 17, 22), ("stone", 60, 96, 104),
    ("wood", 20, 82, 90), ("wood", 62, 55, 60),
]
TERRACES = [  # (name, biome, polygon, height px, stair x tiles). Plateau top raised; rock face below its south edge.
    ("Shardwood Ridge", "shard", [(9.5, 25), (14, 21), (20, 21.5), (23.5, 24), (22, 28), (15, 30), (10, 29)], 30, [16.5]),
    ("Ember Shelf", "ember", [(61, 18), (76, 16.5), (90, 17.5), (100, 21), (104, 26), (98, 26.5), (80, 25.5), (64, 25)], 26, [80]),
    ("Waystation Shelf Edge", "green", [(24, 60), (55, 60), (55, 66), (24, 66)], 24, [37]),
    ("Frost Court", "ice", [(46, 5), (57, 5), (59, 10), (55, 13), (48, 13)], 24, [52]),
    ("Sanctum Mid", "sanctum", [(104.5, 54), (116, 54), (116, 65.5), (104.5, 65.5)], 26, [110]),
    ("Sanctum Upper", "sanctum", [(106, 46.5), (114, 46.5), (114, 54), (106, 54)], 26, [110]),
    ("Reactor Hall", "steel", [(3, 47.6), (17.4, 47.6), (17.4, 54), (3, 54)], 22, [14]),
]
WATERS = [  # extra pools / widened river bends (cells)
    ("River Bend East", [(x, y) for x in (59, 60) for y in (36, 37, 38, 39, 40)] + [(61, 37), (61, 38), (61, 39)]),
    ("River Bend West", [(x, y) for x in (55, 56) for y in (49, 50, 51, 52, 53)] + [(54, 50), (54, 51), (54, 52)]),
    ("Frost Pond", [(x, y) for x in (49, 50, 51) for y in (12, 13)]),
    ("Coolant Reservoir", [(x, y) for x in (2, 3, 4) for y in (65, 66, 67)]),
    ("Sanctum Pool W", [(x, y) for x in (105, 106, 107) for y in (57, 58, 59, 60)]),
    ("Sanctum Pool E", [(x, y) for x in (113, 114, 115) for y in (57, 58, 59, 60)]),
]
# (sprite, tile x, foot row y). Skipped automatically if the cell is void / water.
PLACEMENTS = [
    ("ice_tower_b", 52, 7), ("ice_tower_a", 47, 10), ("ice_tower_c", 57, 9), ("ice_tower_c", 31, 10), ("ice_tower_a", 36, 11),
    ("ice_tower_b", 74, 8), ("ice_tower_a", 79, 9), ("ice_tower_c", 42, 19),
    # Undercity: power (reactor, pylons) and coolant (tanks, pump) feed the Forge; belts carry its parts to the
    # Assembly Floor and on to the Freight Dock, whose crane loads them onto the gantry bridge.
    ("reactor", 9, 51), ("pylon_live_f0", 5, 52), ("pylon_live_f0", 13, 52),
    ("foundry", 8, 61), ("vent_f0", 10, 61), ("vent_f0", 5, 62),
    ("coolant_tank", 3, 60), ("coolant_tank", 3, 63), ("pump_house", 6, 66),
    ("gantry", 15, 60), ("crates_a", 13, 61), ("crates_b", 17, 60),
    ("sanctum_gate", 110, 49), ("pillar_a", 107, 54), ("pillar_a", 113, 54), ("pillar_b", 106, 63), ("pillar_a", 114, 63),
    ("pillar_a", 107, 68), ("pillar_a", 113, 68),
    ("lock_gate", 58, 64),
    ("crates_a", 55, 64), ("scrap_a", 54, 62), ("rack_a", 61, 62), ("crates_b", 61, 65), ("pylon_dead", 54, 66), ("gantry", 62, 61),
]
ORCHARD = [(72, 49), (75, 49), (78, 49), (72, 52), (75, 52), (78, 52)]
CLEAR = [(52, 7, 4), (47, 10, 3), (57, 9, 3), (74, 8, 3), (79, 9, 3), (110, 49, 6), (110, 60, 3),
         (58, 63, 4), (43, 27, 2), (75, 26, 2)]
# Fast-travel pads on the new islands (also the walking destinations to link them).
PADS_NEW = [("pad-frost", "Frostspire", (51, 9)), ("pad-under", "The Undercity", (11, 53)), ("pad-sanct", "The Sanctum", (112, 53))]
# Island sprites exported to the game as new prop kinds: sprite -> (kind, footprint w, h tiles)
PROP_MAP = {
    "ice_tower_a": ("icetowera", 2, 1), "ice_tower_b": ("icetowerb", 2, 1), "ice_tower_c": ("icetowerc", 2, 1),
    "gantry": ("gantry", 2, 1), "vent_f0": ("vent", 1, 1), "foundry": ("foundry", 4, 2), "sanctum_gate": ("sanctumgate", 5, 2),
    "pillar_a": ("pillara", 1, 1), "pillar_b": ("pillarb", 1, 1), "lock_gate": ("lockgate", 4, 1),
    "coolant_tank": ("coolanttank", 1, 1), "pump_house": ("pumphouse", 2, 1), "reactor": ("reactor", 2, 1),
    "pylon_live_f0": ("pylonlive", 1, 1), "crates_a": ("cratesa", 1, 1), "crates_b": ("cratesb", 1, 1),
    "scrap_a": ("scrapa", 1, 1), "rack_a": ("racka", 1, 1), "pylon_dead": ("pylondead", 1, 1),
}
LABELS = [
    ("Shardwood", 38, 33, "zone"), ("Ember Reach", 80, 33, "zone"), ("Waystation Deck", 38, 55, "zone"),
    ("Lumen Flats", 69, 55, "zone"), ("The Breach", 89, 53, "zone"),
    ("Frostspire", 51, 4, "side"), ("The Undercity", 9, 49, "side"), ("The Sanctum", 110, 47, "side"),
    ("Echo Archive", 47, 27, "place"), ("Signal Orchard", 75, 47, "place"), ("Salvage Locks", 58, 61, "place"),
    ("Ember Ravine", 85, 18, "place"), ("Shardwood Ridge", 16, 26, "place"), ("Waystation Shelf", 40, 68, "place"),
    ("Frostspire Climb", 41, 22, "route"), ("Freight Gantry", 20, 55, "route"),
    ("Reactor Hall", 10, 49, "place"), ("The Forge", 8, 58, "place"), ("Assembly Floor", 11, 63, "place"),
    ("Coolant Works", 4, 68, "place"), ("Freight Dock", 15, 57, "place"), ("Sanctum Causeway", 100, 57, "route"),
    ("Ember Ascent", 78, 36, "route"),
]

# ====================================================================== geometry helpers
def roughen(poly, rng, iters=2, amp=1.4):
    pts = list(poly)
    for _ in range(iters):
        out = []
        for i, (x0, y0) in enumerate(pts):
            x1, y1 = pts[(i + 1) % len(pts)]
            out.append((x0, y0))
            dx, dy = x1 - x0, y1 - y0
            L = np.hypot(dx, dy) + 1e-9
            d = rng.uniform(-amp, amp) * min(L, 7) / 3.5
            out.append(((x0 + x1) / 2 - dy / L * d, (y0 + y1) / 2 + dx / L * d))
        pts = out
        amp *= 0.65
    return pts


def raster_poly(poly, W, H):
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon([(x, y) for x, y in poly], fill=255)
    return np.array(im) > 0


def raster_line(pts, width, W, H):
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    d.line(pts, fill=255, width=max(1, int(round(width))))
    r = width / 2
    for x, y in pts:
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    return np.array(im) > 0


def components(mask):
    H, W = mask.shape
    seen = np.zeros_like(mask)
    out = []
    for y in range(H):
        for x in range(W):
            if mask[y, x] and not seen[y, x]:
                q, comp = deque([(x, y)]), []
                seen[y, x] = True
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < W and 0 <= ny < H and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            q.append((nx, ny))
                out.append(comp)
    return out


def cells_on_line(pts):
    cells = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        x, y = x0, y0
        cells.append((x, y))
        while (x, y) != (x1, y1):
            if x != x1 and (abs(x1 - x) >= abs(y1 - y)):
                x += 1 if x1 > x else -1
            else:
                y += 1 if y1 > y else -1
            cells.append((x, y))
    return cells


def terrace_shapes(seed=SEED):
    """Roughened terrace outlines (tile coords), shared by the art AND the collision so they always agree."""
    out = []
    for i, (name, biome, poly, h, stairs) in enumerate(TERRACES):
        amp = 0.10 if biome in ("steel", "sanctum") else 0.8          # built terraces have straight walls
        pts = roughen(poly, np.random.default_rng(seed + 21 + i), iters=2, amp=amp)
        out.append((name, biome, pts, h, stairs))
    return out


# ====================================================================== build the cell grid
def build_world(orig: dict, seed=SEED):
    rng = np.random.default_rng(seed)
    ox, oy = REACH_AT
    OW, OH = orig["W"], orig["H"]
    land = np.zeros((TH, TW), bool)
    bmap = np.zeros((TH, TW), np.int8)
    zmap = np.full((TH, TW), " ", dtype="<U1")
    for name, biome, poly in REGIONS + ISLANDS:
        m = raster_poly(roughen(poly, rng), TW, TH)
        if name in CORES:
            cx0, cy0, cx1, cy1 = CORES[name]
            m[cy0:cy1 + 1, cx0:cx1 + 1] = True
        land |= m
        bmap[m] = BID[biome]
        zmap[m] = ZONE_OF[name]
    rect = np.zeros((TH, TW), bool)
    rect[oy:oy + OH, ox:ox + OW] = True
    dist_biome = {"plaza": "green", "farm": "shard", "park": "amber", "den": "ember", "core": "breach"}
    for y in range(OH):
        for x in range(OW):
            best, bd = 1e9, "plaza"
            for d in orig["districts"]:
                dx = max(d["x1"] - x, 0, x - d["x2"])
                dy = max(d["y1"] - y, 0, y - d["y2"])
                dd = max(dx, dy) + 0.01 * (dx + dy)
                if dd < best:
                    best, bd = dd, d["id"]
            bmap[oy + y, ox + x] = BID[dist_biome[bd]]
            zmap[oy + y, ox + x] = DIST_ZONE[bd]
    land |= rect
    protect = np.zeros((TH, TW), bool)
    for e in orig["entities"] + orig["props"] + orig["buildings"]:
        w_, h_ = e.get("w", 1), e.get("h", 1)
        protect[max(0, oy + e["y"] - 2):oy + e["y"] + h_ + 2, max(0, ox + e["x"] - 2):ox + e["x"] + w_ + 2] = True
    for name, pts, width in CARVES:
        land &= ~(raster_line(pts, width, TW, TH) & ~protect)
    land[0, :] = land[-1, :] = land[:, 0] = land[:, -1] = False
    for comp in components(land):
        if len(comp) < 7:
            for x, y in comp:
                land[y, x] = False
    defined = land.copy()
    for _ in range(9):                         # void cells inherit the nearest land biome (no colour bleed at edges)
        new = dilate(defined) & ~defined
        if not new.any():
            break
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nb = np.roll(np.roll(defined, dy, 0), dx, 1)
            nv = np.roll(np.roll(bmap, dy, 0), dx, 1)
            pick = new & nb
            bmap[pick] = nv[pick]
            new &= ~pick
        defined = dilate(defined)
    zmap[~land] = " "
    grid = [["g" if land[y, x] else "v" for x in range(TW)] for y in range(TH)]
    og = orig["grid"]
    orig_mask = np.zeros((TH, TW), bool)
    for y in range(OH):
        for x in range(OW):
            wx, wy = ox + x, oy + y
            if not land[wy, wx]:
                continue
            ring = min(x, y, OW - 1 - x, OH - 1 - y) == 0
            grid[wy][wx] = "g" if ring else og[y][x]
            orig_mask[wy, wx] = not ring
    return land, bmap, grid, orig_mask, zmap


def mark_routes(grid, orig_mask, keep):
    cells = []
    for name, pts in ROUTES:
        line = cells_on_line(pts)
        for i in range(1, len(line) - 1):                      # a one-cell void notch must not break a road
            (x, y), (px, py), (nx, ny) = line[i], line[i - 1], line[i + 1]
            if grid[y][x] == "v" and grid[py][px] != "v" and grid[ny][nx] != "v":
                grid[y][x] = "g"
        for x, y in line:
            if 0 < x < TW - 1 and 0 < y < TH - 1 and grid[y][x] != "v":
                if grid[y][x] in "gfTr":
                    grid[y][x] = "p"
                keep[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
                cells.append((x, y))
    for x, y in cells:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if grid[ny][nx] in "Tr" and not orig_mask[ny, nx]:
                grid[ny][nx] = "g"
    return cells


def add_waters(grid):
    for name, cells in WATERS:
        for x, y in cells:
            if grid[y][x] != "v":
                grid[y][x] = "w"


def scatter_vegetation(grid, bmap, orig_mask, keep, seed=SEED):
    rng = np.random.default_rng(seed + 11)
    grove = fbm(TW, TH, 9, 6, seed + 1, 3)
    meadow = fbm(TW, TH, 6, 4, seed + 2, 2)
    dens = {"shard": 0.60, "ember": 0.46, "green": 0.52, "amber": 0.30, "breach": 0.36, "ice": 0.80, "steel": 0.34, "sanctum": 0.2}
    for y in range(1, TH - 1):
        for x in range(1, TW - 1):
            if grid[y][x] != "g" or orig_mask[y, x] or keep[y, x]:
                continue
            b = BIOME_IDS[bmap[y, x]]
            if b == "steel":                     # machinery only: nothing grows or gets dumped here
                continue
            d = dens[b]
            r = rng.random()
            if d > 0 and grove[y, x] > 0.80 - 0.5 * d and r < 0.55:
                grid[y][x] = "T"
            elif r > 0.985 and b != "sanctum":
                grid[y][x] = "r"
            elif meadow[y, x] > 0.64 and r < 0.35 and b in ("green", "amber", "shard"):
                grid[y][x] = "f"
    for y in range(1, TH - 1):
        for x in range(1, TW - 1):
            if grid[y][x] == "T" and not orig_mask[y, x]:
                if any(grid[y + dy][x + dx] == "T" for dx, dy in ((-1, 0), (0, -1), (-1, -1), (1, -1))):
                    grid[y][x] = "g"
    for tx, ty, r_ in CLEAR:
        for y in range(ty - r_, ty + r_ + 1):
            for x in range(tx - r_, tx + r_ + 1):
                if 0 < x < TW - 1 and 0 < y < TH - 1 and grid[y][x] in "Trf" and not orig_mask[y, x]:
                    grid[y][x] = "g"


# ====================================================================== game-facing data
def mark_spans(grid):
    """Bridge decks are walkable: 'K' over void, 'k' over water (the art draws them; the grid lets you cross)."""
    for style, y, x0, x1 in BRIDGES:
        for x in range(x0, x1 + 1):
            if grid[y][x] == "v":
                grid[y][x] = "K"
            elif grid[y][x] == "w":
                grid[y][x] = "k"


def mark_terrace_collision(grid, orig_mask):
    """A terrace's rock face blocks walking (collision-only cliff 'C') except where its stairs are."""
    n = 0
    for name, biome, pts, h, stairs in terrace_shapes():
        m = raster_poly(pts, TW, TH)
        below = shift(m, 0, 1) & ~m
        for x in range(TW):
            for y in range(TH):
                if not below[y, x]:
                    continue
                if any(abs(x - s) <= 1 for s in stairs):
                    continue
                if grid[y][x] in "gfTr":
                    grid[y][x] = "C"
                    n += 1
    return n


def place_props(grid):
    """Island landmarks become game props (blocking their footprint) + lamps along roads + orchard relays."""
    props = []

    def block(x0, y0, w, h):
        for yy in range(y0, y0 + h):
            for xx in range(x0, x0 + w):
                if grid[yy][xx] in "gfTrpC":
                    grid[yy][xx] = "B"

    for name, tx, ty in PLACEMENTS:
        if name not in PROP_MAP or grid[ty][tx] in "vK":
            continue
        kind, w, h = PROP_MAP[name]
        x0 = tx - w // 2
        block(x0, ty - (h - 1), w, h)
        props.append(dict(kind=kind, x=x0, y=ty - (h - 1), w=w, h=h, anchor=tx))
    for x, y in ORCHARD:
        if grid[y][x] in "gf":
            block(x, y, 1, 1)
            props.append(dict(kind="relay", x=x, y=y, w=1, h=1))
    for name, pts in ROUTES:
        for k, (x, y) in enumerate(cells_on_line(pts)):
            if k % 6 == 3 and grid[y][x] == "p" and grid[y + 1][x] in "gf" and grid[y + 1][x + 1] not in "vK":
                block(x, y + 1, 1, 1)
                props.append(dict(kind="lamp", x=x, y=y + 1, w=1, h=1))
    return props


def prepare(orig: dict, seed=SEED):
    """The single source of truth: the same grid drives the art, the collision and the exported game data."""
    land, bmap, grid, orig_mask, zmap = build_world(orig, seed)
    keep = np.zeros((TH, TW), bool)
    mark_routes(grid, orig_mask, keep)
    add_waters(grid)
    for _, _, (x, y) in PADS_NEW:
        keep[y - 2:y + 3, x - 2:x + 3] = True
    scatter_vegetation(grid, bmap, orig_mask, keep, seed)
    for _, _, (x, y) in PADS_NEW:
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                if grid[y + dy][x + dx] in "Trfw":
                    grid[y + dy][x + dx] = "g"
    mark_spans(grid)
    mark_terrace_collision(grid, orig_mask)
    props = place_props(grid)
    return dict(land=land, bmap=bmap, grid=grid, orig_mask=orig_mask, zmap=zmap, props=props)


WALK = set("gfpbkK")


def reach(grid, start, gates_open):
    """Cells a player can walk to from `start` (gates closed unless told otherwise)."""
    ok = WALK | (set("MN") if gates_open else set())
    seen = {start}
    q = deque([start])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < TW and 0 <= ny < TH and (nx, ny) not in seen and grid[ny][nx] in ok:
                seen.add((nx, ny))
                q.append((nx, ny))
    return seen


def validate(prep, orig, log=print):
    """Gating + reachability checks. Returns a list of problems (empty = good)."""
    grid, zmap = prep["grid"], prep["zmap"]
    ox, oy = REACH_AT
    start = (orig["start"]["x"] + ox, orig["start"]["y"] + oy)
    closed, opened = reach(grid, start, False), reach(grid, start, True)
    problems = []
    leak = {zmap[y, x] for x, y in closed} & set("dcs")
    if leak:
        problems.append(f"gates closed but you can walk into zones {sorted(leak)}")
    for pid, name, (x, y) in PADS_NEW:
        if pid == "pad-sanct":
            if (x, y) in closed:
                problems.append("Sanctum pad reachable without the Breach gate")
            if (x, y) not in opened:
                problems.append("Sanctum pad unreachable even with the gates open")
        elif (x, y) not in closed:
            problems.append(f"{name} pad is not reachable on foot")
    for e in orig["entities"]:
        if (e["x"] + ox, e["y"] + oy) not in opened:
            if not any((e["x"] + ox + dx, e["y"] + oy + dy) in opened for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                problems.append(f"cannot reach {e['type']} {e.get('id')} with gates open")
    log(f"reachability: {len(closed)} cells open on foot, {len(opened)} with the gates open; problems: {problems or 'none'}")
    return problems


# ====================================================================== hooks (art)
CLIFF_OF = {"green": "cliff_brown", "shard": "cliff_purple", "amber": "cliff_brown", "ember": "cliff_red",
            "breach": "cliff_blue", "ice": "cliff_ice", "steel": "cliff_steel", "sanctum": "cliff_sanct"}


def draw_cliffs(world: Image.Image, ctx: dict, seed=SEED):
    vmask, px_b = ctx["vmask"], ctx["px_b"]
    H, W = vmask.shape
    land = ~vmask
    D = np.full((H, W), 9999, np.int32)
    SB = np.zeros((H, W), np.int8)
    prev, pb = np.full(W, 9999, np.int32), np.zeros(W, np.int8)
    for y in range(H):
        cur = np.where(land[y], 0, np.minimum(prev + 1, 9999))
        cb = np.where(land[y], px_b[y], pb)
        D[y], SB[y], prev, pb = cur, cb, cur, cb
    xs = np.arange(W)
    n1 = tnoise(W, 1, max(4, W // 110), 1, seed + 3)[0]
    n2 = tnoise(W, 1, max(8, W // 37), 1, seed + 4)[0]
    dcol = np.clip(30 + 78 * n1 + 26 * n2 + 20 * np.abs(np.sin(xs * 0.043 + 1.3)), 28, 150)
    face = vmask & (D > 0) & (D <= dcol[None, :])
    ratio = D / dcol[None, :]
    bd = bayer((H, W), n=8) + 0.5
    ck = tnoise(W, 1, W // 6, 1, seed + 5)[0]
    crack = ck[(xs[None, :] + D // 11) % W] > 0.80
    crack_lit = np.roll(crack, 1, axis=1) & ~crack
    var = ((xs[None, :] // 6) * 7 + (D // 8) * 13) % 5
    strata = ((D + (xs[None, :] // 23) * 5) % 9) == 0
    keep = face & ((ratio < 0.8) | (bd > (ratio - 0.8) / 0.2))
    wa = np.array(world)
    for bi, bname in enumerate(BIOME_IDS):
        ramp = P[CLIFF_OF[bname]]
        sel = keep & (SB == bi)
        if not sel.any():
            continue
        tone = 4.2 - 3.4 * np.clip(ratio, 0, 1) ** 0.85
        idx = np.floor(tone + 0.5).astype(int)
        idx = idx + np.where(var == 0, -1, np.where(var == 4, 1, 0))
        idx = np.where(strata, idx - 1, idx)
        idx = np.where(crack, idx - 2, np.where(crack_lit, idx + 1, idx))
        idx = np.where(D <= 2, idx - 2, idx)
        wa[sel] = ramp.arr[np.clip(idx, 0, ramp.n - 1)][sel]
    world.paste(Image.fromarray(wa, "RGBA"))


def draw_terraces(world, ctx, seed=SEED):
    wa = np.array(world)
    for name, biome, pts, h, stairs in terrace_shapes(seed):
        art.draw_terrace(wa, [(x * T, y * T) for x, y in pts], h, P[CLIFF_OF[biome]], [s * T + 16 for s in stairs])
    world.paste(Image.fromarray(wa, "RGBA"))


def draw_undercity(world):
    """The Undercity as one production line. Blue pipes = coolant (reservoir > pump > tanks > Forge), cyan cables = power
    (reactor > Forge, Assembly Floor), belts = product (Forge > Assembly Floor > Freight Dock). Lines run behind the
    machines, so each one visibly plugs into the thing it feeds."""
    blue, cyan = P["crystal_blue"], P["teal"]
    art.draw_hazard_rect(world, 13, 58, 17, 62)                                     # freight dock bay
    art.draw_assembly_floor(world, 11, 65, 3, islands.gear(104).image())          # where the Iron Golem gets built
    art.draw_pipe(world, [(6, 65), (6, 63), (3, 63)], 10, ramp=blue)                # reservoir > pump > tanks > Forge
    art.draw_pipe(world, [(3, 63), (3, 60)], 10, ramp=blue)
    art.draw_pipe(world, [(3, 60), (8, 60)], 10, ramp=blue)
    art.draw_pipe(world, [(5, 52), (13, 52)], 5, ramp=cyan, flange=False)           # reactor Hall bus between the pylons
    art.draw_pipe(world, [(9, 52), (9, 59)], 5, ramp=cyan, flange=False)            # down the terrace face to the Forge
    art.draw_pipe(world, [(9, 58), (11, 58), (11, 62)], 5, ramp=cyan, flange=False)  # and on to the Assembly Floor
    art.draw_conveyor(world, [(8, 62), (8, 65)])                                    # Forge > Assembly Floor
    art.draw_conveyor(world, [(14, 65), (16, 65), (16, 62)])                        # Assembly Floor > Freight Dock


def draw_terrain_extras(world, ctx):
    vm = ctx["vmask"]
    for i, (style, y, x0, x1) in enumerate(BRIDGES):
        art.draw_bridge(world, vm, style, y, x0, x1, rng_seed=i + 3)
    draw_undercity(world)


def place_extras(ctx, orig_mask_unused=None):
    lib, put_foot, light, items, grid = ctx["lib"], ctx["put_foot"], ctx["light"], ctx["items"], ctx["grid"]
    for name, tx, ty in PLACEMENTS:
        if grid[ty][tx] in "vK" or (grid[ty][tx] in "wk" and name != "lock_gate"):
            continue
        cx = tx * T + T // 2
        if name == "lock_gate":
            cx = 58 * T
        put_foot(name, (ty + 1) * T - 2, cx)
        if name in ("ice_tower_a", "ice_tower_b", "ice_tower_c"):
            light(cx, (ty + 1) * T - 20, "glow_cool")
        if name == "sanctum_gate":
            light(cx, (ty + 1) * T - 30, "glow_cool")
        if name == "foundry":
            light(cx, (ty + 1) * T - 10, "glow_warm")
        if name in ("reactor", "pump_house", "coolant_tank"):
            light(cx, (ty + 1) * T - 26, "glow_cool")
        if name == "pylon_live_f0":
            light(cx, (ty + 1) * T - 40, "glow_cool")
    for name, pts in ROUTES:
        for k, (x, y) in enumerate(cells_on_line(pts)):
            if k % 6 == 3 and grid[y][x] == "p" and grid[y + 1][x] in "gfB" and grid[y][x + 1] not in "vK":
                put_foot("lamp", (y + 1) * T - 2, x * T + T + 6)
                light(x * T + T + 14, (y + 1) * T - 8)
    posts = [(x, y) for x, y in ORCHARD if grid[y][x] in "gfB"]
    for x, y in posts:
        put_foot("pylon_live_f0", (y + 1) * T - 2, x * T + T // 2)
    amber = [sp for n, sp in lib.items() if n.rpartition("_")[0] == "amber" and len(n.rpartition("_")[2]) == 1]
    rng = np.random.default_rng(5)
    for x, y in posts:
        for dx, dy in ((-1, 1), (1, 1)):
            tx, ty = x + dx, y + dy
            if grid[ty][tx] in "gf" and amber:
                ctx["put_anchor"](amber[int(rng.integers(0, len(amber)))], tx * T + T // 2, ty * T + 30, 0, 0)
    if posts:
        xs, ys = [p[0] for p in posts], [p[1] for p in posts]
        x0, x1, y0, y1 = min(xs) * T - 40, max(xs) * T + 80, min(ys) * T - 120, max(ys) * T + 40
        cab = Sprite(x1 - x0, y1 - y0)
        for i, (x, y) in enumerate(posts):
            top = (x * T + T // 2 - x0, (y + 1) * T - 2 - 76 - y0)
            for (x2, y2) in posts[i + 1:]:
                if (abs(x2 - x) == 3 and y2 == y) or (x2 == x and abs(y2 - y) == 3):
                    t2 = (x2 * T + T // 2 - x0, (y2 + 1) * T - 2 - 76 - y0)
                    mid = ((top[0] + t2[0]) / 2, max(top[1], t2[1]) + 10)
                    cab.fill(line_m(cab.w, cab.h, [top, mid, t2], 3), (30, 90, 120))
                    cab.fill(line_m(cab.w, cab.h, [top, mid, t2], 1), (150, 245, 255))
        items.append((max(ys) * T + T + 40, cab.image(), x0, y0))


# ====================================================================== assemble + render
def make_mp(orig, grid, bmap):
    ox, oy = REACH_AT
    shift_xy = lambda d: {**d, "x": d["x"] + ox, "y": d["y"] + oy}
    plaza = next(d for d in orig["districts"] if d["id"] == "plaza")
    return dict(
        W=TW, H=TH, grid=["".join(r) for r in grid], biomes=["".join(str(int(v)) for v in row) for row in bmap],
        districts=[{**d, "x1": d["x1"] + ox, "x2": d["x2"] + ox, "y1": d["y1"] + oy, "y2": d["y2"] + oy} for d in orig["districts"]],
        buildings=[shift_xy(b) for b in orig["buildings"]], props=[shift_xy(p) for p in orig["props"]],
        entities=[shift_xy(e) for e in orig["entities"]], start={"x": orig["start"]["x"] + ox, "y": orig["start"]["y"] + oy},
        river_x=35 + ox, biome_warp=118,
        deck_rects=[(plaza["x1"] + ox - 1, plaza["y1"] + oy - 1, plaza["x2"] + ox + 1, plaza["y2"] + oy + 1), (1, 46, 18, 70)])


def render(lib, orig, seed=SEED, log=print, ground_only=False, prep=None):
    prep = prep or prepare(orig, seed)
    mp = make_mp(orig, prep["grid"], prep["bmap"])
    mp["ground_only"] = ground_only
    hooks = {"post_ground": lambda w, c: draw_terraces(w, c, seed),
             "post_void": lambda w, c: draw_cliffs(w, c, seed),
             "post_terrain": lambda w, c: draw_terrain_extras(w, c),
             "extra": place_extras}
    return W_.render_world(lib, mp, seed=seed, log=log, hooks=hooks), mp


def label_list():
    return [(t, (x * T, y * T), k) for t, x, y, k in LABELS]


# ====================================================================== export to the game
def _prop_png(sp, name, kind, w, root):
    """Crop to the foot, pad so the FRONT centre sits on its tile, snap to whole tiles; returns manifest entry."""
    foot = W_.FOOT[name]
    img = sp.image().crop((0, 0, sp.w, min(sp.h, foot + 4)))
    if img.height % 2:
        img = img.crop((0, 0, img.width, img.height + 1)) if img.height < sp.h else img
    front = W_.FRONT_X.get(name, sp.w // 2)
    pad_l = (w // 2) * T + T // 2 - front
    if pad_l < 0:
        img = img.crop((-pad_l, 0, img.width, img.height))
        pad_l = 0
    total = int(math.ceil((pad_l + img.width) / T) * T)
    h2 = img.height + (img.height % 2)
    canvas = Image.new("RGBA", (total, h2))
    canvas.alpha_composite(img, (pad_l, 0))
    out = Path(root) / "public" / "assets" / "arena" / f"prop-{kind}.png"
    canvas.save(out)
    return f"prop-{kind}", {"src": f"/assets/arena/prop-{kind}.png", "frameW": total // 2, "frameH": h2 // 2,
                            "sheetW": total // 2, "sheetH": h2 // 2, "anims": {"still": {"row": 0, "frames": 1, "fps": 0}}}


def _tundra_sheets(lib, root):
    """Frostspire's in-game scenery: a sheet of snow-laden trees (one per tree tile) and snow-capped boulders."""
    from .trees import make_tree
    from .tundra import _snow_cap
    out, arena = {}, Path(root) / "public" / "assets" / "arena"
    FW, FH = 48, 72                                                   # px per frame = 24 x 36 game units
    specs = [("snowpine", 90, 40, 72), ("snowpine", 91, 34, 62), ("snowspruce", 94, 30, 72), ("snowspruce", 95, 34, 62),
             ("snowfir", 97, 48, 60), ("snowfir", 98, 42, 50), ("frostbirch", 99, 44, 72), ("snowshrub", 101, 38, 28)]
    sheet = Image.new("RGBA", (FW * len(specs), FH))
    for i, (kind, seed, w, h) in enumerate(specs):
        img = make_tree(kind, seed, w, h).image().crop((0, 0, w, h - 2))   # foot sits just above the tile's bottom edge
        sheet.alpha_composite(img, (i * FW + (FW - w) // 2, FH - img.height))
    sheet.save(arena / "tree-tundra.png")
    out["tree-tundra"] = {"src": "/assets/arena/tree-tundra.png", "frameW": FW // 2, "frameH": FH // 2, "sheetW": FW * len(specs) // 2,
                          "sheetH": FH // 2, "anims": {"idle": {"row": 0, "frames": len(specs), "fps": 0}}}
    rocks = []
    for i, name in enumerate(("boulder_teal_1", "boulder_teal_3")):
        sp = lib[name].copy()
        _snow_cap(sp, np.random.default_rng(40 + i), 2.4)
        rocks.append(sp.image())
    sheet = Image.new("RGBA", (32 * len(rocks), 32))
    for i, im in enumerate(rocks):
        sheet.alpha_composite(im, (i * 32, 0))
    sheet.save(arena / "boulder-snow.png")
    out["boulder-snow"] = {"src": "/assets/arena/boulder-snow.png", "frameW": 16, "frameH": 16, "sheetW": 16 * len(rocks), "sheetH": 16,
                           "anims": {"idle": {"row": 0, "frames": len(rocks), "fps": 0}}}
    return out


# One sheet of in-game trees per biome (48x72 px frames, a tree per tile): species, seed, width, height[, leaf ramp].
TREE_SETS = {
    "tree-green": [("oak", 1, 46, 54), ("oak", 22, 42, 50), ("birch", 8, 32, 64), ("tall", 9, 32, 70), ("pine", 11, 38, 68), ("spruce", 14, 34, 68),
                   ("blossom", 7, 46, 54), ("sapling", 18, 28, 44), ("bush", 16, 40, 30), ("cypress", 10, 26, 68)],
    "tree-shard": [("shard", 20, 42, 62), ("shard", 56, 38, 54), ("glowcap", 58, 46, 54), ("glowcap", 59, 40, 48, "cap_teal"), ("tall", 30, 32, 70),
                   ("spruce", 36, 34, 68), ("cypress", 32, 26, 66), ("blossom", 26, 44, 52)],
    "tree-amber": [("amber", 19, 46, 56), ("amber", 53, 42, 52), ("maple", 6, 46, 54, "leaf_maple"), ("maple", 24, 42, 52, "leaf_amber2"), ("birch", 28, 34, 64),
                   ("oak", 21, 44, 52), ("sapling", 51, 28, 44), ("bush", 39, 40, 30)],
    "tree-ember": [("ember", 65, 46, 60), ("ember", 66, 40, 54), ("snag", 69, 44, 58), ("snag", 70, 38, 50), ("burning", 71, 44, 58), ("ember", 67, 48, 62),
                   ("snag", 77, 36, 56), ("burning", 72, 40, 52)],
    "tree-breach": [("spire", 62, 38, 64), ("spire", 63, 34, 58), ("spire", 64, 42, 68), ("snag", 69, 42, 56), ("ember", 68, 44, 56), ("spire", 75, 36, 62),
                    ("snag", 70, 36, 50), ("ember", 73, 40, 52)],
    "tree-sanctum": [("cypress", 10, 28, 70), ("cypress", 32, 24, 62), ("cypress", 47, 32, 68), ("pine", 12, 38, 64), ("tall", 31, 32, 70), ("spruce", 37, 32, 62)],
}


def _trim_to_foot(sp, name, footprint_w, foot=None, front=None):
    """Crop a sprite for a game footprint: bottom on the footprint's bottom edge, `dx` (game units) says how far its left edge
    sits from the footprint's left so the sprite's front centre lands on the footprint centre."""
    img = sp.image()
    foot = W_.FOOT[name] if foot is None else foot
    front = W_.FRONT_X.get(name, sp.w // 2) if front is None else front
    bb = img.getbbox()
    x0, y0, x1 = bb[0], bb[1], bb[2]
    y1 = foot + 2
    if y1 > img.height:
        img = img.crop((0, 0, img.width, img.height)).copy()
        pad = Image.new("RGBA", (img.width, y1), (0, 0, 0, 0))
        pad.paste(img, (0, 0))
        img = pad
    if (x1 - x0) % 2:
        x1 += 1
    if (y1 - y0) % 2:
        y0 -= 1
    crop = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    crop.paste(img.crop((x0, max(0, y0), x1, y1)), (0, max(0, -y0)))
    dx_px = footprint_w * 16 - (front - x0)
    return crop, dx_px / 2


def _reach_art(lib, orig, root, log=print):
    """The redesigned trees (one sheet per biome) and the Reach's buildings and props, as in-game sprites."""
    arena = Path(root) / "public" / "assets" / "arena"
    from .trees import make_tree
    out = {}
    for sheet_id, specs in TREE_SETS.items():
        FW, FH = 48, 72
        sheet = Image.new("RGBA", (FW * len(specs), FH))
        for i, spec in enumerate(specs):
            kind, seed, w, h = spec[:4]
            leaf = spec[4] if len(spec) > 4 else None
            img = make_tree(kind, seed, w, h, leaf=leaf).image().crop((0, 0, w, h - 2))
            sheet.alpha_composite(img, (i * FW + (FW - w) // 2, FH - img.height))
        sheet.save(arena / f"{sheet_id}.png")
        out[sheet_id] = {"src": f"/assets/arena/{sheet_id}.png", "frameW": FW // 2, "frameH": FH // 2, "sheetW": FW * len(specs) // 2, "sheetH": FH // 2,
                         "anims": {"idle": {"row": 0, "frames": len(specs), "fps": 0}}}
    still = {"still": {"row": 0, "frames": 1, "fps": 0}}
    for b in {b["id"]: b for b in orig["buildings"]}.values():
        crop, dx = _trim_to_foot(lib[W_.BUILDING_SPRITE[b["id"]]], W_.BUILDING_SPRITE[b["id"]], b["w"])
        crop.save(arena / f"building-{b['id']}.png")
        out[f"building-{b['id']}"] = {"src": f"/assets/arena/building-{b['id']}.png", "frameW": crop.width // 2, "frameH": crop.height // 2, "sheetW": crop.width // 2,
                                      "sheetH": crop.height // 2, "anims": still, "dx": dx}
    for p in {p["kind"]: p for p in orig["props"]}.values():
        if p["kind"] == "billboard":                           # the game overlays live text on the old billboard; keep it
            continue
        name = W_.PROP_SPRITE[p["kind"]]
        crop, dx = _trim_to_foot(lib[name], name, p["w"])
        crop.save(arena / f"prop-{p['kind']}.png")
        out[f"prop-{p['kind']}"] = {"src": f"/assets/arena/prop-{p['kind']}.png", "frameW": crop.width // 2, "frameH": crop.height // 2, "sheetW": crop.width // 2,
                                    "sheetH": crop.height // 2, "anims": still, "dx": dx}
    # The Library has no entry in the old Reach layout (its door is an entity in map.ts), so it's exported by name.
    from .buildings import library as _library
    crop, dx = _trim_to_foot(_library(), "library", 3)
    crop.save(arena / "building-library.png")
    out["building-library"] = {"src": "/assets/arena/building-library.png", "frameW": crop.width // 2, "frameH": crop.height // 2, "sheetW": crop.width // 2,
                               "sheetH": crop.height // 2, "anims": still, "dx": dx}
    # The Library's interior: the painted room, the pieces the player can walk behind and its animated bits.
    from . import library_interior as _lib
    out.update(_lib.export(Path(root)))
    from . import props as _props
    cache = Image.new("RGBA", (96, 32))
    cache.alpha_composite(_props.supply_cache(False).image(), (0, 0))
    cache.alpha_composite(_props.supply_cache(True).image(), (32, 0))
    cache.alpha_composite(_props.supply_cache(True, empty=True).image(), (64, 0))
    cache.save(arena / "supply-cache.png")
    out["supply-cache"] = {"src": "/assets/arena/supply-cache.png", "frameW": 16, "frameH": 16, "sheetW": 48, "sheetH": 16, "anims": {"idle": {"row": 0, "frames": 3, "fps": 0}}}
    log(f"exported {len(TREE_SETS)} tree sheets and {len(out) - len(TREE_SETS)} building/prop sprites")
    return out


def export_game(lib, orig, root, seed=SEED, log=print):
    root = Path(root)
    prep = prepare(orig, seed)
    problems = validate(prep, orig, log)
    if problems:
        raise SystemExit("world fails validation: " + "; ".join(problems))
    img, mp = render(lib, orig, seed, log, ground_only=True, prep=prep)
    img.convert("RGB").save(root / "public" / "assets" / "arena" / "ground.png")
    grid, zmap, bmap = prep["grid"], prep["zmap"], prep["bmap"]
    zones = ["".join(zmap[y, x] for x in range(TW)) for y in range(TH)]
    names = {"r": ("frost", "Frostspire", "Snow-laden pines and ice towers on islands in the void. Coming soon: the Frost Vortex."),
             "u": ("under", "The Undercity", "One production line: power and coolant feed the Forge, belts carry its parts to the Assembly Floor and out the Freight Dock. The Iron Golem holds the floor."),
             "s": ("sanctum", "The Sanctum", "A silent city behind a sealed gate. The Mirror Hydra keeps it silent.")}
    districts = []
    for z, (did, name, blurb) in names.items():
        pts = [(x, y) for y in range(TH) for x in range(TW) if zmap[y, x] == z]
        districts.append(dict(id=did, name=name, blurb=blurb, x1=min(p[0] for p in pts), y1=min(p[1] for p in pts),
                              x2=max(p[0] for p in pts), y2=max(p[1] for p in pts)))
    props_out = []
    extra = {}
    sprite_of = {v[0]: k for k, v in PROP_MAP.items()}
    done = set()
    for p in prep["props"]:
        kind = p["kind"]
        if kind in sprite_of and kind not in done:
            pid, ent = _prop_png(lib[sprite_of[kind]], sprite_of[kind], kind, p["w"], root)
            extra[pid] = ent
            done.add(kind)
        props_out.append({k: p[k] for k in ("kind", "x", "y", "w", "h")})
    extra.update(_tundra_sheets(lib, root))
    extra.update(_reach_art(lib, orig, root, log))
    data = dict(W=TW, H=TH, origin=list(REACH_AT), grid=["".join(r) for r in grid], zones=zones,
                biomes=["".join(str(int(v)) for v in row) for row in bmap],
                pads=[dict(id=i, name=n, x=x, y=y) for i, n, (x, y) in PADS_NEW], props=props_out, districts=districts)
    ts = ("// GENERATED by `python generate_overworld.py --export-game`. Do not edit by hand: change tilegen/overworld.py\n"
          "// (region outlines, routes, bridges, terraces, placements) and re-run.\n\n"
          "export type WorldData = {\n  W: number; H: number; origin: [number, number];\n  /** One char per tile: g grass f flowers T tree w water b bridge p path r rock c/C cliff B building M/N gates v void K/k bridge span */\n"
          "  grid: string[];\n  /** One char per tile: the district letter (p f k d c frost r, under u, sanctum s), blank = none */\n  zones: string[];\n"
          "  /** One digit per tile: 0 green 1 shard 2 amber 3 ember 4 breach 5 ice 6 steel 7 sanctum */\n  biomes: string[];\n"
          "  pads: { id: string; name: string; x: number; y: number }[];\n  props: { kind: string; x: number; y: number; w: number; h: number }[];\n"
          "  districts: { id: string; name: string; blurb: string; x1: number; y1: number; x2: number; y2: number }[];\n};\n\n"
          f"export const WORLD: WorldData = {json.dumps(data, indent=1)};\n")
    (root / "src" / "arena" / "world" / "overworldData.ts").write_text(ts, encoding="utf8")
    (root / "src" / "arena" / "sprites" / "manifest.extra.json").write_text(json.dumps({"sprites": extra}), encoding="utf8")
    log(f"exported: ground {img.width}x{img.height}, {len(props_out)} props, {len(extra)} new prop sprites, {len(zones)} zone rows")
    return prep


def main(out_dir, orig_path, seed=SEED, export_root=None):
    from . import sheet
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    atlas, index, placed, rows = sheet.build()
    lib = {name: sp for _, name, sp, _, _ in placed}
    orig = json.loads(Path(orig_path).read_text())
    prep = prepare(orig, seed)
    problems = validate(prep, orig)
    if problems:
        print("WARNING: " + "; ".join(problems))
    img, mp = render(lib, orig, seed, prep=prep)
    rgb = img.convert("RGB")
    rgb.save(out_dir / "overworld.png")
    art.label_image(rgb, label_list()).save(out_dir / "overworld_labeled.png")
    rgb.resize((img.width // 3, img.height // 3), Image.NEAREST).save(out_dir / "overworld_thumb.png")
    if export_root:
        export_game(lib, orig, export_root, seed)
    return img, mp
