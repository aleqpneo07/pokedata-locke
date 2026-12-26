"""Bundles PokéData Locke into a single self-contained HTML file (dist/pokedata-locke.html).

This eliminates CORS issues under file:// by inlining CSS, JSON datasets,
and concatenating ES modules in topological order inside an IIFE.
"""

from __future__ import annotations

import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent.resolve()
DIST_DIR = ROOT / "dist"
DIST_DIR.mkdir(parents=True, exist_ok=True)

JS_ORDER = [
    "config/cloud-config.js",
    "js/constants.js",
    "js/typeEffectiveness.js",
    "js/statsCalc.js",
    "js/search.js",
    "js/storage.js",
    "js/services/uiFeedback.js",
    "js/services/cacheService.js",
    "js/services/editionsService.js",
    "js/services/autoSyncService.js",
    "js/data/economyCatalog.js",
    "js/services/economyService.js",
    "js/modules/dashboardView.js",
    "js/modules/editionGuideView.js",
    "js/modules/multiplayerView.js",
    "js/modules/economyView.js",
    "js/modules/retroIcons.js",
    "js/modules/homeAndChangelogView.js",
    "js/bb2Editor.js",
    "js/saveParser.js",
    "js/firebaseSync.js",
    "js/battleEngine.js",
    "js/modules/battleAnimations.js",
    "js/modules/battleBackgrounds.js",
    "js/modules/arenaSeries.js",
    "js/data/championsData.js",
    "js/services/championsService.js",
    "js/modules/championsView.js",
    "js/app.js",
]

IMPORT_BLOCK_RE = re.compile(
    r"^\s*import\s+(?:[\s\S]*?from\s+)?[\"'][^\"']+[\"'];?\s*$",
    re.MULTILINE,
)
EXPORT_PREFIX_RE = re.compile(
    r"^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)",
    re.MULTILINE,
)


def strip_esm_syntax(code: str, filename: str) -> str:
    # Strip multi-line or single-line import statements
    cleaned = IMPORT_BLOCK_RE.sub("", code)
    # Strip leading `export ` before declarations
    cleaned = EXPORT_PREFIX_RE.sub("", cleaned)
    return f"\n/* ===== {filename} ===== */\n" + cleaned.strip() + "\n"


def main() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css/styles.css").read_text(encoding="utf-8")
    eco_css_path = ROOT / "css/ecosystem.css"
    eco_css = eco_css_path.read_text(encoding="utf-8") if eco_css_path.exists() else ""
    px_css_path = ROOT / "css/retrofuturistic.css"
    px_css = px_css_path.read_text(encoding="utf-8") if px_css_path.exists() else ""

    pokemon_json = (ROOT / "data/pokemon.json").read_text(encoding="utf-8")
    typechart_json = (ROOT / "data/typechart.json").read_text(encoding="utf-8")
    moves_json = (ROOT / "data/moves.json").read_text(encoding="utf-8")
    items_json = (ROOT / "data/items.json").read_text(encoding="utf-8")
    abilities_json = (ROOT / "data/abilities.json").read_text(encoding="utf-8")

    editions_map: dict[str, object] = {}
    editions_dir = ROOT / "data/editions"
    if editions_dir.exists():
        for ed_file in sorted(editions_dir.glob("*.json")):
            if ed_file.name == "index.json":
                continue
            editions_map[ed_file.stem] = json.loads(ed_file.read_text(encoding="utf-8"))
    editions_json = json.dumps(editions_map, ensure_ascii=False)

    # Safely escape </script> if it ever appeared inside JSON
    bundle_obj = (
        f'{{"pokemon":{pokemon_json},"typeChart":{typechart_json},"moves":{moves_json},"items":{items_json},"abilities":{abilities_json},"editions":{editions_json}}}'
    ).replace("</", "<\\/")

    js_chunks = [
        strip_esm_syntax((ROOT / rel).read_text(encoding="utf-8"), rel)
        for rel in JS_ORDER
    ]
    combined_js = "\n".join(js_chunks).replace("</script>", "<\\/script>")

    inline_style = f"<style>\n{css}\n{eco_css}\n{px_css}\n</style>"
    inline_scripts = (
        f"<script>\nwindow.__POKEDATA_BUNDLE__ = {bundle_obj};\n</script>\n"
        f"<script>\n(function () {{\n\"use strict\";\n{combined_js}\n}})();\n</script>"
    )

    out_html = html.replace('<link rel="stylesheet" href="css/styles.css" />', inline_style)
    out_html = out_html.replace('<link rel="stylesheet" href="css/ecosystem.css" />', "")
    out_html = out_html.replace('<link rel="stylesheet" href="css/retrofuturistic.css" />', "")
    out_html = out_html.replace(
        '<script type="module" src="js/app.js"></script>',
        inline_scripts,
    )

    # Inline PNG favicon & brand logo as base64 data URIs for offline file:// support
    for rel_img in ("assets/favicon.png", "assets/logo.png"):
        img_path = ROOT / rel_img
        if img_path.exists():
            b64 = base64.b64encode(img_path.read_bytes()).decode("ascii")
            out_html = out_html.replace(rel_img, f"data:image/png;base64,{b64}")

    out_path = DIST_DIR / "pokedata-locke.html"
    out_path.write_text(out_html, encoding="utf-8")
    size_kb = round(out_path.stat().st_size / 1024, 1)
    print(f"Single-file bundle created: {out_path} ({size_kb} KB)")


if __name__ == "__main__":
    main()
