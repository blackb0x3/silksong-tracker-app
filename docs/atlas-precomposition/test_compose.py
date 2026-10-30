"""Synthetic composition checks; requires the optional study Pillow environment."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

spec = importlib.util.spec_from_file_location("compose", Path(__file__).with_name("compose.py"))
composer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(composer)


class CompositionTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.metadata = self.root / "atlas.json"
        self.sheet = self.root / "sheet.png"
        self.output = self.root / "result"
        image = Image.new("RGBA", (4, 2), (255, 0, 0, 255))
        for x in (2, 3):
            for y in (0, 1):
                image.putpixel((x, y), (0, 0, 255, 128))
        image.save(self.sheet)
        self.metadata.write_text(json.dumps({
            "sourceRevision": "synthetic", "sheetWidth": 4, "sheetHeight": 2,
            "cells": [
                {"x": 10, "y": 20, "width": 2, "height": 2, "sheetX": 0, "sheetY": 0},
                {"x": 11, "y": 20, "width": 2, "height": 2, "sheetX": 2, "sheetY": 0},
                {"x": 15, "y": 20, "width": 2, "height": 2, "sheetX": 0, "sheetY": 0},
            ], "pieces": [{"cellIndex": 0}, {"cellIndex": 1}, {"cellIndex": 2}],
        }))

    def compose(self):
        with patch("sys.argv", ["compose", str(self.metadata), str(self.sheet), str(self.output)]), contextlib.redirect_stdout(io.StringIO()):
            composer.main()

    def test_crops_world_offset_alpha_order_and_transparent_gap(self):
        self.compose()
        for name in ("baseline.png", "baseline.webp"):
            image = Image.open(self.output / name).convert("RGBA")
            self.assertEqual(image.size, (7, 2))
            self.assertEqual(image.getpixel((0, 0)), (255, 0, 0, 255))
            self.assertEqual(image.getpixel((1, 0)), (127, 0, 128, 255))
            self.assertEqual(image.getpixel((2, 0)), (0, 0, 255, 128))
            self.assertEqual(image.getpixel((3, 0)), (0, 0, 0, 0))
        manifest = json.loads((self.output / "composition.json").read_text())
        self.assertEqual(manifest["worldBounds"], {"x": 10, "y": 20, "width": 7, "height": 2})

    def test_existing_artifact_is_preserved(self):
        self.compose()
        before = (self.output / "baseline.webp").read_bytes()
        with self.assertRaisesRegex(ValueError, "fresh output directory"):
            self.compose()
        self.assertEqual((self.output / "baseline.webp").read_bytes(), before)

    def test_incompatible_sheet_ratio_is_rejected(self):
        Image.new("RGBA", (3, 2)).save(self.sheet)
        with self.assertRaisesRegex(ValueError, "equal source scale"):
            self.compose()
        self.assertFalse(self.output.exists())


if __name__ == "__main__":
    unittest.main()
