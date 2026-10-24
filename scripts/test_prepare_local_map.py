"""Deterministic preparation safety tests; never read an installed game."""
import contextlib
import importlib.util
import io
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("prepare_local_map", Path(__file__).with_name("prepare-local-map.py"))
assert spec is not None and spec.loader is not None
preparation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preparation)


class PrivateMapPreparationTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory(prefix="silksong-map-test-")
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.game = self.root / "game"
        self.bundle = self.game / "Hollow Knight Silksong_Data/StreamingAssets/aa/StandaloneWindows64/maps_assets_all.bundle"
        self.bundle.parent.mkdir(parents=True)
        self.bundle.write_bytes(b"synthetic bundle, never changed")
        self.target = self.root / "project/src/assets/maps/pharloom-pieces.webp"
        self.metadata = b"synthetic coordinate registry"
        self.sheet = b"synthetic image bytes"

    def extraction(self, command, **options):
        workspace = Path(options["cwd"])
        (workspace / "js/map.js").write_bytes(self.metadata)
        (workspace / "assets/map").mkdir(parents=True)
        (workspace / "assets/map/pieces-hd.webp").write_bytes(self.sheet)
        return subprocess.CompletedProcess(command, 0)

    def prepare(self, metadata_hash=None):
        with patch.object(preparation, "ROOT", self.root / "project"), \
             patch.object(preparation, "MAP_METADATA_SHA", metadata_hash or preparation.digest(self.metadata)), \
             patch.object(preparation.importlib.util, "find_spec", return_value=object()), \
             patch.object(preparation, "download", return_value=b"synthetic pinned input"), \
             patch.object(preparation, "adapt_extractor", return_value="# synthetic extraction"), \
             patch.object(preparation.subprocess, "run", side_effect=self.extraction), \
             contextlib.redirect_stdout(io.StringIO()):
            preparation.prepare(self.game)

    def test_matching_geometry_publishes_private_sheet_without_game_writes(self):
        self.prepare()
        self.assertEqual(self.target.read_bytes(), self.sheet)
        self.assertEqual(self.bundle.read_bytes(), b"synthetic bundle, never changed")
        self.prepare()  # An identical output is safe to keep.
        self.assertEqual(list(self.target.parent.glob("*.local")), [])

    def test_geometry_mismatch_never_installs_a_sheet(self):
        with self.assertRaisesRegex(ValueError, "geometry differs"):
            self.prepare("wrong hash")
        self.assertFalse(self.target.exists())

    def test_different_existing_artwork_is_preserved(self):
        self.target.parent.mkdir(parents=True)
        self.target.write_bytes(b"user's different map")
        with self.assertRaisesRegex(ValueError, "different local map"):
            self.prepare()
        self.assertEqual(self.target.read_bytes(), b"user's different map")

    def test_platform_adaptation_removes_only_the_unrelated_pin_migration(self):
        source = "'StandaloneLinux64'\n    if subprocess.run(['node', 'tool']):\n        stop()\n    os.replace(new, target)\n"
        result = preparation.adapt_extractor(source, "StandaloneWindows64")
        self.assertIn("'StandaloneWindows64'", result)
        self.assertIn("os.replace(new, target)", result)
        self.assertNotIn("subprocess.run", result)
        with self.assertRaises(ValueError):
            preparation.adapt_extractor(source, "unexpected")


if __name__ == "__main__":
    unittest.main()
