#!/usr/bin/env python3
"""
PokéData Launcher — Aplicación de escritorio 1:1 para PokéData Locke.

Integra:
- Biblioteca de juegos (.nds / .gba / .3ds / .nsp) con autodetección de saves
- Lanzamiento de emulador + Auto-Sync en segundo plano (SHA-256 + watchdog/polling)
- Sincronización bidireccional con Firebase RTDB (equipo, PC, cementerio, medallas y economía)
- Canje directo de objetos comprados en la web sobre saves de Pokémon Boundless Black 2
  (creando copia .bak y recalculando CRC-16 + doble sello SHA-256 B2DEXEXT)
- Panel de 12 misiones autoverificadas (idénticas a la web)
- Detección / configuración de emuladores oficiales y lanzador CLI de Universal Randomizer (JAR)

Código 100% original — no copia ni redistribuye ROMs ni binarios propietarios.
"""

from __future__ import annotations

import json
import os
import queue
import shutil
import subprocess
import sys
import threading
import time
import tkinter as tk
import urllib.parse
import webbrowser
from pathlib import Path
from tkinter import filedialog, messagebox, scrolledtext, ttk
from typing import Any

# Soporte para ejecución directa y empaquetado PyInstaller (--onefile)
SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))
REPO_ROOT = Path(getattr(sys, "_MEIPASS", SCRIPT_DIR.parent))
if str(REPO_ROOT / "tools") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "tools"))

try:
    from PIL import Image, ImageTk  # type: ignore
    HAS_PIL = True
except Exception:
    HAS_PIL = False

try:
    import winsound  # type: ignore
    HAS_WINSOUND = True
except Exception:
    HAS_WINSOUND = False

import sync_watcher as sw  # noqa: E402

APP_TITLE = "PokéData Launcher"
APP_VERSION = "1.0.0"
DEFAULT_WEB_URL = "https://aleqpneo07.github.io/pokedata-locke/"

AVATAR_CHOICES = [
    "darkrai", "infernape", "pikachu", "charizard", "gengar", "lucario",
    "garchomp", "greninja", "gardevoir", "scizor", "tyranitar", "dragonite",
    "umbreon", "mimikyu", "meowscarada", "rayquaza",
]

GAME_ID_CHOICES = [
    ("boundless_b2", "Pokémon Boundless Black 2 (NDS)"),
    ("b2w2", "Blanco 2 / Negro 2 (NDS)"),
    ("bw", "Blanco / Negro (NDS)"),
    ("platinum", "Pokémon Platino (NDS)"),
    ("hgss", "HeartGold / SoulSilver (NDS)"),
    ("emerald", "Pokémon Esmeralda (GBA)"),
    ("frlg", "Rojo Fuego / Verde Hoja (GBA)"),
    ("xy", "Pokémon X / Y (3DS)"),
    ("sm", "Sol / Luna (3DS)"),
    ("swsh", "Espada / Escudo (Switch)"),
    ("sv", "Escarlata / Púrpura (Switch)"),
]

EMULATOR_DEFS = [
    {
        "id": "mgba",
        "name": "mGBA",
        "platforms": "GBA (.gba · .sav)",
        "url": "https://mgba.io/downloads.html",
        "exes": ["mGBA.exe", "mgba.exe", "mgba-qt.exe"],
        "hints": [
            r"C:\Program Files\mGBA\mGBA.exe",
            r"C:\Program Files (x86)\mGBA\mGBA.exe",
            str(Path.home() / "Downloads" / "mGBA" / "mGBA.exe"),
        ],
    },
    {
        "id": "melonds",
        "name": "melonDS",
        "platforms": "NDS (.nds · .sav / .dsv)",
        "url": "https://melonds.kuribo64.net/downloads.php",
        "exes": ["melonDS.exe", "melonds.exe"],
        "hints": [
            r"C:\Program Files\melonDS\melonDS.exe",
            str(Path.home() / "Downloads" / "melonDS" / "melonDS.exe"),
            str(Path.home() / "Desktop" / "melonDS.exe"),
        ],
    },
    {
        "id": "desmume",
        "name": "DeSmuME",
        "platforms": "NDS (.nds · .dsv)",
        "url": "https://desmume.org/download/",
        "exes": ["DeSmuME_0.9.13_x64.exe", "DeSmuME.exe", "desmume.exe"],
        "hints": [
            r"C:\Program Files\DeSmuME\DeSmuME.exe",
            str(Path.home() / "Downloads" / "DeSmuME" / "DeSmuME.exe"),
        ],
    },
    {
        "id": "azahar",
        "name": "Azahar (3DS)",
        "platforms": "3DS (.3ds / .cci / .cia)",
        "url": "https://github.com/azahar-emu/azahar/releases",
        "exes": ["azahar.exe", "azahar-qt.exe", "lime3ds.exe"],
        "hints": [
            r"C:\Program Files\Azahar\azahar.exe",
            str(Path.home() / "AppData" / "Local" / "Programs" / "Azahar" / "azahar.exe"),
        ],
    },
    {
        "id": "switch",
        "name": "Ryujinx / Switch",
        "platforms": "Switch (.nsp / .xci)",
        "url": "https://github.com/Ryubing/Stable-Releases/releases",
        "exes": ["Ryujinx.exe", "ryujinx.exe", "eden.exe"],
        "hints": [
            str(Path.home() / "AppData" / "Local" / "Programs" / "Ryujinx" / "Ryujinx.exe"),
        ],
    },
]

AUTO_MISSIONS_DEF: list[dict[str, Any]] = [
    {"id": "am_coll_10", "title": "Coleccionista (10)", "desc": "Al menos 10 Pokémon vivos (equipo + PC).", "target": 10, "reward": "2 tiradas de ruleta"},
    {"id": "am_coll_20", "title": "Coleccionista (20)", "desc": "Al menos 20 Pokémon vivos (equipo + PC).", "target": 20, "reward": "1× Huevo aleatorio"},
    {"id": "am_coll_40", "title": "Coleccionista (40)", "desc": "Al menos 40 Pokémon vivos (equipo + PC).", "target": 40, "reward": "1× Obj. comp. legendario"},
    {"id": "am_monotype", "title": "Equipo monotipo", "desc": "Equipo de 6 compartiendo 1 mismo tipo.", "target": 6, "reward": "1× Obj. comp. aleatorio"},
    {"id": "am_shiny_coins", "title": "Caza Shiny (Monedas)", "desc": "Consigue 1 Pokémon shiny.", "target": 1, "reward": "50 ₽"},
    {"id": "am_level_35", "title": "Nivel alcanzado (35)", "desc": "Lleva un Pokémon al nivel 35 o más.", "target": 35, "reward": "1 tirada de ruleta"},
    {"id": "am_direct_trade", "title": "Intercambia con un compañero", "desc": "Completa 1 intercambio directo.", "target": 1, "reward": "1× Captura extra"},
    {"id": "am_clean_streak", "title": "Racha limpia", "desc": "Supera 1 gimnasio seguido sin bajas (repetible).", "target": 1, "reward": "1 tirada de ruleta", "repeatable": True},
    {"id": "am_mystery_trade", "title": "Primer Intercambio Misterioso", "desc": "Completa tu primer intercambio misterioso.", "target": 1, "reward": "30 ₽"},
    {"id": "am_nickname", "title": "Ponle un mote", "desc": "Pon apodo a 1 Pokémon vivo.", "target": 1, "reward": "10 ₽"},
    {"id": "am_final_evos", "title": "Solo evoluciones finales", "desc": "Equipo de 6 formado solo por últimas evoluciones.", "target": 6, "reward": "1 tirada de ruleta"},
    {"id": "am_shiny_revive", "title": "Caza Shiny (Revivir)", "desc": "Consigue 1 Pokémon shiny.", "target": 1, "reward": "1× Revivir un Pokémon"},
]

THEMES: dict[str, dict[str, str]] = {
    "dark": {
        "bg": "#0b1120",
        "surface": "#111827",
        "card": "#151e31",
        "card_alt": "#1c2740",
        "border": "#26344d",
        "text": "#f1f5f9",
        "muted": "#94a3b8",
        "accent": "#3b82f6",
        "accent_hover": "#2563eb",
        "success": "#22c55e",
        "success_bg": "#123222",
        "warn": "#f59e0b",
        "warn_bg": "#36260d",
        "danger": "#ef4444",
        "danger_bg": "#381518",
        "nav_active": "#1e3a5f",
        "gold": "#fbbf24",
    },
    "light": {
        "bg": "#eef2f7",
        "surface": "#ffffff",
        "card": "#ffffff",
        "card_alt": "#f8fafc",
        "border": "#cbd5e1",
        "text": "#0f172a",
        "muted": "#475569",
        "accent": "#2563eb",
        "accent_hover": "#1d4ed8",
        "success": "#15803d",
        "success_bg": "#dcfce7",
        "warn": "#b45309",
        "warn_bg": "#fef3c7",
        "danger": "#b91c1c",
        "danger_bg": "#fee2e2",
        "nav_active": "#dbeafe",
        "gold": "#d97706",
    },
}


# ---------- Persistencia local en %LOCALAPPDATA%\PokeDataLocke\Launcher ----------

def get_data_dir() -> Path:
    base = os.getenv("LOCALAPPDATA") or str(Path.home() / ".local" / "share")
    d = Path(base) / "PokeDataLocke" / "Launcher"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _read_json(path: Path, default: Any) -> Any:
    try:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        pass
    return default


def _write_json(path: Path, data: Any) -> None:
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass


def append_redeem_log(lines: list[str]) -> None:
    log_path = get_data_dir() / "canjes_aplicados.log"
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    with log_path.open("a", encoding="utf-8") as fh:
        for ln in lines:
            fh.write(f"[{stamp}] {ln}\n")


def load_species_by_id() -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    p = REPO_ROOT / "data" / "pokemon.json"
    if not p.exists():
        return out
    try:
        for sp in json.loads(p.read_text(encoding="utf-8")):
            sid = str(sp.get("id") or "")
            if sid:
                out[sid] = sp
    except Exception:
        pass
    return out


def evaluate_auto_missions_py(player: dict[str, Any] | None, species_by_id: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    """Evalúa las 12 misiones autoverificadas idénticas a js/services/economyService.js."""
    pl = player if isinstance(player, dict) else {}
    eco = sw._merge_economy(pl.get("economy"))
    team = pl.get("team") if isinstance(pl.get("team"), list) else []
    pc = pl.get("pc") if isinstance(pl.get("pc"), list) else []
    living = list(team) + list(pc)

    max_lvl = max((int(m.get("level") or 0) for m in living if isinstance(m, dict)), default=0)
    has_shiny = any(bool(m.get("isShiny")) for m in living if isinstance(m, dict))
    has_nick = False
    for m in living:
        if not isinstance(m, dict):
            continue
        nick = str(m.get("nickname") or "").strip()
        if not nick:
            continue
        sp = species_by_id.get(str(m.get("speciesId") or ""))
        if not sp or nick.lower() != str(sp.get("name") or "").lower():
            has_nick = True
            break

    best_shared = 0
    if team:
        counts: dict[str, int] = {}
        for m in team:
            if not isinstance(m, dict):
                continue
            sp = species_by_id.get(str(m.get("speciesId") or ""))
            custom_t = m.get("customTypes")
            types = custom_t if isinstance(custom_t, list) and custom_t else (sp.get("types") if sp else [])
            for t in set(types or []):
                counts[str(t)] = counts.get(str(t), 0) + 1
                if counts[str(t)] > best_shared:
                    best_shared = counts[str(t)]

    final_evo_cnt = 0
    for m in team:
        if not isinstance(m, dict):
            continue
        sp = species_by_id.get(str(m.get("speciesId") or ""))
        if sp:
            evos = sp.get("evos")
            if not isinstance(evos, list) or len(evos) == 0:
                final_evo_cnt += 1

    claimed_map = eco.get("autoMissionsClaimed") if isinstance(eco.get("autoMissionsClaimed"), dict) else {}
    trade_stats = eco.get("tradeStats") if isinstance(eco.get("tradeStats"), dict) else {}
    clean_avail = max(0, int(eco.get("cleanStreakCount") or 0) - int(eco.get("cleanStreakClaimedCount") or 0))

    rows: list[dict[str, Any]] = []
    for mdef in AUTO_MISSIONS_DEF:
        mid = mdef["id"]
        target = int(mdef["target"])
        cur = 0
        met = False
        claimed = bool(claimed_map.get(mid))
        if mid.startswith("am_coll_"):
            cur = len(living)
            met = cur >= target
        elif mid == "am_monotype":
            cur = best_shared
            met = len(team) == 6 and best_shared >= 6
        elif mid in ("am_shiny_coins", "am_shiny_revive"):
            cur = 1 if has_shiny else 0
            met = has_shiny
        elif mid == "am_level_35":
            cur = max_lvl
            met = max_lvl >= 35
        elif mid == "am_direct_trade":
            cur = int(trade_stats.get("directCompleted") or 0)
            met = cur >= 1
        elif mid == "am_mystery_trade":
            cur = int(trade_stats.get("mysteryCompleted") or 0)
            met = cur >= 1
        elif mid == "am_nickname":
            cur = 1 if has_nick else 0
            met = has_nick
        elif mid == "am_final_evos":
            cur = final_evo_cnt
            met = len(team) == 6 and final_evo_cnt == 6
        elif mid == "am_clean_streak":
            cur = clean_avail
            met = clean_avail > 0
            claimed = False

        rows.append({
            **mdef,
            "current": cur,
            "met": met,
            "claimed": claimed,
            "claimable": met and not claimed,
        })
    return rows


def autodetect_emulator_path(edef: dict[str, Any]) -> str:
    for exe in edef.get("exes", []):
        found = shutil.which(exe)
        if found:
            return found
    for hint in edef.get("hints", []):
        if Path(hint).exists():
            return hint
    return ""


def autodetect_save_near(rom_path: str, emu_path: str = "") -> str:
    candidates: list[Path] = []
    exts = {".dsv", ".sav", ".srm"}
    dirs: list[Path] = []
    stem = ""
    if rom_path:
        rp = Path(rom_path)
        stem = rp.stem.lower()
        dirs.append(rp.parent)
        dirs.append(rp.parent / "Battery")
        dirs.append(rp.parent / "saves")
    if emu_path:
        ep = Path(emu_path)
        dirs.append(ep.parent)
        dirs.append(ep.parent / "Battery")
        dirs.append(ep.parent / "saves")

    seen: set[str] = set()
    for d in dirs:
        if not d.exists() or not d.is_dir():
            continue
        key = str(d.resolve()).lower()
        if key in seen:
            continue
        seen.add(key)
        try:
            for item in d.iterdir():
                if item.is_file() and item.suffix.lower() in exts:
                    candidates.append(item)
        except Exception:
            continue

    if not candidates:
        return ""
    if stem:
        exact = [c for c in candidates if stem in c.stem.lower()]
        if exact:
            exact.sort(key=lambda p: p.stat().st_mtime, reverse=True)
            return str(exact[0])
    candidates.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return str(candidates[0])


# ---------- Aplicación Tkinter principal ----------

class PokeDataLauncherApp:
    def __init__(self, root: tk.Tk) -> None:
        self.root = root
        self.root.title(f"{APP_TITLE} v{APP_VERSION}")
        self.root.geometry("1120x720")
        self.root.minsize(940, 620)

        self.data_dir = get_data_dir()
        self.session_path = self.data_dir / "session.json"
        self.library_path = self.data_dir / "library.json"
        self.hashes_path = self.data_dir / "huellas.json"

        cfg_db, cfg_room = sw.load_cloud_config_defaults()
        default_session = {
            "dbUrl": cfg_db,
            "roomCode": cfg_room,
            "playerName": "Entrenador",
            "avatar": "darkrai",
            "gyBox": 0,
            "interval": 2.0,
            "webUrl": DEFAULT_WEB_URL,
            "theme": "dark",
            "sound": True,
            "emulators": {},
            "randomizerJar": "",
        }
        loaded_sess = _read_json(self.session_path, {})
        self.session: dict[str, Any] = {**default_session, **(loaded_sess if isinstance(loaded_sess, dict) else {})}
        if not isinstance(self.session.get("emulators"), dict):
            self.session["emulators"] = {}
        # Autodetectar emuladores no configurados
        for edef in EMULATOR_DEFS:
            if not self.session["emulators"].get(edef["id"]):
                auto = autodetect_emulator_path(edef)
                if auto:
                    self.session["emulators"][edef["id"]] = auto

        loaded_lib = _read_json(self.library_path, [])
        self.library: list[dict[str, Any]] = loaded_lib if isinstance(loaded_lib, list) else []
        loaded_hashes = _read_json(self.hashes_path, {})
        self.hashes: dict[str, str] = loaded_hashes if isinstance(loaded_hashes, dict) else {}

        self.species_by_num, self.moves_by_num, self.items_by_g45 = sw.load_repo_datasets()
        self.bb2_national = sw.load_bb2_national_table()
        self.species_by_id = load_species_by_id()

        self.remote_player: dict[str, Any] | None = None
        self.selected_game_idx: int = 0 if self.library else -1
        self.active_tab: str = "library"

        self.ui_queue: queue.Queue[tuple[str, Any]] = queue.Queue()
        self.watcher_stop = threading.Event()
        self.watcher_thread: threading.Thread | None = None
        self.watcher_active_game: str = ""
        self.emu_proc: subprocess.Popen[Any] | None = None
        self.watcher_status_text = "Detenido"
        self.watcher_status_kind = "idle"
        self.logo_img_header: Any = None

        self._set_window_icon()
        self.style = ttk.Style()
        try:
            self.style.theme_use("clam")
        except Exception:
            pass

        self._build_shell()
        self._apply_theme()
        self._switch_tab("library")
        self._log("info", f"PokéData Launcher listo. Datos locales: {self.data_dir}")

        self.root.protocol("WM_DELETE_WINDOW", self._on_close)
        self.root.after(150, self._drain_queue)

    def _set_window_icon(self) -> None:
        ico = REPO_ROOT / "assets" / "logo.ico"
        if ico.exists():
            try:
                self.root.iconbitmap(str(ico))
            except Exception:
                pass

    def _theme(self) -> dict[str, str]:
        return THEMES["light" if self.session.get("theme") == "light" else "dark"]

    def _play_chime(self) -> None:
        if not self.session.get("sound", True):
            return
        if HAS_WINSOUND:
            try:
                winsound.MessageBeep(winsound.MB_ICONASTERISK)
            except Exception:
                pass

    def _save_session(self) -> None:
        _write_json(self.session_path, self.session)

    def _save_library(self) -> None:
        _write_json(self.library_path, self.library)

    def _save_hashes(self) -> None:
        _write_json(self.hashes_path, self.hashes)

    # ---------- Shell & navegación ----------

    def _build_shell(self) -> None:
        self.header = tk.Frame(self.root, height=64, padx=16, pady=10)
        self.header.pack(side="top", fill="x")
        self.header.pack_propagate(False)

        brand = tk.Frame(self.header)
        brand.pack(side="left")
        logo_png = REPO_ROOT / "assets" / "logo.png"
        if HAS_PIL and logo_png.exists():
            try:
                im = Image.open(logo_png).convert("RGBA").resize((38, 38), Image.Resampling.LANCZOS)
                self.logo_img_header = ImageTk.PhotoImage(im)
                tk.Label(brand, image=self.logo_img_header).pack(side="left", padx=(0, 10))
            except Exception:
                pass
        brand_txt = tk.Frame(brand)
        brand_txt.pack(side="left")
        self.lbl_title = tk.Label(brand_txt, text=APP_TITLE, font=("Segoe UI", 13, "bold"))
        self.lbl_title.pack(anchor="w")
        self.lbl_sub = tk.Label(brand_txt, text=f"Companion Desktop · v{APP_VERSION}", font=("Segoe UI", 8))
        self.lbl_sub.pack(anchor="w")

        pills = tk.Frame(self.header)
        pills.pack(side="right")
        self.pill_room = tk.Label(pills, text="☁️ Sala: —", font=("Segoe UI", 9, "bold"), padx=10, pady=4)
        self.pill_room.pack(side="left", padx=4)
        self.pill_watch = tk.Label(pills, text="● Detenido", font=("Segoe UI", 9, "bold"), padx=10, pady=4)
        self.pill_watch.pack(side="left", padx=4)
        self.pill_coins = tk.Label(pills, text="₽ —", font=("Segoe UI", 9, "bold"), padx=10, pady=4)
        self.pill_coins.pack(side="left", padx=4)
        self.btn_open_web = tk.Button(
            pills, text="🌐 Abrir Web", font=("Segoe UI", 9, "bold"),
            relief="flat", padx=12, pady=5, cursor="hand2", command=self._open_web_app,
        )
        self.btn_open_web.pack(side="left", padx=(8, 0))

        self.body = tk.Frame(self.root)
        self.body.pack(side="top", fill="both", expand=True)

        self.sidebar = tk.Frame(self.body, width=215, padx=10, pady=12)
        self.sidebar.pack(side="left", fill="y")
        self.sidebar.pack_propagate(False)

        self.nav_buttons: dict[str, tk.Button] = {}
        nav_items = [
            ("library", "🎮  Biblioteca"),
            ("redeem", "🎒  Canjes / Inventario"),
            ("missions", "🎯  Misiones & Progreso"),
            ("emulators", "🧩  Emuladores"),
            ("randomizer", "🎲  Randomizer"),
            ("settings", "⚙️  Conexión & Ajustes"),
        ]
        for key, label in nav_items:
            btn = tk.Button(
                self.sidebar, text=label, anchor="w", font=("Segoe UI", 10, "bold"),
                relief="flat", padx=12, pady=10, cursor="hand2",
                command=lambda k=key: self._switch_tab(k),
            )
            btn.pack(fill="x", pady=3)
            self.nav_buttons[key] = btn

        self.sidebar_footer = tk.Label(
            self.sidebar,
            text="Sin ROMs ni binarios\npropietarios incluidos.\n100% código propio.",
            justify="left", font=("Segoe UI", 8),
        )
        self.sidebar_footer.pack(side="bottom", anchor="w", padx=6, pady=6)

        self.main_area = tk.Frame(self.body, padx=18, pady=14)
        self.main_area.pack(side="left", fill="both", expand=True)

        self.tabs: dict[str, tk.Frame] = {}
        for key in ("library", "redeem", "missions", "emulators", "randomizer", "settings"):
            f = tk.Frame(self.main_area)
            self.tabs[key] = f

        self._build_library_tab(self.tabs["library"])
        self._build_redeem_tab(self.tabs["redeem"])
        self._build_missions_tab(self.tabs["missions"])
        self._build_emulators_tab(self.tabs["emulators"])
        self._build_randomizer_tab(self.tabs["randomizer"])
        self._build_settings_tab(self.tabs["settings"])

    def _apply_theme(self) -> None:
        t = self._theme()
        self.root.configure(bg=t["bg"])
        self.body.configure(bg=t["bg"])
        self.main_area.configure(bg=t["bg"])
        self.header.configure(bg=t["surface"], highlightthickness=1, highlightbackground=t["border"])
        for w in self.header.winfo_children():
            if isinstance(w, tk.Frame):
                w.configure(bg=t["surface"])
                for cw in w.winfo_children():
                    if isinstance(cw, tk.Frame):
                        cw.configure(bg=t["surface"])
                        for gw in cw.winfo_children():
                            if isinstance(gw, tk.Label):
                                gw.configure(bg=t["surface"])
                    elif isinstance(cw, tk.Label):
                        cw.configure(bg=t["surface"])
        self.lbl_title.configure(bg=t["surface"], fg=t["text"])
        self.lbl_sub.configure(bg=t["surface"], fg=t["muted"])
        self.pill_coins.configure(bg=t["warn_bg"], fg=t["gold"])
        self.btn_open_web.configure(bg=t["accent"], fg="#ffffff", activebackground=t["accent_hover"], activeforeground="#ffffff")
        self.sidebar.configure(bg=t["surface"], highlightthickness=1, highlightbackground=t["border"])
        self.sidebar_footer.configure(bg=t["surface"], fg=t["muted"])

        self.style.configure("Treeview", background=t["card"], fieldbackground=t["card"], foreground=t["text"], rowheight=28, borderwidth=0)
        self.style.configure("Treeview.Heading", background=t["card_alt"], foreground=t["text"], font=("Segoe UI", 9, "bold"), relief="flat")
        self.style.map("Treeview", background=[("selected", t["accent"])], foreground=[("selected", "#ffffff")])
        self.style.configure("TCombobox", fieldbackground=t["card_alt"], background=t["card_alt"], foreground=t["text"], arrowcolor=t["text"], bordercolor=t["border"])
        self.style.map("TCombobox", fieldbackground=[("readonly", t["card_alt"])], foreground=[("readonly", t["text"])], selectbackground=[("readonly", t["accent"])], selectforeground=[("readonly", "#ffffff")])

        for f in self.tabs.values():
            self._paint_recursive(f, t)
        self._refresh_header_pills()
        self._refresh_nav_styles()

    def _paint_recursive(self, widget: tk.Widget, t: dict[str, str], parent_bg: str | None = None) -> None:
        if isinstance(widget, ttk.Widget):
            return
        bg_target = parent_bg or t["bg"]
        role = getattr(widget, "_role", "")
        if isinstance(widget, (tk.Frame, tk.LabelFrame)):
            bg = t["card"] if role == "card" else (t["card_alt"] if role == "card_alt" else bg_target)
            try:
                widget.configure(bg=bg)
                if role == "card":
                    widget.configure(highlightthickness=1, highlightbackground=t["border"])
                if isinstance(widget, tk.LabelFrame):
                    widget.configure(fg=t["text"])
            except Exception:
                pass
            for ch in widget.winfo_children():
                self._paint_recursive(ch, t, bg)
        elif isinstance(widget, tk.Label):
            fg = t["muted"] if role == "muted" else (t["warn"] if role == "warn" else (t["success"] if role == "success" else (t["gold"] if role == "gold" else t["text"])))
            bg = t["warn_bg"] if role == "warn_banner" else bg_target
            if role == "warn_banner":
                fg = t["warn"]
            try:
                widget.configure(bg=bg, fg=fg)
            except Exception:
                pass
        elif isinstance(widget, tk.Button):
            if role == "primary":
                widget.configure(bg=t["accent"], fg="#ffffff", activebackground=t["accent_hover"], activeforeground="#ffffff")
            elif role == "success":
                widget.configure(bg=t["success"], fg="#ffffff", activebackground="#16a34a", activeforeground="#ffffff")
            elif role == "danger":
                widget.configure(bg=t["danger"], fg="#ffffff", activebackground="#dc2626", activeforeground="#ffffff")
            else:
                widget.configure(bg=t["card_alt"], fg=t["text"], activebackground=t["border"], activeforeground=t["text"])
        elif type(widget) is tk.Entry:
            widget.configure(bg=t["card_alt"], fg=t["text"], insertbackground=t["text"], relief="flat", highlightthickness=1, highlightbackground=t["border"])
        elif type(widget) is tk.Checkbutton:
            widget.configure(bg=bg_target, fg=t["text"], selectcolor=t["card_alt"], activebackground=bg_target, activeforeground=t["text"])
        elif isinstance(widget, (tk.Text, scrolledtext.ScrolledText)):
            widget.configure(bg=t["card_alt"], fg=t["text"], insertbackground=t["text"], relief="flat", highlightthickness=1, highlightbackground=t["border"])

    def _card(self, parent: tk.Widget, padx: int = 14, pady: int = 12) -> tk.Frame:
        fr = tk.Frame(parent, padx=padx, pady=pady)
        fr._role = "card"  # type: ignore[attr-defined]
        return fr

    def _btn(self, parent: tk.Widget, text: str, cmd: Any, role: str = "secondary") -> tk.Button:
        b = tk.Button(parent, text=text, command=cmd, relief="flat", padx=11, pady=6, cursor="hand2", font=("Segoe UI", 9, "bold"))
        b._role = role  # type: ignore[attr-defined]
        return b

    def _lbl(self, parent: tk.Widget, text: str, font: tuple[Any, ...] = ("Segoe UI", 9), role: str = "", **kw: Any) -> tk.Label:
        lb = tk.Label(parent, text=text, font=font, **kw)
        if role:
            lb._role = role  # type: ignore[attr-defined]
        return lb

    def _refresh_nav_styles(self) -> None:
        t = self._theme()
        for k, btn in self.nav_buttons.items():
            if k == self.active_tab:
                btn.configure(bg=t["nav_active"], fg=t["text"], activebackground=t["nav_active"], activeforeground=t["text"])
            else:
                btn.configure(bg=t["surface"], fg=t["muted"], activebackground=t["card_alt"], activeforeground=t["text"])

    def _refresh_header_pills(self) -> None:
        t = self._theme()
        room = sw.normalize_room_code(self.session.get("roomCode", ""))
        if room and self.session.get("dbUrl"):
            self.pill_room.configure(text=f"☁️ Sala: {room}", bg=t["card_alt"], fg=t["text"])
        else:
            self.pill_room.configure(text="☁️ Sin sala", bg=t["warn_bg"], fg=t["warn"])

        if self.watcher_status_kind == "watching":
            self.pill_watch.configure(text=f"● {self.watcher_status_text}", bg=t["success_bg"], fg=t["success"])
        elif self.watcher_status_kind == "error":
            self.pill_watch.configure(text=f"● {self.watcher_status_text}", bg=t["danger_bg"], fg=t["danger"])
        else:
            self.pill_watch.configure(text=f"● {self.watcher_status_text}", bg=t["card_alt"], fg=t["muted"])

        coins = None
        if isinstance(self.remote_player, dict) and isinstance(self.remote_player.get("economy"), dict):
            coins = self.remote_player["economy"].get("coins")
        self.pill_coins.configure(text=f"₽ {coins if coins is not None else '—'}")

    def _switch_tab(self, key: str) -> None:
        self.active_tab = key
        for k, fr in self.tabs.items():
            if k == key:
                fr.pack(fill="both", expand=True)
            else:
                fr.pack_forget()
        self._refresh_nav_styles()
        if key == "redeem":
            self._render_redeem_view()
        elif key == "missions":
            self._render_missions_view()
        elif key == "emulators":
            self._render_emulators_view()

    def _open_web_app(self) -> None:
        base = (self.session.get("webUrl") or DEFAULT_WEB_URL).strip()
        room = sw.normalize_room_code(self.session.get("roomCode", ""))
        db = (self.session.get("dbUrl") or "").strip()
        if room and db and ("firebasedatabase.app" in db or "firebaseio.com" in db):
            sep = "&" if "?" in base else "?"
            url = f"{base}{sep}room={urllib.parse.quote(room)}&db={urllib.parse.quote(db)}"
        else:
            url = base
        webbrowser.open(url)

    # ---------- Tab 1: Biblioteca ----------

    def _build_library_tab(self, parent: tk.Frame) -> None:
        top = tk.Frame(parent)
        top.pack(fill="x", pady=(0, 10))
        self._lbl(top, "Biblioteca de Partidas", ("Segoe UI", 15, "bold")).pack(side="left")
        bar = tk.Frame(top)
        bar.pack(side="right")
        self._btn(bar, "+ Añadir Juego", self._add_game_dialog, role="primary").pack(side="left", padx=3)
        self._btn(bar, "✏️ Editar", self._edit_selected_game).pack(side="left", padx=3)
        self._btn(bar, "🗑️ Quitar", self._remove_selected_game, role="danger").pack(side="left", padx=3)

        split = tk.Frame(parent)
        split.pack(fill="both", expand=True)

        list_card = self._card(split, padx=10, pady=10)
        list_card.pack(side="left", fill="both", expand=True, padx=(0, 10))
        self.lib_tree = ttk.Treeview(list_card, columns=("name", "game", "save"), show="headings", selectmode="browse")
        self.lib_tree.heading("name", text="Título")
        self.lib_tree.heading("game", text="Edición")
        self.lib_tree.heading("save", text="Save vinculado")
        self.lib_tree.column("name", width=180)
        self.lib_tree.column("game", width=140)
        self.lib_tree.column("save", width=210)
        self.lib_tree.pack(fill="both", expand=True)
        self.lib_tree.bind("<<TreeviewSelect>>", self._on_lib_select)

        detail_card = self._card(split, padx=14, pady=14)
        detail_card.pack(side="right", fill="y")
        detail_card.configure(width=320)
        detail_card.pack_propagate(False)

        self.lbl_det_title = self._lbl(detail_card, "Selecciona o añade un juego", ("Segoe UI", 12, "bold"), wraplength=280, justify="left")
        self.lbl_det_title.pack(anchor="w")
        self.lbl_det_info = self._lbl(detail_card, "Usa «+ Añadir Juego» para vincular tu ROM, emulador y archivo .sav/.dsv.", ("Segoe UI", 9), role="muted", wraplength=280, justify="left")
        self.lbl_det_info.pack(anchor="w", pady=(6, 14))

        self._btn(detail_card, "▶  Jugar y Sincronizar", self._play_and_sync_selected, role="success").pack(fill="x", pady=4)
        self._btn(detail_card, "↻  Sincronizar ahora (1 vez)", self._sync_now_selected, role="primary").pack(fill="x", pady=4)
        self._btn(detail_card, "⏹️  Detener Auto-Sync", self._stop_watcher, role="danger").pack(fill="x", pady=4)
        self._btn(detail_card, "🔍  Autodetectar Save (.sav/.dsv)", self._autodetect_save_selected).pack(fill="x", pady=(12, 4))

        self.lbl_watch_box = self._lbl(
            detail_card,
            "Auto-Sync detenido.\nCada vez que guardes partida en el emulador, se subirá tu equipo, PC, cementerio y medallas a Firebase.",
            ("Segoe UI", 8), role="muted", wraplength=280, justify="left",
        )
        self.lbl_watch_box.pack(anchor="w", pady=(16, 0))

        self._refresh_library_tree()

    def _refresh_library_tree(self) -> None:
        for iid in self.lib_tree.get_children():
            self.lib_tree.delete(iid)
        for idx, g in enumerate(self.library):
            sv = Path(g.get("savePath", "")).name if g.get("savePath") else "Sin vincular"
            self.lib_tree.insert("", "end", iid=str(idx), values=(g.get("name", "Juego"), g.get("gameId", "boundless_b2"), sv))
        if 0 <= self.selected_game_idx < len(self.library):
            self.lib_tree.selection_set(str(self.selected_game_idx))
            self._update_detail_card()
        else:
            self.lbl_det_title.configure(text="Selecciona o añade un juego")
            self.lbl_det_info.configure(text="Usa «+ Añadir Juego» para vincular tu ROM, emulador y archivo .sav/.dsv.")

    def _on_lib_select(self, _ev: Any = None) -> None:
        sel = self.lib_tree.selection()
        if not sel:
            return
        self.selected_game_idx = int(sel[0])
        self._update_detail_card()

    def _update_detail_card(self) -> None:
        if not (0 <= self.selected_game_idx < len(self.library)):
            return
        g = self.library[self.selected_game_idx]
        self.lbl_det_title.configure(text=g.get("name", "Partida"))
        sha = self.hashes.get(g.get("savePath", ""), "")
        info = (
            f"Edición: {g.get('gameId', 'boundless_b2')}\n"
            f"Emulador: {Path(g.get('emuPath', '')).name if g.get('emuPath') else 'No definido'}\n"
            f"ROM: {Path(g.get('romPath', '')).name if g.get('romPath') else 'No definida'}\n"
            f"Save: {Path(g.get('savePath', '')).name if g.get('savePath') else 'No vinculado'}\n"
            f"Caja Cementerio: {g.get('gyBox', self.session.get('gyBox', 0))}\n"
            f"Último SHA: {sha[:10] if sha else '—'}"
        )
        self.lbl_det_info.configure(text=info)

    def _game_dialog(self, existing: dict[str, Any] | None = None) -> dict[str, Any] | None:
        t = self._theme()
        win = tk.Toplevel(self.root)
        win.title("Editar Juego" if existing else "Añadir Juego")
        win.geometry("540x360")
        win.configure(bg=t["bg"])
        win.grab_set()
        res: dict[str, Any] = {}

        frm = tk.Frame(win, bg=t["bg"], padx=16, pady=14)
        frm.pack(fill="both", expand=True)

        v_name = tk.StringVar(value=existing.get("name", "") if existing else "")
        v_game = tk.StringVar(value=existing.get("gameId", "boundless_b2") if existing else "boundless_b2")
        v_rom = tk.StringVar(value=existing.get("romPath", "") if existing else "")
        v_emu = tk.StringVar(value=existing.get("emuPath", "") if existing else "")
        v_save = tk.StringVar(value=existing.get("savePath", "") if existing else "")
        v_gy = tk.StringVar(value=str(existing.get("gyBox", self.session.get("gyBox", 0)) if existing else self.session.get("gyBox", 0)))

        def row_entry(r: int, label: str, var: tk.StringVar, browse_cmd: Any = None) -> None:
            tk.Label(frm, text=label, bg=t["bg"], fg=t["text"], font=("Segoe UI", 9, "bold")).grid(row=r, column=0, sticky="w", pady=6)
            e = tk.Entry(frm, textvariable=var, bg=t["card_alt"], fg=t["text"], insertbackground=t["text"], relief="flat")
            e.grid(row=r, column=1, sticky="ew", padx=8, pady=6)
            if browse_cmd:
                tk.Button(frm, text="…", command=browse_cmd, bg=t["card_alt"], fg=t["text"], relief="flat", width=3).grid(row=r, column=2, pady=6)

        frm.columnconfigure(1, weight=1)
        row_entry(0, "Nombre:", v_name)
        tk.Label(frm, text="Edición:", bg=t["bg"], fg=t["text"], font=("Segoe UI", 9, "bold")).grid(row=1, column=0, sticky="w", pady=6)
        cb_game = ttk.Combobox(frm, textvariable=v_game, values=[x[0] for x in GAME_ID_CHOICES], state="readonly")
        cb_game.grid(row=1, column=1, sticky="ew", padx=8, pady=6)

        def pick_rom() -> None:
            p = filedialog.askopenfilename(title="Seleccionar ROM", filetypes=[("ROMs Pokémon", "*.nds *.gba *.3ds *.cci *.nsp *.xci"), ("Todos", "*.*")])
            if p:
                v_rom.set(p)
                if not v_name.get().strip():
                    v_name.set(Path(p).stem)
                if not v_save.get().strip():
                    auto = autodetect_save_near(p, v_emu.get())
                    if auto:
                        v_save.set(auto)

        def pick_emu() -> None:
            p = filedialog.askopenfilename(title="Seleccionar emulador (.exe)", filetypes=[("Ejecutable", "*.exe"), ("Todos", "*.*")])
            if p:
                v_emu.set(p)

        def pick_save() -> None:
            p = filedialog.askopenfilename(title="Seleccionar save (.dsv/.sav/.srm)", filetypes=[("Saves", "*.dsv *.sav *.srm"), ("Todos", "*.*")])
            if p:
                v_save.set(p)

        row_entry(2, "ROM:", v_rom, pick_rom)
        row_entry(3, "Emulador:", v_emu, pick_emu)
        row_entry(4, "Save:", v_save, pick_save)
        row_entry(5, "Caja Cement.:", v_gy)

        def on_ok() -> None:
            if not v_name.get().strip():
                messagebox.showwarning(APP_TITLE, "Ponle un nombre al juego.", parent=win)
                return
            try:
                gy = max(0, min(40, int(v_gy.get().strip() or "0")))
            except ValueError:
                gy = 0
            res["data"] = {
                "name": v_name.get().strip(),
                "gameId": v_game.get().strip() or "boundless_b2",
                "romPath": v_rom.get().strip(),
                "emuPath": v_emu.get().strip(),
                "savePath": v_save.get().strip(),
                "gyBox": gy,
            }
            win.destroy()

        btns = tk.Frame(frm, bg=t["bg"])
        btns.grid(row=6, column=0, columnspan=3, sticky="e", pady=(18, 0))
        tk.Button(btns, text="Cancelar", command=win.destroy, bg=t["card_alt"], fg=t["text"], relief="flat", padx=12, pady=6).pack(side="left", padx=4)
        tk.Button(btns, text="Guardar", command=on_ok, bg=t["accent"], fg="#ffffff", relief="flat", padx=14, pady=6).pack(side="left")

        self.root.wait_window(win)
        return res.get("data")

    def _add_game_dialog(self) -> None:
        data = self._game_dialog()
        if data:
            self.library.append(data)
            self.selected_game_idx = len(self.library) - 1
            self._save_library()
            self._refresh_library_tree()
            self._log("ok", f"Juego añadido: {data['name']}")

    def _edit_selected_game(self) -> None:
        if not (0 <= self.selected_game_idx < len(self.library)):
            return
        data = self._game_dialog(self.library[self.selected_game_idx])
        if data:
            self.library[self.selected_game_idx] = data
            self._save_library()
            self._refresh_library_tree()
            self._log("info", f"Juego actualizado: {data['name']}")

    def _remove_selected_game(self) -> None:
        if not (0 <= self.selected_game_idx < len(self.library)):
            return
        name = self.library[self.selected_game_idx].get("name", "Juego")
        if messagebox.askyesno(APP_TITLE, f"¿Quitar «{name}» de la biblioteca? (No borra tu ROM ni tu save)"):
            self.library.pop(self.selected_game_idx)
            self.selected_game_idx = 0 if self.library else -1
            self._save_library()
            self._refresh_library_tree()

    def _autodetect_save_selected(self) -> None:
        if not (0 <= self.selected_game_idx < len(self.library)):
            return
        g = self.library[self.selected_game_idx]
        found = autodetect_save_near(g.get("romPath", ""), g.get("emuPath", ""))
        if found:
            g["savePath"] = found
            self._save_library()
            self._refresh_library_tree()
            messagebox.showinfo(APP_TITLE, f"Save detectado:\n{found}")
        else:
            messagebox.showwarning(APP_TITLE, "No se encontró ningún .dsv/.sav/.srm junto a la ROM o emulador.")

    def _check_emulator_running(self) -> bool:
        return self.emu_proc is not None and self.emu_proc.poll() is None

    def _play_and_sync_selected(self) -> None:
        if not (0 <= self.selected_game_idx < len(self.library)):
            messagebox.showinfo(APP_TITLE, "Añade y selecciona un juego primero.")
            return
        g = self.library[self.selected_game_idx]
        emu = g.get("emuPath", "")
        rom = g.get("romPath", "")
        if emu and Path(emu).exists():
            try:
                cmd = [emu, rom] if rom and Path(rom).exists() else [emu]
                self.emu_proc = subprocess.Popen(cmd, cwd=str(Path(emu).parent))
                self._log("ok", f"Emulador iniciado: {Path(emu).name}")
            except Exception as err:
                messagebox.showerror(APP_TITLE, f"No se pudo lanzar el emulador:\n{err}")
        elif emu:
            self._log("warn", f"Ruta de emulador no encontrada: {emu}")

        if g.get("savePath") and Path(g["savePath"]).exists():
            self._start_watcher(g)
        else:
            messagebox.showwarning(APP_TITLE, "Vincula un archivo .sav/.dsv para activar el Auto-Sync.")

    def _sync_now_selected(self) -> None:
        if not (0 <= self.selected_game_idx < len(self.library)):
            messagebox.showinfo(APP_TITLE, "Añade y selecciona un juego primero.")
            return
        g = self.library[self.selected_game_idx]
        if not g.get("savePath") or not Path(g["savePath"]).exists():
            messagebox.showwarning(APP_TITLE, "No hay save válido vinculado a este juego.")
            return
        threading.Thread(target=self._run_single_sync, args=(dict(g), True), daemon=True).start()

    def _start_watcher(self, game: dict[str, Any]) -> None:
        self._stop_watcher()
        self.watcher_stop.clear()
        self.watcher_active_game = game.get("name", "Partida")
        self.watcher_status_kind = "watching"
        self.watcher_status_text = f"Vigilando ({self.watcher_active_game[:14]})"
        self._refresh_header_pills()
        self.lbl_watch_box.configure(text=f"Vigilando:\n{Path(game['savePath']).name}\nCada cambio se subirá a Firebase automáticamente.")

        def worker() -> None:
            save_path = Path(game["savePath"]).resolve()
            poll_s = max(0.8, float(self.session.get("interval") or 2.0))
            last_sha = ""
            # Sync inicial
            try:
                last_sha = self._run_single_sync(game, force=True)
            except Exception as err:
                self.ui_queue.put(("log", ("warn", f"Sync inicial: {err}")))

            observer = None
            changed_event = threading.Event()
            try:
                from watchdog.events import FileSystemEventHandler  # type: ignore
                from watchdog.observers import Observer  # type: ignore

                class _H(FileSystemEventHandler):
                    def on_modified(self, event: Any) -> None:
                        try:
                            if Path(event.src_path).resolve() == save_path:
                                changed_event.set()
                        except Exception:
                            pass

                observer = Observer()
                observer.schedule(_H(), str(save_path.parent), recursive=False)
                observer.start()
            except Exception:
                observer = None

            while not self.watcher_stop.is_set():
                changed_event.wait(timeout=poll_s)
                changed_event.clear()
                if self.watcher_stop.is_set():
                    break
                try:
                    _, cur_sha = sw.read_stable_file(save_path)
                    if cur_sha != last_sha:
                        last_sha = self._run_single_sync(game, force=False)
                except Exception as err:
                    self.ui_queue.put(("watch_status", ("error", "Error de sync")))
                    self.ui_queue.put(("log", ("warn", f"Watcher: {err}")))

            if observer is not None:
                try:
                    observer.stop()
                    observer.join(timeout=2)
                except Exception:
                    pass

        self.watcher_thread = threading.Thread(target=worker, daemon=True)
        self.watcher_thread.start()
        self._log("ok", f"Auto-Sync activo sobre {Path(game['savePath']).name}")

    def _stop_watcher(self) -> None:
        self.watcher_stop.set()
        self.watcher_status_kind = "idle"
        self.watcher_status_text = "Detenido"
        self.watcher_active_game = ""
        self._refresh_header_pills()
        if hasattr(self, "lbl_watch_box"):
            self.lbl_watch_box.configure(text="Auto-Sync detenido.")

    def _run_single_sync(self, game: dict[str, Any], force: bool = False) -> str:
        save_path = Path(game["savePath"]).resolve()
        raw, sha = sw.read_stable_file(save_path)
        prev = self.hashes.get(str(save_path), "")
        if not force and sha == prev:
            return sha
        parsed = sw.parse_save_file(
            raw,
            int(game.get("gyBox", self.session.get("gyBox", 0)) or 0),
            self.species_by_num,
            self.moves_by_num,
            self.items_by_g45,
            self.bb2_national,
        )
        self.hashes[str(save_path)] = sha
        self._save_hashes()

        db = (self.session.get("dbUrl") or "").strip()
        room = (self.session.get("roomCode") or "").strip()
        if not db or not room:
            msg = f"Save leído en local ({len(parsed['party'])} eq · {parsed['badgeCount']}/8 med.). Configura Firebase en Ajustes para subir."
            self.ui_queue.put(("log", ("warn", msg)))
            return sha

        res = sw.sync_to_firebase(
            db_url=db,
            room_code=room,
            player_name=self.session.get("playerName") or "Entrenador",
            avatar=self.session.get("avatar") or "darkrai",
            game_id=game.get("gameId") or "boundless_b2",
            parsed=parsed,
            file_name=save_path.name,
        )
        self.ui_queue.put(("player_updated", res["player"]))
        self.ui_queue.put(("watch_status", ("watching", f"Sync {time.strftime('%H:%M:%S')}")))
        self.ui_queue.put(("chime", None))
        extra = f" · +{res['coinsAwarded']} ₽" if res.get("coinsAwarded") else ""
        self.ui_queue.put(("log", ("ok", f"Sync OK → {len(parsed['party'])} eq · {len(parsed['pc'])} PC · {parsed['badgeCount']}/8 med.{extra} (SHA {sha[:8]})")))
        return sha

    # ---------- Tab 2: Canjes / Inventario ----------

    def _build_redeem_tab(self, parent: tk.Frame) -> None:
        top = tk.Frame(parent)
        top.pack(fill="x", pady=(0, 10))
        self._lbl(top, "Canjes e Inventario en la Nube", ("Segoe UI", 15, "bold")).pack(side="left")
        bar = tk.Frame(top)
        bar.pack(side="right")
        self._btn(bar, "↻ Actualizar desde la nube", self._fetch_player_async, role="primary").pack(side="left", padx=4)
        self._btn(bar, "💾 Canjear pendientes en Save BB2", self._redeem_pending_clicked, role="success").pack(side="left", padx=4)

        summary = self._card(parent, padx=14, pady=10)
        summary.pack(fill="x", pady=(0, 10))
        self.lbl_redeem_summary = self._lbl(summary, "Pulsa «Actualizar desde la nube» para ver tu equipo, medallas e inventario comprado en la web.", ("Segoe UI", 9, "bold"), wraplength=820, justify="left")
        self.lbl_redeem_summary.pack(anchor="w")
        self.lbl_team_strip = self._lbl(summary, "Equipo: —   |   Medallas: —", ("Segoe UI", 9), role="muted", wraplength=820, justify="left")
        self.lbl_team_strip.pack(anchor="w", pady=(4, 0))

        inv_card = self._card(parent, padx=10, pady=10)
        inv_card.pack(fill="both", expand=True, pady=(0, 10))
        self.inv_tree = ttk.Treeview(inv_card, columns=("name", "qty", "state", "note"), show="headings")
        self.inv_tree.heading("name", text="Objeto")
        self.inv_tree.heading("qty", text="Cant.")
        self.inv_tree.heading("state", text="Estado")
        self.inv_tree.heading("note", text="Detalle")
        self.inv_tree.column("name", width=230)
        self.inv_tree.column("qty", width=60, anchor="center")
        self.inv_tree.column("state", width=155)
        self.inv_tree.column("note", width=280)
        self.inv_tree.pack(fill="both", expand=True)

        log_card = self._card(parent, padx=10, pady=8)
        log_card.pack(fill="x")
        self._lbl(log_card, "Historial local (canjes_aplicados.log):", ("Segoe UI", 8, "bold"), role="muted").pack(anchor="w")
        self.txt_redeem_log = tk.Text(log_card, height=4, font=("Consolas", 8))
        self.txt_redeem_log.pack(fill="x", pady=(4, 0))

    def _render_redeem_view(self) -> None:
        for iid in self.inv_tree.get_children():
            self.inv_tree.delete(iid)
        pl = self.remote_player
        if not isinstance(pl, dict):
            self.lbl_redeem_summary.configure(text="Sin datos remotos aún. Configura Firebase y pulsa «Actualizar desde la nube».")
            self.lbl_team_strip.configure(text="Equipo: —   |   Medallas: —")
        else:
            eco = sw._merge_economy(pl.get("economy"))
            tok = eco.get("tokens", {})
            badges = pl.get("tracker", {}).get("badges") or []
            bc = sum(1 for b in badges if b)
            team = pl.get("team") or []
            self.lbl_redeem_summary.configure(
                text=f"Entrenador: {pl.get('name', '—')}   ·   ₽ {eco.get('coins', 0)}   ·   "
                     f"Tokens: {tok.get('general', 0)} gen / {tok.get('direct', 0)} dir / {tok.get('mystery', 0)} mist   ·   "
                     f"Medallas: {bc}/8"
            )
            t_names = []
            for m in team:
                sp = self.species_by_id.get(str(m.get("speciesId") or ""))
                lbl = m.get("nickname") or (sp.get("nameEs") or sp.get("name") if sp else m.get("speciesId"))
                t_names.append(f"{lbl} Nv.{m.get('level', '?')}")
            self.lbl_team_strip.configure(text="Equipo: " + (" · ".join(t_names) if t_names else "Vacío"))

            pending_uids = {e.get("uid") for e, _ in sw.get_pending_bb2_entries(eco)}
            for idx, entry in enumerate(eco.get("inventory") or []):
                if not isinstance(entry, dict):
                    continue
                if entry.get("used"):
                    st = "✅ Canjeado"
                elif entry.get("uid") in pending_uids:
                    st = "⏳ Listo BB2"
                else:
                    st = "🌐 Gestionar en Web"
                self.inv_tree.insert(
                    "", "end", iid=str(idx),
                    values=(entry.get("name", "Objeto"), entry.get("qty", 1), st, entry.get("usedNote") or entry.get("action") or ""),
                )

        # Log local
        log_path = self.data_dir / "canjes_aplicados.log"
        self.txt_redeem_log.configure(state="normal")
        self.txt_redeem_log.delete("1.0", "end")
        if log_path.exists():
            lines = log_path.read_text(encoding="utf-8", errors="ignore").splitlines()[-15:]
            self.txt_redeem_log.insert("1.0", "\n".join(lines))
        else:
            self.txt_redeem_log.insert("1.0", "Todavía no se ha aplicado ningún canje desde el launcher.")
        self.txt_redeem_log.configure(state="disabled")

    def _redeem_pending_clicked(self) -> None:
        if self._check_emulator_running():
            messagebox.showwarning(
                APP_TITLE,
                "Cierra el emulador antes de inyectar objetos en el archivo de guardado para evitar que sobrescriba el cambio.",
            )
            return
        save_str = ""
        if 0 <= self.selected_game_idx < len(self.library):
            save_str = self.library[self.selected_game_idx].get("savePath", "")
        if not save_str or not Path(save_str).exists():
            save_str = filedialog.askopenfilename(
                title="Selecciona tu save de Boundless Black 2 (.dsv / .sav)",
                filetypes=[("Save BB2", "*.dsv *.sav"), ("Todos", "*.*")],
            )
        if not save_str:
            return
        threading.Thread(target=self._run_redeem_worker, args=(Path(save_str),), daemon=True).start()

    def _run_redeem_worker(self, save_path: Path) -> None:
        try:
            db = (self.session.get("dbUrl") or "").strip()
            room = (self.session.get("roomCode") or "").strip()
            player_name = self.session.get("playerName") or "Entrenador"
            if not db or not room:
                raise ValueError("Configura la URL de Firebase y el código de sala en Ajustes.")
            pl = sw.fetch_player_from_firebase(db, room, player_name)
            if not pl:
                raise RuntimeError("Aún no existes en la sala de Firebase. Sincroniza primero.")
            eco = sw._merge_economy(pl.get("economy"))
            redeemed = sw.redeem_pending_bb2_items(save_path, eco)
            if not redeemed:
                self.ui_queue.put(("msg_info", "No hay objetos con ID de Boundless Black 2 pendientes de canjear."))
                return
            updated_pl = sw.push_player_economy_to_firebase(
                db, room, player_name, eco, avatar=self.session.get("avatar") or "darkrai"
            )
            log_lines = [f"{r['name']} (+{r['qty']} → total {r['totalQty']} en {r['pocket']}) [{save_path.name}]" for r in redeemed]
            append_redeem_log(log_lines)
            self.ui_queue.put(("player_updated", updated_pl))
            self.ui_queue.put(("chime", None))
            self.ui_queue.put(("log", ("ok", f"Canjeados {len(redeemed)} objeto(s) en {save_path.name} (backup .bak creado)")))
            self.ui_queue.put(("msg_info", f"¡Listo! Se han inyectado {len(redeemed)} objeto(s) en tu save BB2 con backup .bak y sello SHA-256 válido."))
        except Exception as err:
            self.ui_queue.put(("log", ("warn", f"Error en canje BB2: {err}")))
            self.ui_queue.put(("msg_err", str(err)))

    # ---------- Tab 3: Misiones & Progreso ----------

    def _build_missions_tab(self, parent: tk.Frame) -> None:
        top = tk.Frame(parent)
        top.pack(fill="x", pady=(0, 10))
        self._lbl(top, "Misiones Autoverificadas (12)", ("Segoe UI", 15, "bold")).pack(side="left")
        bar = tk.Frame(top)
        bar.pack(side="right")
        self._btn(bar, "↻ Refrescar desde la nube", self._fetch_player_async, role="primary").pack(side="left", padx=4)
        self._btn(bar, "🌐 Ir a Canjear en la Web", self._open_web_app, role="success").pack(side="left", padx=4)

        card = self._card(parent, padx=10, pady=10)
        card.pack(fill="both", expand=True)
        self.mis_tree = ttk.Treeview(card, columns=("title", "progress", "reward", "status"), show="headings")
        self.mis_tree.heading("title", text="Misión")
        self.mis_tree.heading("progress", text="Progreso")
        self.mis_tree.heading("reward", text="Recompensa")
        self.mis_tree.heading("status", text="Estado")
        self.mis_tree.column("title", width=260)
        self.mis_tree.column("progress", width=100, anchor="center")
        self.mis_tree.column("reward", width=190)
        self.mis_tree.column("status", width=180)
        self.mis_tree.pack(fill="both", expand=True)

        self.lbl_mis_hint = self._lbl(
            parent,
            "Las misiones se evalúan sobre tu estado sincronizado en Firebase. Pulsa «Ir a Canjear en la Web» para reclamar premios y abrir recompensas.",
            ("Segoe UI", 8), role="muted",
        )
        self.lbl_mis_hint.pack(anchor="w", pady=(8, 0))

    def _render_missions_view(self) -> None:
        for iid in self.mis_tree.get_children():
            self.mis_tree.delete(iid)
        rows = evaluate_auto_missions_py(self.remote_player, self.species_by_id)
        for idx, r in enumerate(rows):
            if r["claimed"]:
                st = "✅ Canjeada"
            elif r["claimable"]:
                st = "🎁 ¡Lista para canjear!"
            else:
                st = "⏳ En progreso"
            prog = f"{r['current']}" if r.get("repeatable") else f"{min(r['current'], r['target'])}/{r['target']}"
            self.mis_tree.insert("", "end", iid=str(idx), values=(r["title"], prog, r["reward"], st))

    # ---------- Tab 4: Emuladores ----------

    def _build_emulators_tab(self, parent: tk.Frame) -> None:
        self._lbl(parent, "Emuladores Compatibles", ("Segoe UI", 15, "bold")).pack(anchor="w", pady=(0, 6))
        self._lbl(
            parent,
            "Por seguridad y licencias, no redistribuimos binarios de emuladores ni ROMs. Detectamos tus ejecutables instalados o puedes abrir su página oficial.",
            ("Segoe UI", 9), role="muted", wraplength=820, justify="left",
        ).pack(anchor="w", pady=(0, 12))

        self.emu_vars: dict[str, tk.StringVar] = {}
        self.emu_status_lbls: dict[str, tk.Label] = {}
        for edef in EMULATOR_DEFS:
            c = self._card(parent, padx=12, pady=10)
            c.pack(fill="x", pady=4)
            head = tk.Frame(c)
            head.pack(fill="x")
            self._lbl(head, f"{edef['name']}  ", ("Segoe UI", 10, "bold")).pack(side="left")
            self._lbl(head, edef["platforms"], ("Segoe UI", 8), role="muted").pack(side="left")
            st_lbl = self._lbl(head, "", ("Segoe UI", 8, "bold"))
            st_lbl.pack(side="right")
            self.emu_status_lbls[edef["id"]] = st_lbl

            row = tk.Frame(c)
            row.pack(fill="x", pady=(6, 0))
            v = tk.StringVar(value=self.session["emulators"].get(edef["id"], ""))
            self.emu_vars[edef["id"]] = v
            tk.Entry(row, textvariable=v).pack(side="left", fill="x", expand=True, padx=(0, 6))
            self._btn(row, "📂 Examinar", lambda eid=edef["id"]: self._browse_emulator(eid)).pack(side="left", padx=2)
            self._btn(row, "✓ Probar", lambda eid=edef["id"]: self._test_emulator(eid)).pack(side="left", padx=2)
            self._btn(row, "⬇️ Oficial", lambda url=edef["url"]: webbrowser.open(url), role="primary").pack(side="left", padx=2)

    def _render_emulators_view(self) -> None:
        for edef in EMULATOR_DEFS:
            eid = edef["id"]
            p = self.emu_vars[eid].get().strip()
            ok = bool(p and Path(p).exists())
            self.emu_status_lbls[eid].configure(text="● Detectado" if ok else "○ No configurado")

    def _browse_emulator(self, eid: str) -> None:
        p = filedialog.askopenfilename(title="Selecciona el ejecutable del emulador", filetypes=[("Ejecutable", "*.exe"), ("Todos", "*.*")])
        if p:
            self.emu_vars[eid].set(p)
            self.session["emulators"][eid] = p
            self._save_session()
            self._render_emulators_view()

    def _test_emulator(self, eid: str) -> None:
        p = self.emu_vars[eid].get().strip()
        if p and Path(p).exists():
            messagebox.showinfo(APP_TITLE, f"Ejecutable encontrado:\n{p}")
        else:
            messagebox.showwarning(APP_TITLE, "Ruta no válida o archivo inexistente.")

    # ---------- Tab 5: Randomizer ----------

    def _build_randomizer_tab(self, parent: tk.Frame) -> None:
        self._lbl(parent, "Universal Randomizer (CLI)", ("Segoe UI", 15, "bold")).pack(anchor="w", pady=(0, 8))
        warn = self._lbl(
            parent,
            "⚠️ Aviso importante: NO re-randomices ROM hacks que ya traen protección anti-tamper o tablas ampliadas (como Pokémon Boundless Black 2 · B2DEXEXT), ya que podría corromper la ROM.",
            ("Segoe UI", 9, "bold"), role="warn_banner", wraplength=820, justify="left", padx=12, pady=8,
        )
        warn.pack(fill="x", pady=(0, 10))

        card = self._card(parent, padx=14, pady=12)
        card.pack(fill="x", pady=(0, 10))
        java_path = shutil.which("java")
        self._lbl(card, f"Java detectado: {java_path or 'No encontrado (instala OpenJDK 17+)'}", ("Segoe UI", 9, "bold")).pack(anchor="w", pady=(0, 8))

        grid = tk.Frame(card)
        grid.pack(fill="x")
        grid.columnconfigure(1, weight=1)
        self.v_jar = tk.StringVar(value=self.session.get("randomizerJar", ""))
        self.v_rom_in = tk.StringVar()
        self.v_rom_out = tk.StringVar()
        self.v_rnqs = tk.StringVar()
        self.v_seed = tk.StringVar()

        def rrow(r: int, lbl: str, var: tk.StringVar, browse: Any = None) -> None:
            self._lbl(grid, lbl, ("Segoe UI", 9, "bold")).grid(row=r, column=0, sticky="w", pady=4)
            tk.Entry(grid, textvariable=var).grid(row=r, column=1, sticky="ew", padx=8, pady=4)
            if browse:
                self._btn(grid, "…", browse).grid(row=r, column=2, pady=4)

        rrow(0, "PokeRandoZX.jar:", self.v_jar, lambda: self.v_jar.set(filedialog.askopenfilename(filetypes=[("JAR", "*.jar"), ("Todos", "*.*")]) or self.v_jar.get()))
        rrow(1, "ROM entrada:", self.v_rom_in, lambda: self.v_rom_in.set(filedialog.askopenfilename(filetypes=[("ROMs", "*.nds *.gba *.3ds"), ("Todos", "*.*")]) or self.v_rom_in.get()))
        rrow(2, "ROM salida:", self.v_rom_out, lambda: self.v_rom_out.set(filedialog.asksaveasfilename(defaultextension=".nds", filetypes=[("ROM", "*.nds *.gba *.3ds")]) or self.v_rom_out.get()))
        rrow(3, "Settings (.rnqs):", self.v_rnqs, lambda: self.v_rnqs.set(filedialog.askopenfilename(filetypes=[("RNQS", "*.rnqs"), ("Todos", "*.*")]) or self.v_rnqs.get()))
        rrow(4, "Semilla (opcional):", self.v_seed)

        btns = tk.Frame(card)
        btns.pack(fill="x", pady=(10, 0))
        self._btn(btns, "🎲 Ejecutar Randomizer", self._run_randomizer, role="primary").pack(side="left", padx=(0, 6))
        self._btn(btns, "⬇️ Descargar PokeRandoZX", lambda: webbrowser.open("https://github.com/Ajarmar/universal-pokemon-randomizer-zx/releases")).pack(side="left")

        out_card = self._card(parent, padx=10, pady=10)
        out_card.pack(fill="both", expand=True)
        self.txt_rand_log = scrolledtext.ScrolledText(out_card, height=8, font=("Consolas", 8))
        self.txt_rand_log.pack(fill="both", expand=True)

    def _run_randomizer(self) -> None:
        java = shutil.which("java")
        jar = self.v_jar.get().strip()
        rom_in = self.v_rom_in.get().strip()
        rom_out = self.v_rom_out.get().strip()
        if not java:
            messagebox.showerror(APP_TITLE, "No se encontró Java en el PATH.")
            return
        if not jar or not Path(jar).exists():
            messagebox.showwarning(APP_TITLE, "Selecciona el archivo PokeRandoZX.jar.")
            return
        if not rom_in or not rom_out:
            messagebox.showwarning(APP_TITLE, "Indica la ROM de entrada y de salida.")
            return
        self.session["randomizerJar"] = jar
        self._save_session()

        cmd = [java, "-Xmx2048m", "-jar", jar, "cli", "-i", rom_in, "-o", rom_out]
        if self.v_rnqs.get().strip():
            cmd.extend(["-s", self.v_rnqs.get().strip()])
        if self.v_seed.get().strip():
            cmd.extend(["-d", self.v_seed.get().strip()])

        self.txt_rand_log.insert("end", f"> {' '.join(cmd)}\n")

        def worker() -> None:
            try:
                proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="ignore")
                assert proc.stdout is not None
                for ln in proc.stdout:
                    self.ui_queue.put(("rand_log", ln))
                rc = proc.wait()
                self.ui_queue.put(("rand_log", f"\n[Finalizado con código {rc}]\n"))
            except Exception as err:
                self.ui_queue.put(("rand_log", f"[ERROR] {err}\n"))

        threading.Thread(target=worker, daemon=True).start()

    # ---------- Tab 6: Conexión & Ajustes ----------

    def _build_settings_tab(self, parent: tk.Frame) -> None:
        self._lbl(parent, "Conexión Firebase & Ajustes", ("Segoe UI", 15, "bold")).pack(anchor="w", pady=(0, 8))

        card = self._card(parent, padx=14, pady=12)
        card.pack(fill="x", pady=(0, 10))
        card.columnconfigure(1, weight=1)

        self.v_db = tk.StringVar(value=self.session.get("dbUrl", ""))
        self.v_room = tk.StringVar(value=self.session.get("roomCode", ""))
        self.v_player = tk.StringVar(value=self.session.get("playerName", "Entrenador"))
        self.v_avatar = tk.StringVar(value=self.session.get("avatar", "darkrai"))
        self.v_gy = tk.StringVar(value=str(self.session.get("gyBox", 0)))
        self.v_interval = tk.StringVar(value=str(self.session.get("interval", 2.0)))
        self.v_web = tk.StringVar(value=self.session.get("webUrl", DEFAULT_WEB_URL))
        self.v_theme = tk.StringVar(value=self.session.get("theme", "dark"))
        self.v_sound = tk.BooleanVar(value=bool(self.session.get("sound", True)))

        def srow(r: int, lbl: str, var: tk.StringVar) -> None:
            self._lbl(card, lbl, ("Segoe UI", 9, "bold")).grid(row=r, column=0, sticky="w", pady=4)
            tk.Entry(card, textvariable=var).grid(row=r, column=1, sticky="ew", padx=10, pady=4)

        srow(0, "URL Firebase RTDB:", self.v_db)
        srow(1, "Código de sala:", self.v_room)
        srow(2, "Tu nombre:", self.v_player)
        self._lbl(card, "Avatar:", ("Segoe UI", 9, "bold")).grid(row=3, column=0, sticky="w", pady=4)
        ttk.Combobox(card, textvariable=self.v_avatar, values=AVATAR_CHOICES, state="readonly").grid(row=3, column=1, sticky="ew", padx=10, pady=4)
        srow(4, "Caja Cementerio:", self.v_gy)
        srow(5, "Intervalo sync (s):", self.v_interval)
        srow(6, "URL Web:", self.v_web)
        self._lbl(card, "Tema visual:", ("Segoe UI", 9, "bold")).grid(row=7, column=0, sticky="w", pady=4)
        ttk.Combobox(card, textvariable=self.v_theme, values=["dark", "light"], state="readonly").grid(row=7, column=1, sticky="ew", padx=10, pady=4)
        tk.Checkbutton(card, text="Sonido al sincronizar o canjear", variable=self.v_sound).grid(row=8, column=1, sticky="w", padx=10, pady=4)

        btns = tk.Frame(card)
        btns.grid(row=9, column=0, columnspan=2, sticky="w", pady=(10, 0))
        self._btn(btns, "💾 Guardar Ajustes", self._save_settings_clicked, role="primary").pack(side="left", padx=(0, 6))
        self._btn(btns, "🔌 Probar Conexión", self._fetch_player_async, role="success").pack(side="left", padx=4)
        self._btn(btns, "📂 Abrir carpeta de datos", lambda: os.startfile(str(self.data_dir)) if os.name == "nt" else None).pack(side="left", padx=4)

        log_card = self._card(parent, padx=10, pady=8)
        log_card.pack(fill="both", expand=True)
        self._lbl(log_card, "Registro en vivo:", ("Segoe UI", 9, "bold")).pack(anchor="w")
        self.txt_activity = scrolledtext.ScrolledText(log_card, height=8, font=("Consolas", 8))
        self.txt_activity.pack(fill="both", expand=True, pady=(4, 0))

    def _save_settings_clicked(self) -> None:
        self.session["dbUrl"] = self.v_db.get().strip()
        self.session["roomCode"] = sw.normalize_room_code(self.v_room.get())
        self.session["playerName"] = self.v_player.get().strip() or "Entrenador"
        self.session["avatar"] = self.v_avatar.get().strip() or "darkrai"
        try:
            self.session["gyBox"] = max(0, min(40, int(self.v_gy.get().strip() or "0")))
        except ValueError:
            self.session["gyBox"] = 0
        try:
            self.session["interval"] = max(0.8, min(30.0, float(self.v_interval.get().strip() or "2.0")))
        except ValueError:
            self.session["interval"] = 2.0
        self.session["webUrl"] = self.v_web.get().strip() or DEFAULT_WEB_URL
        self.session["theme"] = "light" if self.v_theme.get() == "light" else "dark"
        self.session["sound"] = bool(self.v_sound.get())
        self._save_session()
        self._apply_theme()
        self._log("ok", "Ajustes guardados.")

    def _fetch_player_async(self) -> None:
        self._save_settings_clicked()
        db = self.session.get("dbUrl", "")
        room = self.session.get("roomCode", "")
        player = self.session.get("playerName", "Entrenador")
        if not db or not room:
            messagebox.showwarning(APP_TITLE, "Introduce la URL de Firebase y el código de sala.")
            return

        def worker() -> None:
            try:
                pl = sw.fetch_player_from_firebase(db, room, player)
                if pl:
                    self.ui_queue.put(("player_updated", pl))
                    self.ui_queue.put(("log", ("ok", f"Conectado a {room} · {pl.get('name', player)} cargado.")))
                else:
                    self.ui_queue.put(("log", ("warn", f"Conectado a {room}, pero aún no hay datos para «{player}».")))
            except Exception as err:
                self.ui_queue.put(("log", ("warn", f"Error Firebase: {err}")))
                self.ui_queue.put(("msg_err", str(err)))

        threading.Thread(target=worker, daemon=True).start()

    # ---------- Cola thread-safe & cierre ----------

    def _log(self, kind: str, text: str) -> None:
        if not hasattr(self, "txt_activity"):
            return
        stamp = time.strftime("%H:%M:%S")
        prefix = {"ok": "[OK]", "warn": "[AVISO]", "info": "[INFO]"}.get(kind, "[LOG]")
        self.txt_activity.insert("end", f"{stamp} {prefix} {text}\n")
        self.txt_activity.see("end")

    def _drain_queue(self) -> None:
        try:
            while True:
                kind, payload = self.ui_queue.get_nowait()
                if kind == "log":
                    self._log(payload[0], payload[1])
                elif kind == "watch_status":
                    self.watcher_status_kind, self.watcher_status_text = payload
                    self._refresh_header_pills()
                elif kind == "player_updated":
                    self.remote_player = payload
                    self._refresh_header_pills()
                    self._update_detail_card()
                    if self.active_tab == "redeem":
                        self._render_redeem_view()
                    elif self.active_tab == "missions":
                        self._render_missions_view()
                elif kind == "chime":
                    self._play_chime()
                elif kind == "rand_log":
                    if hasattr(self, "txt_rand_log"):
                        self.txt_rand_log.insert("end", payload)
                        self.txt_rand_log.see("end")
                elif kind == "msg_info":
                    messagebox.showinfo(APP_TITLE, payload)
                elif kind == "msg_err":
                    messagebox.showerror(APP_TITLE, payload)
        except queue.Empty:
            pass
        self.root.after(150, self._drain_queue)

    def _on_close(self) -> None:
        self._stop_watcher()
        self.root.destroy()


