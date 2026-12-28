"""Compatibility wrapper delegating to tools/blender/build.py."""

from pathlib import Path
import runpy
import sys

TARGET = Path(__file__).resolve().parent / "blender" / "build.py"
if str(TARGET.parent) not in sys.path:
    sys.path.insert(0, str(TARGET.parent))
runpy.run_path(str(TARGET), run_name="__main__")
