"""Per-creature attack accents for the arena's pixel sprite sheets."""
from PIL import Image, ImageDraw


# Each creature has a different attack motif, matched to its art and game role.
SPECIALS = {
    'data-gremlin': ('pinch', '#fbb954'),
    'static-sprite': ('static', '#8fd3ff'),
    'cache-gremlin': ('scrap', '#e6904e'),
    'noise-sprite': ('hiss', '#e06ab3'),
    'bit-blob': ('shard', '#a884f3'),
    'overflow-gremlin': ('surge', '#fbff86'),
    'echo-sprite': ('echo', '#8fd3ff'),
    'facet-beetle': ('prism', '#eaaded'),
    'slag-crawler': ('slag', '#f57d4a'),
    'ash-hound': ('flame', '#ea4f36'),
    'fracture-wraith': ('fracture', '#a884f3'),
    'sentry-drone': ('laser', '#30e1b9'),
    'void-maw': ('void', '#905ea9'),
    'gloom-moth': ('dust', '#eaaded'),
    'crate-mimic': ('chomp', '#fbb954'),
    'veil-pangolin': ('shell', '#8ff8e2'),
    'mossbound-sloth': ('moss', '#91db69'),
    'mirror-shade': ('mirror', '#c7dcd0'),
    'pillar-sentinel': ('pillar', '#f9c22b'),
    'token-thief': ('siphon', '#a884f3'),
    'jargon-jester': ('jester', '#f04f78'),
    'iron-golem': ('quake', '#e6904e'),
    'mirror-hydra': ('hydra', '#a884f3'),
    'frostling': ('ice', '#8fd3ff'),
    'rime-hound': ('rime', '#8ff8e2'),
    'whiteout-owl': ('whiteout', '#c7dcd0'),
    'bitbug': ('glow', '#91db69'),
    'datapup': ('pounce', '#fbb954'),
    'neuron-newt': ('neuron', '#8fd3ff'),
    'format-ferret': ('ribbon', '#eaaded'),
    'role-chameleon': ('veil', '#30e1b9'),
    'step-snail': ('spiral', '#a884f3'),
}