def run_self_test() -> int:
    sp = load_species_by_id()
    mock_player = {
        "name": "Test",
        "team": [{"speciesId": "meowscarada", "level": 40, "nickname": "Flor", "isShiny": True}],
        "pc": [],
        "graveyard": [],
        "economy": sw.create_default_economy_state(),
    }
    missions = evaluate_auto_missions_py(mock_player, sp)
    assert len(missions) == 12, f"Expected 12 missions, got {len(missions)}"
    assert any(m["id"] == "am_level_35" and m["claimable"] for m in missions)
    assert any(m["id"] == "am_shiny_coins" and m["claimable"] for m in missions)
    assert any(m["id"] == "am_nickname" and m["claimable"] for m in missions)
    assert (REPO_ROOT / "assets" / "logo.ico").exists(), "Missing logo.ico"
    assert (REPO_ROOT / "assets" / "logo.png").exists(), "Missing logo.png"

    root = tk.Tk()
    root.withdraw()
    app = PokeDataLauncherApp(root)
    root.update_idletasks()
    app._stop_watcher()
    root.destroy()
    if sys.stdout is not None:
        sys.stdout.write("LAUNCHER_SELF_TEST_OK\n")
        sys.stdout.flush()
    return 0


def main() -> int:
    if "--self-test" in sys.argv:
        return run_self_test()
    root = tk.Tk()
    PokeDataLauncherApp(root)
    root.mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
