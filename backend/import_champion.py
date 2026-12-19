"""Extract only the latest champion from a closed ALife SQLite snapshot."""
import json
import math
from pathlib import Path
import sqlite3
import struct
import sys

source = Path(sys.argv[1]).resolve(strict=True)
with sqlite3.connect(source.as_uri() + "?immutable=1", uri=True) as db:
    generation, blob = db.execute(
        "SELECT generation, weights_blob FROM champion_brains ORDER BY generation DESC LIMIT 1"
    ).fetchone()
weights = struct.unpack("<88f", blob)
if not all(map(math.isfinite, weights)):
    raise ValueError("Invalid network weights")
Path(__file__).with_name("champion.local.json").write_text(
    json.dumps(dict(generation=generation, weights=weights)), encoding="utf-8"
)
print("Imported generation", generation)
