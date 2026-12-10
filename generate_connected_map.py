"""Paint a continuous Driftfall expansion concept around the 72×44 Reach map."""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from generate_world_map import (
    Art, Atlas, BORDER, DEFAULT_ASSETS, MUTED, P, PAGE, PAPER,
    crystal, frost_tower, gantry, map_label, stone_path, text,
)
from tilegen.engine import fbm


W, H = 3800, 2320
REACH = (731, 744)
SURFACES = {
    "snow": ("shadow", "blue", "ice", "frost", "snow"),
    "iron": ("ink", "metal", "steel", "sand", "silver"),
    "glass": ("ink", "plum", "shadow", "violet", "steel"),
}


def shifted(mask, dx, dy):
    result = Image.new("L", mask.size)
    result.paste(mask, (dx, dy))
    return result


def rgba(color):
    return tuple(bytes.fromhex(P[color][1:])) + (255,)


def strata(art, vertices, kind, seed, depth=55):
    """Stratified rock cross-section, directional ledges and clustered terrain."""
    w, h = art.image.size
    y, x = np.indices((h, w))
    polygon = Image.new("L", (w, h))
    points = []
    for i, (ax, ay) in enumerate(vertices):
        bx, by = vertices[(i + 1) % len(vertices)]
        n = max(1, round(np.hypot(bx - ax, by - ay) / 8))
        for j in range(n):
            t = j / n
            drift = np.sin(j * 1.7 + i * 2.8) * 3 + np.sin(j * .83 + seed) * 3
            points.append((round(ax + (bx - ax) * t + drift),
                           round(ay + (by - ay) * t + drift * .58)))
    ImageDraw.Draw(polygon).polygon(points, fill=255)
    top = np.asarray(polygon) != 0
    out = np.zeros((h, w, 4), dtype=np.uint8)
    noise = fbm(w, h, 18, 14, seed, octaves=4)
    details = fbm(w, h, 57, 41, seed + 41, octaves=2)
    bands = (y + (x // 21) * 3 + np.floor(noise * 17)) % 24
    for distance in (depth + 8, depth - 1, depth - 12, depth - 22, depth - 36, 4):
        if distance <= 0:
            continue
        mask = np.asarray(shifted(polygon, distance // 5, distance)) != 0
        color = "ink" if distance > depth else "void" if distance > depth - 23 else "metal"
        out[mask] = rgba(color)
        out[mask & (bands < 6) & (details > .42)] = rgba("steel" if distance < depth - 22 else "shadow")
        out[mask & (bands > 19) & (details < .68)] = rgba("ink")
    low, body, middle, high, rim = SURFACES[kind]
    field = noise * .72 + details * .28
    out[top] = rgba(body)
    out[top & (field < .39)] = rgba(low)
    out[top & (field > .51)] = rgba(middle)
    out[top & (field > .65)] = rgba(high)
    inset = np.asarray(polygon.filter(ImageFilter.MinFilter(9))) != 0
    north_west = top & ~(np.asarray(shifted(polygon, 2, 3)) != 0)
    out[top & ~inset & ~north_west] = rgba(low)
    out[north_west] = rgba(rim)
    art.image.alpha_composite(Image.fromarray(out))
    # Specks and fractures are masked to the plateau.
    surface = Art((w, h), "ink", seed)
    surface.image.paste((0, 0, 0, 0), (0, 0, w, h))
    for _ in range(w * h // 145):
        px, py = art.rng.integers(0, w), art.rng.integers(0, h)
        if top[py, px]:
            surface.line(high if field[py, px] > .55 else middle,
                         ((px, py), (px + int(art.rng.integers(1, 5)), py - 1)))
    pixels = np.array(surface.image)
    pixels[~top] = 0
    art.image.alpha_composite(Image.fromarray(pixels))
    return top


def bare(size, seed):
    art = Art(size, "ink", seed)
    art.image.paste((0, 0, 0, 0), (0, 0, *size))
    return art


def tread(art, route, surface="stone", span=29, rails=False):
    """Draw parallel courses and transverse joints along a connected path."""
    colors = {
        "stone": ("ink", "metal", "silver", "snow"),
        "ice": ("void", "blue", "frost", "snow"),
        "iron": ("ink", "metal", "steel", "amber"),
        "glass": ("ink", "plum", "violet", "lilac"),
    }
    edge, base, face, light = colors[surface]
    segs = []
    carried = 0.0
    for a, b in zip(route, route[1:]):
        start = np.array(a, dtype=float)
        vector = np.array(b, dtype=float) - start
        length = np.linalg.norm(vector)
        unit = vector / length
        across = np.array((-unit[1], unit[0]))
        segs.append((start, unit, across, length, carried))
        carried += length

    art.line("ink", [(x + 5, y + 7) for x, y in route], span + 11)
    art.line(edge, route, span + 7)
    art.line(base, route, span)
    art.line(face, route, span - 5)
    for x, y in route[1:-1]:
        for r, color in ((span // 2 + 2, edge), (span // 2 - 2, face)):
            art.draw.ellipse((x-r, y-r, x+r, y+r), fill=P[color])
    for start, unit, across, length, offset in segs:
        side = span // 2 - 4
        for n in (-side, side):
            a = tuple(start + across * n)
            b = tuple(start + across * n + unit * length)
            art.line(light if n < 0 else base, (a, b))
        for distance in np.arange(11 - offset % 11, length - 1, 11):
            pos = start + unit * distance
            a, b = tuple(pos - across * side), tuple(pos + across * side)
            art.line(base, (a, b))
            if rails and int((offset + distance) / 11) % 3 == 0:
                for px, py in (a, b):
                    art.rect(edge, (int(px)-3, int(py)-7, int(px)+3, int(py)+2))
                    art.line(light, ((px-2, py-7), (px+2, py-7)))


def span_station(art, x, y, wide, tall, iced=False):
    """Ribbed energy tower with separate lit and shadow faces."""
    bright, flank = ("frost", "blue") if iced else ("amber", "coal")
    body = "ice" if iced else "oldgold"
    art.poly("void", (x - wide, y + 2), (x + wide - 1, y + 2), (x + wide + 21, y + 17), (x, y + 17))
    art.poly("ink", (x-wide, y), (x-wide+5, y-tall+21), (x-wide+17, y-tall+7),
             (x+wide-17, y-tall+7), (x+wide-4, y-tall+22), (x+wide, y))
    art.poly(body, (x-wide+3, y-4), (x-wide+8, y-tall+22), (x-wide+19, y-tall+10),
             (x+wide-18, y-tall+10), (x+wide-8, y-tall+22), (x+wide-4, y-4))
    art.poly(flank, (x+wide-12, y-4), (x+wide-21, y-tall+26),
             (x+wide-17, y-tall+11), (x+wide-6, y-tall+24), (x+wide-2, y-4))
    art.line(bright, ((x-wide+4, y-5), (x-wide+9, y-tall+22),
                      (x-wide+20, y-tall+11), (x+wide-20, y-tall+11)))
    for dy in range(20, tall - 20, 16):
        art.line(flank, ((x-wide+8, y-dy), (x+wide-9, y-dy)), 2)
        art.rect("void", (x-10, y-dy-8, x+10, y-dy-2))
        art.line(bright, ((x-7, y-dy-7), (x+6, y-dy-7)))
    art.poly("ink", (x-12, y), (x-12, y-15), (x-6, y-24),
             (x+6, y-24), (x+12, y-15), (x+12, y))
    art.line(bright, ((x-10, y-2), (x-10, y-14), (x-5, y-21), (x+5, y-21)))


def scatter(art, atlas, mask, names, bounds, count, protected=()):
    x0, y0, x1, y1 = bounds
    positions = []
    for i in range(count * 9):
        x, y = int(art.rng.integers(x0, x1)), int(art.rng.integers(y0, y1))
        if not mask[y, x] or any(abs(x-a) < rx and abs(y-b) < ry for a,b,rx,ry in protected):
            continue
        if any((x-a)**2 + (y-b)**2 < 15**2 for a,b,_ in positions):
            continue
        positions.append((x, y, names[i % len(names)]))
        if len(positions) == count:
            break
    for x, y, name in sorted(positions, key=lambda item: item[1]):
        atlas.stamp(art.image, name, x, y)


def frost_tableau(atlas):
    art = bare((1740, 732), 91)
    west = strata(art, ((21,325),(83,252),(178,220),(265,259),(303,336),(212,401),(93,384)), "snow", 20, 54)
    heart = strata(art, ((306,341),(352,212),(457,139),(559,158),(638,89),(813,54),
                        (989,100),(1073,178),(1128,259),(1053,348),(1012,436),(899,458),
                        (799,522),(661,512),(558,455),(425,470),(351,414)), "snow", 25, 78)
    east = strata(art, ((1169,252),(1248,191),(1330,207),(1405,144),(1579,179),(1661,264),
                        (1622,368),(1437,425),(1291,370),(1216,366)), "snow", 31, 67)
    apron = strata(art, ((166,581),(214,530),(314,510),(391,535),(465,600),(423,656),
                         (325,678),(224,645)), "snow", 33, 35)
    mask = west | heart | east | apron
    tread(art, ((326,732),(326,604),(435,534),(526,433),(610,379),(756,318),
                (905,291),(994,269),(1124,292),(1246,290),(1402,267)), "ice", 28, True)
    tread(art, ((174,324),(293,327),(424,319),(541,315),(610,379)), "ice", 21, True)
    scatter(art, atlas, mask, ("boulder_blue_4", "float_shard_b", "pebbles_b", "float_shard_a"),
            (55,155,1650,652), 100, ((326,608,37,66),(560,400,149,36),(845,309,260,40),
                                    (1300,280,170,30),(308,326,124,25)))
    for x, y, height, width in ((170,306,70,20),(421,289,101,27),(555,234,117,25),
                                (752,281,188,45),(682,310,96,24),(820,312,120,28),
                                (956,214,105,25),(1309,255,85,21),(1503,273,138,39),
                                (1445,323,81,23),(310,583,66,17)):
        if height < 115:
            frost_tower(art, x, y, height, width)
        else:
            span_station(art, x, y, width, height, iced=True)
            crystal(art,x-width-6,y+3,height//3,8,("blue","ice","frost"))
    for x,y in ((260,363),(529,369),(890,372),(1002,363),(1421,356),(397,633)):
        for dx in (-10, 2, 13):
            crystal(art,x+dx,y,26+dx%16,6,("blue","ice","frost"))
    for x,y in ((501,411),(704,344),(1010,270),(1258,289),(330,618)):
        atlas.stamp(art.image, "lamp", x, y, 60)
    atlas.stamp(art.image, "pad_on", 1402, 268, 26)
    return art.image


def pipe(art, points, size=15):
    art.line("ink", [(x+4,y+5) for x,y in points], size+6)
    art.line("coal", points, size+3)
    art.line("rust", points, size-3)
    art.line("amber", [(x,y-3) for x,y in points], 2)


def fan(art, x, y, radius):
    for r, color, shift in ((radius+6,"ink",4),(radius+1,"oldgold",0),
                            (radius-3,"steel",0),(radius-7,"void",0)):
        art.draw.ellipse((x-r,y-r+shift,x+r,y+r+shift),fill=P[color])
    for i in range(6):
        angle = i * np.pi / 3
        blade = [(round(x+np.cos(angle+a)*radius*b), round(y+np.sin(angle+a)*radius*b))
                 for a,b in ((0,.16),(.25,.62),(.65,.88),(1.12,.64))]
        art.poly("metal", *blade)
        art.line("silver", blade[1:3])
    art.rect("amber", (x-3,y-3,x+3,y+3))


def under_tableau(atlas):
    art = bare((742, 915), 58)
    rock = strata(art, ((40,340),(79,214),(174,175),(213,105),(346,92),(426,132),
                        (552,126),(624,216),(665,309),(729,410),(672,506),
                        (659,641),(569,673),(545,753),(394,822),(244,810),(196,728),
                        (109,675),(63,516)), "iron", 38, 78)
    for box in ((117,231,566,593),(186,587,502,735)):
        x0,y0,x1,y1=box
        art.rect("ink", (x0+6,y0+8,x1+12,y1+12))
        for y in range(y0,y1,17):
            art.rect("metal", (x0,y,x1,min(y+16,y1)))
            art.line("silver",((x0,y),(x1,y)))
            for x in range(x0+(y//17%2)*30,x1,60):
                art.line("ink", ((x,y),(x,min(y+16,y1))))
                art.dot("sand",x+2,y+13)
    for points in (((101,276),(383,276),(423,306),(620,306)),
                   ((132,533),(188,533),(188,642),(477,642),(557,588),(646,588)),
                   ((347,146),(347,223),(519,223),(584,282),(584,472))):
        pipe(art, points)
    tread(art, ((731,436),(620,436),(566,457),(465,457),(389,518),(267,540),(267,701)), "iron", 36, True)
    tread(art, ((165,376),(470,376),(542,409),(588,436)), "iron", 26)
    for x,y,r in ((183,240,38),(321,248,48),(453,252,37),(224,475,29),(480,685,32)):
        fan(art,x,y,r)
    for x,y,w,h in ((125,360,123,69),(365,346,173,65),(300,588,137,66),(107,583,92,77),
                    (489,536,129,63)):
        gantry(art,x,y,w,h)
    span_station(art,340,376,32,103)
    scatter(art, atlas, rock, ("scrap_a","scrap_b","crates_a","pebbles_b","rack_a","rift_crack_a"),
            (64,130,666,793), 70, ((373,381,275,42),(528,456,194,53),(317,534,116,41),
                                  (330,244,187,52),(275,683,40,55)))
    for x,y,name in ((657,439,"pylon_dead"),(559,488,"relay"),(393,577,"rack_b"),
                       (304,697,"pad_on"),(398,420,"torch_f0"),(146,578,"cable_spool"),
                       (502,342,"crates_b"),(225,654,"chest_closed")):
        atlas.stamp(art.image,name,x,y)
    return art.image


def reflecting_pool(art, x, y, w, h):
    outline = ((x+15,y),(x+w-16,y),(x+w,y+15),(x+w,y+h-15),(x+w-15,y+h),
               (x+15,y+h),(x,y+h-15),(x,y+15))
    art.poly("ink", *((a+6,b+9) for a,b in outline))
    art.poly("steel", *outline)
    inside = ((x+16,y+6),(x+w-17,y+6),(x+w-7,y+16),(x+w-7,y+h-16),
              (x+w-16,y+h-7),(x+16,y+h-7),(x+6,y+h-16),(x+6,y+16))
    art.poly("teal", *inside)
    art.line("lilac", outline[:3])
    art.line("mint", inside[:2])
    for dx in (37, w // 2, w - 35):
        art.poly("lagoon", (x+dx-9,y+8),(x+dx+10,y+8),(x+dx+4,y+43),(x+dx,y+49))
        art.line("violet", ((x+dx-9,y+8),(x+dx-4,y+35),(x+dx,y+49)))
        crystal(art,x+dx,y+3,29,8,("shadow","violet","lilac"))
    for _ in range(21):
        a=int(art.rng.integers(x+17,x+w-36))
        b=int(art.rng.integers(y+18,y+h-14))
        art.line("lagoon",((a,b),(a+13,b),(a+21,b-2)))
    art.line("ink", ((x+17,y+h-2),(x+w-15,y+h-2)))


def mirror_gate(art, x, y):
    art.poly("void", (x-85,y-1),(x+86,y-1),(x+129,y+25),(x-29,y+28))
    outer=((x-86,y),(x-86,y-107),(x-61,y-157),(x,y-196),(x+61,y-157),(x+86,y-107),(x+86,y))
    art.poly("ink",*outer)
    art.poly("steel",*((a+4 if a<x else a-4,b+4) for a,b in outer))
    art.poly("shadow",(x-58,y),(x-58,y-103),(x-38,y-145),(x,y-173),
             (x+38,y-145),(x+58,y-103),(x+58,y))
    art.poly("plum",(x-43,y),(x-43,y-98),(x-27,y-132),(x,y-153),
             (x+27,y-132),(x+43,y-98),(x+43,y))
    art.poly("void",(x,y-152),(x+27,y-132),(x+43,y-98),(x+43,y),(x,y))
    art.line("snow",((x-85,y-5),(x-85,y-105),(x-60,y-156),(x,y-194),(x+58,y-156)),2)
    art.line("lilac",((x-56,y-4),(x-56,y-102),(x-37,y-145),(x,y-172),(x+37,y-145)),2)
    art.line("mint",((x,y-151),(x,y-9)))
    for dy in (17,50,85):
        art.line("lilac",((x-39,y-dy),(x-11,y-dy-8),(x,y-dy-5),(x+38,y-dy-15)))
    for dx in (-72,72):
        for dy in range(12,108,14):
            art.line("metal",((x+dx-11,y-dy),(x+dx+11,y-dy)))
        art.rect("ink",(x+dx-5,y-78,x+dx+5,y-59))
        art.line("mint",((x+dx,y-74),(x+dx,y-63)),2)
    art.poly("lilac",(x-12,y-78),(x,y-95),(x+12,y-78),(x,y-61))
    art.poly("frost",(x-10,y-78),(x,y-92),(x,y-64))


def sanctum_tableau(atlas):
    art = bare((766, 1024), 29)
    bed = strata(art, ((30,470),(70,361),(118,204),(208,161),(274,97),(409,70),
                       (520,97),(559,167),(646,223),(706,331),(695,443),
                       (729,573),(667,647),(621,756),(503,797),(451,883),
                       (307,913),(247,859),(144,831),(90,723),(95,593)), "glass", 48, 58)
    for args in ((128,299,503,319),(209,599,344,149),(260,218,225,100)):
        stone_path(art,*args,("metal","steel","sand"))
    tread(art, ((0,525),(134,525),(208,548),(380,548),(380,735)), "glass", 34, True)
    tread(art, ((380,549),(380,448),(380,335),(380,278)), "glass", 43)
    for x,y,w,h in ((152,344,182,146),(426,344,182,146),(224,635,109,86),(428,635,109,86)):
        reflecting_pool(art,x,y,w,h)
    mirror_gate(art,380,318)
    scatter(art, atlas, bed, ("ruin","float_shard_a","boulder_purple_2","pebbles_a","rift_crack_a"),
            (71,111,692,880), 61,
            ((380,245,130,125),(380,451,242,115),(365,544,317,34),(380,682,182,62),
             (380,771,37,100)))
    for x,y in ((148,512),(612,512),(349,569),(413,569),(348,736),(413,736),(178,310),(582,310)):
        atlas.stamp(art.image,"lamp",x,y,60)
    atlas.stamp(art.image,"pad_off",380,769,26)
    return art.image


def reach_plate(reach):
    """Keep the source interior and carve its perimeter into a broken coast."""
    w,h=reach.size
    mask=Image.new("L",(w,h))
    edges=((38,57),(136,26),(181,3),(329,18),(384,9),(472,36),(554,51),(642,3),
           (746,23),(822,6),(967,27),(1083,13),(1156,4),(1212,23),(1320,18),
           (1426,42),(1494,19),(1587,36),(1684,10),(1800,17),(1866,3),
           (1930,22),(2051,17),(2167,48),(2248,84),(2282,162),(2261,249),
           (2298,318),(2291,424),(2261,513),(2292,596),(2274,672),
           (2298,777),(2280,875),(2301,1014),(2303,1118),(2270,1221),
           (2298,1262),(2274,1312),(2189,1385),(2035,1391),(1914,1354),
           (1808,1384),(1724,1381),(1664,1404),(1503,1378),(1378,1400),
           (1266,1394),(1193,1369),(1106,1403),(1014,1377),(909,1399),
           (831,1366),(741,1370),(644,1397),(551,1365),(441,1386),(337,1378),
           (263,1347),(205,1358),(117,1319),(65,1280),(46,1229),(26,1156),
           (0,1109),(4,1030),(35,978),(17,912),(27,820),(2,724),(12,638),
           (39,569),(20,489),(43,426),(24,343),(59,287),(23,204),(55,122))
    rough=[]
    for i,(ax,ay) in enumerate(edges):
        bx,by=edges[(i+1)%len(edges)]
        n=max(1,round(np.hypot(bx-ax,by-ay)/7))
        for j in range(n):
            t=j/n
            rough.append((round(ax+(bx-ax)*t+np.sin(j*1.7+i)*2),
                          round(ay+(by-ay)*t+np.sin(j*.9+i)*4)))
    ImageDraw.Draw(mask).polygon(rough,fill=255)
    result=Image.new("RGBA",(w,h+56))
    for shift,color in ((55,"ink"),(43,"shadow"),(33,"void"),(26,"steel"),(17,"metal")):
        result.paste(P[color],(0,shift),mask)
    result.paste(reach.convert("RGB"),(0,0),mask)
    top=np.asarray(mask)>0
    rim=top & ~(np.asarray(shifted(mask,2,3))>0)
    lower=top & ~(np.asarray(shifted(mask,-2,-2))>0)
    pixels=np.array(result)
    pixels[:h][rim]=rgba("sand")
    pixels[:h][lower]=rgba("metal")
    result=Image.fromarray(pixels)
    return result


def orchard(art, atlas, x, y):
    tread(art, ((x+128,y+4),(x+58,y+4),(x+21,y+27),(x-35,y+27)), "stone", 19)
    mains=((x-63,y-6),(x-11,y-8),(x+27,y+6),(x+70,y-20))
    art.line("moss",mains,8)
    art.line("mint",mains,2)
    for dx,dy,name in ((-80,-22,"oak_b"),(-59,-5,"pylon_dead"),(-10,-7,"pylon_live_f0"),
                       (78,-22,"pylon_live_f0"),(15,32,"amber_c"),(57,35,"relay"),
                       (-62,57,"amber_a"),(95,10,"flowers_yellow"),(-31,46,"flowers_blue")):
        atlas.stamp(art.image,name,x+dx,y+dy)


def archive(art, atlas, x, y):
    tread(art, ((x-140,y+58),(x-49,y+58),(x-20,y+49),(x,y+28),(x,y)), "glass", 20)
    for dx,dy,name in ((-70,41,"terminal"),(-46,2,"shard_a"),(36,20,"shard_b"),
                       (0,1,"vault_dome"),(-40,26,"lamp"),(40,29,"lamp"),(83,58,"pylon_dead"),
                       (65,55,"pebbles_b"),(19,40,"pad_off")):
        atlas.stamp(art.image,name,x+dx,y+dy)


def salvage(art, atlas, x, y):
    for dy in (-37,31):
        a,b=(x-41,y+dy),(x+34,y+dy)
        tread(art,(a,b),"iron",23,True)
        for px in (a[0],b[0]):
            art.rect("ink",(px-5,y+dy-10,px+5,y+dy+6))
            art.line("amber",((px-5,y+dy-10),(px+5,y+dy-10)))
    for dx,dy,name in ((-47,-25,"relay"),(40,-25,"cable_spool"),(-40,41,"crates_a"),
                       (44,41,"scrap_b"),(67,56,"rack_a"),(39,4,"lamp"),(-59,10,"reeds_b")):
        atlas.stamp(art.image,name,x+dx,y+dy)


def draw_map(reach, atlas):
    if reach.size != (2304, 1408):
        raise ValueError("The Reach source must be exactly 2304x1408.")
    sky = Art((W,H),"void",74)
    # Wide, low-contrast patches keep the empty space legible behind the slabs.
    sky.texture("ink","void","shadow",231,1.7)
    sky.specks(("shadow","blue","violet"),1400,(15,14,W-15,H-18))
    for x,y in ((777,495),(884,628),(1041,173),(2740,205),(2814,456),(3120,720),
                (3336,944),(3511,1168),(628,1182),(558,1325),(747,2205),(2880,2228)):
        for dx,dy in ((-19,15),(9,-8),(26,22)):
            sky.poly("ink",(x+dx-12,y+dy),(x+dx+1,y+dy-8),(x+dx+9,y+dy-4),(x+dx+7,y+dy+10))
            sky.line("shadow",((x+dx-11,y+dy),(x+dx+1,y+dy-8),(x+dx+8,y+dy-4)))
    sky.image.alpha_composite(frost_tableau(atlas),(1050,24))
    sky.image.alpha_composite(under_tableau(atlas),(0,1420))
    sky.image.alpha_composite(sanctum_tableau(atlas),(3020,1329))
    sky.image.alpha_composite(reach_plate(reach),REACH)

    route = bare((W,H),19)
    # Link plate crossings into visible paths in the source map.
    tread(route,((1376,668),(1376,743),(1376,798),(1377,847),(1377,905)), "ice",28,True)
    tread(route,((647,1856),(725,1856),(784,1856),(834,1846),(946,1846)), "iron",31,True)
    tread(route,((3135,1854),(3023,1854),(2954,1854),(2905,1816),(2826,1816),
                 (2793,1849),(2601,1849)), "glass",30,True)
    for x,y,name in ((1375,786,"pylon_live_f0"),(788,1851,"lamp"),(2914,1811,"lamp"),
                     (2715,1845,"pylon_live_f0"),(2969,1850,"pylon_live_f0")):
        atlas.stamp(route.image,name,x,y)
    orchard(route,atlas,REACH[0]+1357,REACH[1]+885)
    archive(route,atlas,REACH[0]+800,REACH[1]+343)
    salvage(route,atlas,REACH[0]+1110,REACH[1]+1176)
    sky.image.alpha_composite(route.image)

    draw=sky.draw
    draw.rounded_rectangle((56,54,903,309),radius=8,fill=PAGE,outline=BORDER,width=2)
    text(draw,(81,80),"DRIFTFALL  /  WORLD EXPANSION CONCEPT",23,P["mint"],True)
    text(draw,(78,120),"The Fracture",76,PAPER,True)
    text(draw,(83,213),"The Shattered Reach and the paths beyond it.",29,MUTED)
    text(draw,(83,262),"Full overworld  /  One connected concept map",20,MUTED)
    map_label(draw,1739,438,"Frostspire",P["frost"])
    map_label(draw,244,2087,"The Undercity",P["amber"])
    map_label(draw,3299,2075,"The Sanctum",P["lilac"])
    map_label(draw,807,780,"Shardwood",P["lilac"])
    map_label(draw,1955,780,"Ember Reach",P["orange"])
    map_label(draw,829,1488,"Waystation Deck",P["mint"])
    map_label(draw,2047,1379,"Lumen Flats",P["pollen"])
    map_label(draw,2701,1454,"The Breach",P["ice"])
    map_label(draw,REACH[0]+1262,REACH[1]+943,"Signal Orchard",P["newleaf"])
    map_label(draw,REACH[0]+722,REACH[1]+414,"Echo Archive",P["lilac"])
    map_label(draw,REACH[0]+963,REACH[1]+1231,"Salvage Locks",P["amber"])
    text(draw,(W-55,H-38),"DRIFTFALL  /  PROPOSED ROUTES AND SIDE AREAS",19,MUTED,True,anchor="rt")
    return sky.image.convert("RGB")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reach-map",type=Path,default=DEFAULT_ASSETS/"world_map_1x.png")
    parser.add_argument("--asset-dir",type=Path,default=DEFAULT_ASSETS)
    parser.add_argument("--output",type=Path,default=DEFAULT_ASSETS/"driftfall_connected_map.png")
    args=parser.parse_args()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    with Image.open(args.reach_map) as source:
        image=draw_map(source,Atlas(args.asset_dir))
    image.save(args.output,optimize=True)
    print(f"Saved {image.width}x{image.height} map to {args.output}")


if __name__ == "__main__":
    main()
