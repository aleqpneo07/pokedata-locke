#!/usr/bin/env python3
"""
PokéData Locke Launcher v2.0 — Aplicación de escritorio con Edge WebView2 (pywebview).

Sirve la interfaz minimalista oscura (tools/launcher_ui/) en un servidor HTTP loopback
con token de sesión aleatorio, gestiona biblioteca, Auto-Sync SHA-256 en segundo plano,
canjes selectivos en saves Boundless Black 2 (backup .bak + doble SHA-256 B2DEXEXT),
configurador/lanzador de Universal Randomizer ZX, fondos, portadas y colores de acento.

Código 100% original — no copia binarios ni assets propietarios.
"""

from __future__ import annotations

import hashlib
import json
import mimetypes
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))
REPO_ROOT = Path(getattr(sys, "_MEIPASS", SCRIPT_DIR.parent))
if str(REPO_ROOT / "tools") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "tools"))

UI_DIR = REPO_ROOT / "tools" / "launcher_ui"
ASSETS_DIR = REPO_ROOT / "assets"

try:
    import winsound  # type: ignore
    HAS_WINSOUND = True
except Exception:
    HAS_WINSOUND = False

import sync_watcher as sw  # noqa: E402

APP_TITLE = "PokéData Locke Launcher"
APP_VERSION = "2.2.0"
DEFAULT_WEB_URL = "https://aleqpneo07.github.io/pokedata-locke/"
GITHUB_REPO = "aleqpneo07/pokedata-locke"
LATEST_RELEASE_API = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
LATEST_DOWNLOAD_URL = f"https://github.com/{GITHUB_REPO}/releases/latest/download/PokeData-Launcher.exe"
LATEST_RELEASE_PAGE = f"https://github.com/{GITHUB_REPO}/releases/latest"


def _parse_semver(tag: str) -> tuple[int, ...]:
    cleaned = re.sub(r"^[vV]\s*", "", str(tag or "").strip())
    nums = re.findall(r"\d+", cleaned)
    return tuple(int(n) for n in nums[:4]) if nums else (0,)


def _normalize_web_url(raw: Any) -> str:
    txt = str(raw or "").strip()
    if not txt:
        return DEFAULT_WEB_URL
    if not re.match(r"^https?://", txt, flags=re.IGNORECASE):
        if "." in txt and " " not in txt:
            txt = f"https://{txt.lstrip('/')}"
        else:
            return DEFAULT_WEB_URL
    try:
        sp = urllib.parse.urlsplit(txt)
    except Exception:
        return DEFAULT_WEB_URL
    host = (sp.hostname or "").lower()
    path = sp.path or ""
    if not host:
        return DEFAULT_WEB_URL
    # Heal legacy, placeholder, or GitHub-repo links back to official GitHub Pages
    if "pokelocke" in host or host == "github.com":
        return DEFAULT_WEB_URL
    if host == "aleqpneo07.github.io":
        if not path or path == "/" or "pokedata-dex" in path.lower() or path.rstrip("/").lower() == "/pokedata-locke":
            return DEFAULT_WEB_URL
    if not path.endswith("/") and not Path(path).suffix:
        txt = f"{txt.rstrip('/')}/"
    return txt

EMULATOR_DEFS = [
    {
        "id": "mgba", "name": "mGBA", "exes": ["mGBA.exe", "mgba.exe", "mgba-qt.exe"],
        "hints": [r"C:\Program Files\mGBA\mGBA.exe", r"C:\Program Files (x86)\mGBA\mGBA.exe", str(Path.home() / "Downloads" / "mGBA" / "mGBA.exe")],
    },
    {
        "id": "melonds", "name": "melonDS", "exes": ["melonDS.exe", "melonds.exe"],
        "hints": [r"C:\Program Files\melonDS\melonDS.exe", str(Path.home() / "Downloads" / "melonDS" / "melonDS.exe"), str(Path.home() / "Desktop" / "melonDS.exe")],
    },
    {
        "id": "desmume", "name": "DeSmuME", "exes": ["DeSmuME_0.9.13_x64.exe", "DeSmuME.exe", "desmume.exe"],
        "hints": [r"C:\Program Files\DeSmuME\DeSmuME.exe", str(Path.home() / "Downloads" / "DeSmuME" / "DeSmuME.exe")],
    },
    {
        "id": "azahar", "name": "Azahar", "exes": ["azahar.exe", "azahar-qt.exe", "lime3ds.exe"],
        "hints": [r"C:\Program Files\Azahar\azahar.exe", str(Path.home() / "AppData" / "Local" / "Programs" / "Azahar" / "azahar.exe")],
    },
    {
        "id": "switch", "name": "Ryujinx", "exes": ["Ryujinx.exe", "ryujinx.exe", "eden.exe"],
        "hints": [str(Path.home() / "AppData" / "Local" / "Programs" / "Ryujinx" / "Ryujinx.exe")],
    },
]

