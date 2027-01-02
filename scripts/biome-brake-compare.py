"""Compare every held-worker brake frame with its matched unculled reference."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageChops


def compare(capture, reference):
    frames = json.loads((capture / "brake-delivery.json").read_text())
    flight = json.loads((reference / "flight.json").read_text())
    pose, = [s for s in flight["samples"] if s.get("mark") == "brake"]
    if [f["through"] for f in frames] != list(range(23, 28)):
        raise ValueError("Incomplete worker delivery sequence")
    rows = []
    with Image.open(reference / "brake.png") as image:
        if image.size != (960, 540):
            raise ValueError("Unexpected reference dimensions")
        truth = image.convert("RGB").crop((0, 0, 960, 405))
    for frame in frames:
        block = frame["through"]
        if frame["lens"] != pose["lens"] or frame["position"] != pose["position"]:
            raise ValueError(f"Camera or pilot moved at delivery {block}")
        if frame["stream"]["synchronousLoads"]:
            raise ValueError(f"Unprepared contact at delivery {block}")
        if [s["block"] for s in frame["draws"]] != list(range(24, 28)):
            raise ValueError(f"Incomplete draw evidence at delivery {block}")
        indices = {}
        for slab in frame["draws"]:
            draws = slab["draws"]
            coarse = slab["coarseIndexCount"]
            if not draws or coarse <= 0 or (coarse in draws) != (slab["block"] > block):
                raise ValueError(f"Missing or unexpected terrain draw at delivery {block}")
            indices[slab["block"]] = sum(draws)
        with Image.open(capture / f"through-{block}.png") as image:
            if image.size != (960, 540):
                raise ValueError(f"Unexpected dimensions at delivery {block}")
            diff = ImageChops.difference(truth, image.convert("RGB").crop((0, 0, 960, 405)))
        channels = diff.split()
        maximum = ImageChops.lighter(ImageChops.lighter(channels[0], channels[1]), channels[2])
        resident = frame["stream"]["resident"]
        rows.append(dict(through=block, differingPixels=sum(maximum.histogram()[7:]),
                         pixels=960*405, residentSlabs=resident["records"], residentBytes=resident["bytes"],
                         submittedIndices=indices, pending=frame["pending"]))
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("capture", type=Path)
    parser.add_argument("reference", type=Path)
    args = parser.parse_args()
    print(json.dumps(compare(args.capture, args.reference), indent=2))
