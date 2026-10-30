"""Investigation only: compose a private baseline image outside the repository.

Requires Pillow with WebP support. This does not change production artwork or
rendering. All output images retain the source artwork's redistribution limits.
"""
import argparse
import hashlib
import json
from pathlib import Path
import time

from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("metadata", type=Path)
    parser.add_argument("sheet", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    repository = Path(__file__).resolve().parents[2]
    if args.output.resolve().is_relative_to(repository):
        raise ValueError("Private investigation images must be written outside the repository")
    metadata_bytes = args.metadata.read_bytes()
    sheet_bytes = args.sheet.read_bytes()
    atlas = json.loads(metadata_bytes)
    sheet = Image.open(args.sheet).convert("RGBA")
    scale = sheet.width / atlas["sheetWidth"]
    if scale != sheet.height / atlas["sheetHeight"] or scale != int(scale):
        raise ValueError("Expected an integer, equal source scale on both axes")
    scale = int(scale)
    cells = [atlas["cells"][piece["cellIndex"]] for piece in atlas["pieces"]]
    x = min(cell["x"] for cell in cells)
    y = min(cell["y"] for cell in cells)
    width = max(cell["x"] + cell["width"] for cell in cells) - x
    height = max(cell["y"] + cell["height"] for cell in cells) - y
    if any(value != int(value) for cell in cells for value in cell.values()):
        raise ValueError("Prototype requires integer metadata coordinates")
    args.output.mkdir(parents=True, exist_ok=True)
    targets = [args.output / name for name in ("baseline.png", "baseline.webp", "composition.json")]
    if any(path.exists() for path in targets):
        raise ValueError("Use a fresh output directory; existing artifacts are preserved")
    start = time.perf_counter()
    output = Image.new("RGBA", (width * scale, height * scale))
    for cell in cells:
        left, top = cell["sheetX"] * scale, cell["sheetY"] * scale
        crop = sheet.crop((left, top, left + cell["width"] * scale, top + cell["height"] * scale))
        output.alpha_composite(crop, ((cell["x"] - x) * scale, (cell["y"] - y) * scale))
    composition_ms = (time.perf_counter() - start) * 1000
    formats = {}
    for name, options in [("baseline.png", {"compress_level": 9}),
                          ("baseline.webp", {"lossless": True, "exact": True, "method": 6})]:
        start = time.perf_counter()
        output.save(args.output / name, **options)
        duration = (time.perf_counter() - start) * 1000
        decoded = Image.open(args.output / name).convert("RGBA")
        if decoded.tobytes() != output.tobytes():
            raise ValueError("Encoded image differs from composed RGBA pixels")
        formats[name] = {"bytes": (args.output / name).stat().st_size, "encodeMs": duration}
    result = {
        "composerVersion": 1, "metadataSha256": hashlib.sha256(metadata_bytes).hexdigest(),
        "sheetSha256": hashlib.sha256(sheet_bytes).hexdigest(),
        "sourceRevision": atlas["sourceRevision"], "pieces": len(cells),
        "sourceBytes": len(sheet_bytes), "sourcePixels": [sheet.width, sheet.height],
        "scale": scale, "worldBounds": {"x": x, "y": y, "width": width, "height": height},
        "pixels": list(output.size), "rgbaEquivalentBytes": output.width * output.height * 4,
        "compositionMs": composition_ms, "formats": formats,
    }
    targets[2].write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