def attack(source: Image.Image, creature: str, phase: int, step: int) -> Image.Image:
    """Draw a four-beat telegraph, release and recovery over the pose."""
    style, color = SPECIALS[creature]
    from sprite_motion import pose
    if style in {'quake', 'shell', 'pillar', 'chomp', 'hydra'}:
        base = pose(source, height=(0.91, 1, 1.05, 0.96)[phase], lean=(0, -step, step, 0)[phase])
    elif style in {'dust', 'whiteout', 'echo', 'glow', 'prism', 'mirror'}:
        base = pose(source, dy=(0, -step, -step * 2, step)[phase], lean=(0, step, -step, 0)[phase])
    else:
        base = pose(source, dx=(-step, 0, step * 2, 0)[phase], lean=(-step, step, step * 2, 0)[phase], light=0.12 if phase == 2 else 0)
    box = source.getbbox()
    if box is None:
        return base
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    u = max(step, round(source.width / 32))
    power = (1, 2, 3, 2)[phase]
    tip = max(4 * u, x0 + u)
    d = ImageDraw.Draw(base)

    def dot(x, y, r=1):
        r *= u
        d.rectangle((x-r, y-r, x+r, y+r), fill=color)

    def line(points, width=1):
        d.line(points, fill=color, width=max(1, width * u))

    def ray(x, y, sx, sy):
        line([(x, y), (x + sx * u * power, y + sy * u * power)])

    if style == 'pinch':
        ray(tip, cy, -2, -1); ray(tip, cy+2*u, -2, 1)
    elif style == 'static':
        line([(tip+u,cy-u),(tip-u,cy),(tip,cy+u),(tip-2*u,cy+2*u)]); dot(cx, y0+u)
    elif style == 'scrap':
        for i in range(power): dot(tip-i*2*u, cy+(i%2)*2*u, 1)
    elif style == 'hiss':
        for i in range(power+1): line([(tip-i*2*u,cy-i*u),(tip-(i+1)*2*u,cy+(1-i)*u)])
    elif style == 'shard':
        for i in range(power): ray(cx+(i-1)*2*u, y0+u, i-1, -2)
    elif style == 'surge':
        for i in range(power): line([(tip-i*2*u,cy-2*u),(tip-(i+1)*2*u,cy),(tip-(i+1)*2*u,cy+2*u)])
    elif style == 'echo':
        for i in range(power): d.rectangle((tip-(i+1)*2*u,cy-i*u,tip-i*2*u,cy+(i+1)*u),outline=color,width=u)
    elif style == 'prism':
        for i in range(power): line([(cx,y0),(tip-i*2*u,cy+(i-1)*u)])
    elif style == 'slag':
        for i in range(power): dot(x0+i*2*u,y1-u,1); ray(x0+i*2*u,y1-u,-1,-1)
    elif style == 'flame':
        for i in range(power): line([(tip-i*2*u,cy+u),(tip-(i+1)*2*u,cy-u),(tip-(i+1)*u,cy-2*u)])
    elif style == 'fracture':
        ray(tip,cy,-2,-2); ray(tip-u,cy-u,-1,2); dot(tip-2*u,cy-2*u)
    elif style == 'laser':
        line([(x0+u,cy),(tip-power*3*u,cy)],2); dot(tip-power*3*u,cy)
    elif style == 'void':
        d.ellipse((tip-power*u,cy-power*u,tip+power*u,cy+power*u),outline=color,width=u)
    elif style == 'dust':
        for i in range(power*2): dot(tip-(i%3)*2*u,cy+((i*3)%5-2)*u)
    elif style == 'chomp':
        for i in range(power): line([(tip-i*2*u,cy-2*u),(tip-(i+1)*2*u,cy),(tip-i*2*u,cy+2*u)])
    elif style == 'shell':
        d.arc((x0-u,y0-u,x1+u,y1+u),180,340,fill=color,width=u*power)
    elif style == 'moss':
        for i in range(power): dot(tip-i*2*u,cy-i*u); dot(tip-(i+1)*u,cy+(i+1)*u)
    elif style == 'mirror':
        for i in range(power): line([(tip-(i+1)*2*u,y0+i*u),(tip-(i+1)*2*u,y1-i*u)])
    elif style == 'pillar':
        for i in range(power): line([(x0+i*2*u,y1-u),(x0+i*2*u,y1-(i+2)*u)],2)
    elif style == 'siphon':
        for i in range(power): d.ellipse((tip-i*3*u,cy-i*u,tip-(i*3-2)*u,cy+(2-i)*u),outline=color,width=u)
    elif style == 'jester':
        for i in range(power): ray(cx+(i-1)*3*u,y0+u,i-1,-2); dot(tip-i*2*u,cy)
    elif style == 'quake':
        for i in range(power): ray(cx+(i-1)*3*u,y1-u,i-1,1)
    elif style == 'hydra':
        for i in range(3): ray(cx+(i-1)*3*u,y0+2*u,i-1,-power)
    elif style == 'ice':
        for i in range(power): line([(tip-i*2*u,cy+u),(tip-(i+1)*2*u,cy-u),(tip-(i+1)*2*u,cy-2*u)])
    elif style == 'rime':
        for i in range(power): ray(tip-i*2*u,cy,-2,-1); dot(tip-i*2*u,cy-u)
    elif style == 'whiteout':
        for i in range(power):
            x,y=tip-i*3*u,cy+(i%2)*2*u
            line([(x-2*u,y),(x+2*u,y)]); line([(x,y-2*u),(x,y+2*u)])
    elif style == 'glow':
        for i in range(power): d.ellipse((tip-(i+2)*u,cy-(i+2)*u,tip+(i+2)*u,cy+(i+2)*u),outline=color,width=u)
    elif style == 'pounce':
        for i in range(power): ray(tip-i*2*u,y1-2*u,-2,-1)
    elif style == 'neuron':
        line([(tip+u,cy),(tip-u,cy-u),(tip-2*u,cy+u),(tip-power*2*u,cy)],2)
    elif style == 'ribbon':
        for i in range(power): line([(tip-i*2*u,cy-u),(tip-(i+1)*2*u,cy+u),(tip-(i+2)*2*u,cy-u)])
    elif style == 'veil':
        for i in range(power): d.arc((tip-(i+2)*u,cy-(i+2)*u,tip+(i+2)*u,cy+(i+2)*u),90,270,fill=color,width=u)
    elif style == 'spiral':
        d.arc((tip-power*2*u,cy-power*2*u,tip+power*2*u,cy+power*2*u),25,300,fill=color,width=u)
        dot(tip,cy)
    return base
