"""Registry -> packed atlas -> index -> labelled previews.

Each section builder returns [(name, Sprite)]. To change ONE sprite, edit its
builder line below (or its function in terrain/trees/props) and re-run.
"""
from __future__ import annotations

import json
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFont, PngImagePlugin

from . import buildings, decor, fx, islands, monuments, props, tech, terrain, trees
from .palette import P

T = 32
COLS = 24


# ------------------------------------------------------------------ section builders
def sec_ground(**_):
    out = []
    for b in terrain.BIOMES:
        for v in range(4):
            out.append((f"grass_{b}_{v + 1}", terrain.grass_tile(b, v)))
    return out


def sec_water(**_):
    return [(f"river_{m:02d}", terrain.water_tile(m)) for m in range(1, 16)]


def sec_path(**_):
    return ([(f"pavers_{m:02d}", terrain.path_tile(m)) for m in range(1, 16)] +
            [(f"deck_{m:02d}", terrain.path_tile(m, "deck")) for m in range(1, 16)])


def sec_void(**_):
    return [(f"void_{m:02d}", terrain.void_tile(m)) for m in range(1, 16)]


def sec_tech(**_):
    return [("pylon_dead", tech.pylon(False)), ("pylon_live_f0", tech.pylon(True, 0)), ("pylon_live_f1", tech.pylon(True, 1)),
            ("pylon_live_f2", tech.pylon(True, 2)), ("pylon_live_f3", tech.pylon(True, 3)),
            ("scrap_a", tech.scrap_heap(0)), ("scrap_b", tech.scrap_heap(1)), ("scrap_c", tech.scrap_heap(2)),
            ("crates_a", tech.crate_stack(0)), ("crates_b", tech.crate_stack(1)), ("cable_spool", tech.cable_spool()),
            ("rack_a", tech.wrecked_rack(0)), ("rack_b", tech.wrecked_rack(1)),
            ("float_shard_a", tech.floating_shard(0)), ("float_shard_b", tech.floating_shard(1)), ("float_shard_c", tech.floating_shard(2)),
            ("core_lit_f0", tech.power_core(True, 0)), ("core_lit_f1", tech.power_core(True, 1)),
            ("core_lit_f2", tech.power_core(True, 2)), ("core_lit_f3", tech.power_core(True, 3)),
            ("core_dim", tech.power_core(False)),
            ("rift_crack_a", tech.rift_crack(0)), ("rift_crack_b", tech.rift_crack(1)), ("rift_crack_c", tech.rift_crack(2, True)),
            ("rift_crack_d", tech.rift_crack(3, True))]


def sec_cliff(**_):
    return [(f"cliff_{m:02d}", terrain.cliff_tile(m)) for m in range(16)]


def sec_terrain_misc(**_):
    out = [("bridge_start", terrain.bridge_tile("start")), ("bridge_mid", terrain.bridge_tile("mid")),
           ("bridge_end", terrain.bridge_tile("end")),
           ("gate_closed", terrain.gate_tile(False)), ("gate_open", terrain.gate_tile(True))]
    for i, c in enumerate(("teal", "purple", "teal", "blue", "purple")):
        out.append((f"boulder_{c}_{i + 1}", terrain.boulder(i, c)))
    return out


def sec_trees(tree_seed=0, **_):
    return [(name, sp) for name, _, sp in trees.roster(tree_seed)]


def sec_buildings(**_):
    out = [("lab", buildings.lab()), ("kiosk", monuments.kiosk()), ("cave", monuments.cave()),
           ("breach_dome", monuments.breach_dome()), ("greenhouse", monuments.greenhouse()),
           ("solar", monuments.solar()), ("obelisk", monuments.obelisk()),
           ("core_shrine_dim", monuments.core_shrine(False))]
    out += [(f"core_shrine_lit_f{f}", monuments.core_shrine(True, f)) for f in range(4)]
    return out


def sec_props(**_):
    return [("lamp", fx.lantern_post(0)), ("planter", props.planter()), ("billboard", props.billboard()),
            ("relay", props.relay()), ("terminal", props.terminal()), ("signpost", props.signpost()),
            ("chest_closed", props.chest(False)), ("chest_open", props.chest(True)),
            ("pad_off", props.pad(False)), ("pad_on", props.pad(True)),
            ("puzzle_power", props.puzzle("power")), ("puzzle_power_ok", props.puzzle("power", True)),
            ("puzzle_security", props.puzzle("security")), ("puzzle_security_ok", props.puzzle("security", True)),
            ("puzzle_blackout", props.puzzle("blackout")), ("puzzle_blackout_ok", props.puzzle("blackout", True)),
            ("stump", props.stump()), ("log", props.log()), ("mushrooms", props.mushrooms())]


