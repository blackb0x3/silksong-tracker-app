"""Summarize private study output without copying artwork into the repository."""
import argparse
import json
from pathlib import Path
from statistics import median

from PIL import Image, ImageChops, ImageStat


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("study", type=Path)
    parser.add_argument("visual", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    result = json.loads((args.study / "results.json").read_text())
    summary = {key: result[key] for key in ("browser", "viewport", "deviceScaleFactor", "capability", "composition")}
    summary["decode"] = []
    for file in ("sheet.webp", "baseline.webp", "baseline.png"):
        rows = [row for row in result["decode"] if row["file"] == file]
        summary["decode"].append({"file": file, "coldMedianMs": median(row["coldMs"] for row in rows),
                                  "warmMedianMs": median(row["warmMs"] for row in rows), "runs": rows})
    summary["interactions"] = []
    for coverage in ("whole", "unlocked"):
        for variant in ("pieces", "baked"):
            rows = [row for row in result["interactions"] if row["coverage"] == coverage and row["variant"] == variant]
            runs = []
            for row in rows:
                run = {key: row[key] for key in ("run", "nodes", "originalPieces", "scriptSeconds", "taskSeconds", "layoutSeconds", "longTasks", "jsHeapUsed", "errors")}
                for action in ("pan", "zoom"):
                    samples = sorted(sample["ms"] for sample in row["samples"] if sample["action"] == action)
                    run[action] = {"medianMs": median(samples), "p95Ms": samples[int(len(samples) * .95) - 1], "samples": len(samples)}
                runs.append(run)
            summary["interactions"].append({"coverage": coverage, "variant": variant, "runs": runs,
                "taskMedianSeconds": median(row["taskSeconds"] for row in rows),
                "scriptMedianSeconds": median(row["scriptSeconds"] for row in rows),
                "layoutMedianSeconds": median(row["layoutSeconds"] for row in rows),
                "panMedianMs": median(run["pan"]["medianMs"] for run in runs),
                "zoomMedianMs": median(run["zoom"]["medianMs"] for run in runs)})
    summary["pixelComparisons"] = []
    for coverage in ("whole", "unlocked"):
        for view in ("fit", "close", "moss"):
            with Image.open(args.visual / f"{coverage}-pieces-{view}.png") as source:
                original = source.convert("RGB")
            with Image.open(args.visual / f"{coverage}-baked-{view}.png") as source:
                candidate = source.convert("RGB")
            difference = ImageChops.difference(original, candidate)
            summary["pixelComparisons"].append({"coverage": coverage, "view": view, "pixels": list(original.size),
                "meanAbsoluteRgbError": ImageStat.Stat(difference).mean,
                "differenceBounds": difference.getbbox()})
    args.output.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
