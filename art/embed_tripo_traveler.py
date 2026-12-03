"""Pack a Blender-exported traveler into the offline WebGL build."""
import base64
import gzip
import re
import sys
from pathlib import Path

asset, page = map(Path, sys.argv[1:])
raw = asset.read_bytes()
if raw[:4] != b"glTF":
    raise ValueError("Expected a binary glTF export")
payload = base64.b64encode(gzip.compress(raw, compresslevel=9, mtime=0)).decode()
text, count = re.subn(r"(const yunlanTravelerGLB=')[^']+(';)", lambda m: m[1]+payload+m[2], page.read_text())
if count != 1:
    raise ValueError("Expected exactly one traveler asset")
page.write_text(text)