AUTO_MISSIONS_DEF: list[dict[str, Any]] = [
    {"id": "am_team_full", "title": "Escuadrón Completo (6/6)", "target": 6},
    {"id": "am_badge_1", "title": "Primera Medalla", "target": 1},
    {"id": "am_badge_2", "title": "Segunda Medalla", "target": 2},
    {"id": "am_badge_3", "title": "Tercera Medalla (Vale Batalla)", "target": 3},
    {"id": "am_badge_4", "title": "Mitad de la Región (4 Medallas)", "target": 4},
    {"id": "am_badge_6", "title": "Camino a la Élite (6 Medallas)", "target": 6},
    {"id": "am_badge_8", "title": "Retador de la Liga (8 Medallas)", "target": 8},
    {"id": "am_clean_streak", "title": "Racha limpia", "target": 1},
    {"id": "am_level_20", "title": "Primer Salto (Nv. 20)", "target": 20},
    {"id": "am_level_35", "title": "Nivel alcanzado (35)", "target": 35},
    {"id": "am_level_50", "title": "Entrenador Veterano (Nv. 50)", "target": 50},
    {"id": "am_level_65", "title": "Fuerza de Élite (Nv. 65)", "target": 65},
    {"id": "am_level_80", "title": "Maestro de Combate (Nv. 80)", "target": 80},
    {"id": "am_team_lv40", "title": "Escuadrón Equilibrado (6 a Nv. 40+)", "target": 6},
    {"id": "am_bst_550", "title": "Titán en el Equipo (BST 550+)", "target": 1},
    {"id": "am_coll_10", "title": "Coleccionista (10)", "target": 10},
    {"id": "am_coll_20", "title": "Coleccionista (20)", "target": 20},
    {"id": "am_coll_30", "title": "Coleccionista (30)", "target": 30},
    {"id": "am_coll_40", "title": "Coleccionista (40)", "target": 40},
    {"id": "am_coll_55", "title": "Arca Completa (55)", "target": 55},
    {"id": "am_nickname", "title": "Ponle un mote", "target": 1},
    {"id": "am_team_nicknames", "title": "Vínculo Total (6 Motes)", "target": 6},
    {"id": "am_team_items", "title": "Equipados para la Guerra", "target": 6},
    {"id": "am_team_diversity", "title": "Cobertura Total (8 tipos)", "target": 8},
    {"id": "am_monotype", "title": "Equipo monotipo", "target": 6},
    {"id": "am_final_evos", "title": "Solo evoluciones finales", "target": 6},
    {"id": "am_shiny_coins", "title": "Caza Shiny (Monedas)", "target": 1},
    {"id": "am_first_shop", "title": "Primera compra en la Tienda", "target": 1},
    {"id": "am_shop_battle", "title": "Compra un objeto de Batalla", "target": 1},
    {"id": "am_shop_3", "title": "Arsenal en Marcha (3 compras)", "target": 3},
    {"id": "am_direct_trade", "title": "Intercambia con un compañero", "target": 1},
    {"id": "am_mystery_trade", "title": "Primer Intercambio Misterioso", "target": 1},
    {"id": "am_donate_mon", "title": "Espíritu Generoso", "target": 1},
    {"id": "am_daily_first", "title": "Mente Maestra (Reto Diario)", "target": 1},
    {"id": "am_team_lv60", "title": "Escuadrón de Élite (6 a Nv. 60+)", "target": 6},
    {"id": "am_types_12_box", "title": "Enciclopedia Viva (12 tipos)", "target": 12},
    {"id": "am_types_all_18", "title": "Maestro Elemental (18 tipos)", "target": 18},
    {"id": "am_daily_3", "title": "Constancia Diaria (3 Retos)", "target": 3},
    {"id": "am_daily_7", "title": "Semana Perfecta (7 Retos)", "target": 7},
    {"id": "rep_type_grass", "title": "Botánico (5 Planta)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Grass"},
    {"id": "rep_type_water", "title": "Pescador (5 Agua)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Water"},
    {"id": "rep_type_normal", "title": "Cazador Normal (5 Normal)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Normal"},
    {"id": "rep_type_flying", "title": "Ornitólogo (5 Volador)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Flying"},
    {"id": "rep_type_bug", "title": "Cazabichos (5 Bicho)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Bug"},
    {"id": "rep_type_poison", "title": "Alquimista (5 Veneno)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Poison"},
    {"id": "rep_type_ground", "title": "Geólogo (5 Tierra)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Ground"},
    {"id": "rep_type_rock", "title": "Montañero (5 Roca)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Rock"},
    {"id": "rep_type_fire", "title": "Pirómano (5 Fuego)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Fire"},
    {"id": "rep_type_electric", "title": "Técnico Voltio (5 Eléctrico)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Electric"},
    {"id": "rep_type_fighting", "title": "Karateka (5 Lucha)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Fighting"},
    {"id": "rep_type_psychic", "title": "Médium (5 Psíquico)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Psychic"},
    {"id": "rep_type_dark", "title": "Sombra Nocturna (5 Siniestro)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Dark"},
    {"id": "rep_type_steel", "title": "Forjador (5 Acero)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Steel"},
    {"id": "rep_type_ice", "title": "Glaciar (5 Hielo)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Ice"},
    {"id": "rep_type_ghost", "title": "Exorcista (5 Fantasma)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Ghost"},
    {"id": "rep_type_fairy", "title": "Encantador (5 Hada)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Fairy"},
    {"id": "rep_type_dragon", "title": "Domadragones (5 Dragón)", "target": 5, "repeatable": True, "repeatStep": 5, "typeTag": "Dragon"},
    {"id": "rep_catch_10", "title": "Cazador Incansable (cada 10 capturas)", "target": 10, "repeatable": True, "repeatStep": 10},
    {"id": "rep_lv35_3", "title": "Entrenamiento Constante (cada 3 a Nv. 35+)", "target": 3, "repeatable": True, "repeatStep": 3},
    {"id": "rep_evolved_5", "title": "Maestro Evolutivo (cada 5 evos finales)", "target": 5, "repeatable": True, "repeatStep": 5},
    {"id": "rep_trades_3", "title": "Comerciante Experto (cada 3 intercambios)", "target": 3, "repeatable": True, "repeatStep": 3},
    {"id": "rep_shop_5", "title": "Cliente VIP (cada 5 compras)", "target": 5, "repeatable": True, "repeatStep": 5},
]


def get_data_dir() -> Path:
    base = os.getenv("LOCALAPPDATA") or str(Path.home() / ".local" / "share")
    d = Path(base) / "PokeDataLocke" / "Launcher"
    d.mkdir(parents=True, exist_ok=True)
    (d / "covers").mkdir(exist_ok=True)
    (d / "fondo").mkdir(exist_ok=True)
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


def autodetect_emulators() -> dict[str, str]:
    found: dict[str, str] = {}
    for ed in EMULATOR_DEFS:
        hit = ""
        for exe in ed["exes"]:
            w = shutil.which(exe)
            if w:
                hit = w
                break
        if not hit:
            for hint in ed["hints"]:
                if Path(hint).exists():
                    hit = hint
                    break
        if hit:
            found[ed["id"]] = hit
    return found


