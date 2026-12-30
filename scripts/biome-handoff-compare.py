"""Compare matched pilot views on both sides of the actual LOD handoff."""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

base = Path('artifacts/terrain/step5-flight')
normal = base/'return-swap'
reference = base/'return-swap-reference'
def samples(folder):
    flight = json.loads((folder/'flight.json').read_text())
    return {row['frame']: row for row in flight['samples'] if row.get('handoff')}
full, extended = samples(normal), samples(reference)
assert full.keys() == extended.keys()
results = []
for direction in ('out-', 'back-'):
    rows = [row for row in full.values() if row['mark'].startswith(direction)]
    def coarse(row):
        h = row['handoff']
        return h['coarseIndexCount'] > 0 and h['coarseIndexCount'] in h['draws']
    def detailed(row):
        h = row['handoff']
        return h.get('latestReadySerial') and h['draws'] and not coarse(row)
    transition = next(i for i in range(1,len(rows)-1) if coarse(rows[i-1]) and detailed(rows[i]))
    assert detailed(rows[transition+1])
    for phase, row in zip(('before','during','after'), rows[transition-1:transition+2]):
        other = extended[row['frame']]
        assert row['position'] == other['position'] and row['lens'] == other['lens']
        assert other['handoff']['draws'] and other['handoff']['coarseIndexCount'] == 0
        name = row['mark']+'.png'
        images = [Image.open(folder/name).convert('RGB').crop((0,0,960,405)) for folder in (normal,reference)]
        diff = ImageChops.difference(*images)
        results.append(dict(direction=direction.rstrip('-'),phase=phase,frame=row['frame'],image=name,
            position=row['position'],block=row['handoff']['block'],coarseIndices=row['handoff']['coarseIndexCount'],
            submittedIndices=row['handoff']['draws'],refSubmittedIndices=other['handoff']['draws'],
            delayedWorkerReplies=row['handoff']['delayed'],terrainPixels=diff.width*diff.height,
            pixelsDifferingOver6=sum(max(pixel)>6 for pixel in diff.getdata()),meanRGB=ImageStat.Stat(diff).mean))
(base/'handoff-comparison.json').write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
