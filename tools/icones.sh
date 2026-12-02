#!/bin/sh
# Régénère toutes les icônes (PNG + favicon.ico) depuis assets/icone-domino*.svg. Usage : NODE_PATH=$(npm root -g) sh tools/icones.sh
set -e; cd "$(dirname "$0")/.."
node tools/icones.js
python3 - <<'PY'
from PIL import Image
import os
ims = [Image.open(f'assets/_fav{n}.png').convert('RGBA') for n in (48, 32, 16)]
ims[0].save('assets/favicon.ico', format='ICO', sizes=[(48, 48), (32, 32), (16, 16)], append_images=ims[1:])
for n in (16, 32, 48): os.remove(f'assets/_fav{n}.png')
PY