def autodetect_save_near(rom_path: str, emu_path: str = "") -> str:
    exts = {".dsv", ".sav", ".srm"}
    dirs: list[Path] = []
    stem = ""
    if rom_path:
        rp = Path(rom_path)
        stem = rp.stem.lower()
        dirs.extend([rp.parent, rp.parent / "Battery", rp.parent / "saves"])
    if emu_path:
        ep = Path(emu_path)
        dirs.extend([ep.parent, ep.parent / "Battery", ep.parent / "saves"])
    cands: list[Path] = []
    seen: set[str] = set()
    for d in dirs:
        if not d.exists() or not d.is_dir():
            continue
        k = str(d.resolve()).lower()
        if k in seen:
            continue
        seen.add(k)
        try:
            for it in d.iterdir():
                if it.is_file() and it.suffix.lower() in exts:
                    cands.append(it)
        except Exception:
            pass
    if not cands:
        return ""
    if stem:
        exact = [c for c in cands if stem in c.stem.lower()]
        if exact:
            exact.sort(key=lambda p: p.stat().st_mtime, reverse=True)
            return str(exact[0])
    cands.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return str(cands[0])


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
    pl = player if isinstance(player, dict) else {}
    eco = sw._merge_economy(pl.get("economy"))
    team = pl.get("team") if isinstance(pl.get("team"), list) else []
    pc = pl.get("pc") if isinstance(pl.get("pc"), list) else []
    graveyard = pl.get("graveyard") if isinstance(pl.get("graveyard"), list) else []
    living = list(team) + list(pc)
    all_caught = list(living) + list(graveyard)
    tracker = pl.get("tracker") if isinstance(pl.get("tracker"), dict) else {}
    badges_cnt = sum(1 for b in (tracker.get("badges") or []) if b)

    def _is_nick(m: dict[str, Any]) -> bool:
        nick = str(m.get("nickname") or "").strip()
        if not nick:
            return False
        sp = species_by_id.get(str(m.get("speciesId") or ""))
        return (not sp) or nick.lower() != str(sp.get("name") or "").lower()

    max_lvl = max((int(m.get("level") or 0) for m in living if isinstance(m, dict)), default=0)
    living_lv35 = sum(1 for m in living if isinstance(m, dict) and int(m.get("level") or 0) >= 35)
    team_lv40 = sum(1 for m in team if isinstance(m, dict) and int(m.get("level") or 0) >= 40)
    team_lv60 = sum(1 for m in team if isinstance(m, dict) and int(m.get("level") or 0) >= 60)
    has_bst550 = any(
        isinstance(m, dict) and (sp := species_by_id.get(str(m.get("speciesId") or ""))) and int(sp.get("bst") or 0) >= 550
        for m in team
    )
    has_shiny = any(bool(m.get("isShiny")) for m in living if isinstance(m, dict))
    has_nick = any(_is_nick(m) for m in living if isinstance(m, dict))
    team_nicks = sum(1 for m in team if isinstance(m, dict) and _is_nick(m))
    team_items = sum(
        1 for m in team if isinstance(m, dict) and str(m.get("item") or "").strip().lower() not in ("", "none", "ninguno", "0")
    )
    best_shared = 0
    all_types: set[str] = set()
    counts: dict[str, int] = {}
    for m in team:
        if not isinstance(m, dict):
            continue
        sp = species_by_id.get(str(m.get("speciesId") or ""))
        types = m.get("customTypes") or (sp.get("types") if sp else [])
        for t in set(types or []):
            if not t:
                continue
            ts = str(t)
            all_types.add(ts)
            counts[ts] = counts.get(ts, 0) + 1
            best_shared = max(best_shared, counts[ts])
    type_counts_all: dict[str, int] = {}
    for m in all_caught:
        if not isinstance(m, dict):
            continue
        sp = species_by_id.get(str(m.get("speciesId") or ""))
        types = m.get("customTypes") or (sp.get("types") if sp else [])
        for t in set(types or []):
            if not t:
                continue
            ts = str(t)
            type_counts_all[ts] = type_counts_all.get(ts, 0) + 1
    final_evo_cnt = sum(
        1 for m in team if isinstance(m, dict) and (sp := species_by_id.get(str(m.get("speciesId") or ""))) and not (sp.get("evos") or [])
    )
    all_final_evo_cnt = sum(
        1 for m in all_caught if isinstance(m, dict) and (sp := species_by_id.get(str(m.get("speciesId") or ""))) and not (sp.get("evos") or [])
    )
    purchases = eco.get("purchaseHistory") if isinstance(eco.get("purchaseHistory"), list) else []
    battle_names = {"vidasfera", "restos", "pañuelo elección", "banda focus"}
    bought_battle = any(
        isinstance(h, dict) and (h.get("pocket") == "battle" or str(h.get("itemName") or "").lower() in battle_names)
        for h in purchases
    )
    daily_chal = eco.get("dailyChallenge") if isinstance(eco.get("dailyChallenge"), dict) else {}
    daily_done = max(int(eco.get("dailyCompletedCount") or 0), 1 if daily_chal.get("claimed") else 0)
    claimed = eco.get("autoMissionsClaimed") if isinstance(eco.get("autoMissionsClaimed"), dict) else {}
    rep_claims = eco.get("repeatableClaims") if isinstance(eco.get("repeatableClaims"), dict) else {}
    tstats = eco.get("tradeStats") if isinstance(eco.get("tradeStats"), dict) else {}
    total_trades = int(tstats.get("directCompleted") or 0) + int(tstats.get("mysteryCompleted") or 0) + int(tstats.get("donationsSent") or 0)
    clean_avail = max(0, int(eco.get("cleanStreakCount") or 0) - int(eco.get("cleanStreakClaimedCount") or 0))

    rows: list[dict[str, Any]] = []
    for m in AUTO_MISSIONS_DEF:
        mid = m["id"]
        if m.get("repeatable") and m.get("repeatStep"):
            step = int(m["repeatStep"])
            if m.get("typeTag"):
                raw_tot = type_counts_all.get(str(m["typeTag"]), 0)
            elif mid == "rep_catch_10":
                raw_tot = len(all_caught)
            elif mid == "rep_lv35_3":
                raw_tot = living_lv35
            elif mid == "rep_evolved_5":
                raw_tot = all_final_evo_cnt
            elif mid == "rep_trades_3":
                raw_tot = total_trades
            elif mid == "rep_shop_5":
                raw_tot = len(purchases)
            else:
                raw_tot = 0
            c_cnt = max(0, int(rep_claims.get(mid) or 0))
            cyc_raw = max(0, raw_tot - c_cnt * step)
            cyc_ready = cyc_raw // step
            cur = step if cyc_ready > 0 else cyc_raw
            rows.append({**m, "current": cur, "met": cyc_ready > 0, "claimed": False, "claimedCount": c_cnt})
            continue
        cur, met = 0, False
        if mid.startswith("am_coll_"):
            cur, met = len(living), len(living) >= m["target"]
        elif mid == "am_team_full":
            cur, met = len(team), len(team) >= 6
        elif mid.startswith("am_badge_"):
            cur, met = badges_cnt, badges_cnt >= m["target"]
        elif mid in ("am_level_20", "am_level_35", "am_level_50", "am_level_65", "am_level_80"):
            cur, met = max_lvl, max_lvl >= m["target"]
        elif mid == "am_team_lv40":
            cur, met = team_lv40, team_lv40 >= 6
        elif mid == "am_team_lv60":
            cur, met = team_lv60, team_lv60 >= 6
        elif mid == "am_types_12_box":
            cur, met = len(type_counts_all), len(type_counts_all) >= 12
        elif mid == "am_types_all_18":
            cur, met = len(type_counts_all), len(type_counts_all) >= 18
        elif mid in ("am_daily_3", "am_daily_7"):
            cur, met = daily_done, daily_done >= m["target"]
        elif mid == "am_bst_550":
            cur, met = (1 if has_bst550 else 0), has_bst550
        elif mid == "am_monotype":
            cur, met = best_shared, len(team) == 6 and best_shared >= 6
        elif mid == "am_team_diversity":
            cur, met = len(all_types), len(all_types) >= 8
        elif mid == "am_team_items":
            cur, met = team_items, len(team) == 6 and team_items >= 6
        elif mid == "am_team_nicknames":
            cur, met = team_nicks, len(team) == 6 and team_nicks >= 6
        elif mid == "am_shiny_coins":
            cur, met = (1 if has_shiny else 0), has_shiny
        elif mid in ("am_first_shop", "am_shop_3"):
            cur, met = len(purchases), len(purchases) >= m["target"]
        elif mid == "am_shop_battle":
            cur, met = (1 if bought_battle else 0), bought_battle
        elif mid == "am_direct_trade":
            cur, met = int(tstats.get("directCompleted") or 0), int(tstats.get("directCompleted") or 0) >= 1
        elif mid == "am_mystery_trade":
            cur, met = int(tstats.get("mysteryCompleted") or 0), int(tstats.get("mysteryCompleted") or 0) >= 1
        elif mid == "am_donate_mon":
            cur, met = int(tstats.get("donationsSent") or 0), int(tstats.get("donationsSent") or 0) >= 1
        elif mid == "am_daily_first":
            cur, met = daily_done, daily_done >= 1
        elif mid == "am_nickname":
            cur, met = (1 if has_nick else 0), has_nick
        elif mid == "am_final_evos":
            cur, met = final_evo_cnt, len(team) == 6 and final_evo_cnt == 6
        elif mid == "am_clean_streak":
            cur, met = clean_avail, clean_avail > 0
        rows.append({**m, "current": cur, "met": met, "claimed": bool(claimed.get(mid)) if mid != "am_clean_streak" else False})
    return rows


