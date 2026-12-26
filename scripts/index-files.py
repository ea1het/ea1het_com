"""Rebuild the local and offline fallback list for /files/."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
files = [
    {"name": path.name, "size": path.stat().st_size}
    for path in sorted((root / "files").iterdir())
    if path.is_file() and not path.is_symlink()
    and not path.name.startswith(".") and path.name != "index.html"
]
(root / "assets/files.json").write_text(
    json.dumps(files, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
