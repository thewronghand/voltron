#!/usr/bin/env python3
# Lists an image's layers as "<digest> <bytes> <mediaType>", in manifest order.
# Input: an OCI layout directory (rules_oci output) or a `docker save` tar.
# Usage: python3 -I layers.py <dir or tar>
import json
import os
import sys
import tarfile

src = sys.argv[1]
if os.path.isdir(src):
    def read(name):
        with open(os.path.join(src, name), "rb") as f:
            return f.read()
else:
    tar = tarfile.open(src)
    def read(name):
        return tar.extractfile(name).read()

index = json.loads(read("index.json"))
desc = index["manifests"][0]
manifest = json.loads(read("blobs/" + desc["digest"].replace(":", "/")))
# docker save wraps the image manifest in an index of its own.
if "manifests" in manifest:
    manifest = json.loads(read("blobs/" + manifest["manifests"][0]["digest"].replace(":", "/")))
for layer in manifest["layers"]:
    print(layer["digest"], layer["size"], layer["mediaType"])
