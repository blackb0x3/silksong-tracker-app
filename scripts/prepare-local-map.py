#!/usr/bin/env python3
"""Prepare private map artwork from an installed game for this machine's build.

Development-only: downloads a pinned MIT extraction tool, never game artwork.
Game files are only read. Generated Team Cherry artwork is deliberately gitignored.
See docs/scene-maps.md for the tested environment and limitations.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import urllib.request

REVISION = "ebcc2e9bda3c84ba3529d982d429a724b94597eb"
BASE = f"https://raw.githubusercontent.com/betorzdev/pharloom-calculator/{REVISION}/"
EXTRACTOR_SHA = "c7473d2264c9241ef261f89fd146dc3e960f933eac6127b2d7e12a702a097621"
PICKUPS_SHA = "ea7244eeec53129e548555ae19dff316fe45e3b0c2e0d5d79b85427e3b277386"
MAP_METADATA_SHA = "980a2bdd0832264c484f6414fc6adefae3e33f74c7cef449164975ec0dd2663d"
ROOT = Path(__file__).resolve().parent.parent


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def download(relative: str, expected: str) -> bytes:
    with urllib.request.urlopen(BASE + relative, timeout=30) as response:
        data = response.read(2 * 1024 * 1024 + 1)
    if len(data) > 2 * 1024 * 1024 or digest(data) != expected:
        raise ValueError("Pinned extraction input failed its size or checksum check")
    return data


def adapt_extractor(source: str, platform: str) -> str:
    if platform not in {"StandaloneWindows64", "StandaloneLinux64"}:
        raise ValueError("Unsupported game asset layout")
    source = source.replace("'StandaloneLinux64'", repr(platform), 1)
    # The upstream post-processing migrates its unrelated administrator pin edits.
    # This isolated tool has no such edits; keep only its ordinary metadata write.
    start = source.index("    if subprocess.run(['node'")
    end = source.index("    os.replace(new", start)
    return source[:start] + source[end:]


def prepare(game: Path) -> None:
    for package in ("UnityPy", "numpy", "PIL"):
        if importlib.util.find_spec(package) is None:
            raise ValueError("Missing development dependencies; see docs/scene-maps.md")
    aa = game / "Hollow Knight Silksong_Data" / "StreamingAssets" / "aa"
    platforms = [name for name in ("StandaloneWindows64", "StandaloneLinux64") if (aa / name / "maps_assets_all.bundle").is_file()]
    if len(platforms) != 1:
        raise ValueError("Expected one supported installed-game map bundle layout")
    extractor = adapt_extractor(download("tools/extract-map.py", EXTRACTOR_SHA).decode("utf-8"), platforms[0])
    pickups = download("kb/data/game/pickups.json", PICKUPS_SHA)
    with tempfile.TemporaryDirectory(prefix="silksong-private-map-") as temporary:
        workspace = Path(temporary)
        for folder in ("tools", "js", "kb/data/game"):
            (workspace / folder).mkdir(parents=True)
        script = workspace / "tools/extract-map.py"
        script.write_text(extractor, encoding="utf-8")
        (workspace / "kb/data/game/pickups.json").write_bytes(pickups)
        # Output is captured: upstream exceptions may contain private installation paths.
        result = subprocess.run([sys.executable, str(script), str(game)], cwd=workspace,
                                capture_output=True, timeout=600, check=False)
        if result.returncode != 0:
            raise ValueError("Game map extraction failed; the installed build may differ")
        metadata = (workspace / "js/map.js").read_bytes()
        if digest(metadata) != MAP_METADATA_SHA:
            raise ValueError("Installed map geometry differs from the bundled coordinates; no artwork was installed")
        sheet = (workspace / "assets/map/pieces-hd.webp").read_bytes()
        if not sheet or len(sheet) > 16 * 1024 * 1024:
            raise ValueError("Extracted map exceeds the artwork size limit")
        target = ROOT / "src/assets/maps/pharloom-pieces.webp"
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists():
            if digest(target.read_bytes()) != digest(sheet):
                raise ValueError("A different local map already exists; preserve or remove it before replacing it")
        else:
            # Write completely before publishing, without replacing a concurrent file.
            with tempfile.NamedTemporaryFile(dir=target.parent, suffix=".local", delete=False) as output:
                staging = Path(output.name)
                try:
                    output.write(sheet)
                    output.flush()
                    os.fsync(output.fileno())
                except OSError:
                    output.close()
                    staging.unlink(missing_ok=True)
                    raise
            try:
                os.link(staging, target)
            finally:
                staging.unlink(missing_ok=True)
        print(f"Private offline map prepared: {len(sheet):,} bytes; SHA-256 {digest(sheet)}")
        print("Artwork is gitignored and is not covered by the project's MIT license.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game_directory", type=Path, help="Installed game's root directory")
    options = parser.parse_args()
    try:
        prepare(options.game_directory.resolve())
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        # Only our fixed validation messages are safe to expose; OS/network errors can
        # include private paths. Do not print raw exceptions or extraction output.
        print(str(error) if isinstance(error, ValueError) else "Map preparation could not finish; no game files were changed.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
