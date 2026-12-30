from pathlib import Path
import json,math
root=Path('artifacts/terrain/step5-flight')
summary=[]
for path in sorted(root.glob('*/flight.json')):
    run=json.loads(path.read_text())
    tape=json.loads((Path('artifacts/terrain/step5-tapes')/(run['route']+'.json')).read_text())
    samples=run['samples']
    segments=[math.dist(a['position'],b['position']) for a,b in zip(samples,samples[1:])]
    speeds=[ds/((b['frame']-a['frame'])*.04) for ds,a,b in zip(segments,samples,samples[1:])]
    crossings=run['proof']['crossings']
    final=run['final']['stream']
    keys=next((frame for frame,key in tape['tape'] if 'Space' in key.split()),None)
    brake=[(a['frame'],round(speed,2)) for a,speed in zip(samples,speeds) if keys is not None and keys<=a['frame']<=keys+160]
    summary.append(dict(route=run['route'],mode=run['mode'],frames=run['frames'],seconds=run['frames']*.04,
        sampledPathKm=sum(segments)/1000,peakSampledMps=max(speeds),minimumAGL=run['minAGL'],
        maxPositionError=run['maxError'],maxAGLError=run['maxAglError'],readyCrossings=len(crossings),earliestLeadMs=min(row['leadMs'] for row in crossings),
        synchronousLoads=final['synchronousLoads'],rebuilt=run['rebuilt'],evictions=final['resident']['evictions'],
        trackedPeakBytes=final['combinedPeak']['bytes'],maxPacket=final['peakPacketBytes'],brakingSamples=brake,errors=run['errors']))
(root/'summary.json').write_text(json.dumps(summary,indent=2))
print(json.dumps(summary,indent=2))