class LauncherBackend:
    def __init__(self, check_updates_on_start: bool = True) -> None:
        self.data_dir = get_data_dir()
        self.session_path = self.data_dir / "session.json"
        self.library_path = self.data_dir / "library.json"
        self.hashes_path = self.data_dir / "huellas.json"
        self.draft_path = self.data_dir / "randomizer-draft.json"
        self.watcher_log_path = self.data_dir / "watcher.log"
        self.redeem_log_path = self.data_dir / "canjes_aplicados.log"

        cfg_db, cfg_room = sw.load_cloud_config_defaults()
        self.emus_detected = autodetect_emulators()
        default_session = {
            "dbUrl": cfg_db,
            "roomCode": cfg_room,
            "playerName": "Entrenador",
            "avatar": "darkrai",
            "gyBox": 0,
            "interval": 2.0,
            "webUrl": DEFAULT_WEB_URL,
            "autoUpdate": True,
            "language": "es",
            "sound": True,
            "accentColor": "#3b82f6",
            "wallpaperFile": "",
            "wallpaperOpacity": 0.38,
            "wallpaperBlur": 2,
            "emulators": dict(self.emus_detected),
            "randomizerJar": "",
            "randomizerRnqs": "",
        }
        raw_s = _read_json(self.session_path, {})
        self.session: dict[str, Any] = {**default_session, **(raw_s if isinstance(raw_s, dict) else {})}
        self.session["webUrl"] = _normalize_web_url(self.session.get("webUrl"))
        if not isinstance(self.session.get("emulators"), dict):
            self.session["emulators"] = dict(self.emus_detected)

        raw_l = _read_json(self.library_path, [])
        self.library: list[dict[str, Any]] = raw_l if isinstance(raw_l, list) else []
        raw_h = _read_json(self.hashes_path, {})
        self.hashes: dict[str, str] = raw_h if isinstance(raw_h, dict) else {}
        self.rand_draft: dict[str, Any] | None = _read_json(self.draft_path, None)

        self.species_by_num, self.moves_by_num, self.items_by_g45 = sw.load_repo_datasets()
        self.bb2_national = sw.load_bb2_national_table()
        self.species_by_id = load_species_by_id()

        self.remote_player: dict[str, Any] | None = None
        self.last_sync: dict[str, Any] = {}
        self.watcher_stop = threading.Event()
        self.watcher_active = False
        self.watcher_status = "Sin sincronización activa"
        self.emu_proc: subprocess.Popen[Any] | None = None
        self.rand_log = ""
        self.lock = threading.Lock()
        self.wv_window: Any = None
        self.token = secrets.token_urlsafe(18)
        self.update_info: dict[str, Any] = {
            "currentVersion": APP_VERSION,
            "latestVersion": APP_VERSION,
            "hasUpdate": False,
            "downloadUrl": LATEST_DOWNLOAD_URL,
            "releaseUrl": LATEST_RELEASE_PAGE,
            "releaseNotes": "",
            "status": "idle",
            "message": "",
            "checkedAt": 0,
        }
        if check_updates_on_start:
            def _bg_check() -> None:
                time.sleep(2.5)
                try:
                    info = self.check_for_updates(silent=True)
                    if (
                        info.get("hasUpdate")
                        and getattr(sys, "frozen", False)
                        and self.session.get("autoUpdate", True)
                        and (self.emu_proc is None or self.emu_proc.poll() is not None)
                    ):
                        self.update_info["status"] = "updating"
                        self.update_info["message"] = (
                            f"Descargando actualización {info.get('latestVersion')} automáticamente…"
                        )
                        try:
                            self.download_and_apply_update()
                        except Exception as up_err:
                            self.update_info["status"] = "update_available"
                            self.update_info["message"] = (
                                f"Nueva versión disponible: {info.get('latestVersion')} ({up_err})"
                            )
                except Exception:
                    pass
            threading.Thread(target=_bg_check, daemon=True).start()

    def _log_watcher(self, msg: str) -> None:
        stamp = time.strftime("%Y-%m-%d %H:%M:%S")
        line = f"[{stamp}] {msg}\n"
        try:
            with self.watcher_log_path.open("a", encoding="utf-8") as fh:
                fh.write(line)
        except Exception:
            pass

    def _log_redeem(self, lines: list[str]) -> None:
        stamp = time.strftime("%Y-%m-%d %H:%M:%S")
        try:
            with self.redeem_log_path.open("a", encoding="utf-8") as fh:
                for ln in lines:
                    fh.write(f"[{stamp}] {ln}\n")
        except Exception:
            pass

    def _chime(self) -> None:
        if self.session.get("sound", True) and HAS_WINSOUND:
            try:
                winsound.MessageBeep(winsound.MB_ICONASTERISK)
            except Exception:
                pass

    def get_state(self) -> dict[str, Any]:
        wp_file = self.session.get("wallpaperFile") or ""
        wp_url = f"/wallpaper/{urllib.parse.quote(wp_file)}" if wp_file and (self.data_dir / "fondo" / wp_file).exists() else ""
        return {
            "session": self.session,
            "library": self.library,
            "hashes": self.hashes,
            "watcher": {"active": self.watcher_active, "statusText": self.watcher_status},
            "lastSync": self.last_sync,
            "remotePlayer": self.remote_player,
            "missions": evaluate_auto_missions_py(self.remote_player, self.species_by_id),
            "emulatorsDetected": self.emus_detected,
            "javaPath": shutil.which("java") or "",
            "dataDir": str(self.data_dir),
            "emuRunning": self.emu_proc is not None and self.emu_proc.poll() is None,
            "randDraft": self.rand_draft,
            "randLog": self.rand_log[-8000:],
            "wallpaperUrl": wp_url,
            "appVersion": APP_VERSION,
            "updateInfo": self.update_info,
            "isFrozen": bool(getattr(sys, "frozen", False)),
            "latestDownloadUrl": LATEST_DOWNLOAD_URL,
            "defaultWebUrl": DEFAULT_WEB_URL,
            "resolvedWebUrl": self._build_web_url("web"),
            "resolvedInviteUrl": self._build_web_url("room"),
        }

    def _build_web_url(self, target: str = "web") -> str:
        base = _normalize_web_url(self.session.get("webUrl"))
        sep = "&" if "?" in base else "?"
        if target == "changelog":
            return f"{base}{sep}tab=changelog"
        if target == "room":
            room = self._resolve_room()
            db = (self.session.get("dbUrl") or "").strip()
            if room and db:
                return f"{base}{sep}room={urllib.parse.quote(room)}&db={urllib.parse.quote(db)}"
        return base

    def backup_save(self, game_id: str | None = None, save_str: str = "") -> dict[str, Any]:
        target_str = str(save_str or "").strip()
        if not target_str:
            g = self._find_game(game_id)
            target_str = str(g.get("savePath") or "") if g else ""
        if not target_str:
            raise ValueError("Vincula un archivo de guardado (.dsv/.sav) primero en Biblioteca.")
        src = Path(target_str)
        if not src.exists():
            raise FileNotFoundError(f"No existe el archivo de guardado: {src}")
        backups_dir = self.data_dir / "backups"
        backups_dir.mkdir(parents=True, exist_ok=True)
        stamp = time.strftime("%Y%m%d_%H%M%S")
        dst = backups_dir / f"{src.stem}_{stamp}{src.suffix}"
        shutil.copy2(src, dst)
        return {
            "ok": True,
            "path": str(dst),
            "fileName": dst.name,
            "sizeBytes": dst.stat().st_size,
        }

    def check_for_updates(self, silent: bool = False, api_url: str | None = None) -> dict[str, Any]:
        target_api = api_url or LATEST_RELEASE_API
        now_ms = int(time.time() * 1000)
        req = urllib.request.Request(
            target_api,
            headers={
                "Accept": "application/vnd.github+json",
                "User-Agent": f"PokeDataLocke-Launcher/{APP_VERSION}",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            if err.code == 404:
                self.update_info = {
                    **self.update_info,
                    "hasUpdate": False,
                    "status": "up_to_date",
                    "message": "Aún no hay versión publicada en GitHub Releases.",
                    "checkedAt": now_ms,
                }
                return self.update_info
            self.update_info = {
                **self.update_info,
                "status": "error",
                "message": f"No se pudo comprobar (HTTP {err.code}).",
                "checkedAt": now_ms,
            }
            if not silent:
                raise RuntimeError(self.update_info["message"]) from err
            return self.update_info
        except Exception as err:
            self.update_info = {
                **self.update_info,
                "status": "error",
                "message": f"Sin conexión al comprobar actualizaciones: {err}",
                "checkedAt": now_ms,
            }
            if not silent:
                raise RuntimeError(self.update_info["message"]) from err
            return self.update_info

        tag = str(data.get("tag_name") or "").strip()
        assets = data.get("assets") if isinstance(data.get("assets"), list) else []
        exe_asset = next(
            (a for a in assets if isinstance(a, dict) and str(a.get("name") or "").lower().endswith(".exe")),
            None,
        )
        dl_url = str((exe_asset or {}).get("browser_download_url") or LATEST_DOWNLOAD_URL)
        rel_url = str(data.get("html_url") or LATEST_RELEASE_PAGE)
        notes = str(data.get("body") or "").strip()[:600]
        has_update = bool(tag) and (_parse_semver(tag) > _parse_semver(APP_VERSION))
        self.update_info = {
            "currentVersion": APP_VERSION,
            "latestVersion": tag or APP_VERSION,
            "hasUpdate": has_update,
            "downloadUrl": dl_url,
            "releaseUrl": rel_url,
            "releaseNotes": notes,
            "status": "update_available" if has_update else "up_to_date",
            "message": (
                f"Nueva versión disponible: {tag} (tienes v{APP_VERSION})."
                if has_update
                else f"Tienes la última versión (v{APP_VERSION})."
            ),
            "checkedAt": now_ms,
        }
        return self.update_info

    def _exit_for_update(self) -> None:
        try:
            if self.wv_window is not None:
                self.wv_window.destroy()
        except Exception:
            pass
        os._exit(0)

    def download_and_apply_update(self) -> dict[str, Any]:
        dl_url = str(self.update_info.get("downloadUrl") or LATEST_DOWNLOAD_URL)
        if not getattr(sys, "frozen", False):
            webbrowser.open(dl_url)
            return {
                "ok": True,
                "openedBrowser": True,
                "message": "Modo desarrollo: se abrió la descarga directa en tu navegador.",
            }
        if self.emu_proc is not None and self.emu_proc.poll() is None:
            raise RuntimeError("Cierra el emulador antes de actualizar el launcher.")

        cur_exe = Path(sys.executable).resolve()
        new_exe = cur_exe.with_suffix(".exe.new")
        req = urllib.request.Request(
            dl_url,
            headers={"User-Agent": f"PokeDataLocke-Launcher/{APP_VERSION}"},
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp, new_exe.open("wb") as out:
                while True:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    out.write(chunk)
            if new_exe.stat().st_size < 1_000_000:
                raise RuntimeError("El archivo descargado parece incompleto.")
            with new_exe.open("rb") as fh:
                if fh.read(2) != b"MZ":
                    raise RuntimeError("El archivo descargado no es un ejecutable válido de Windows.")
        except Exception:
            new_exe.unlink(missing_ok=True)
            raise

        bat_path = Path(tempfile.gettempdir()) / "pokedata_launcher_update.bat"
        bat_lines = [
            "@echo off",
            "setlocal",
            f'set "NEW_EXE={new_exe}"',
            f'set "CUR_EXE={cur_exe}"',
            "for /L %%i in (1,1,20) do (",
            '  move /Y "%NEW_EXE%" "%CUR_EXE%" >nul 2>&1',
            '  if not exist "%NEW_EXE%" goto :run',
            "  ping -n 2 127.0.0.1 >nul",
            ")",
            ":run",
            'start "" "%CUR_EXE%"',
            'del "%~f0"',
        ]
        bat_path.write_text("\r\n".join(bat_lines) + "\r\n", encoding="utf-8")
        subprocess.Popen(
            ["cmd", "/c", str(bat_path)],
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            close_fds=True,
        )
        threading.Timer(0.6, self._exit_for_update).start()
        return {
            "ok": True,
            "updating": True,
            "message": "Actualización descargada. Reiniciando PokeData Launcher…",
        }

    def save_session(self, patch: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            for k, v in patch.items():
                self.session[k] = v
            if "roomCode" in patch:
                self.session["roomCode"] = sw.normalize_room_code(str(patch["roomCode"]))
            if "webUrl" in patch:
                self.session["webUrl"] = _normalize_web_url(patch["webUrl"])
            _write_json(self.session_path, self.session)
        return self.session

    def save_game(self, payload: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            gid = str(payload.get("id") or "").strip() or f"rom_{secrets.token_hex(4)}"
            entry = {
                "id": gid,
                "name": str(payload.get("name") or "Partida").strip(),
                "platform": str(payload.get("platform") or "DS"),
                "gameId": str(payload.get("gameId") or "boundless_b2"),
                "roomCode": sw.normalize_room_code(str(payload.get("roomCode") or "")),
                "romPath": str(payload.get("romPath") or "").strip(),
                "emuPath": str(payload.get("emuPath") or "").strip(),
                "savePath": str(payload.get("savePath") or "").strip(),
                "gyBox": max(0, min(40, int(payload.get("gyBox") or 0))),
                "coverFile": str(payload.get("coverFile") or ""),
                "lastPlayedAt": int(payload.get("lastPlayedAt") or 0),
            }
            idx = next((i for i, x in enumerate(self.library) if x.get("id") == gid), -1)
            if idx != -1:
                entry["lastPlayedAt"] = int(self.library[idx].get("lastPlayedAt") or 0)
                if not entry["coverFile"]:
                    entry["coverFile"] = self.library[idx].get("coverFile") or ""
                self.library[idx] = entry
            else:
                self.library.append(entry)
            _write_json(self.library_path, self.library)
        return entry

    def delete_game(self, gid: str) -> None:
        with self.lock:
            self.library = [x for x in self.library if x.get("id") != gid]
            _write_json(self.library_path, self.library)

    def _find_game(self, gid: str | None) -> dict[str, Any] | None:
        if gid:
            for g in self.library:
                if g.get("id") == gid:
                    return g
        if self.library:
            return sorted(self.library, key=lambda x: int(x.get("lastPlayedAt") or 0), reverse=True)[0]
        return None

    def _resolve_room(self, game: dict[str, Any] | None = None) -> str:
        fallback_game = self._find_game(None) if game is None else game
        return sw.normalize_room_code(
            str(
                (game or {}).get("roomCode")
                or self.session.get("roomCode")
                or (fallback_game or {}).get("roomCode")
                or ""
            )
        )

    def sync_once(self, game: dict[str, Any], force: bool = True) -> dict[str, Any]:
        save_str = str(game.get("savePath") or "").strip()
        if not save_str or not Path(save_str).exists():
            raise ValueError("No hay ningún archivo .sav/.dsv válido vinculado a este juego.")
        save_path = Path(save_str).resolve()
        raw, sha = sw.read_stable_file(save_path)
        if not force and sha == self.hashes.get(str(save_path), ""):
            return {"skipped": True, "message": "Sin cambios en el save."}
        parsed = sw.parse_save_file(
            raw, int(game.get("gyBox") or self.session.get("gyBox") or 0),
            self.species_by_num, self.moves_by_num, self.items_by_g45, self.bb2_national,
        )
        self.hashes[str(save_path)] = sha
        _write_json(self.hashes_path, self.hashes)
        db = (self.session.get("dbUrl") or "").strip()
        room = self._resolve_room(game)
        if not db or not room:
            now_ms = int(time.time() * 1000)
            self.last_sync = {
                "at": 0,
                "localAt": now_ms,
                "syncedToCloud": False,
                "partyCount": len(parsed["party"]),
                "pcCount": len(parsed["pc"]),
                "badges": parsed["badgeCount"],
                "graveyardCount": len(parsed["graveyard"]),
                "room": room or "LOCAL",
                "sha": sha[:10],
            }
            msg = f"Leído local ({len(parsed['party'])} eq · {parsed['badgeCount']}/8 med.). Configura Firebase para subir."
            self.watcher_status = msg
            self._log_watcher(msg)
            return {"message": msg, "lastSync": self.last_sync}
        res = sw.sync_to_firebase(
            db_url=db, room_code=room,
            player_name=self.session.get("playerName") or "Entrenador",
            avatar=self.session.get("avatar") or "darkrai",
            game_id=game.get("gameId") or "boundless_b2",
            parsed=parsed, file_name=save_path.name,
        )
        now_ms = int(time.time() * 1000)
        self.remote_player = res["player"]
        self.last_sync = {
            "at": now_ms, "syncedToCloud": True,
            "partyCount": len(parsed["party"]),
            "pcCount": len(parsed["pc"]),
            "badges": parsed["badgeCount"], "graveyardCount": len(parsed["graveyard"]),
            "room": room,
            "coinsAwarded": res.get("coinsAwarded", 0), "sha": sha[:10],
        }
        self.watcher_status = f"Sincronizado ({time.strftime('%H:%M:%S')})"
        msg = f"Sync OK → {len(parsed['party'])} eq · {parsed['badgeCount']}/8 med. · {len(parsed['graveyard'])} bajas (SHA {sha[:8]})"
        self._log_watcher(msg)
        self._chime()
        return {"message": msg, "lastSync": self.last_sync}

    def start_play_and_watch(self, gid: str) -> dict[str, Any]:
        game = self._find_game(gid)
        if not game:
            raise ValueError("Juego no encontrado.")
        game["lastPlayedAt"] = int(time.time() * 1000)
        _write_json(self.library_path, self.library)

        emu = str(game.get("emuPath") or "").strip()
        rom = str(game.get("romPath") or "").strip()
        if emu and Path(emu).exists():
            cmd = [emu, rom] if rom and Path(rom).exists() else [emu]
            self.emu_proc = subprocess.Popen(cmd, cwd=str(Path(emu).parent))
            self._log_watcher(f"Emulador iniciado: {Path(emu).name}")

        if game.get("savePath") and Path(game["savePath"]).exists():
            self.stop_watcher()
            self.watcher_stop.clear()
            self.watcher_active = True
            self.watcher_status = f"Vigilando {Path(game['savePath']).name}"
            threading.Thread(target=self._watch_loop, args=(dict(game),), daemon=True).start()
        return {"ok": True}

    def _watch_loop(self, game: dict[str, Any]) -> None:
        save_path = Path(game["savePath"]).resolve()
        poll_s = max(0.8, float(self.session.get("interval") or 2.0))
        try:
            self.sync_once(game, force=True)
        except Exception as err:
            self._log_watcher(f"[WARN] Sync inicial: {err}")
        last_sha = self.hashes.get(str(save_path), "")
        while not self.watcher_stop.is_set():
            time.sleep(poll_s)
            if self.watcher_stop.is_set():
                break
            try:
                _, cur_sha = sw.read_stable_file(save_path)
                if cur_sha != last_sha:
                    last_sha = cur_sha
                    self.sync_once(game, force=False)
            except Exception as err:
                self.watcher_status = f"Error: {err}"
                self._log_watcher(f"[WARN] {err}")

    def stop_watcher(self) -> None:
        self.watcher_stop.set()
        self.watcher_active = False
        self.watcher_status = "Sincronización detenida"

    def refresh_cloud(self) -> dict[str, Any]:
        db = (self.session.get("dbUrl") or "").strip()
        room = self._resolve_room()
        if not db or not room:
            raise ValueError("Configura la URL de Firebase y el código de sala en Ajustes.")
        pl = sw.fetch_player_from_firebase(db, room, self.session.get("playerName") or "Entrenador")
        self.remote_player = pl
        return {"player": pl}

    def redeem_selected(self, selected_uids: list[str], save_str: str = "") -> dict[str, Any]:
        if self.emu_proc is not None and self.emu_proc.poll() is None:
            raise RuntimeError("Cierra el emulador antes de canjear objetos en el archivo de guardado.")
        if not save_str:
            g = self._find_game(None)
            save_str = g.get("savePath", "") if g else ""
        if not save_str or not Path(save_str).exists():
            raise ValueError("Vincula un save de Boundless Black 2 (.dsv/.sav) en Biblioteca.")
        db = (self.session.get("dbUrl") or "").strip()
        room = self._resolve_room()
        player_name = self.session.get("playerName") or "Entrenador"
        if not db or not room:
            raise ValueError("Configura Firebase en Ajustes antes de canjear.")
        pl = sw.fetch_player_from_firebase(db, room, player_name)
        if not pl:
            raise RuntimeError("No se encontraron datos de tu jugador en Firebase.")
        eco = sw._merge_economy(pl.get("economy"))
        save_path = Path(save_str)
        uids_set = set(str(u) for u in selected_uids if u)
        redeemed = sw.redeem_pending_bb2_items(save_path, eco, selected_uids=uids_set)
        if not redeemed:
            raise ValueError("Ninguno de los objetos seleccionados tiene ID BB2 pendiente.")
        new_sha = hashlib.sha256(save_path.read_bytes()).hexdigest()
        self.hashes[str(save_path.resolve())] = new_sha
        _write_json(self.hashes_path, self.hashes)
        updated = sw.push_player_economy_to_firebase(db, room, player_name, eco, avatar=self.session.get("avatar") or "darkrai")
        self.remote_player = updated
        self._log_redeem([f"{r['name']} (+{r['qty']} → total {r['totalQty']} en {r['pocket']}) [{save_path.name}]" for r in redeemed])
        self._chime()
        return {"redeemed": redeemed}

    def pick_file(self, kind: str, game_id: str = "") -> dict[str, Any]:
        filters = {
            "rom": ("ROMs Pokémon (*.nds;*.gba;*.3ds;*.cci;*.nsp;*.xci)",),
            "emu": ("Ejecutables (*.exe)",),
            "save": ("Saves (*.dsv;*.sav;*.srm)",),
            "cover": ("Imágenes (*.png;*.jpg;*.jpeg;*.webp)",),
            "wallpaper": ("Imágenes (*.png;*.jpg;*.jpeg;*.webp)",),
            "jar": ("Randomizer JAR (*.jar)",),
            "rnqs": ("Ajustes Randomizer (*.rnqs)",),
            "json": ("Ajustes JSON (*.json)",),
            "save_out": ("ROM salida (*.nds;*.gba;*.3ds)",),
        }
        chosen = ""
        is_save = kind == "save_out"
        if self.wv_window is not None:
            try:
                import webview  # type: ignore
                dlg_type = webview.FileDialog.SAVE if is_save else webview.FileDialog.OPEN
                res = self.wv_window.create_file_dialog(dlg_type, file_types=filters.get(kind, ("Todos (*.*)",)))
                if res:
                    chosen = res if isinstance(res, str) else res[0]
            except Exception:
                chosen = ""
        if not chosen:
            try:
                import tkinter as tk
                from tkinter import filedialog
                r = tk.Tk()
                r.withdraw()
                r.attributes("-topmost", True)
                if is_save:
                    chosen = filedialog.asksaveasfilename(defaultextension=".nds", filetypes=[("ROM", "*.nds *.gba *.3ds"), ("Todos", "*.*")])
                else:
                    chosen = filedialog.askopenfilename(filetypes=[("Archivo", "*.*")])
                r.destroy()
            except Exception:
                chosen = ""
        if not chosen:
            return {"path": ""}

        src = Path(chosen)
        if kind == "wallpaper":
            dst_name = f"fondo_{int(time.time())}{src.suffix.lower()}"
            shutil.copy2(src, self.data_dir / "fondo" / dst_name)
            self.save_session({"wallpaperFile": dst_name})
            return {"path": chosen, "wallpaperUrl": f"/wallpaper/{urllib.parse.quote(dst_name)}"}
        if kind == "cover" and game_id:
            dst_name = f"cover_{game_id}_{int(time.time())}{src.suffix.lower()}"
            shutil.copy2(src, self.data_dir / "covers" / dst_name)
            with self.lock:
                for g in self.library:
                    if g.get("id") == game_id:
                        g["coverFile"] = dst_name
                _write_json(self.library_path, self.library)
            return {"path": chosen, "coverFile": dst_name}
        return {"path": chosen}

    def run_randomizer(self, payload: dict[str, Any]) -> dict[str, Any]:
        java = shutil.which("java")
        if not java:
            raise RuntimeError("No se encontró Java en el PATH. Instala OpenJDK 17+.")
        jar = str(payload.get("jarPath") or self.session.get("randomizerJar") or "").strip()
        rom_in = str(payload.get("romIn") or "").strip()
        rom_out = str(payload.get("romOut") or "").strip()
        if not jar or not Path(jar).exists():
            raise ValueError("Configura PokeRandoZX.jar en la pestaña Miscelánea.")
        if not rom_in or not Path(rom_in).exists():
            raise ValueError("Selecciona una ROM de entrada válida.")
        if not rom_out:
            raise ValueError("Indica una ruta de ROM de salida.")
        cmd = [java, "-Xmx2048m", "-jar", jar, "cli", "-i", rom_in, "-o", rom_out, "-l"]
        rnqs = str(payload.get("rnqsPath") or self.session.get("randomizerRnqs") or "").strip()
        if rnqs and Path(rnqs).exists():
            cmd.extend(["-s", rnqs])
        self.rand_log = f"> {' '.join(cmd)}\n"

        def worker() -> None:
            try:
                proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="ignore")
                assert proc.stdout is not None
                for ln in proc.stdout:
                    self.rand_log += ln
                rc = proc.wait()
                self.rand_log += f"\n[Finalizado con código {rc}]\n"
            except Exception as err:
                self.rand_log += f"[ERROR] {err}\n"

        threading.Thread(target=worker, daemon=True).start()
        return {"message": "Randomizer en ejecución…"}


def make_handler(backend: LauncherBackend):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args: Any) -> None:
            pass

        def _send_json(self, data: Any, status: int = 200) -> None:
            raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)

        def _send_file(self, path: Path, content_type: str | None = None, inject_token: bool = False) -> None:
            if not path.exists() or not path.is_file():
                self.send_response(404)
                self.end_headers()
                return
            data = path.read_bytes()
            if inject_token:
                data = data.decode("utf-8").replace("__PD_TOKEN__", backend.token).encode("utf-8")
            ct = content_type or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
            self.send_response(200)
            self.send_header("Content-Type", ct)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self) -> None:
            parsed = urllib.parse.urlparse(self.path)
            p = parsed.path
            if p in ("/", "/index.html"):
                return self._send_file(UI_DIR / "index.html", "text/html; charset=utf-8", inject_token=True)
            if p == "/styles.css":
                return self._send_file(UI_DIR / "styles.css", "text/css; charset=utf-8")
            if p == "/app.js":
                return self._send_file(UI_DIR / "app.js", "application/javascript; charset=utf-8")
            if p.startswith("/assets/"):
                name = Path(urllib.parse.unquote(p[len("/assets/"):])).name
                return self._send_file(ASSETS_DIR / name)
            if p.startswith("/covers/"):
                name = Path(urllib.parse.unquote(p[len("/covers/"):])).name
                return self._send_file(backend.data_dir / "covers" / name)
            if p.startswith("/wallpaper/"):
                name = Path(urllib.parse.unquote(p[len("/wallpaper/"):])).name
                return self._send_file(backend.data_dir / "fondo" / name)
            if p == "/api/state":
                return self._send_json(backend.get_state())
            if p == "/api/logs":
                wlog = backend.watcher_log_path.read_text(encoding="utf-8", errors="ignore")[-6000:] if backend.watcher_log_path.exists() else ""
                rlog = backend.redeem_log_path.read_text(encoding="utf-8", errors="ignore")[-6000:] if backend.redeem_log_path.exists() else ""
                return self._send_json({"watcherLog": wlog, "redeemLog": rlog})
            self.send_response(404)
            self.end_headers()

        def do_POST(self) -> None:
            if self.headers.get("X-PD-Token") != backend.token:
                return self._send_json({"error": "Token de sesión inválido."}, 403)
            ln = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(ln).decode("utf-8")) if ln > 0 else {}
            p = urllib.parse.urlparse(self.path).path
            try:
                if p == "/api/session":
                    return self._send_json({"session": backend.save_session(body)})
                if p == "/api/library/save":
                    return self._send_json({"game": backend.save_game(body)})
                if p == "/api/library/delete":
                    backend.delete_game(str(body.get("id") or ""))
                    return self._send_json({"ok": True})
                if p == "/api/library/autodetect-save":
                    sp = autodetect_save_near(str(body.get("romPath") or ""), str(body.get("emuPath") or ""))
                    return self._send_json({"savePath": sp})
                if p == "/api/play":
                    return self._send_json(backend.start_play_and_watch(str(body.get("id") or "")))
                if p == "/api/sync/now":
                    g = backend._find_game(body.get("id"))
                    if not g:
                        raise ValueError("Añade una ROM primero en Biblioteca.")
                    return self._send_json(backend.sync_once(g, force=True))
                if p == "/api/sync/stop":
                    backend.stop_watcher()
                    return self._send_json({"ok": True})
                if p == "/api/cloud/refresh":
                    return self._send_json(backend.refresh_cloud())
                if p == "/api/inventory/redeem":
                    return self._send_json(backend.redeem_selected(list(body.get("selectedUids") or []), str(body.get("savePath") or "")))
                if p == "/api/browse":
                    return self._send_json(backend.pick_file(str(body.get("kind") or "rom"), str(body.get("gameId") or "")))
                if p == "/api/wallpaper/clear":
                    backend.save_session({"wallpaperFile": ""})
                    return self._send_json({"ok": True})
                if p == "/api/cover/clear":
                    gid = str(body.get("gameId") or "")
                    with backend.lock:
                        for g in backend.library:
                            if g.get("id") == gid:
                                g["coverFile"] = ""
                        _write_json(backend.library_path, backend.library)
                    return self._send_json({"ok": True})
                if p == "/api/randomizer/draft":
                    if body.get("action") == "discard":
                        backend.rand_draft = None
                        if backend.draft_path.exists():
                            backend.draft_path.unlink(missing_ok=True)
                    else:
                        backend.rand_draft = body.get("draft")
                        _write_json(backend.draft_path, backend.rand_draft)
                    return self._send_json({"ok": True})
                if p == "/api/randomizer/run":
                    return self._send_json(backend.run_randomizer(body))
                if p == "/api/randomizer/publish":
                    db = (backend.session.get("dbUrl") or "").strip()
                    room = backend._resolve_room()
                    res = sw.push_randomizer_config_to_firebase(db, room, backend.session.get("playerName") or "Entrenador", body.get("config") or {})
                    return self._send_json({"ok": True, "published": res})
                if p == "/api/randomizer/export":
                    res = backend.pick_file("json")
                    if res.get("path"):
                        Path(res["path"]).write_text(json.dumps(body.get("config") or {}, ensure_ascii=False, indent=2), encoding="utf-8")
                    return self._send_json(res)
                if p == "/api/randomizer/import":
                    res = backend.pick_file("json")
                    if res.get("path"):
                        cfg = json.loads(Path(res["path"]).read_text(encoding="utf-8"))
                        return self._send_json({"config": cfg})
                    return self._send_json({"config": None})
                if p == "/api/backup-save":
                    return self._send_json(backend.backup_save(body.get("id"), str(body.get("savePath") or "")))
                if p == "/api/open-web":
                    target = str(body.get("target") or "web").strip().lower()
                    url = backend._build_web_url(target)
                    webbrowser.open(url)
                    return self._send_json({"ok": True, "url": url})
                if p == "/api/open-url":
                    url = str(body.get("url") or "")
                    if url.startswith(("https://", "http://")):
                        webbrowser.open(url)
                    return self._send_json({"ok": True})
                if p == "/api/open-data-dir":
                    if os.name == "nt":
                        os.startfile(str(backend.data_dir))
                    return self._send_json({"ok": True})
                if p == "/api/updates/check":
                    return self._send_json({"updateInfo": backend.check_for_updates(silent=False)})
                if p == "/api/updates/install":
                    return self._send_json(backend.download_and_apply_update())
                return self._send_json({"error": "Endpoint no encontrado."}, 404)
            except Exception as err:
                return self._send_json({"error": str(err)}, 400)

    return Handler


