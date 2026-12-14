"""Make crisp, distinct poses from an existing transparent pixel sprite.

All shifts and resizes use nearest-neighbour pixels. The source drawing stays
the source of truth, so rebuilding mobs or pet evolutions is deterministic.
"""
from PIL import Image, ImageOps
import numpy as np


def pose(source: Image.Image, *, dx=0, dy=0, height=1.0, lean=0, light=0.0, fade=0.0) -> Image.Image:
    frame = source.width
    box = source.getbbox()
    if box is None:
        return source.copy()
    sprite = source.crop(box)
    if height != 1:
        sprite = sprite.resize((sprite.width, max(1, round(sprite.height * height))), Image.Resampling.NEAREST)
    if light or fade:
        pixels = np.array(sprite)
        solid = pixels[..., 3] > 0
        rgb = pixels[..., :3].astype(np.float32)
        if fade:
            gray = rgb.mean(axis=2, keepdims=True)
            rgb = rgb * (1 - fade) + gray * fade
        if light:
            rgb = rgb * (1 - light) + 255 * light
        pixels[solid, :3] = np.clip(rgb[solid], 0, 255).astype(np.uint8)
        sprite = Image.fromarray(pixels, 'RGBA')
    canvas = Image.new('RGBA', source.size)
    left = box[0] + dx
    top = box[3] - sprite.height + dy
    # Lean the upper body while the feet stay planted. Each row is copied whole,
    # keeping the original art pixels and transparent holes intact.
    for y in range(sprite.height):
        shift = round(lean * (1 - y / max(1, sprite.height - 1)))
        strip = sprite.crop((0, y, sprite.width, y + 1))
        canvas.paste(strip, (left + shift, top + y))
    return canvas


def gait(source: Image.Image, phase: int, *, step=2, motion='walk') -> Image.Image:
    """Alternate feet (or outer wings) while keeping the torso continuous."""
    box = source.getbbox()
    if box is None:
        return source.copy()
    x0, y0, x1, y1 = box
    center = (x0 + x1) // 2
    out = Image.new('RGBA', source.size)
    if motion == 'fly':
        third = max(1, (x1 - x0) // 3)
        out.paste(source.crop((x0 + third, y0, x1 - third, y1)), (x0 + third, y0 - (step if phase == 1 else 0)))
        wing = (-step, 0, step, 0)[phase]
        for a, b in ((x0, x0 + third), (x1 - third, x1)):
            piece = source.crop((a, y0, b, y1))
            out.paste(piece, (a, y0 + wing))
        return out
    split = y0 + round((y1 - y0) * (0.68 if motion == 'walk' else 0.76))
    out.paste(source.crop((x0, y0, x1, split)), (x0, y0))
    swing = (-step, 0, step, 0)[phase]
    lift_left = step if phase == 1 else 0
    lift_right = step if phase == 3 else 0
    for y in range(split, y1):
        t = (y - split + 1) / max(1, y1 - split)
        left = source.crop((x0, y, center, y + 1))
        right = source.crop((center, y, x1, y + 1))
        out.paste(left, (x0 + round(swing * t), y - round(lift_left * t)))
        out.paste(right, (center - round(swing * t), y - round(lift_right * t)))
    if motion == 'crawl':
        return pose(out, dy=(-step if phase == 1 else 0), height=(0.96 if phase == 3 else 1))
    return out


def directional_sheet(side: Image.Image, *, motion='walk', step=2, species='', stage=0) -> tuple[Image.Image, dict]:
    """Build front, back and both side views from a pet's side-view source."""
    box = side.getbbox()
    if box is None:
        raise ValueError('empty pet sprite')
    x0, y0, x1, y1 = box
    mid = (x0 + x1) // 2
    def symmetric(part: Image.Image, darken: bool) -> Image.Image:
        half_w = max(2, round((x1 - x0) * 0.36))
        part = part.resize((half_w, y1 - y0), Image.Resampling.NEAREST)
        full = Image.new('RGBA', side.size)
        px = (side.width - half_w * 2) // 2
        full.paste(ImageOps.mirror(part), (px, y0))
        full.paste(part, (px + half_w, y0))
        if darken:
            a = np.asarray(full).copy()
            solid = a[..., 3] > 0
            a[solid, :3] = (a[solid, :3].astype(np.float32) * 0.84).astype(np.uint8)
            full = Image.fromarray(a, 'RGBA')
        return full
    front = symmetric(side.crop((mid, y0, x1, y1)), False)
    from pet_back import painted_view, rear_view
    if species == 'datapup':
        front = painted_view(stage, 'front', side.width, max(x1 - x0, y1 - y0))
    back = rear_view(species, stage, side.width, max(x1 - x0, y1 - y0))
    views = [('down', front), ('left', ImageOps.mirror(side)), ('right', side), ('up', back)]
    out = Image.new('RGBA', (side.width * 4, side.height * 4))
    anims = {}
    for row, (name, view) in enumerate(views):
        anims[name] = {'row': row, 'frames': 4, 'fps': 6}
        for col in range(4):
            frame = view if col == 0 else gait(view, col, step=step, motion=motion)
            out.paste(frame, (col * side.width, row * side.height))
    return out, anims


def sheet(source: Image.Image, *, step=2, fps=5, motion='walk', creature=None) -> tuple[Image.Image, dict]:
    idle = [
        source,
        pose(source, dy=-step),
        pose(source, lean=step),
        pose(source, height=0.94),
    ]
    walk = [gait(source, i, step=step, motion=motion) for i in range(4)]
    if creature:
        from sprite_specials import attack as special_attack
        attack = [special_attack(source, creature, i, step) for i in range(4)]
    else:
        attack = [
            pose(source, dx=-step, height=0.94, lean=-step),
            pose(source, dx=step, lean=step * 2),
            pose(source, dx=step * 2, height=1.03, lean=step * 2, light=0.16),
            pose(source, dx=step, height=0.97),
        ]
    hurt = [
        pose(source, dx=-step * 2, lean=-step, light=0.4, fade=0.35),
        pose(source, dx=-step, height=0.84, fade=0.5),
        pose(source, dx=-step, height=0.9, fade=0.25),
        source,
    ]
    frames = idle + walk + attack + hurt
    out = Image.new('RGBA', (source.width * 4, source.height * 4))
    for i, image in enumerate(frames):
        out.paste(image, ((i % 4) * source.width, (i // 4) * source.height))
    anims = {
        'idle': {'row': 0, 'frames': 4, 'fps': fps},
        'walk': {'row': 1, 'frames': 4, 'fps': 6},
        'attack': {'row': 2, 'frames': 4, 'fps': 8},
        'hurt': {'row': 3, 'frames': 3, 'fps': 8},
    }
    return out, anims