def sec_fx(tree_seed=0, **_):
    out = []
    for f in range(4):
        out.append((f"lantern_f{f}", fx.lantern_post(f)))
    for f in range(4):
        out.append((f"torch_f{f}", fx.torch_stand(f)))
    for f in range(4):
        out.append((f"brazier_f{f}", fx.brazier(f)))
    for f in range(4):
        out.append((f"campfire_f{f}", fx.campfire(f)))
    for size in ("l", "m", "s"):
        for f in range(4):
            out.append((f"flame_{size}_f{f}", fx.flame_sprite(size, f)))
    for f in range(1, 4):                                  # frames 1-3 of the first burning tree
        out.append((f"burning_a_f{f}", trees.make_tree("burning", 71 + tree_seed, 72, 96, frame=f)))
    for f in range(4):
        out.append((f"embers_f{f}", fx.embers(f)))
    for f in range(4):
        out.append((f"smoke_f{f}", fx.smoke(f)))
    for f in range(4):
        out.append((f"fireflies_f{f}", fx.fireflies(f)))
    for f in range(4):
        out.append((f"glint_f{f}", fx.glint(f)))
    out += [("lava_crack_a", fx.lava_crack(0)), ("lava_crack_b", fx.lava_crack(1)),
            ("glow_warm", fx.glow_decal("warm")), ("glow_cool", fx.glow_decal("cool"))]
    return out


def sec_decor(**_):
    out = [(f"reeds_{c}", decor.reeds(i)) for i, c in enumerate("abc")]
    out += [(f"tuft_{c}", decor.tuft(i)) for i, c in enumerate("abcd")]
    out += [(f"tuft_amber_{c}", decor.tuft(i, "grass_dry")) for i, c in enumerate("ab")]
    out += [(f"tall_grass_{c}", decor.tall_grass(i)) for i, c in enumerate("ab")]
    out += [(f"pebbles_{c}", decor.pebbles(i)) for i, c in enumerate("abc")]
    out += [(f"lily_{c}", decor.lily(i)) for i, c in enumerate("abc")]
    out += [(f"flowers_{c}", decor.flower_patch(c, i)) for i, c in enumerate(("pink", "white", "yellow", "blue"))]
    return out


def sec_sides(**_):
    return [("ice_tower_a", islands.ice_tower(0)), ("ice_tower_b", islands.ice_tower(1)), ("ice_tower_c", islands.ice_tower(2)),
            ("gantry", islands.gantry()), ("vent_f0", islands.vent(0)), ("vent_f1", islands.vent(1)), ("gear", islands.gear()),
            ("foundry", islands.foundry()), ("sanctum_gate", islands.sanctum_gate()), ("pillar_a", islands.pillar(0)),
            ("pillar_b", islands.pillar(1)), ("lock_gate", islands.lock_gate()),
            ("coolant_tank", islands.coolant_tank()), ("pump_house", islands.pump_house()), ("reactor", islands.reactor())]


SECTIONS = [
    ("ground", "GROUND  seamless grass, 4 per district (3-4 have flowers)", sec_ground),
    ("water", "WATER  dual-grid autotile, bits 1=NW 2=NE 4=SE 8=SW", sec_water),
    ("path", "PATH  dual-grid cobble pavers + metal deck plating, same bit layout", sec_path),
    ("void", "VOID RIM  dual-grid edge of the broken dimension (replaces the tree wall)", sec_void),
    ("tech", "RUINED TECH & THE FRACTURE  pylons, scrap, wrecks, shards, Power Core, rift cracks", sec_tech),
    ("cliff", "CLIFF  bits 1=N 2=E 4=S 8=W neighbours that are cliff", sec_cliff),
    ("misc", "BRIDGE / GATE / BOULDERS", sec_terrain_misc),
    ("trees", "TREES  anchor = trunk base, each is a different seed + size", sec_trees),
    ("buildings", "BUILDINGS & BIG SCENERY", sec_buildings),
    ("props", "PROPS & INTERACTABLES  (lamp = hook lantern)", sec_props),
    ("fx", "FIRE & LIGHT FX  4-frame animations, glow pools, embers, lava", sec_fx),
    ("sides", "SIDE AREAS  Frostspire towers, Undercity industry, Sanctum gate, Salvage lock", sec_sides),
    ("decor", "GROUND DECOR  reeds, tufts, pebbles, lily pads, flower patches", sec_decor),
]


# ------------------------------------------------------------------ packing
def coord(cx, cy):
    return f"{chr(65 + cx)}{cy + 1}"


