"""Removes the near-white background of the Promptly logo JPEG (colour-to-alpha).

Every pixel is treated as: pixel = bg*(1-a) + fg*a, so the darkest-vs-background channel
gives the opacity and the true foreground colour is recovered. Works because the logo is
darker than its (almost uniform, ~253) background everywhere.

usage: python logo_to_alpha.py <in.jpg> <out.png> <preview_dark.png> <preview_page.png>
"""
import sys

import numpy as np
from PIL import Image

src, out, prev_dark, prev_page = sys.argv[1:5]
im = np.asarray(Image.open(src).convert("RGB")).astype(np.float64)

# background estimate from the border (std < 1 in this file)
border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
bg = np.full(3, border.mean())
print("background", bg.round(1))

# opacity: how far each channel has moved away from the background
alpha = np.max((bg - im) / bg, axis=2).clip(0, 1)
# JPEG noise floor -> fully transparent, and gently ramp so edges stay smooth
FLOOR = 0.03
alpha = np.where(alpha < FLOOR, 0.0, (alpha - FLOOR) / (1 - FLOOR)).clip(0, 1)
# recover the foreground colour
a3 = np.maximum(alpha[..., None], 1e-4)
fg = ((im - bg * (1 - a3)) / a3).clip(0, 255)
fg = np.where(alpha[..., None] > 0, fg, 0)

rgba = np.dstack([fg, alpha * 255]).round().astype(np.uint8)
logo = Image.fromarray(rgba, "RGBA")

# Trim the empty padding (the JPEG is ~60% margin) so the artwork can be shown at a useful size,
# then upscale 4x with Lanczos in premultiplied space (no dark/white fringes) plus a light sharpen.
# The source is only 271x76, so this is the best that can be done without a higher-res original.
from PIL import ImageFilter
ys, xs = np.where(alpha > 0.15)
pad = 3
box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, logo.width), min(ys.max() + pad + 1, logo.height))
logo = logo.crop(box)
print("cropped to", logo.size, "from", (im.shape[1], im.shape[0]))
logo = logo.convert("RGBa").resize((logo.width * 4, logo.height * 4), Image.LANCZOS).convert("RGBA")
r, g, b, a = logo.split()
sharp = Image.merge("RGB", (r, g, b)).filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
logo = Image.merge("RGBA", (*sharp.split(), a))
logo.save(out)
print("final logo", logo.size, "aspect %.4f" % (logo.width / logo.height))

def over(color):
    base = np.empty_like(im)
    base[:] = color
    a = alpha[..., None]
    comp = fg * a + base * (1 - a)
    return Image.fromarray(comp.round().astype(np.uint8), "RGB")

# previews are scaled 4x with nearest-neighbour so halos are easy to see
over((14, 14, 14)).resize((im.shape[1] * 4, im.shape[0] * 4), Image.NEAREST).save(prev_dark)
over((251, 251, 248)).resize((im.shape[1] * 4, im.shape[0] * 4), Image.NEAREST).save(prev_page)
print("wrote", out, "transparent fraction: %.2f" % float((alpha == 0).mean()))