def start_server(backend: LauncherBackend, port: int = 0) -> tuple[ThreadingHTTPServer, int]:
    server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(backend))
    actual_port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, actual_port


def run_self_test() -> int:
    backend = LauncherBackend(check_updates_on_start=False)
    srv, port = start_server(backend, port=0)
    try:
        for route in ("/", "/styles.css", "/app.js", "/api/state"):
            with urllib.request.urlopen(f"http://127.0.0.1:{port}{route}", timeout=5) as r:
                assert r.status == 200, f"GET {route} -> {r.status}"
                if route == "/api/state":
                    st = json.loads(r.read().decode("utf-8"))
                    assert st.get("appVersion") == APP_VERSION
                    assert isinstance(st.get("updateInfo"), dict)
                    assert st.get("latestDownloadUrl") == LATEST_DOWNLOAD_URL
                    assert st.get("resolvedWebUrl") == DEFAULT_WEB_URL
                    assert st.get("defaultWebUrl") == DEFAULT_WEB_URL
        assert _parse_semver("v2.3.0") > _parse_semver(APP_VERSION)
        assert _normalize_web_url("") == DEFAULT_WEB_URL
        assert _normalize_web_url("https://aleqpneo07.github.io/pokedata-dex/") == DEFAULT_WEB_URL
        assert _normalize_web_url("https://aleqpneo07.github.io/pokedata-locke") == DEFAULT_WEB_URL
        assert _normalize_web_url("https://pokelocke.com/login") == DEFAULT_WEB_URL
        assert _normalize_web_url("http://127.0.0.1:8799/") == "http://127.0.0.1:8799/"
        assert backend._build_web_url("web") == DEFAULT_WEB_URL
        assert backend._build_web_url("changelog") == f"{DEFAULT_WEB_URL}?tab=changelog"
        with tempfile.NamedTemporaryFile(suffix=".dsv", delete=False) as tf:
            tf.write(b"SAVETEST")
            tf_path = Path(tf.name)
        bak_path: Path | None = None
        try:
            bak_res = backend.backup_save(save_str=str(tf_path))
            bak_path = Path(bak_res["path"])
            assert bak_res["ok"] and bak_path.exists() and bak_path.read_bytes() == b"SAVETEST"
        finally:
            tf_path.unlink(missing_ok=True)
            if bak_path:
                bak_path.unlink(missing_ok=True)
        sp = load_species_by_id()
        missions = evaluate_auto_missions_py({"team": [{"speciesId": "meowscarada", "level": 40, "nickname": "Flor", "isShiny": True}], "economy": sw.create_default_economy_state()}, sp)
        assert len(missions) == len(AUTO_MISSIONS_DEF)
        assert (UI_DIR / "index.html").exists()
        assert (ASSETS_DIR / "logo.ico").exists()
        if sys.stdout is not None:
            sys.stdout.write("LAUNCHER_SELF_TEST_OK\n")
            sys.stdout.flush()
        return 0
    finally:
        backend.stop_watcher()
        srv.shutdown()
        srv.server_close()


