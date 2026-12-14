"""Cut the six pet lines (art-src/pets/<species>.webp, three evolution stages side by side) into game sprite sheets.

    python scripts/pets/build_pets.py            # writes public/assets/arena/pet-*.png and src/arena/sprites/manifest.pets.json
    python scripts/pets/build_pets.py --preview  # also writes art-src/pets/preview.png

Per species and stage: a battle sheet (4 x 4 frames of 64 x 64) and a map sheet (4 x 4 frames of 48 x 48). Battle rows are idle, walk, attack, hurt. Map rows are front, left, right, back. Each stage is scaled to a set size, so a pet visibly grows as it evolves. The source art faces right.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sprite_motion import directional_sheet, sheet as motion_sheet
from supplied_sheets import SOURCE as SUPPLIED_SOURCE, animations as supplied_animations, world_sheets

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "pets"
OUT = ROOT / "public" / "assets" / "arena"
MANIFEST = ROOT / "src" / "arena" / "sprites" / "manifest.pets.json"
SPECIES = ["bitbug", "datapup", "neuron-newt", "format-ferret", "role-chameleon", "step-snail"]
FLYING = {"bitbug"}
CRAWLING = {"step-snail"}
BATTLE = dict(frame=64, sizes=[40, 52, 62], margin=1)      # frame, the longest side at each stage
WORLD = dict(frame=48, sizes=[28, 36, 44], margin=2)
OUTLINE = (35, 22, 48)


def split_stages(a: np.ndarray):
    """The three creatures: cut at the emptiest column near each third of the image."""
    al = (a[..., 3] > 40)
    cols = al.sum(axis=0).astype(float)
    cols = ndi.uniform_filter1d(cols, 9)
    W = a.shape[1]
    xs = np.where(al.any(axis=0))[0]
    lo, hi = xs.min(), xs.max()
    span = hi - lo
    cuts = []
    for frac, w in ((0.2, 0.09), (0.58, 0.09)):
        c = lo + span * frac
        x0, x1 = int(c - span * w), int(c + span * w)
        cuts.append(x0 + int(np.argmin(cols[x0:x1])))
    edges = [0, cuts[0], cuts[1], W]
    out = []
    for i in range(3):
        sub = a[:, edges[i]:edges[i + 1]].copy()
        m = ndi.binary_opening(sub[..., 3] > 40, iterations=2)
        ys, xs2 = np.where(m)
        # keep the creature's own pixels: drop small floating specks far from the body
        lab, n = ndi.label(ndi.binary_dilation(m, iterations=6))
        if n > 1:
            sizes = ndi.sum(m, lab, range(1, n + 1))
            keep = lab == (1 + int(np.argmax(sizes)))
            sub[..., 3] = np.where(keep | ndi.binary_dilation(keep, iterations=40) & (sub[..., 3] > 40) & (sub[..., 3] > 0), sub[..., 3], 0)
            m = sub[..., 3] > 40
            ys, xs2 = np.where(m)
        out.append(sub[ys.min():ys.max() + 1, xs2.min():xs2.max() + 1])
    return out


def area_resize(img: np.ndarray, w: int, h: int) -> np.ndarray:
    """Premultiplied area average, so transparent pixels never darken the edge."""
    f = img.astype(np.float64)
    a = f[..., 3:4] / 255.0
    pm = np.concatenate([f[..., :3] * a, f[..., 3:4]], axis=2)
    im = Image.fromarray(pm.astype(np.float32), mode=None) if False else None
    chans = []
    for c in range(4):
        chans.append(np.array(Image.fromarray(pm[..., c].astype(np.float32), mode="F").resize((w, h), Image.BOX)))
    pm2 = np.stack(chans, axis=2)
    al = np.clip(pm2[..., 3:4], 0, 255) / 255.0
    rgb = np.where(al > 0.01, pm2[..., :3] / np.maximum(al, 0.01), 0)
    out = np.zeros((h, w, 4), np.uint8)
    out[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[..., 3] = np.where(al[..., 0] >= 0.5, 255, 0)
    return out


def quantize(img: np.ndarray, colors: int = 28) -> np.ndarray:
    solid = img[..., 3] > 0
    rgb = Image.fromarray(img[..., :3], "RGB")
    q = np.array(rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB"))
    out = img.copy()
    out[solid, :3] = q[solid]
    return out


def add_outline(img: np.ndarray) -> np.ndarray:
    al = img[..., 3] > 0
    L = img[..., :3].astype(int).mean(axis=2)
    H, W = al.shape
    ring = np.zeros_like(al)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.zeros_like(al)
        lig = np.zeros_like(al)
        ys, yd = slice(max(0, dy), H + min(0, dy)), slice(max(0, -dy), H + min(0, -dy))
        xs, xd = slice(max(0, dx), W + min(0, dx)), slice(max(0, -dx), W + min(0, -dx))
        sh[yd, xd] = al[ys, xs]
        lig[yd, xd] = (al & (L > 70))[ys, xs]
        ring |= (~al) & sh & lig
    out = img.copy()
    out[ring] = (*OUTLINE, 255)
    return out


def fit(creature: np.ndarray, longest: int) -> np.ndarray:
    h, w = creature.shape[:2]
    s = longest / max(h, w)
    nw, nh = max(1, round(w * s)), max(1, round(h * s))
    # shrink in two steps (area), so thin parts keep their weight
    small = quantize(area_resize(creature, nw, nh))
    return small


def place(sprite: np.ndarray, frame: int, margin: int, dy: int = 0, dx: int = 0) -> np.ndarray:
    out = np.zeros((frame, frame, 4), np.uint8)
    h, w = sprite.shape[:2]
    x0 = (frame - w) // 2 + dx
    y0 = frame - margin - h + dy
    for y in range(h):
        for x in range(w):
            if sprite[y, x, 3] and 0 <= y0 + y < frame and 0 <= x0 + x < frame:
                out[y0 + y, x0 + x] = sprite[y, x]
    return out


def sheet(sprite: np.ndarray, spec: dict, species: str, view: str, stage: int) -> tuple[np.ndarray, dict]:
    f, m = spec["frame"], spec["margin"]
    base = Image.fromarray(place(sprite, f, m), 'RGBA')
    motion = "fly" if species in FLYING else "crawl" if species in CRAWLING else "walk"
    image, anims = directional_sheet(base, step=2, motion=motion, species=species, stage=stage) if view == 'world' else motion_sheet(base, step=2, fps=4, motion=motion, creature=species)
    return np.asarray(image), anims


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"sprites": {}}
    prev_rows = []
    for sid in SPECIES:
        a = np.array(Image.open(SRC / f"{sid}.webp").convert("RGBA"))
        stages = split_stages(a)
        supplied_world = world_sheets(sid) if (SUPPLIED_SOURCE / f'{sid}.png').exists() else None
        prev = []
        for st, cr in enumerate(stages):
            for view, spec in (("battle", BATTLE), ("world", WORLD)):
                if view == 'world' and supplied_world is not None:
                    sh, anims = np.asarray(supplied_world[st]), supplied_animations()
                else:
                    spr = add_outline(fit(cr, spec["sizes"][st]))
                    sh, anims = sheet(spr, spec, sid, view, st)
                name = f"pet-{sid}-{st}-{view}"
                Image.fromarray(sh).save(OUT / f"{name}.png")
                f = spec["frame"]
                manifest["sprites"][name] = {"src": f"/assets/arena/{name}.png", "frameW": f, "frameH": f, "sheetW": f * 4, "sheetH": f * 4,
                                              "anims": anims}
                if view == "battle":
                    prev.append(sh[:64, :64])
                else:
                    prev.append(np.pad(sh[:48, :48], ((0, 16), (0, 16), (0, 0))))
        if supplied_world is not None:
            # One reviewable 4-column × 12-row sheet per pet, at the exact
            # pixel size used by the world renderer (three stages stacked).
            game_sheets = SRC / 'game-sheets'
            game_sheets.mkdir(parents=True, exist_ok=True)
            combined = Image.new('RGBA', (48 * 4, 48 * 4 * 3))
            for st, stage_sheet in enumerate(supplied_world):
                combined.alpha_composite(stage_sheet, (0, st * 48 * 4))
            combined.save(game_sheets / f'{sid}.png')
        prev_rows.append(np.concatenate(prev, axis=1))
    MANIFEST.write_text(json.dumps(manifest, indent=1), encoding="utf8")
    print("wrote", len(manifest["sprites"]), "sheets")
    if args.preview:
        sheet_img = np.concatenate(prev_rows, axis=0)
        bg = Image.new("RGBA", (sheet_img.shape[1], sheet_img.shape[0]), (96, 150, 90, 255))
        bg.alpha_composite(Image.fromarray(sheet_img))
        bg.resize((bg.width * 3, bg.height * 3), Image.NEAREST).save(SRC / "preview.png")
        print("preview", bg.size)


if __name__ == "__main__":
    main()
