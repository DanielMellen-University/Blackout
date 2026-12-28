"""Summarize completed Step 4 runs. Use Python 3 and Pillow for the pixel comparisons."""
from pathlib import Path
import hashlib
import json
import math
from PIL import Image, ImageChops, ImageDraw

root = Path("docs/rewrite-streaming")
raw = Path("artifacts/terrain/step4-browser")
read = lambda p: json.loads(p.read_text())
routes = {}
for name in ["boost-middle", "reference", "late-switch", "cruise-circuit", "boost-turn", "return-reference"]:
    d = read(root / (name + ".json"))
    samples = d["samples"]
    stats = d["final"]["stream"]
    peak = max(math.dist(a["position"], b["position"]) / ((b["frame"]-a["frame"])*.04)
               for a, b in zip(samples, samples[1:]))
    assert abs(peak-d["peak"]) < .01
    assert d["maxAGLError"] < .025 and d["maxPositionError"] < .01 and d["endError"] < .01
    assert not d["errors"] and not stats["synchronousLoads"] and d["reordered"] > 0
    events = d["events"]
    real = [e for e in events if e["kind"] == "reply" and e["flight"]]
    requested = {(e["epoch"],e["id"]):e for e in events if e["kind"]=="request"}
    times = [e["at"]-requested[(e["epoch"],e["id"])]["at"] for e in events
             if e["kind"]=="ready" and (e["epoch"],e["id"]) in requested]
    crossings = [c for i,c in enumerate(d["crossings"]) if i and c["epoch"]==d["crossings"][i-1]["epoch"]]
    passages = list(dict.fromkeys(s["passage"] for s in samples))
    if name in ["boost-middle","reference","late-switch"]:
        assert "3/front/middle" in passages and "4/back/middle" in passages and passages[-1]=="5/front/lower"
    else:
        assert "return/front/2" in passages and "return/back/-1" in passages
    assert all(c["leadMs"]>=0 for c in crossings)
    routes[name] = {
        "distanceMetres":d["distance"], "simSeconds":d["frames"]*.04, "wallSeconds":d["wallMs"]/1000,
        "browserPeakMetresPerSecond":peak, "oracleMinimumDownwardMetres":d["minAGL"],
        "browserMaxSampledAglErrorMetres":d["maxAGLError"], "endErrorMetres":d["endError"],
        "preMovementChecks":d["checks"], "slabEntries":len(d["crossings"]),
        "inFlightRequests":sum(e["kind"]=="request" and e.get("flight",False) for e in events),
        "inFlightReplies":len(real),"reorderedDeliveries":d["reordered"],"failed":stats["failed"],"stale":stats["stale"],
        "minimumObservedEntryLeadMs":min(c["leadMs"] for c in crossings), "maximumRequestToReadyMs":max(times),
        "maxWorkerBuildMs":max(e["finished"]-e["started"] for e in real),"maxInstallMs":stats["peakInstallMs"],
        "synchronousRecoveryLoads":stats["synchronousLoads"],"evictions":stats["resident"]["evictions"],
        "peakResidentBytes":stats["resident"]["peakBytes"],"peakTriangles":stats["resident"]["peakTriangles"],
        "peakActiveReservation":stats["peakActive"],"peakReadyBytes":stats["peakReady"],
        "peakPacketBytes":stats["peakPacketBytes"],"combinedPeak":stats["combinedPeak"],
        "sampledRebuildMatches":d["rebuilt"],"passages":passages
    }
    if name=="cruise-circuit":
        found_turn=False
        for i,s in enumerate(samples):
            if s["passage"]=="return/back/-1":found_turn=True
            if found_turn and s["passage"]=="-1/back/lower" and s["position"][2]>=samples[0]["position"][2]:break
        halves=[samples[:i+1],samples[i:]]
        assert found_turn and d["rebuilt"]>0
        routes[name]["circuits"]=[dict(firstFrame=h[0]["frame"],lastFrame=h[-1]["frame"],
            sampledPeakBytes=max(s["resident"] for s in h),endingBytes=h[-1]["resident"],
            cumulativeEvictions=h[-1]["evictions"]) for h in halves]
comparisons=[]
for normal,reference,labels in [
    ("boost-middle","reference",["approach","fork","before","after"]),
    ("boost-turn","return-reference",["approach","reversal","return"])]:
    for label in labels:
        a,b=[Image.open(raw/(s+"-"+label+".png")).convert("RGB") for s in (normal,reference)]
        diff=ImageChops.difference(a,b)
        total=sum(p!=(0,0,0) for p in diff.get_flattened_data())
        draw=ImageDraw.Draw(diff)
        draw.rectangle((0,435,265,539),fill=0)
        draw.rectangle((825,445,959,539),fill=0)
        outside=sum(p!=(0,0,0) for p in diff.get_flattened_data())
        mismatches=[]
        if outside:
            for y in range(a.height):
                for x in range(a.width):
                    if diff.getpixel((x,y))!=(0,0,0):
                        mismatches.append([x,y,a.getpixel((x,y)),b.getpixel((x,y))])
        background=(36,35,38)
        missing=sum(p==background or q==background for _,_,p,q in mismatches)
        comparisons.append(dict(exactOutsideHud=(outside==0), changedToOrFromClearColour=missing,
                                differingOutsideHud=mismatches, normal=normal,reference=reference,view=label,totalDifferentPixels=total,
                                outsideHudDifferentPixels=outside,pixels=a.width*a.height,
                                normalDecodedSha256=hashlib.sha256(a.tobytes()).hexdigest(),
                                referenceDecodedSha256=hashlib.sha256(b.tobytes()).hexdigest()))
        assert missing==0,(label,missing)
p=read(root/"native-profile.json")
result=dict(routes=routes,comparisons=comparisons,native=dict(buffer=p["buffer"],renderer=p["renderer"],
            intervalMs=p["intervalMs"],overBudget=p["overBudget"],drawCalls=sum(row["draws"] for row in p["rows"][1:]),
            sampledBufferTransfers=len(p["transfers"]),submittedTransferBytes=sum(t["bytes"] for t in p["transfers"]),
            maxSubmissionCallMs=max((t["ms"] for t in p["transfers"]),default=None)),
            wingContact=read(root/"wing-contact.json"))
(root/"verification.json").write_text(json.dumps(result,indent=2)+"\n")
