#!/usr/bin/env python3
# Summarises layer-cache-ch{3,4,5}.raw.txt (Chapter 5: image count from the raw file, ten): for src (vs warm) and dep (vs warm2),
# the images whose layer list changed, the changed layers, the distinct new
# layers and their bytes (blob size as shipped: Chapter 3 gzip, Chapter 4 our
# layers uncompressed tar), the bytes of the changed images' archives, and
# the archive bytes of all nine (infra/up.sh loads all nine every run).
# Usage: python3 -I layer-cache-analyze.py <raw>
import sys
from collections import defaultdict

layers = defaultdict(lambda: defaultdict(list))  # state -> image -> [(digest, size)]
save = defaultdict(dict)
times = {}
for line in open(sys.argv[1]):
    parts = line.split()
    if not parts:
        continue
    if parts[0] == "layer":
        layers[parts[1]][parts[2]].append((parts[3], int(parts[4])))
    elif parts[0] == "save":
        save[parts[1]][parts[2]] = int(parts[3])
    elif parts[0] == "time":
        times[parts[1]] = float(parts[2])

for state, base in (("warm", None), ("warm2", None), ("src", "warm"), ("dep", "warm2")):
    print(f"{state}: build {times.get(state, float('nan')):.3f} s, all {len(save[state])} archives {sum(save[state].values()):,} B")
    if base is None:
        continue
    changed_images = []
    changed_layers = 0
    new = {}
    for image, now in layers[state].items():
        before = layers[base][image]
        before_digests = {d for d, _ in before}
        diff = [(d, s) for d, s in now if d not in before_digests]
        if diff or len(now) != len(before):
            changed_images.append(image)
            changed_layers += len(diff)
            for d, s in diff:
                new[d] = s
    archives = sum(save[state][i] for i in changed_images)
    print(f"  images changed {len(changed_images)} / {len(layers[state])}: {' '.join(changed_images)}")
    print(f"  layers changed {changed_layers} (summed over images), distinct new layers {len(new)}, {sum(new.values()):,} B")
    print(f"  archives of the changed images {archives:,} B")