def build(tree_seed=0, only=None):
    """-> (atlas Image, index dict, placements [(section, name, sprite, cx, cy)])."""
    placed, cy = [], 0
    section_rows = {}
    for key, title, fn in SECTIONS:
        items = fn(tree_seed=tree_seed)
        cx = shelf = 0
        start = cy
        for name, sp in items:
            cw, ch = math.ceil(sp.w / T), math.ceil(sp.h / T)
            if cx + cw > COLS:
                cy += shelf
                cx = shelf = 0
            placed.append((key, name, sp, cx, cy))
            cx += cw
            shelf = max(shelf, ch)
        cy += shelf
        section_rows[key] = (start, cy)
    atlas = Image.new("RGBA", (COLS * T, cy * T))
    index = {}
    for key, name, sp, cx, cy_ in placed:
        atlas.alpha_composite(sp.image(), (cx * T, cy_ * T))
        entry = {"name": name, "section": key, "x": cx * T, "y": cy_ * T, "w": sp.w, "h": sp.h}
        if key == "trees":
            entry["anchor"] = [sp.w // 2, sp.h - trees.ANCHOR_PAD]
        index[coord(cx, cy_)] = entry
    return atlas, index, placed, section_rows


# ------------------------------------------------------------------ previews
def _font(size):
    return ImageFont.load_default(size=size)


def preview(placed, section_rows, scale=4, only=None, legend=True):
    """Nearest-neighbour preview with a labelled 32px grid (A1, B2 ...)."""
    sections = [s for s in SECTIONS if only is None or s[0] in only]
    head = 44
    f_sec, f_lab, f_leg = _font(24), _font(13), _font(14)
    cell = T * scale
    y_off, bands = 0, {}
    for key, title, _ in sections:
        r0, r1 = section_rows[key]
        bands[key] = (y_off, r0, r1)
        y_off += head + (r1 - r0) * cell
    names = [(coord(cx, cy), n) for k, n, sp, cx, cy in placed if only is None or k in only]
    legend_h = 0
    if legend:
        per = max(1, (COLS * cell) // 300)
        legend_h = 40 + math.ceil(len(names) / per) * 18 + 20
    img = Image.new("RGBA", (COLS * cell, y_off + legend_h), (22, 22, 34, 255))
    d = ImageDraw.Draw(img)
    for key, title, _ in sections:
        oy, r0, r1 = bands[key]
        d.rectangle((0, oy, img.width, oy + head - 6), fill=(36, 36, 58))
        d.text((12, oy + 8), title, font=f_sec, fill=(236, 226, 200))
        top = oy + head
        for r in range(r1 - r0):
            for c in range(COLS):
                col = (44, 44, 66) if (r + c) % 2 else (50, 50, 74)
                d.rectangle((c * cell, top + r * cell, (c + 1) * cell - 1, top + (r + 1) * cell - 1), fill=col)
        for k, n, sp, cx, cy in placed:
            if k != key:
                continue
            big = sp.image().resize((sp.w * scale, sp.h * scale), Image.NEAREST)
            img.alpha_composite(big, (cx * cell, top + (cy - r0) * cell))
        for r in range(r1 - r0 + 1):
            d.line((0, top + r * cell, img.width, top + r * cell), fill=(90, 90, 128, 255), width=1)
        for c in range(COLS + 1):
            d.line((c * cell, top, c * cell, top + (r1 - r0) * cell), fill=(90, 90, 128, 255), width=1)
        for k, n, sp, cx, cy in placed:
            if k != key:
                continue
            lab = coord(cx, cy)
            x, y = cx * cell + 3, top + (cy - r0) * cell + 3
            w = d.textlength(lab, font=f_lab)
            d.rectangle((x - 2, y - 1, x + w + 2, y + 15), fill=(14, 14, 24, 230))
            d.text((x, y), lab, font=f_lab, fill=(255, 224, 140))
    if legend:
        ly = y_off + 10
        d.text((12, ly), "INDEX  (coordinate = top-left cell of each sprite)", font=f_sec, fill=(236, 226, 200))
        per = max(1, (COLS * cell) // 300)
        for i, (c_, n) in enumerate(names):
            x = 12 + (i % per) * 300
            y = ly + 36 + (i // per) * 18
            d.text((x, y), f"{c_:<4} {n}", font=f_leg, fill=(190, 200, 225))
    return img.convert("RGB")


def save_all(out_dir, tree_seed=0):
    atlas, index, placed, rows = build(tree_seed)
    meta = PngImagePlugin.PngInfo()
    meta.add_text("tile_index", json.dumps({"tile_size": T, "cols": COLS, "tiles": index}))
    atlas.save(out_dir / "tilesheet.png", pnginfo=meta)
    (out_dir / "tilesheet_index.json").write_text(json.dumps({"tile_size": T, "cols": COLS, "tiles": index}, indent=1))
    preview(placed, rows).save(out_dir / "preview_sheet_4x.png")
    sec_dir = out_dir / "sections"
    sec_dir.mkdir(exist_ok=True)
    for key, _, _ in SECTIONS:
        preview(placed, rows, only={key}, legend=False).save(sec_dir / f"{key}_4x.png")
    return atlas, index, placed
