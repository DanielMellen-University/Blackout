from pathlib import Path
from PIL import Image, ImageChops, ImageStat
import json
base=Path('artifacts/terrain/step5-flight')
rows=[]
for p in sorted((base/'islands-normal').glob('*.png')):
    other=base/'islands-reference'/p.name
    if not other.exists(): raise RuntimeError(str(other))
    a,b=[Image.open(path).convert('RGB').crop((0,0,960,405)) for path in (p,other)]
    diff=ImageChops.difference(a,b)
    rows.append(dict(view=p.stem,pixels=a.width*a.height,meanRGB=ImageStat.Stat(diff).mean,
                     different=sum(max(rgb)>6 for rgb in diff.getdata())))
(base/'visibility.json').write_text(json.dumps(rows,indent=2))
print(rows)
