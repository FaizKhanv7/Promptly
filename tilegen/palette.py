"""Every colour in the sheet lives here.

Each entry is a ramp built from ONE base colour (the middle tone) by make_ramp():
shadows slide cooler/more saturated, lights slide warmer/less saturated.
Tweak a base hex to retint a whole material; pass an explicit list to Ramp() to
hand-pick tones. n=5 or 6 tones per ramp, ~45 ramps -> one cohesive family.
"""
from .engine import Ramp, make_ramp

P: dict[str, Ramp] = {}


def _r(name, base, n=5, **kw):
    P[name] = make_ramp(base, n=n, **kw)


# ---- ground (one per district) -----------------------------------------------
_r("grass_green", "#3d8c4b", 6)
_r("grass_shard", "#7c58a6", 6)
_r("grass_amber", "#8b983d", 6)
_r("grass_ember", "#8d513a", 6)
_r("grass_breach", "#30408c", 6, dark=0.5, light=0.55)
_r("dirt", "#8a6a4c", 5)
_r("grass_ice", "#a8cde4", 6, dark=0.42, light=0.35)
_r("grass_steel", "#4b5068", 6, dark=0.5)
_r("grass_sanctum", "#b4a6c8", 6, dark=0.42, light=0.35)
_r("leaf_frost", "#8fc4d4", 6, dark=0.5, light=0.4)
_r("leaf_ice", "#9fd4f0", 6, dark=0.5, light=0.4)
_r("leaf_pine_frost", "#3f7f78", 6, dark=0.55, cool=0.18)   # dark blue-green needles under the snow
_r("snow", "#e6f0fa", 6, dark=0.30, light=0.10)
_r("cliff_brown", "#7b5c4a", 6, dark=0.6)
_r("cliff_ice", "#9fc2de", 6, dark=0.5)
_r("cliff_steel", "#4d5266", 6, dark=0.55)
_r("cliff_sanct", "#a79ac2", 6, dark=0.5)
_r("cliff_purple", "#6c5a8c", 6, dark=0.6)
_r("cliff_red", "#80483a", 6, dark=0.6)
_r("cliff_blue", "#4a5a90", 6, dark=0.6)
_r("rust", "#9a5a3c", 5)
_r("sand", "#c9b283", 5)
_r("shallow", "#4f8cbd", 5, dark=0.4)

# ---- foliage -----------------------------------------------------------------
_r("leaf_oak", "#43a655", 6, dark=0.50)
_r("leaf_oak2", "#5eb44c", 6, dark=0.50)       # sunnier oak, for variety
_r("leaf_pine", "#2f8866", 6, dark=0.50)
_r("leaf_birch", "#86be58", 6, dark=0.55)
_r("leaf_amber", "#e3ae3c", 6, dark=0.46, cool=0.20)
_r("leaf_amber2", "#dd8030", 6, dark=0.46, cool=0.20)
_r("leaf_shard", "#9b63d2", 6, dark=0.55)
_r("leaf_spire", "#4f94e0", 6, dark=0.55)
_r("leaf_sprout", "#7bcf5a", 6)
_r("grass_dry", "#b0a24a", 6, dark=0.5)
_r("leaf_blossom", "#ee9fbf", 6, dark=0.42)
_r("leaf_blossom_w", "#f1e6ee", 6, dark=0.38)
_r("leaf_maple", "#d44a36", 6, dark=0.5, cool=0.22)
_r("leaf_willow", "#98bf58", 6, dark=0.5)
_r("leaf_cypress", "#2f7f6a", 6, dark=0.55)
_r("cap_purple", "#a867dc", 6, dark=0.5)
_r("cap_teal", "#33c4b0", 6, dark=0.5)
_r("bark_grey", "#6b6670", 5)
_r("bark", "#7b543f", 5)
_r("bark_birch", "#d9d3c8", 5, dark=0.5)
_r("bark_dead", "#58444a", 5)
_r("bark_shard", "#5c4372", 5)

# ---- stone / structure -------------------------------------------------------
_r("stone", "#8d95a3", 6)
_r("stone_warm", "#9a8f8c", 6)
_r("paver", "#8e9a9f", 6)
_r("cliff", "#7c7690", 6, dark=0.62)
_r("metal", "#8b94a6", 5)
_r("metal_dark", "#4a5068", 5)
_r("wood", "#a06f3f", 5)
_r("wood_dark", "#6a4430", 5)
_r("cream", "#ebe0c4", 5, dark=0.45)
_r("roof_blue", "#4268cc", 5)
_r("roof_terra", "#d4683a", 6, dark=0.5)
_r("plaster", "#efe2c6", 5, dark=0.4)
_r("teal", "#2cb7a0", 5)
_r("glass", "#74d8d2", 5)
_r("red", "#d94b3d", 5)
_r("orange", "#ee9440", 5)
_r("gold", "#f3c24f", 5)
_r("plum", "#7f4f9e", 5)
_r("rose", "#e0708f", 5)
_r("crystal_purple", "#b47ee6", 5)
_r("crystal_teal", "#38d0bd", 5)
_r("crystal_blue", "#4f9be8", 5)
_r("ember", "#f0702c", 5, dark=0.5)
_r("ember_rock", "#6e4a48", 5)
_r("rift", "#30448e", 5, dark=0.55)
_r("ink", "#262a45", 5)

# ---- water -------------------------------------------------------------------
_r("water", "#3a72ae", 6, dark=0.50, light=0.55)
_r("water_shard", "#4a78d8", 6)

# ---- characters --------------------------------------------------------------
_r("skin", "#eab08e", 5, dark=0.42)
_r("hair_brown", "#8a4a2e", 5)
_r("hair_grey", "#d8d4cf", 5, dark=0.4)
_r("shirt_green", "#3fae6a", 5)
_r("hat_red", "#e5603a", 5)
_r("pants", "#3b4a8a", 5)
_r("leather", "#a8693f", 5)
_r("white", "#f3efe6", 5, dark=0.35)
_r("blue_bot", "#4aa8e8", 5)
_r("orange_bot", "#f09a3a", 5)

# Soft translucent ground shadow colour (r, g, b); alpha is set per sprite.
SHADOW = (24, 18, 48)
