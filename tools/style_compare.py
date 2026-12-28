"""Compose docs/style-lock/compare-<w>.jpg: baseline (left) and this lesson (right), one row per section, each crop
the first 1100 px of the section. Input: docs/style-lock/_<name>-<w>-<section>.png from scripts/style-lock.mjs."""
from pathlib import Path
from PIL import Image

D = Path(__file__).resolve().parents[1] / "docs/style-lock"
SECS = ["hero", "lesson", "films", "lab", "python"]
for w in (1440, 1024, 390):
    rows = []
    for s in SECS:
        pair = []
        for n in ("baseline", "lesson"):
            p = D / f"_{n}-{w}-{s}.png"
            im = Image.open(p).convert("RGB") if p.exists() else Image.new("RGB", (w, 200), "white")
            pair.append(im.crop((0, 0, im.width, min(im.height, 1100))))
        h = max(i.height for i in pair)
        row = Image.new("RGB", (pair[0].width + pair[1].width + 24, h), (200, 200, 200))
        row.paste(pair[0], (0, 0)); row.paste(pair[1], (pair[0].width + 24, 0))
        rows.append(row)
    W = max(r.width for r in rows)
    out = Image.new("RGB", (W, sum(r.height for r in rows) + 24 * (len(rows) - 1)), (200, 200, 200))
    y = 0
    for r in rows:
        out.paste(r, (0, y)); y += r.height + 24
    scale = min(1.0, 2400 / out.width)
    out = out.resize((int(out.width * scale), int(out.height * scale)))
    out.save(D / f"compare-{w}.jpg", quality=82)
    print(w, out.size)
