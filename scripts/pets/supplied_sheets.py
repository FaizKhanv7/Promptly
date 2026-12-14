"""Convert the six supplied pet sheets to 48 px game sheets.

The supplied rows are front, back, left, right for each of three stages. Each
row has four hand-drawn motion frames. The beetle and ferret sheets each have
11 authored rows; their missing side view is mirrored from the supplied side.
All authored frames are kept, rearranged into the game's down/left/right/up order.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'art-src' / 'pets' / 'supplied-sheets'
FRAME = 48
STAGE_SIZE = (28, 36, 44)
ROW_ORDER = (0, 2, 3, 1)  # source front/back/left/right -> game down/left/right/up
NAMES = ('down', 'left', 'right', 'up')


def _row_bands(sheet: np.ndarray, species: str) -> list[tuple[int, int]]:
    """Find the real row gaps; the 2048 px art is not divided into equal bands."""
    mask = sheet[:, :sheet.shape[1] // 4, 3] >= 190
    labels, count = ndi.label(ndi.binary_dilation(mask, iterations=2))
    areas = np.bincount(labels.ravel())
    rows = []
    for index in range(1, count + 1):
        if areas[index] < 5000:
            continue
        ys = np.where(labels == index)[0]
        rows.append((int(ys.min()), int(ys.max())))
    rows.sort()
    expected = 11 if species in {'bitbug', 'format-ferret'} else 12
    if len(rows) != expected:
        raise ValueError(f'{species}: found {len(rows)} rows, expected {expected}')
    edges = [0] + [(a[1] + b[0]) // 2 for a, b in zip(rows, rows[1:])] + [sheet.shape[0]]
    return list(zip(edges, edges[1:]))


def _cell(sheet: np.ndarray, band: tuple[int, int], col: int) -> Image.Image:
    height, width = sheet.shape[:2]
    x0, x1 = round(col * width / 4), round((col + 1) * width / 4)
    y0, y1 = band
    cell = sheet[y0:y1, x0:x1].copy()
    solid = cell[..., 3] >= 160
    labels, count = ndi.label(ndi.binary_dilation(solid, iterations=2))
    if count == 0:
        raise ValueError(f'empty supplied pet cell at y {y0}:{y1}, column {col}')
    areas = np.bincount(labels.ravel())
    areas[0] = 0
    main = int(areas.argmax())
    main_y, main_x = np.where(labels == main)
    margin = 32
    xlo, xhi = main_x.min() - margin, main_x.max() + margin
    ylo, yhi = main_y.min() - margin, main_y.max() + margin
    keep = labels == main
    # Retain separate flames or sparks belonging to the creature, not the
    # near-transparent flecks scattered through the supplied PNGs.
    for index in range(1, count + 1):
        if index == main or areas[index] < max(35, areas[main] * 0.015):
            continue
        ys, xs = np.where(labels == index)
        if len(xs) and xs.min() <= xhi and xs.max() >= xlo and ys.min() <= yhi and ys.max() >= ylo:
            keep |= labels == index
    cell[..., 3] = np.where(ndi.binary_dilation(keep, iterations=2) & (cell[..., 3] >= 64), cell[..., 3], 0)
    image = Image.fromarray(cell, 'RGBA')
    box = image.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
    if box is None:
        raise ValueError(f'empty cleaned pet cell at y {y0}:{y1}, column {col}')
    return image.crop(box)


def _pixelize(image: Image.Image, width: int, height: int) -> Image.Image:
    image = image.resize((width, height), Image.Resampling.BOX)
    alpha = image.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    rgb = image.convert('RGB').quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    rgb.putalpha(alpha)
    return rgb


def world_sheets(species: str) -> list[Image.Image]:
    source = np.asarray(Image.open(SOURCE / f'{species}.png').convert('RGBA'))
    if source.shape[:2] != (2048, 2048):
        raise ValueError(f'{species}: expected a 2048 × 2048 supplied sheet')
    bands = _row_bands(source, species)
    stages: list[Image.Image] = []
    for stage in range(3):
        out = Image.new('RGBA', (FRAME * 4, FRAME * 4))
        for game_row, source_dir in enumerate(ROW_ORDER):
            if species == 'bitbug' and stage == 1:
                source_row = (4, 6, 6, 5)[game_row]
                mirror = game_row == 2
            elif species == 'format-ferret' and stage == 2:
                source_row = (8, 10, 10, 9)[game_row]
                mirror = game_row == 1
            else:
                source_row = stage * 4 + source_dir - (1 if species == 'bitbug' and stage == 2 else 0)
                mirror = False
            sprites = [_cell(source, bands[source_row], col) for col in range(4)]
            if mirror:
                from PIL import ImageOps
                sprites = [ImageOps.mirror(sprite) for sprite in sprites]
            longest = max(max(sprite.size) for sprite in sprites)
            scale = STAGE_SIZE[stage] / longest
            for col, sprite in enumerate(sprites):
                w = min(FRAME - 4, max(1, round(sprite.width * scale)))
                h = min(FRAME - 2, max(1, round(sprite.height * scale)))
                frame = _pixelize(sprite, w, h)
                out.alpha_composite(frame, (col * FRAME + (FRAME - w) // 2, game_row * FRAME + FRAME - 2 - h))
        stages.append(out)
    return stages


def animations() -> dict:
    return {name: {'row': row, 'frames': 4, 'fps': 6} for row, name in enumerate(NAMES)}
