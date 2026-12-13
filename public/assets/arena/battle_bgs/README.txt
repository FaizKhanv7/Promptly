Battle arenas for single drifters.

Name a file bg_<mob_id>.png (for example bg_data-gremlin.png for the Scrap Crab) and that drifter fights in it
from its next battle on. Drifter ids are the `id` fields in src/arena/data/enemies.ts.

Paint the open clearing in the lower-middle of the picture: the fighters stand at about 60-70% of the screen's
height, the wizard and pet on the left and the drifter on the right. A 16:9 image works best (it is cropped to
cover the screen). Without a file, the drifter fights in the painting for the region it was met in.