def main() -> int:
    if "--self-test" in sys.argv:
        return run_self_test()

    backend = LauncherBackend()
    if "--web-preview" in sys.argv:
        idx = sys.argv.index("--web-preview")
        port = int(sys.argv[idx + 1]) if idx + 1 < len(sys.argv) else 8778
        srv, actual = start_server(backend, port=port)
        if sys.stdout is not None:
            sys.stdout.write(f"Launcher preview listening on http://127.0.0.1:{actual}/\n")
            sys.stdout.flush()
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass
        finally:
            backend.stop_watcher()
            srv.shutdown()
            srv.server_close()
        return 0

    srv, port = start_server(backend, port=0)
    url = f"http://127.0.0.1:{port}/"
    try:
        import webview  # type: ignore
        win = webview.create_window(
            APP_TITLE, url,
            width=1240, height=780, min_size=(980, 640),
            background_color="#0a0d12",
        )
        backend.wv_window = win
        webview.start(gui="edgechromium")
    except Exception:
        # Fallback elegante si WebView2 no estuviera disponible
        edge = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
        if not edge.exists():
            edge = Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe")
        if edge.exists():
            proc = subprocess.Popen([str(edge), f"--app={url}", "--window-size=1240,780"])
            proc.wait()
        else:
            webbrowser.open(url)
            try:
                while True:
                    time.sleep(1)
            except KeyboardInterrupt:
                pass
    finally:
        backend.stop_watcher()
        srv.shutdown()
        srv.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
