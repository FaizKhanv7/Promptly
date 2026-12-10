"""Render the real Driftfall map (arena_map.json) out of the generated sprites.

Environment only: no player, NPCs, enemies or pets. Used for the full-world
render and the 4x mockup crop, so seams and contrast are checked in context.
Everything here is deterministic (hashed per tile), so renders are repeatable.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

from .engine import dilate, fbm
from .terrain import BIOMES, FLOWER_COLORS, paint_ground, void_background, void_mask
from .trees import SPECIES

T = 32
BIOME_IDS = list(BIOMES)                       # green shard amber ember breach
DISTRICT_BIOME = {"plaza": "green", "farm": "shard", "park": "amber", "den": "ember", "core": "breach"}
# species mix per district (repeats = weight). Names map to sprites species_a, species_b ...
TREE_GROUPS = {
    "green": ["oak"] * 5 + ["birch"] * 2 + ["tall"] * 2 + ["pine"] * 2 + ["spruce"] * 2 + ["bush"] * 2 +
             ["sapling", "blossom", "cypress", "berry", "grand"],
    "shard": ["shard"] * 4 + ["glowcap"] * 3 + ["tall", "spruce", "cypress", "blossom"],
    "amber": ["amber"] * 4 + ["maple"] * 2 + ["birch", "oak", "sapling", "bush"],
    "ember": ["ember"] * 6 + ["burning"] + ["snag"] * 2,
    "breach": ["spire"] * 4 + ["snag", "ember"],
}
# Blocking tiles are not all trees: each zone mixes trees with ruined tech (weights).
BLOCKERS = {
    "green": [("tree", 80), ("crates", 8), ("spool", 4), ("relay", 4), ("pylon_live", 2), ("scrap", 2)],
    "shard": [("tree", 86), ("pylon_live", 5), ("shard", 6), ("scrap", 2), ("rack", 1)],
    "amber": [("tree", 68), ("pylon_live", 8), ("relay", 5), ("scrap", 8), ("crates", 6), ("rack", 5)],
    "ember": [("tree", 48), ("pylon_dead", 16), ("scrap", 16), ("rack", 12), ("shard", 8)],
    "breach": [("tree", 46), ("shard", 22), ("pylon_dead", 8), ("rack", 8), ("scrap", 16)],
}
BLOCKER_SPRITES = {"pillar": ["pillar_a", "pillar_b"], "crates": ["crates_a", "crates_b"], "spool": ["cable_spool"], "relay": ["relay"],
                   "pylon_live": ["pylon_live_f0"], "pylon_dead": ["pylon_dead"],
                   "scrap": ["scrap_a", "scrap_b", "scrap_c"], "rack": ["rack_a", "rack_b"],
                   "shard": ["float_shard_a", "float_shard_b", "float_shard_c"]}
TREE_GROUPS.update({"ice": ["snowpine"] * 4 + ["snowspruce"] * 3 + ["snowfir"] * 2 + ["frostbirch", "snowshrub", "snowshrub", "icespire"],
                    "steel": ["pine"], "sanctum": ["cypress"]})
BLOCKERS.update({
    "ice": [("tree", 90), ("shard", 10)],
    "steel": [("pylon_dead", 20), ("scrap", 36), ("rack", 22), ("crates", 22)],
    "sanctum": [("tree", 30), ("pillar", 40), ("shard", 14), ("pylon_live", 16)],
})
ROCK_COLOR = {"green": "teal", "shard": "purple", "amber": "teal", "ember": "purple", "breach": "blue", "ice": "blue", "steel": "teal", "sanctum": "purple"}
TUFT_RAMP = {"green": "tuft", "shard": "tuft", "amber": "tuft_amber"}
# y inside each sprite where it touches the ground (so it sits on its tile)
FOOT = {"library": 139, "lamp": 60, "planter": 29, "billboard": 61, "solar": 68, "cave": 108, "greenhouse": 82,
        "obelisk": 94, "relay": 75, "lab": 125, "kiosk": 88, "breach_dome": 110, "chest_closed": 28,
        "pad_off": 26, "pad_on": 26, "terminal": 45, "gate_closed": 44, "gate_open": 44,
        "puzzle_power": 45, "puzzle_security": 45, "puzzle_blackout": 45,
        "torch_f0": 60, "brazier_f0": 44, "campfire_f0": 42, "reeds": 29, "tuft": 14, "pebbles": 13, "flowers": 21,
        "tall_grass": 21, "lily": 8, "crates_a": 37, "crates_b": 37, "cable_spool": 28, "pylon_live_f0": 76,
        "pylon_dead": 76, "scrap_a": 36, "scrap_b": 36, "scrap_c": 36, "rack_a": 40, "rack_b": 40,
        "float_shard_a": 60, "float_shard_b": 60, "float_shard_c": 60, "core_shrine_lit_f0": 104, "core_shrine_dim": 104,
        "ice_tower_a": 112, "ice_tower_b": 148, "ice_tower_c": 88, "gantry": 118, "vent_f0": 64, "foundry": 124,
        "sanctum_gate": 146, "pillar_a": 80, "pillar_b": 52, "lock_gate": 82, "gear": 54,
        "coolant_tank": 100, "pump_house": 78, "reactor": 104}
# x of each building's FRONT centre inside its sprite (sides stick out to the right)
FRONT_X = {"library": 56, "ice_tower_a": 23, "ice_tower_b": 27, "ice_tower_c": 21, "gantry": 32, "vent_f0": 16, "foundry": 60,
           "sanctum_gate": 72, "lock_gate": 60, "coolant_tank": 26, "pump_house": 37, "reactor": 34, "lab": 56, "kiosk": 38, "greenhouse": 55, "obelisk": 28, "cave": 62, "breach_dome": 49}
PROP_SPRITE = {"lamp": "lamp", "planter": "planter", "billboard": "billboard", "solar": "solar",
               "datacenter": "cave", "greenhouse": "greenhouse", "ruin": "obelisk", "relay": "relay"}
BUILDING_SPRITE = {"lab": "lab", "kiosk": "kiosk", "dome": "breach_dome"}
PUZZLE_SPRITE = {"power-grid": "puzzle_power", "security-door": "puzzle_security", "blackout": "puzzle_blackout"}


def blit(dst: Image.Image, src: Image.Image, x: int, y: int):
    """Alpha-composite with clipping (PIL refuses partly off-canvas pastes)."""
    x, y = int(x), int(y)
    sx0, sy0 = max(0, -x), max(0, -y)
    sx1, sy1 = min(src.width, dst.width - x), min(src.height, dst.height - y)
    if sx1 <= sx0 or sy1 <= sy0:
        return
    dst.alpha_composite(src.crop((sx0, sy0, sx1, sy1)), (x + sx0, y + sy0))


def _rng(x, y, salt=0):
    return np.random.default_rng(((x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)) & 0x7FFFFFFF)


def load_map(path):
    return json.loads(Path(path).read_text())


def render_world(lib: dict, mp: dict, seed=1, log=print, hooks=None):
    hooks = hooks or {}
    W, H, grid = mp["W"], mp["H"], mp["grid"]
    BIG = "biomes" in mp
    PW, PH = W * T, H * T
    cell = lambda x, y: grid[y][x] if 0 <= x < W and 0 <= y < H else " "

    if BIG:
        is_void = lambda x, y: not (0 <= x < W and 0 <= y < H) or grid[y][x] in "vK"
    else:
        is_void = lambda x, y: not (0 <= x < W and 0 <= y < H) or min(x, y, W - 1 - x, H - 1 - y) == 0
    vm_cells = np.array([[is_void(x, y) for x in range(W)] for y in range(H)])
    vd = np.full((H, W), 9)
    cur = vm_cells.copy()
    for k in range(5):
        vd[cur & (vd == 9)] = k
        cur = dilate(cur)
    edge_of = lambda x, y: int(vd[y, x])                       # cells to the nearest void
    river_x = mp.get("river_x", 35)
    # ---- biome per tile (river columns / map rim take the nearest district)
    bm = np.full((H, W), -1, int)
    if BIG:
        bm = np.array([[int(ch) for ch in row] for row in mp["biomes"]])
    for d in ([] if BIG else mp["districts"]):
        bm[d["y1"]:d["y2"] + 1, d["x1"]:d["x2"] + 1] = BIOME_IDS.index(DISTRICT_BIOME[d["id"]])
    base = bm.copy()
    for y in range(H):
        for x in range(W):
            if base[y, x] >= 0:
                continue
            bm[y, x] = 0
            for r in range(1, max(W, H)):
                look = {"L": base[y, x - r] if x - r >= 0 else -1, "R": base[y, x + r] if x + r < W else -1,
                        "U": base[y - r, x] if y - r >= 0 else -1, "D": base[y + r, x] if y + r < H else -1}
                hit = [look[k] for k in ("UDLR" if y in (0, H - 1) else "LRUD" if x < 35 else "RLUD") if look[k] >= 0]
                if hit:
                    bm[y, x] = hit[0]
                    break
    yy, xx = np.mgrid[0:PH, 0:PW]
    warp = mp.get("biome_warp", 46)
    if BIG:
        wx = (fbm(PW, PH, 9, 6, seed + 3, 2) - 0.5) * warp * 1.7 + (fbm(PW, PH, 36, 24, seed + 5, 2) - 0.5) * warp * 0.5
        wy = (fbm(PW, PH, 9, 6, seed + 4, 2) - 0.5) * warp * 1.7 + (fbm(PW, PH, 36, 24, seed + 6, 2) - 0.5) * warp * 0.5
    else:
        wx = (fbm(PW, PH, 30, 18, seed + 3, 2) - 0.5) * warp
        wy = (fbm(PW, PH, 30, 18, seed + 4, 2) - 0.5) * warp
    px_b = bm[np.clip(((yy + wy) // T).astype(int), 0, H - 1), np.clip(((xx + wx) // T).astype(int), 0, W - 1)]

    log("ground ...")
    ground = np.zeros((PH, PW, 4), np.uint8)
    for i, b in enumerate(BIOME_IDS):
        sel = px_b == i
        if sel.any():
            ys_, xs_ = np.nonzero(sel)
            y0, y1, x0, x1 = ys_.min(), ys_.max() + 1, xs_.min(), xs_.max() + 1
            layer = paint_ground(x1 - x0, y1 - y0, b, seed=seed * 5 + i * 13, wrap=False)
            sub = sel[y0:y1, x0:x1]
            ground[y0:y1, x0:x1][sub] = layer[sub]
    world = Image.fromarray(ground, "RGBA")

    # ---- flower tiles (micro flowers painted into the ground)
    wa = np.array(world)
    for y in range(H):
        for x in range(W):
            if grid[y][x] != "f":
                continue
            r = _rng(x, y, 7)
            cols = FLOWER_COLORS[BIOME_IDS[bm[y, x]]]
            for _ in range(int(r.integers(4, 8))):
                fx_, fy_ = x * T + int(r.integers(2, 30)), y * T + int(r.integers(3, 30))
                c = cols[int(r.integers(0, len(cols)))]
                for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                    wa[fy_ + dy, fx_ + dx] = (*c, 255)
                wa[fy_, fx_] = (255, 214, 90, 255)
    world = Image.fromarray(wa, "RGBA")

    # ---- ground decals: rift cracks everywhere (denser eastward), lava cracks on Ember Reach
    for y in range(H):
        for x in range(W):
            if grid[y][x] in "gf" and not is_void(x, y) and bm[y, x] < 5 and _rng(x, y, 31).random() < 0.015 + 0.11 * (x / W) ** 1.7:
                blit(world, lib["rift_crack_" + "abcd"[int(_rng(x, y, 32).integers(0, 4))]].image(), x * T, y * T)
    for y in range(H):
        for x in range(W):
            if grid[y][x] in "gf" and BIOME_IDS[bm[y, x]] == "ember" and _rng(x, y, 11).random() < 0.07:
                blit(world, lib["lava_crack_" + "ab"[int(_rng(x, y, 12).integers(0, 2))]].image(), x * T, y * T)

    if "post_ground" in hooks:                                          # terraces etc. raise parts of the ground
        hooks["post_ground"](world, dict(px_b=px_b, bm=bm, grid=grid, vd=vd, W=W, H=H, lib=lib))

    # ---- the rim of the broken dimension: void pixels get the world-space background, then the
    # ---- rim tiles (rock lip, glowing seam, halo) go on top
    vmask = np.zeros((PH, PW), bool)
    rim_tiles = []
    for vy in range(H + 1):
        for vx in range(W + 1):
            bits = sum(b for b, (cx_, cy_) in ((1, (vx - 1, vy - 1)), (2, (vx, vy - 1)), (4, (vx, vy)), (8, (vx - 1, vy)))
                       if is_void(cx_, cy_))
            if bits:
                x0, y0 = vx * T - T // 2, vy * T - T // 2
                mk = np.ones((T, T), bool) if bits == 15 else void_mask(bits)
                sx0, sy0, sx1, sy1 = max(0, -x0), max(0, -y0), min(T, PW - x0), min(T, PH - y0)
                if sx1 > sx0 and sy1 > sy0:
                    vmask[y0 + sy0:y0 + sy1, x0 + sx0:x0 + sx1] |= mk[sy0:sy1, sx0:sx1]
                if bits != 15:
                    rim_tiles.append((bits, x0, y0))
    bg = hooks["background"](PW, PH) if "background" in hooks else void_background(PW, PH, seed + 3)
    wa = np.array(world)
    wa[vmask] = bg[vmask]
    world = Image.fromarray(wa, "RGBA")
    for bits, x0, y0 in rim_tiles:
        blit(world, lib[f"void_{bits:02d}"].image(), x0, y0)
    if "post_void" in hooks:                                            # cliff faces under island edges
        hooks["post_void"](world, dict(vmask=vmask, px_b=px_b, bm=bm, grid=grid, vd=vd, W=W, H=H, lib=lib))

    plaza = next(d for d in mp["districts"] if d["id"] == "plaza")
    deck_rects = mp.get("deck_rects") or [(plaza["x1"] - 1, plaza["y1"] - 1, plaza["x2"] + 1, plaza["y2"] + 1)]

    # ---- dual-grid materials (drawn on vertices, half a tile off the cell grid)
    log("water / paths ...")
    for name, kinds in (("river", "wbk"), ("pavers", "p")):
        for vy in range(H + 1):
            for vx in range(W + 1):
                bits = ((cell(vx - 1, vy - 1) in kinds) * 1 + (cell(vx, vy - 1) in kinds) * 2 +
                        (cell(vx, vy) in kinds) * 4 + (cell(vx - 1, vy) in kinds) * 8)
                if bits:
                    mat = name
                    if name == "pavers" and any(a_ <= vx <= c_ and b_ <= vy <= d_ for a_, b_, c_, d_ in deck_rects):
                        mat = "deck"                      # Waystation Deck is metal plating, not old cobble
                    blit(world, lib[f"{mat}_{bits:02d}"].image(), vx * T - T // 2, vy * T - T // 2)

    # ---- lily pads on the ponds (not the river band)
    for y in range(H):
        for x in range(W):
            if grid[y][x] == "w" and abs(x - river_x) > 4 and all(cell(x + dx, y + dy) in "wb" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                r = _rng(x, y, 21)
                if r.random() < 0.34:
                    blit(world, lib["lily_" + "abc"[int(r.integers(0, 3))]].image(), x * T + int(r.integers(2, 16)), y * T + int(r.integers(2, 16)))

    # ---- bridges, cliffs
    for y in range(H):
        for x in range(W):
            c = grid[y][x]
            if c == "b":
                k = "start" if cell(x - 1, y) != "b" else "end" if cell(x + 1, y) != "b" else "mid"
                blit(world, lib[f"bridge_{k}"].image(), x * T, y * T)
            elif c == "c":
                m = sum(b for b, (dx, dy) in ((1, (0, -1)), (2, (1, 0)), (4, (0, 1)), (8, (-1, 0)))
                        if cell(x + dx, y + dy) == "c")
                blit(world, lib[f"cliff_{m:02d}"].image(), x * T, y * T)

    if "post_terrain" in hooks:                                         # bridges over the void, ramps, supports
        hooks["post_terrain"](world, dict(vmask=vmask, px_b=px_b, bm=bm, grid=grid, vd=vd, W=W, H=H, lib=lib))

    # ---- sprites (y-sorted) + light pools
    log("trees / props ...")
    items, glows = [], []                        # items: (foot_y, image, x, y)

    decor = []                                   # ground-level dressing (tufts, pebbles...) that a ground-only bake keeps

    def put_foot(name, foot_y, cx, key=None):
        sp = lib[name]
        it = (foot_y, sp.image(), cx - FRONT_X.get(key or name, sp.w // 2), foot_y - FOOT[key or name])
        items.append(it)
        if name.startswith(("tuft", "tall_grass", "pebbles", "flowers", "reeds")):
            decor.append(it)

    def put_anchor(sp, cx, by, jx=0, jy=0):
        items.append((by + jy, sp.image(), cx - sp.w // 2 + jx, by + jy - (sp.h - 5)))

    def light(cx, cy, kind="glow_warm"):
        glows.append((lib[kind].image(), cx - 32, cy - 32))

    by_species = {}
    for name, sp in lib.items():
        pre, _, suf = name.rpartition("_")
        if pre in SPECIES and len(suf) == 1:
            by_species.setdefault(pre, []).append(sp)

    near_water = lambda x, y: any(cell(x + dx, y + dy) in "wb" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    for y in range(H):
        for x in range(W):
            c = grid[y][x]
            b = BIOME_IDS[bm[y, x]]
            cx, fy = x * T + T // 2, (y + 1) * T - 2
            r = _rng(x, y, 1)
            if c == "T":
                if not BIG and edge_of(x, y) == 0:
                    if r.random() < 0.10:                                  # chunks breaking off the rim
                        sp = lib["float_shard_" + "abc"[int(r.integers(0, 3))]]
                        items.append((y * T + 30, sp.image(), cx - sp.w // 2 + int(r.integers(-6, 7)), y * T - 28 + int(r.integers(-8, 8))))
                    continue
                mix = BLOCKERS[b]
                pick = r.random() * sum(w_ for _, w_ in mix)
                kind, acc = "tree", 0
                for k_, w_ in mix:
                    acc += w_
                    if pick < acc:
                        kind = k_
                        break
                if kind != "tree":
                    name = BLOCKER_SPRITES[kind][int(r.integers(0, len(BLOCKER_SPRITES[kind])))]
                    put_foot(name, fy, cx + int(r.integers(-4, 5)))
                    if kind == "pylon_live":
                        light(cx, fy - 34, "glow_cool")
                    continue
                species = TREE_GROUPS[b][int(r.integers(0, len(TREE_GROUPS[b])))]
                if near_water(x, y) and b in ("green", "amber") and r.random() < 0.5:
                    species = "willow"
                opts = by_species[species]
                if edge_of(x, y) > 3 or BIG and edge_of(x, y) > 1:
                    opts = [o for o in opts if o.w <= 84] or opts
                sp = opts[int(r.integers(0, len(opts)))]
                jx, jy = int(r.integers(-5, 6)), int(r.integers(-3, 4))
                put_anchor(sp, cx, y * T + 30, jx, jy)
                if species == "burning":
                    light(cx + jx, y * T + 20 + jy)
                if species in ("shard", "spire", "glowcap") and r.random() < 0.5:
                    items.append((y * T + 31 + jy, lib["glint_f2"].image(), cx + jx - 8 + int(r.integers(-10, 10)),
                                  y * T + 30 + jy - sp.h + 10 + int(r.integers(0, 14))))
            elif c == "r":
                n = int(_rng(x, y, 2).integers(1, 6))
                col = {"teal": (1, 3), "purple": (2, 5), "blue": (4,)}[ROCK_COLOR[b]]
                sp = lib[f"boulder_{ROCK_COLOR[b]}_{col[n % len(col)]}"]
                items.append((y * T + 28, sp.image(), x * T, y * T))
            elif c in "MN":
                put_foot("gate_closed", fy, cx)
                horiz = cell(x - 1, y) == "c"
                for tx, ty in ([(x - 1, y + 1), (x + 1, y + 1)] if horiz else [(x - 1, y - 1), (x - 1, y + 1)]):
                    put_foot("torch_f0", (ty + 1) * T - 2, tx * T + T // 2)
                    light(tx * T + T // 2, (ty + 1) * T - 22)
            elif c in "gf":
                # ground dressing: tufts, pebbles, flower patches, reeds on the banks
                ox, oy = int(r.integers(4, 26)), int(r.integers(10, 28))
                roll = r.random()
                if near_water(x, y) and roll < 0.55 and b in ("green", "amber", "shard"):
                    sx = 8 if cell(x + 1, y) in "wb" else -8 if cell(x - 1, y) in "wb" else 0
                    put_foot(f"reeds_{'abc'[int(r.integers(0, 3))]}", y * T + oy + 6, cx + sx + int(r.integers(-6, 6)), "reeds")
                elif b in TUFT_RAMP and roll < 0.13:
                    n = TUFT_RAMP[b]
                    opts = [k for k in lib if k.rpartition("_")[0] == n and len(k.rpartition("_")[2]) == 1]
                    put_foot(opts[int(r.integers(0, len(opts)))], y * T + oy, x * T + ox, "tuft")
                elif b in ("green", "amber", "shard") and roll < 0.17:
                    put_foot("tall_grass_" + "ab"[int(r.integers(0, 2))], y * T + oy, x * T + ox, "tall_grass")
                elif roll > 0.975:
                    put_foot("pebbles_" + "abc"[int(r.integers(0, 3))], y * T + oy, x * T + ox, "pebbles")
                elif c == "f" and roll < 0.5:
                    put_foot("flowers_" + ("pink", "white", "yellow", "blue")[int(r.integers(0, 4))], y * T + oy, x * T + ox, "flowers")
                elif b == "shard" and roll < 0.2:
                    items.append((y * T + oy, lib["fireflies_f1"].image(), x * T, y * T))

    for bd in mp["buildings"]:
        name = BUILDING_SPRITE[bd["id"]]
        put_foot(name, (bd["y"] + bd["h"]) * T - 2, bd["x"] * T + bd["w"] * T // 2)
    for pr in mp["props"]:
        name = PROP_SPRITE[pr["kind"]]
        fy, cx = (pr["y"] + pr["h"]) * T - 2, pr["x"] * T + pr["w"] * T // 2
        if name == "planter" and any(b["x"] + b["w"] == pr["x"] and b["y"] <= pr["y"] < b["y"] + b["h"] + 1 for b in mp["buildings"]):
            cx += 22                                         # clear of the building's new right-hand side
        put_foot(name, fy, cx)
        if name == "lamp":
            light(cx + 8, fy - 6)
        if name == "cave":                                             # braziers flank each cave mouth
            for sx in (-1, pr["w"]):
                bx = (pr["x"] + sx) * T + T // 2 + (14 if sx > 0 else 0)
                put_foot("brazier_f0", fy - 2, bx)
                light(bx, fy - 20)
    for e in mp["entities"]:
        cx, fy = e["x"] * T + T // 2, (e["y"] + 1) * T - 2
        if e["type"] == "chest":
            put_foot("chest_closed", fy, cx)
        elif e["type"] == "pad":
            on = e["id"] in ("pad-plaza", "pad-farm", "pad-park")
            put_foot("pad_on" if on else "pad_off", fy, cx)
            if on:
                light(cx, fy - 8, "glow_cool")
        elif e["type"] == "sign":
            put_foot("terminal", fy, cx)
        elif e["type"] == "puzzle":
            put_foot(PUZZLE_SPRITE[e["id"]], fy, cx)
    for e in mp["entities"]:                                             # Power Cores beside the zone pads
        if e["type"] == "pad" and e["id"] in ("pad-plaza", "pad-farm", "pad-den", "pad-core"):
            lit = e["id"] in ("pad-den", "pad-core")
            for dx in (-3, 3, -4, 4):
                tx, ty = e["x"] + dx, e["y"]
                if cell(tx, ty) in "gf":
                    put_foot("core_shrine_lit_f0" if lit else "core_shrine_dim", (ty + 1) * T - 2, tx * T + T // 2)
                    if lit:
                        light(tx * T + T // 2, (ty + 1) * T - 24, "glow_cool")
                    break
    for tx, ty in ((5, 40), (12, 40), (2, 38), (16, 40)):               # a campfire near the start
        if cell(tx, ty) in "gf":
            put_foot("campfire_f0", (ty + 1) * T - 2, tx * T + T // 2)
            light(tx * T + T // 2, (ty + 1) * T - 12)
            break

    if mp.get("ground_only"):                                           # the game draws trees/props/buildings itself
        for _, im, x, y in sorted(decor, key=lambda t: t[0]):
            blit(world, im, x, y)
        return world
    if "extra" in hooks:                                                # landmarks and route furniture
        hooks["extra"](dict(items=items, glows=glows, put_foot=put_foot, put_anchor=put_anchor, light=light,
                            lib=lib, grid=grid, bm=bm, vd=vd, W=W, H=H, by_species=by_species))
    for im, x, y in glows:                                               # light pools sit on the ground
        blit(world, im, x, y)
    for _, im, x, y in sorted(items, key=lambda t: t[0]):
        blit(world, im, x, y)
    return world
