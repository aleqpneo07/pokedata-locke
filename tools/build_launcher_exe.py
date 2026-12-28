#!/usr/bin/env python3
"""Empaqueta PokeData-Launcher.exe (WebView2 + Python) usando PyInstaller en tools/.venv."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = REPO_ROOT / "tools"
DIST_DIR = REPO_ROOT / "dist"
BUILD_DIR = TOOLS_DIR / "build"


def main() -> int:
    data_pairs = [
        (REPO_ROOT / "data" / "pokemon.json", "data"),
        (REPO_ROOT / "data" / "moves.json", "data"),
        (REPO_ROOT / "data" / "items.json", "data"),
        (REPO_ROOT / "data" / "abilities.json", "data"),
        (REPO_ROOT / "js" / "bb2Editor.js", "js"),
        (REPO_ROOT / "config" / "cloud-config.js", "config"),
        (REPO_ROOT / "assets" / "logo.png", "assets"),
        (REPO_ROOT / "assets" / "logo.ico", "assets"),
        (TOOLS_DIR / "sync_watcher.py", "tools"),
        (TOOLS_DIR / "launcher_ui", "tools/launcher_ui"),
    ]
    for src, _ in data_pairs:
        if not src.exists():
            print(f"[ERROR] Falta archivo requerido para empaquetar: {src}", file=sys.stderr)
            return 1

    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--noconfirm",
        "--clean",
        "--onefile",
        "--windowed",
        "--name", "PokeData-Launcher",
        "--icon", str(REPO_ROOT / "assets" / "logo.ico"),
        "--distpath", str(DIST_DIR),
        "--workpath", str(BUILD_DIR),
        "--specpath", str(TOOLS_DIR),
        "--paths", str(TOOLS_DIR),
        "--collect-all", "webview",
        "--collect-all", "pythonnet",
        "--collect-all", "clr_loader",
        "--hidden-import", "sync_watcher",
        "--hidden-import", "clr",
        "--hidden-import", "clr_loader",
        "--hidden-import", "pythonnet",
        "--hidden-import", "webview.platforms.edgechromium",
        "--hidden-import", "webview.platforms.winforms",
        "--hidden-import", "watchdog.observers",
        "--hidden-import", "watchdog.events",
    ]
    for src, dst in data_pairs:
        cmd.extend(["--add-data", f"{src};{dst}"])
    cmd.append(str(TOOLS_DIR / "launcher_app.py"))

    print("Ejecutando PyInstaller:", " ".join(cmd))
    res = subprocess.run(cmd, cwd=str(REPO_ROOT))
    if res.returncode == 0:
        out_exe = DIST_DIR / "PokeData-Launcher.exe"
        size_mb = round(out_exe.stat().st_size / (1024 * 1024), 2) if out_exe.exists() else 0
        print(f"OK -> {out_exe} ({size_mb} MB)")
    return res.returncode


if __name__ == "__main__":
    raise SystemExit(main())
