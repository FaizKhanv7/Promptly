"""Readable rear-facing pixel poses for all pet families and evolution stages."""
from PIL import Image, ImageDraw
from pathlib import Path

INK = '#2e222f'
COLORS = {
    'datapup': ('#9e4539', '#cd683d', '#fbb954', '#fbff86'),
    'bitbug': ('#165a4c', '#239063', '#91db69', '#fbb954'),
    'neuron-newt': ('#0b5e65', '#0b8a8f', '#4d9be6', '#fbb954'),
    'format-ferret': ('#6b3e75', '#905ea9', '#eaaded', '#c7dcd0'),
    'role-chameleon': ('#753c54', '#cf657f', '#ed8099', '#30e1b9'),
    'step-snail': ('#0b5e65', '#239063', '#4d65b4', '#8fd3ff'),
}

REAR_ART = Path(__file__).resolve().parents[1] / 'art-src' / 'pets' / 'rear'


def painted_view(stage: int, view: str, frame: int, size: int) -> Image.Image:
    """Fit a separately painted canine view to the side view's pixel baseline."""
    name = f'datapup-{stage}-front.png' if view == 'front' else f'datapup-{stage}.png'
    image = Image.open(REAR_ART / name).convert('RGBA')
    alpha = image.getchannel('A').point(lambda value: 255 if value >= 128 else 0)
    image.putalpha(alpha)
    box = alpha.getbbox()
    if box is None:
        raise ValueError(f'empty datapup {view} art for stage {stage}')
    image = image.crop(box)
    height = min(size, (28, 36, 44)[stage])
    # Both directions use the rear silhouette as their size guide. The front
    # painting used to fill all 44 pixels while the back used only 34.
    rear = Image.open(REAR_ART / f'datapup-{stage}.png').convert('RGBA')
    rear_box = rear.getchannel('A').point(lambda value: 255 if value >= 128 else 0).getbbox()
    if rear_box is None:
        raise ValueError(f'empty datapup back art for stage {stage}')
    rear_w, rear_h = rear_box[2] - rear_box[0], rear_box[3] - rear_box[1]
    width = min(frame - 4, max(1, round(height * rear_w / rear_h * (0.94 if view == 'front' else 1.2))))
    image = image.resize((width, height), Image.Resampling.BOX)
    alpha = image.getchannel('A').point(lambda value: 255 if value >= 128 else 0)
    image.putalpha(alpha)
    out = Image.new('RGBA', (frame, frame))
    out.alpha_composite(image, ((frame - width) // 2, frame - 2 - height))
    return out


def rear_view(species: str, stage: int, frame: int, size: int) -> Image.Image:
    if species == 'datapup':
        return painted_view(stage, 'back', frame, size)
    shadow, body, light, accent = COLORS[species]
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)

    if species == 'step-snail':
        # A shell seen from behind: one broad spiral, with the little body below it.
        d.ellipse((5, 5, 27, 25), fill=INK)
        d.ellipse((7, 7, 25, 23), fill=light)
        d.ellipse((10, 10, 22, 21), outline=accent, width=2)
        d.arc((12, 11, 21, 20), 45, 330, fill=shadow, width=2)
        d.polygon([(7, 21), (25, 21), (28, 28), (4, 28)], fill=INK)
        d.polygon([(8, 22), (24, 22), (25, 27), (7, 27)], fill=body)
        d.rectangle((11, 27, 21, 29), fill=shadow)
    elif species == 'bitbug':
        # Rounded beetle shell, two antennae and six little legs.
        d.line([(12, 10), (9, 4), (7, 3)], fill=INK, width=2)
        d.line([(20, 10), (23, 4), (25, 3)], fill=INK, width=2)
        d.ellipse((6, 9, 26, 26), fill=INK)
        d.ellipse((8, 11, 24, 24), fill=body)
        d.line([(16, 10), (16, 25)], fill=shadow, width=2)
        for x, y in ((11, 15), (21, 15), (12, 21), (20, 21)):
            d.rectangle((x-1, y-1, x+1, y+1), fill=accent)
        for x in (7, 12, 20, 25): d.rectangle((x-2, 25, x, 29), fill=INK)
    else:
        # The tail sits behind one torso; four feet alternate in the walk row.
        if species == 'datapup':
            d.polygon([(20, 17), (24, 12), (25, 4), (28, 7), (29, 2), (31, 11), (28, 18)], fill=INK)
            d.polygon([(22, 16), (26, 11), (27, 5), (29, 9), (29, 14)], fill=light)
            d.polygon([(25, 11), (27, 6), (29, 11)], fill=accent)
        elif species in {'format-ferret', 'role-chameleon', 'neuron-newt'}:
            d.arc((19, 9, 31, 25), 260, 85, fill=INK, width=5)
            d.arc((20, 10, 30, 24), 260, 85, fill=light, width=3)
        d.polygon([(5, 20), (9, 13), (23, 13), (27, 20), (25, 28), (7, 28)], fill=INK)
        d.polygon([(7, 19), (10, 15), (22, 15), (25, 19), (23, 26), (9, 26)], fill=body)
        d.polygon([(10, 17), (16, 15), (22, 17), (20, 23), (12, 23)], fill=light)
        d.rectangle((14, 17, 18, 25), fill=shadow)
        for x in (7, 12, 19, 24):
            d.rectangle((x-1, 25, x+1, 30), fill=INK)
            d.rectangle((x, 26, x+1, 29), fill=body)
            d.point((x, 29), fill=light)
        d.polygon([(8, 14), (7, 7), (11, 3), (15, 8), (17, 8), (21, 3), (25, 7), (24, 14)], fill=INK)
        d.polygon([(10, 12), (9, 7), (11, 5), (15, 10), (18, 10), (21, 5), (23, 7), (22, 12)], fill=body)
        d.rectangle((13, 10, 20, 15), fill=body)
        d.rectangle((14, 11, 19, 13), fill=light)
        if stage >= 1:
            d.polygon([(13, 6), (16, 2), (19, 6)], fill=accent)
        if stage >= 2:
            d.point((11, 18), fill=accent); d.point((21, 18), fill=accent)

    # Use nearest-neighbour scaling and put the feet on the same map baseline.
    box = im.getbbox()
    art = im.crop(box)
    factor = size / max(art.size)
    art = art.resize((max(1, round(art.width * factor)), max(1, round(art.height * factor))), Image.Resampling.NEAREST)
    out = Image.new('RGBA', (frame, frame))
    out.paste(art, ((frame - art.width) // 2, frame - 2 - art.height))
    return out
