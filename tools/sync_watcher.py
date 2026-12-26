#!/usr/bin/env python3
"""
Puente local opcional para PokéData Locke (Método B — Bloque 3).

Vigila un archivo de guardado de emulador (.sav / .dsv / .srm) en segundo plano,
detecta cambios estables por tamaño + hash SHA-256, lo parsea en local y sube
tu estado actualizado (equipo, PC, cementerio, medallas y evento de sync)
directamente a tu sala de Firebase Realtime Database mediante API REST.

Compatible con:
- Pokémon Boundless Black 2 (NDS 1 MB · cabecera B2DEXEXT · 40 cajas · sello SHA-256)
- Gen 5 NDS (Blanco / Negro / Blanco 2 / Negro 2 · 512 KB)
- Gen 4 NDS (Diamante / Perla / Platino / HGSS · 512 KB)
- Gen 3 GBA (Rubí / Zafiro / Esmeralda / Rojo Fuego / Verde Hoja · 128 KB / 64 KB)

No requiere dependencias obligatorias (solo librería estándar de Python 3.9+).
Si tienes `watchdog` instalado (`pip install -r tools/requirements.txt`), lo usa
automáticamente; en caso contrario hace polling ligero con debounce.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import struct
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = Path(getattr(sys, "_MEIPASS", SCRIPT_DIR.parent))

# ---------- Constantes comunes ----------

COPY_BASES_BB2 = (0x00000, 0xC5000)
COPY_SPAN_BB2 = 0x36300
TABLE_OFF_BB2 = 0x36200
TABLE_ENTRIES_BB2 = 90
TABLE_COUNTER_OFF_BB2 = TABLE_OFF_BB2 + TABLE_ENTRIES_BB2 * 2
TABLE_CRC_OFF_BB2 = TABLE_OFF_BB2 + TABLE_ENTRIES_BB2 * 2 + 0x0E
BAG_OFF_BB2 = 0x18400
BAG_IDX_BB2 = 25
PARTY_OFF_BB2 = 0x18E00
TRAINER_OFF_BB2 = 0x19400
MONEY_OFF_BB2 = 0x21100
BADGE_OFF_BB2 = 0x21104
BP_OFF_BB2 = 0x21B00
DEXEXT_SLOTS_BB2 = (0x80000, 0xA0000)
DIGEST_SALT_BB2 = b"B2DEX-native-v2\x00"

BB2_POCKETS: list[dict[str, Any]] = [
    {"id": 0, "key": "items",    "nameEs": "Objetos",       "offset": 0x000, "slots": 310, "maxQty": 999},
    {"id": 1, "key": "key",      "nameEs": "Objetos Clave", "offset": 0x4D8, "slots": 83,  "maxQty": 1},
    {"id": 2, "key": "tms",      "nameEs": "MTs y MOs",     "offset": 0x624, "slots": 109, "maxQty": 1},
    {"id": 3, "key": "medicine", "nameEs": "Medicinas",     "offset": 0x7D8, "slots": 48,  "maxQty": 999},
    {"id": 4, "key": "berries",  "nameEs": "Bayas",         "offset": 0x898, "slots": 64,  "maxQty": 999},
]


def bb2_guess_pocket(item_id: int) -> int:
    i = int(item_id or 0)
    if (17 <= i <= 54) or i in (134, 591, 811, 812, 823) or (749 <= i <= 771):
        return 3  # Medicinas (incluye 21 Mentas 749–769, Cápsula Habilidad 770, Parche Habilidad 771)
    if 149 <= i <= 212:
        return 4  # Bayas
    if (328 <= i <= 425) or (618 <= i <= 620):
        return 2  # MTs y MOs
    if (428 <= i <= 491) or (501 <= i <= 533) or (621 <= i <= 638):
        return 1  # Objetos Clave
    return 0  # Objetos


_BB2_CANONICAL_ITEM_ID_BY_KEY: dict[str, int] = {
    # 21 Mentas (bolsillo Medicinas = 3)
    "lonelymint": 749, "adamantmint": 750, "naughtymint": 751, "bravemint": 752,
    "boldmint": 753, "impishmint": 754, "laxmint": 755, "relaxedmint": 756,
    "modestmint": 757, "mildmint": 758, "rashmint": 759, "quietmint": 760,
    "calmmint": 761, "gentlemint": 762, "carefulmint": 763, "sassymint": 764,
    "timidmint": 765, "hastymint": 766, "jollymint": 767, "naivemint": 768,
    "seriousmint": 769,
    # Cápsula y Parche Habilidad (bolsillo Medicinas = 3)
    "abilitycapsule": 770, "abilitycapsule_nerfed": 770,
    "abilitypatch": 771, "abilitypatch_nerfed": 771,
    # Objetos competitivos corregidos (bolsillo Objetos = 0)
    "boosterenergy": 742, "assaultvest": 813, "heavydutyboots": 814,
    "weaknesspolicy": 815, "safetygoggles": 816,
    # 26 Megapiedras (bolsillo Objetos = 0)
    "gengarite": 639, "gardevoirite": 640, "ampharosite": 641, "venusaurite": 642,
    "charizarditex": 643, "blastoisinite": 644, "blazikenite": 647, "medichamite": 648,
    "houndoominite": 649, "aggronite": 650, "banettite": 651, "tyranitarite": 652,
    "scizorite": 653, "pinsirite": 654, "aerodactylite": 655, "lucarionite": 656,
    "abomasite": 657, "kangaskhanite": 658, "gyaradosite": 659, "absolite": 660,
    "charizarditey": 661, "alakazite": 662, "heracronite": 663, "mawilite": 664,
    "manectite": 665, "garchompite": 666,
}

BB2_BLOCKS: list[tuple[int, int]] = [(0x0, 0x3E0)]
for _i in range(24):
    BB2_BLOCKS.append((0x400 + _i * 0x1000, 0xFF0))
BB2_BLOCKS.extend([
    (0x18400, 0x9EC), (0x18E00, 0x534), (0x19400, 0xB0), (0x19500, 0xA8), (0x19600, 0x1338),
    (0x1AA00, 0x7C4), (0x1B200, 0xD54), (0x1C000, 0x94), (0x1C100, 0x658), (0x1C800, 0xA94),
    (0x1D300, 0x1AC), (0x1D500, 0x3EC), (0x1D900, 0x5C), (0x1DA00, 0x1E0), (0x1DC00, 0xA8),
    (0x1DD00, 0x460), (0x1E200, 0x1400), (0x1F700, 0x2A4), (0x1FA00, 0xE0), (0x1FB00, 0x34C),
    (0x1FF00, 0x4E0), (0x20400, 0xF8), (0x20500, 0x2FC), (0x20800, 0x94), (0x20900, 0x35C),
    (0x20D00, 0x1D4), (0x20F00, 0x1E0), (0x21100, 0xF0), (0x21200, 0x1B4), (0x21400, 0x4DC),
    (0x21900, 0x34), (0x21A00, 0x3C), (0x21B00, 0x1AC), (0x21D00, 0xB90), (0x22900, 0xAC),
    (0x22A00, 0x850), (0x23300, 0x284), (0x23600, 0x10), (0x23700, 0xA8), (0x23800, 0x16C),
    (0x23A00, 0x80), (0x23B00, 0xFC), (0x23C00, 0x16A8), (0x25300, 0x498), (0x25800, 0x60),
    (0x25900, 0xFC), (0x25A00, 0x3E4), (0x25E00, 0xF0),
])
for _i in range(16):
    BB2_BLOCKS.append((0x25F00 + _i * 0x1000, 0xFF0))
BB2_BLOCKS.append((0x35F00, 0x290))

PKM_ORDERS = (
    "ABCD", "ABDC", "ACBD", "ACDB", "ADBC", "ADCB", "BACD", "BADC",
    "BCAD", "BCDA", "BDAC", "BDCA", "CABD", "CADB", "CBAD", "CBDA",
    "CDAB", "CDBA", "DABC", "DACB", "DBAC", "DBCA", "DCAB", "DCBA",
)

G3_BLOCK_POS = (
    0, 1, 2, 3, 0, 1, 3, 2, 0, 2, 1, 3, 0, 3, 1, 2,
    0, 2, 3, 1, 0, 3, 2, 1, 1, 0, 2, 3, 1, 0, 3, 2,
    2, 0, 1, 3, 3, 0, 1, 2, 2, 0, 3, 1, 3, 0, 2, 1,
    1, 2, 0, 3, 1, 3, 0, 2, 2, 1, 0, 3, 3, 1, 0, 2,
    2, 3, 0, 1, 3, 2, 0, 1, 1, 2, 3, 0, 1, 3, 2, 0,
    2, 1, 3, 0, 3, 1, 2, 0, 2, 3, 1, 0, 3, 2, 1, 0,
)

TABLE3_INTERNAL_TO_NATIONAL = (
    -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25,
    -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -11, -11,
    -11, -28, -28, -21, -21, 19, -31, -31, -28, -28, 7, 7, -15,
    -15, 35, 25, 25, -21, 3, -20, 16, 16, 45, 15, 15, 21,
    21, -12, -12, -4, -4, -4, -39, -39, -28, -28, -17, -17, 22,
    22, 22, -13, -13, 15, 15, -11, -11, -52, -26, -26, -42, -42,
    -52, -49, -49, -25, -25, 0, -6, -6, -48, -77, -77, -77, -51,
    -51, -12, -77, -77, -77, -7, -7, -7, -17, -24, -24, -43, -45,
    -12, -78, -78, -78, -34, -73, -73, -43, -43, -43, -43, -112, -112,
    -112, -24, -24, -24, -24, -24, -24, -24, -24, -24, -22, -22, -22,
    -27, -27, -24, -24, -53,
)

# ---------- Carga de metadatos del repo ----------

def load_cloud_config_defaults() -> tuple[str, str]:
    """Lee placeholders/valores configurados en config/cloud-config.js si existen."""
    cfg_path = REPO_ROOT / "config" / "cloud-config.js"
    if not cfg_path.exists():
        return "", ""
    txt = cfg_path.read_text(encoding="utf-8", errors="ignore")
    db_m = re.search(r'firebaseDatabaseUrl\s*:\s*["\']([^"\']*)["\']', txt)
    rm_m = re.search(r'defaultRoomCode\s*:\s*["\']([^"\']*)["\']', txt)
    return (db_m.group(1).strip() if db_m else ""), (rm_m.group(1).strip() if rm_m else "")


def load_bb2_national_table() -> list[int]:
    """Carga la tabla exacta BB2_NATIONAL desde js/bb2Editor.js si está disponible."""
    bb2_js = REPO_ROOT / "js" / "bb2Editor.js"
    if bb2_js.exists():
        txt = bb2_js.read_text(encoding="utf-8", errors="ignore")
        m = re.search(
            r"export const BB2_NATIONAL = \[\s*\.\.\.Array\.from\(\{ length: 649 \}, \(_, i\) => i \+ 1\),(.*?)\];",
            txt,
            re.S,
        )
        if m:
            tail = [int(x) for x in re.findall(r"\d+", m.group(1))]
            return list(range(1, 650)) + tail
    return list(range(1, 1026))


def load_repo_datasets() -> tuple[dict[int, dict[str, Any]], dict[int, str], dict[int, str]]:
    """Carga mapeos rápidos por número desde data/pokemon.json, moves.json e items.json."""
    species_by_num: dict[int, dict[str, Any]] = {}
    moves_by_num: dict[int, str] = {}
    items_by_g45: dict[int, str] = {}

    poke_path = REPO_ROOT / "data" / "pokemon.json"
    if poke_path.exists():
        try:
            for sp in json.loads(poke_path.read_text(encoding="utf-8")):
                num = int(sp.get("num") or 0)
                if num > 0 and (num not in species_by_num or not sp.get("forme")):
                    species_by_num[num] = sp
        except Exception:
            pass

    moves_path = REPO_ROOT / "data" / "moves.json"
    if moves_path.exists():
        try:
            for mv in json.loads(moves_path.read_text(encoding="utf-8")):
                num = int(mv.get("num") or 0)
                if num > 0 and mv.get("id"):
                    moves_by_num[num] = str(mv["id"])
        except Exception:
            pass

    items_path = REPO_ROOT / "data" / "items.json"
    if items_path.exists():
        try:
            for it in json.loads(items_path.read_text(encoding="utf-8")):
                num = int(it.get("g45") or it.get("g45Num") or it.get("num") or 0)
                if num > 0 and it.get("id"):
                    items_by_g45[num] = str(it["id"])
        except Exception:
            pass

    return species_by_num, moves_by_num, items_by_g45


# ---------- Utilidades binarias ----------

def crc16_ccitt(data: bytes, start: int = 0, length: int | None = None) -> int:
    end = len(data) if length is None else start + length
    crc = 0xFFFF
    for i in range(start, end):
        crc ^= data[i] << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if (crc & 0x8000) else (crc << 1) & 0xFFFF
    return crc


def normalize_save_bytes(raw: bytes) -> bytes:
    """Recorta el tráiler DeSmuME de archivos .dsv si corresponde."""
    for size in (0x100000, 0x80000, 0x20000, 0x10000):
        if len(raw) == size:
            return raw
        if size < len(raw) <= size + 0x1000:
            # Tráiler típico de DeSmuME (footer "DeSmuME Save File")
            if b"DeSmuME" in raw[size:] or len(raw) - size == 122:
                return raw[:size]
    if len(raw) > 0x100000:
        return raw[:0x100000]
    if len(raw) > 0x80000 and b"DeSmuME" in raw[0x80000:]:
        return raw[:0x80000]
    return raw


def make_player_slug(name: str) -> str:
    n = unicodedata.normalize("NFD", name or "")
    n = "".join(ch for ch in n if unicodedata.category(ch) != "Mn").lower()
    n = re.sub(r"[^a-z0-9]", "", n)[:20]
    return n or "jugador"


def normalize_room_code(code: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (code or "").strip().upper())[:24]


def decode_gen3_str(buf: bytes, offset: int, max_len: int) -> str:
    chars = {0x00: " ", 0xAB: "!", 0xAC: "?", 0xAD: ".", 0xAE: "-", 0xB8: ",", 0xBA: "/", 0xF0: ":"}
    out = []
    for i in range(max_len):
        c = buf[offset + i]
        if c == 0xFF:
            break
        if 0xA1 <= c <= 0xAA:
            out.append(str(c - 0xA1))
        elif 0xBB <= c <= 0xD4:
            out.append(chr(65 + c - 0xBB))
        elif 0xD5 <= c <= 0xEE:
            out.append(chr(97 + c - 0xD5))
        elif c in chars:
            out.append(chars[c])
    return "".join(out).strip()


def decode_gen4_str(buf: bytes, offset: int, max_chars: int) -> str:
    out = []
    for i in range(max_chars):
        c = struct.unpack_from("<H", buf, offset + i * 2)[0]
        if c in (0, 0xFFFF):
            break
        if 0x0121 <= c <= 0x012A:
            out.append(str(c - 0x0121))
        elif 0x012B <= c <= 0x0144:
            out.append(chr(65 + c - 0x012B))
        elif 0x0145 <= c <= 0x015E:
            out.append(chr(97 + c - 0x0145))
        elif c == 0x01DE:
            out.append(" ")
        elif c == 0x01AB:
            out.append("!")
        elif c == 0x01AC:
            out.append("?")
        elif c == 0x01AD:
            out.append(".")
        elif c == 0x01AE:
            out.append("-")
    return "".join(out).strip()


def decode_gen5_str(buf: bytes, offset: int, max_chars: int) -> str:
    out = []
    for i in range(max_chars):
        c = struct.unpack_from("<H", buf, offset + i * 2)[0]
        if c in (0, 0xFFFF):
            break
        if 0x20 <= c < 0xFFFE:
            out.append(chr(c))
    return "".join(out).strip()


def _crypt_gen45(buf: bytearray, seed: int, start: int, end: int) -> None:
    s = seed & 0xFFFFFFFF
    for i in range(start, end, 2):
        s = (s * 0x41C64E6D + 0x6073) & 0xFFFFFFFF
        v = struct.unpack_from("<H", buf, i)[0] ^ (s >> 16)
        struct.pack_into("<H", buf, i, v)


def decrypt_gen45_pkm(raw: bytes, offset: int, is_party: bool) -> bytes | None:
    size = 220 if is_party else 136
    if offset + size > len(raw):
        return None
    chunk = bytearray(raw[offset:offset + size])
    pid = struct.unpack_from("<I", chunk, 0)[0]
    chk = struct.unpack_from("<H", chunk, 6)[0]
    if pid == 0 and chk == 0:
        return None

    _crypt_gen45(chunk, chk, 8, 136)
    if is_party:
        _crypt_gen45(chunk, pid, 136, size)

    # Unshuffle ABCD
    sv = ((pid >> 13) & 31) % 24
    order = PKM_ORDERS[sv]
    out = bytearray(chunk)
    for i, letter in enumerate("ABCD"):
        pos = order.index(letter)
        src = 8 + pos * 32
        dst = 8 + i * 32
        out[dst:dst + 32] = chunk[src:src + 32]

    # Validar checksum rápido
    calc = sum(struct.unpack_from("<H", out, i)[0] for i in range(8, 136, 2)) & 0xFFFF
    if calc != chk:
        return None
    return bytes(out)


def level_from_exp_medium_fast(exp: int) -> int:
    if exp <= 0:
        return 5
    lv = 1
    while lv < 100 and (lv + 1) ** 3 <= exp:
        lv += 1
    return max(1, min(100, lv))


def build_mon_obj(
    dex_num: int,
    pid: int,
    level: int,
    nickname: str,
    nature: int,
    moves: list[str],
    item_id: str,
    species_by_num: dict[int, dict[str, Any]],
    ivs: dict[str, int] | None = None,
    evs: dict[str, int] | None = None,
    hp_cur: int | None = None,
    hp_max: int | None = None,
    real_stats: dict[str, int] | None = None,
    box_number: int | None = None,
    is_shiny: bool = False,
) -> dict[str, Any] | None:
    if dex_num <= 0:
        return None
    sp = species_by_num.get(dex_num)
    if not sp:
        return None
    sp_name = str(sp.get("name") or sp.get("id") or f"#{dex_num}")
    clean_nick = nickname.strip()
    if clean_nick.upper() == sp_name.upper():
        clean_nick = ""
    lvl = max(1, min(100, int(level or 5)))
    abilities = sp.get("abilities") or []
    ab_name = str(abilities[0].get("name") or "") if abilities else ""
    obj: dict[str, Any] = {
        "uid": f"ws_{dex_num}_{pid & 0xFFFF:04x}",
        "pid": str(pid),
        "speciesId": str(sp["id"]),
        "nickname": clean_nick,
        "level": lvl,
        "route": "",
        "hpCur": hp_cur if hp_cur is not None else 10,
        "hpMax": hp_max if hp_max is not None else 10,
        "nature": int(nature) % 25,
        "ability": ab_name,
        "item": item_id or "none",
        "moves": moves[:4],
        "ivs": ivs,
        "evs": evs,
        "realStats": real_stats,
        "customTypes": None,
        "customAbility": "",
        "metLocation": "",
        "isShiny": bool(is_shiny),
        "deathCause": "",
        "deathDate": "",
        "deathRoute": "",
    }
    if box_number is not None:
        obj["boxNumber"] = box_number
    return obj


def parse_gen45_mon(
    buf: bytes,
    offset: int,
    is_party: bool,
    gen: int,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
    items_by_g45: dict[int, str],
    bb2_national: list[int] | None = None,
) -> dict[str, Any] | None:
    dec = decrypt_gen45_pkm(buf, offset, is_party)
    if not dec:
        return None
    pid = struct.unpack_from("<I", dec, 0x00)[0]
    raw_species = struct.unpack_from("<H", dec, 0x08)[0]
    if raw_species == 0:
        return None

    if bb2_national is not None:
        try:
            dex_num = bb2_national.index(raw_species) + 1
        except ValueError:
            dex_num = raw_species
    else:
        dex_num = raw_species

    iv32 = struct.unpack_from("<I", dec, 0x38)[0]
    is_nick = bool((iv32 >> 31) & 1)
    raw_nick = decode_gen5_str(dec, 0x48, 11) if gen == 5 else decode_gen4_str(dec, 0x48, 11)
    held_num = struct.unpack_from("<H", dec, 0x0A)[0]
    item_id = items_by_g45.get(held_num, "none") if held_num else "none"

    move_nums = [struct.unpack_from("<H", dec, 0x28 + i * 2)[0] for i in range(4)]
    moves = [moves_by_num[n] for n in move_nums if n > 0 and n in moves_by_num]

    evs = {
        "hp": dec[0x18], "atk": dec[0x19], "def": dec[0x1A],
        "spe": dec[0x1B], "spa": dec[0x1C], "spd": dec[0x1D],
    }
    ivs = {
        "hp": iv32 & 31, "atk": (iv32 >> 5) & 31, "def": (iv32 >> 10) & 31,
        "spe": (iv32 >> 15) & 31, "spa": (iv32 >> 20) & 31, "spd": (iv32 >> 25) & 31,
    }
    nature = (dec[0x41] % 25) if gen == 5 else (pid % 25)

    tid = struct.unpack_from("<H", dec, 0x0C)[0]
    sid = struct.unpack_from("<H", dec, 0x0E)[0]
    is_shiny = (tid ^ sid ^ (pid & 0xFFFF) ^ ((pid >> 16) & 0xFFFF)) < 8

    exp_val = struct.unpack_from("<I", dec, 0x10)[0]
    level = level_from_exp_medium_fast(exp_val)
    hp_cur = None
    hp_max = None
    real_stats = None
    if is_party and len(dec) >= 0x9C:
        level = dec[0x8C] or level
        hp_cur = struct.unpack_from("<H", dec, 0x8E)[0]
        hp_max = struct.unpack_from("<H", dec, 0x90)[0]
        real_stats = {
            "hp": hp_max,
            "atk": struct.unpack_from("<H", dec, 0x92)[0],
            "def": struct.unpack_from("<H", dec, 0x94)[0],
            "spe": struct.unpack_from("<H", dec, 0x96)[0],
            "spa": struct.unpack_from("<H", dec, 0x98)[0],
            "spd": struct.unpack_from("<H", dec, 0x9A)[0],
        }

    return build_mon_obj(
        dex_num=dex_num,
        pid=pid,
        level=level,
        nickname=raw_nick if is_nick else "",
        nature=nature,
        moves=moves,
        item_id=item_id,
        species_by_num=species_by_num,
        ivs=ivs,
        evs=evs,
        hp_cur=hp_cur,
        hp_max=hp_max,
        real_stats=real_stats,
        is_shiny=is_shiny,
    )


# ---------- Parsers por generación ----------

def is_bb2_buffer(data: bytes) -> bool:
    if len(data) < 0x100000:
        return False
    has_magic = data[0x80000:0x80008] == b"B2DEXEXT" or data[0xA0000:0xA0008] == b"B2DEXEXT"
    if not has_magic:
        return False
    for b in COPY_BASES_BB2:
        calc = crc16_ccitt(data, b + TABLE_OFF_BB2, TABLE_ENTRIES_BB2 * 2)
        stored = struct.unpack_from("<H", data, b + TABLE_CRC_OFF_BB2)[0]
        if calc == stored:
            return True
    return False


def parse_bb2_save(
    data: bytes,
    gy_box: int,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
    items_by_g45: dict[int, str],
    bb2_national: list[int],
) -> dict[str, Any]:
    valid_bases = []
    for b in COPY_BASES_BB2:
        calc = crc16_ccitt(data, b + TABLE_OFF_BB2, TABLE_ENTRIES_BB2 * 2)
        stored = struct.unpack_from("<H", data, b + TABLE_CRC_OFF_BB2)[0]
        if calc == stored:
            cnt = struct.unpack_from("<I", data, b + TABLE_COUNTER_OFF_BB2)[0]
            valid_bases.append((cnt, b))
    if not valid_bases:
        raise ValueError("No se encontró tabla CRC válida en 0x36200 (layout BB2).")
    counter, base = max(valid_bases, key=lambda x: x[0])

    # Verificar sello SHA-256 anti-tamper B2DEXEXT
    h = hashlib.sha256(DIGEST_SALT_BB2)
    for i, (off, ln) in enumerate(BB2_BLOCKS):
        h.update(struct.pack("<II", i, ln))
        h.update(data[base + off:base + off + ln])
    h.update(data[base + TABLE_OFF_BB2:base + TABLE_OFF_BB2 + 0xC4])
    digest = h.digest()
    seal_ok = False
    for slot in DEXEXT_SLOTS_BB2:
        if data[slot:slot + 8] == b"B2DEXEXT" and struct.unpack_from("<I", data, slot + 0x14)[0] == counter:
            plen = struct.unpack_from("<I", data, slot + 0x0C)[0]
            bind_ok = data[slot + 0x34:slot + 0x54] == digest
            hdr = bytearray(data[slot:slot + 0x80])
            hdr[0x54:0x74] = b"\x00" * 0x20
            self_digest = hashlib.sha256(bytes(hdr) + data[slot + 0x80:slot + 0x80 + plen]).digest()
            self_ok = data[slot + 0x54:slot + 0x74] == self_digest
            seal_ok = bind_ok and self_ok
            break

    trainer_name = decode_gen5_str(data, base + TRAINER_OFF_BB2 + 4, 8) or "Entrenador"
    badge_mask = data[base + BADGE_OFF_BB2]
    badges = [bool(badge_mask & (1 << i)) for i in range(8)]
    money = struct.unpack_from("<I", data, base + MONEY_OFF_BB2)[0]
    bp = struct.unpack_from("<H", data, base + BP_OFF_BB2)[0]

    party_count = min(6, data[base + PARTY_OFF_BB2 + 4])
    party = []
    for i in range(party_count):
        mon = parse_gen45_mon(
            data, base + PARTY_OFF_BB2 + 8 + i * 220, True, 5,
            species_by_num, moves_by_num, items_by_g45, bb2_national,
        )
        if mon:
            party.append(mon)

    pc = []
    graveyard = []
    for box in range(40):
        box_off = (0x400 + box * 0x1000) if box < 24 else (0x25F00 + (box - 24) * 0x1000)
        for slot in range(30):
            mon = parse_gen45_mon(
                data, base + box_off + slot * 136, False, 5,
                species_by_num, moves_by_num, items_by_g45, bb2_national,
            )
            if mon:
                mon["boxNumber"] = box + 1
                if gy_box == box + 1:
                    graveyard.append(mon)
                else:
                    pc.append(mon)

    return {
        "gen": 5,
        "gameName": "Pokémon Boundless Black 2 (NDS · 40 Cajas)",
        "trainerName": trainer_name,
        "badges": badges,
        "badgeCount": sum(badges),
        "money": money,
        "bp": bp,
        "sealOk": seal_ok,
        "party": party,
        "pc": pc,
        "graveyard": graveyard,
    }


def parse_gen5_save(
    data: bytes,
    gy_box: int,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
    items_by_g45: dict[int, str],
) -> dict[str, Any] | None:
    if len(data) < 0x80000:
        return None
    variants = (
        ("B2W2", "Blanco 2 / Negro 2 (NDS)", 0x26000, 0x25F00, 0x94, 0x25FA2, 0xB0, 0x194B2, 0x21100, 0xF0, 0x211F2),
        ("BW", "Blanco / Negro (NDS)", 0x24000, 0x23F00, 0x8C, 0x23F9A, 0x68, 0x1946A, 0x21200, 0xEC, 0x212EE),
    )
    picked = None
    best = 0
    for v in variants:
        for base in (0x00000, v[2]):
            score = 0
            if crc16_ccitt(data, base + 0x18E00, 0x0534) == struct.unpack_from("<H", data, base + 0x19336)[0]:
                score += 1
            if crc16_ccitt(data, base + v[3], v[4]) == struct.unpack_from("<H", data, base + v[5])[0]:
                score += 2
            if crc16_ccitt(data, base + 0x19400, v[6]) == struct.unpack_from("<H", data, base + v[7])[0]:
                score += 2
            if crc16_ccitt(data, base + v[8], v[9]) == struct.unpack_from("<H", data, base + v[10])[0]:
                score += 2
            if score > best:
                best = score
                picked = (v, base)
    if not picked or best < 1:
        return None
    v, base = picked
    slot = data[base:base + v[2]]
    trainer_name = decode_gen5_str(slot, 0x19404, 8) or "Entrenador"
    badge_mask = slot[v[8] + 0x04]
    badges = [bool(badge_mask & (1 << i)) for i in range(8)]
    party_count = min(6, slot[0x18E04])
    party = [
        m for i in range(party_count)
        if (m := parse_gen45_mon(slot, 0x18E08 + i * 220, True, 5, species_by_num, moves_by_num, items_by_g45))
    ]
    pc, graveyard = [], []
    for box in range(24):
        for slot_i in range(30):
            mon = parse_gen45_mon(
                slot, 0x00400 + box * 0x1000 + slot_i * 136, False, 5,
                species_by_num, moves_by_num, items_by_g45,
            )
            if mon:
                mon["boxNumber"] = box + 1
                (graveyard if gy_box == box + 1 else pc).append(mon)
    return {
        "gen": 5, "gameName": v[1], "trainerName": trainer_name,
        "badges": badges, "badgeCount": sum(badges),
        "party": party, "pc": pc, "graveyard": graveyard,
    }


def parse_gen4_save(
    data: bytes,
    gy_box: int,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
    items_by_g45: dict[int, str],
) -> dict[str, Any] | None:
    if len(data) < 0x80000:
        return None
    variants = (
        ("DP", "Diamante / Perla (NDS)", 0xC100, 0x14, 0xC100, 0x121E0, 0x64, 0x98, 4, 30 * 136),
        ("Pt", "Pokémon Platino (NDS)", 0xCF2C, 0x14, 0xCF2C, 0x121E4, 0x68, 0xA0, 4, 30 * 136),
        ("HGSS", "HeartGold / SoulSilver (NDS)", 0xF628, 0x10, 0xF700, 0x12310, 0x64, 0x98, 0, 0x1000),
    )
    matched = None
    for v in variants:
        for slot_base in (0x00000, 0x40000):
            data_len = v[2] - v[3]
            stored = struct.unpack_from("<H", data, slot_base + v[2] - 2)[0]
            if stored == crc16_ccitt(data, slot_base, data_len):
                save_cnt = struct.unpack_from("<I", data, slot_base + v[2] - v[3] + 4)[0]
                if not matched or save_cnt > matched[0]:
                    matched = (save_cnt, v, slot_base)
    if not matched:
        return None
    _, v, slot_base = matched
    gen_buf = data[slot_base:slot_base + v[2]]
    stor_buf = data[slot_base + v[4]:slot_base + v[4] + v[5]]
    trainer_name = decode_gen4_str(gen_buf, v[6], 8) or "Entrenador"
    badge_mask = gen_buf[v[6] + 0x1A]
    badges = [bool(badge_mask & (1 << i)) for i in range(8)]
    party_count = min(6, gen_buf[v[7] - 4])
    party = [
        m for i in range(party_count)
        if (m := parse_gen45_mon(gen_buf, v[7] + i * 236, True, 4, species_by_num, moves_by_num, items_by_g45))
    ]
    pc, graveyard = [], []
    for box in range(18):
        for slot_i in range(30):
            ofs = v[8] + box * v[9] + slot_i * 136
            mon = parse_gen45_mon(stor_buf, ofs, False, 4, species_by_num, moves_by_num, items_by_g45)
            if mon:
                mon["boxNumber"] = box + 1
                (graveyard if gy_box == box + 1 else pc).append(mon)
    return {
        "gen": 4, "gameName": v[1], "trainerName": trainer_name,
        "badges": badges, "badgeCount": sum(badges),
        "party": party, "pc": pc, "graveyard": graveyard,
    }


def _gen3_chk(buf: bytes, ofs: int, length: int) -> int:
    s = 0
    for i in range(0, length, 4):
        s = (s + struct.unpack_from("<I", buf, ofs + i)[0]) & 0xFFFFFFFF
    return ((s >> 16) + (s & 0xFFFF)) & 0xFFFF


def parse_gen3_mon(
    buf: bytes,
    offset: int,
    is_party: bool,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
) -> dict[str, Any] | None:
    size = 100 if is_party else 80
    if offset + size > len(buf):
        return None
    pid = struct.unpack_from("<I", buf, offset)[0]
    otid = struct.unpack_from("<I", buf, offset + 4)[0]
    if pid == 0 and otid == 0:
        return None
    key = pid ^ otid
    chk = struct.unpack_from("<H", buf, offset + 28)[0]
    sub = bytearray(48)
    for i in range(0, 48, 4):
        struct.pack_into("<I", sub, i, struct.unpack_from("<I", buf, offset + 32 + i)[0] ^ key)
    if (sum(struct.unpack_from("<H", sub, i)[0] for i in range(0, 48, 2)) & 0xFFFF) != chk:
        return None
    base_idx = (pid % 24) * 4
    g_off = G3_BLOCK_POS[base_idx + 0] * 12
    a_off = G3_BLOCK_POS[base_idx + 1] * 12
    m_off = G3_BLOCK_POS[base_idx + 3] * 12
    raw_sp = struct.unpack_from("<H", sub, g_off)[0]
    if raw_sp <= 251:
        dex_num = raw_sp
    elif 277 <= raw_sp <= 411:
        dex_num = raw_sp + TABLE3_INTERNAL_TO_NATIONAL[raw_sp - 277]
    else:
        dex_num = 0
    move_nums = [struct.unpack_from("<H", sub, a_off + i * 2)[0] for i in range(4)]
    moves = [moves_by_num[n] for n in move_nums if n > 0 and n in moves_by_num]
    iv32 = struct.unpack_from("<I", sub, m_off + 4)[0]
    ivs = {
        "hp": iv32 & 31, "atk": (iv32 >> 5) & 31, "def": (iv32 >> 10) & 31,
        "spe": (iv32 >> 15) & 31, "spa": (iv32 >> 20) & 31, "spd": (iv32 >> 25) & 31,
    }
    tid = otid & 0xFFFF
    sid = (otid >> 16) & 0xFFFF
    is_shiny = (tid ^ sid ^ (pid & 0xFFFF) ^ ((pid >> 16) & 0xFFFF)) < 8
    nick = decode_gen3_str(buf, offset + 8, 10)
    if is_party:
        level = buf[offset + 84] or 5
    else:
        exp_val = struct.unpack_from("<I", sub, g_off + 4)[0]
        level = level_from_exp_medium_fast(exp_val)
    hp_cur = struct.unpack_from("<H", buf, offset + 86)[0] if is_party else None
    hp_max = struct.unpack_from("<H", buf, offset + 88)[0] if is_party else None
    return build_mon_obj(
        dex_num=dex_num, pid=pid, level=level, nickname=nick, nature=pid % 25,
        moves=moves, item_id="none", species_by_num=species_by_num,
        ivs=ivs, hp_cur=hp_cur, hp_max=hp_max, is_shiny=is_shiny,
    )


def parse_gen3_save(
    data: bytes,
    gy_box: int,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
) -> dict[str, Any] | None:
    if len(data) not in (0x20000, 0x10000):
        return None
    slots = [0x00000, 0x0E000] if len(data) == 0x20000 else [0x00000]
    active = None
    for sb in slots:
        sections: dict[int, int] = {}
        save_idx = 0
        ok = True
        for i in range(14):
            ofs = sb + i * 4096
            sec_id = struct.unpack_from("<H", data, ofs + 0x0FF4)[0]
            chk = struct.unpack_from("<H", data, ofs + 0x0FF6)[0]
            idx = struct.unpack_from("<I", data, ofs + 0x0FF8)[0]
            if sec_id > 13 or chk != _gen3_chk(data, ofs, 3968):
                ok = False
                break
            sections[sec_id] = ofs
            if idx > save_idx:
                save_idx = idx
        if ok and len(sections) == 14:
            if not active or save_idx > active[0]:
                active = (save_idx, sections)
    if not active:
        return None
    _, secs = active
    sec0, sec1 = secs[0], secs[1]
    game_code = struct.unpack_from("<I", data, sec0 + 0xAC)[0]
    variant = "RS" if game_code == 0 else ("FRLG" if game_code == 1 else "E")
    game_name = {
        "RS": "Pokémon Rubí / Zafiro (GBA)",
        "FRLG": "Pokémon Rojo Fuego / Verde Hoja (GBA)",
        "E": "Pokémon Esmeralda (GBA)",
    }[variant]
    trainer_name = decode_gen3_str(data, sec0, 7) or "Entrenador"
    sb1 = b"".join(data[secs[s]:secs[s] + 3968] for s in range(1, 5))
    if variant == "FRLG":
        badge_byte = sb1[0x0FE4]
    elif variant == "E":
        badge_byte = ((sb1[0x137C] >> 7) & 1) | ((sb1[0x137D] & 0x7F) << 1)
    else:
        badge_byte = ((sb1[0x1320] >> 7) & 1) | ((sb1[0x1321] & 0x7F) << 1)
    badges = [bool(badge_byte & (1 << i)) for i in range(8)]
    p_cnt_ofs = sec1 + (0x0034 if variant == "FRLG" else 0x0234)
    p_lst_ofs = sec1 + (0x0038 if variant == "FRLG" else 0x0238)
    party = [
        m for i in range(min(6, data[p_cnt_ofs]))
        if (m := parse_gen3_mon(data, p_lst_ofs + i * 100, True, species_by_num, moves_by_num))
    ]
    storage = b"".join(data[secs[s]:secs[s] + 3968] for s in range(5, 14))
    pc, graveyard = [], []
    for box in range(14):
        for slot_i in range(30):
            ofs = 4 + (box * 30 + slot_i) * 80
            mon = parse_gen3_mon(storage, ofs, False, species_by_num, moves_by_num)
            if mon:
                mon["boxNumber"] = box + 1
                (graveyard if gy_box == box + 1 else pc).append(mon)
    return {
        "gen": 3, "gameName": game_name, "trainerName": trainer_name,
        "badges": badges, "badgeCount": sum(badges),
        "party": party, "pc": pc, "graveyard": graveyard,
    }


def parse_save_file(
    raw_bytes: bytes,
    gy_box: int,
    species_by_num: dict[int, dict[str, Any]],
    moves_by_num: dict[int, str],
    items_by_g45: dict[int, str],
    bb2_national: list[int],
) -> dict[str, Any]:
    data = normalize_save_bytes(raw_bytes)
    if is_bb2_buffer(data):
        return parse_bb2_save(data, gy_box, species_by_num, moves_by_num, items_by_g45, bb2_national)
    if len(data) in (0x20000, 0x10000):
        res = parse_gen3_save(data, gy_box, species_by_num, moves_by_num)
        if res:
            return res
    if len(data) >= 0x80000:
        res = parse_gen5_save(data, gy_box, species_by_num, moves_by_num, items_by_g45)
        if res:
            return res
        res = parse_gen4_save(data, gy_box, species_by_num, moves_by_num, items_by_g45)
        if res:
            return res
    raise ValueError(
        f"Formato de save no reconocido ({len(data)} bytes). Soporta GBA (64/128 KB), NDS (512 KB) y Boundless Black 2 (1 MB)."
    )


# ---------- Re-sellado y canje de objetos en Boundless Black 2 ----------

def _pick_bb2_active_base(buf: bytes | bytearray) -> tuple[int, int]:
    valid_bases: list[tuple[int, int]] = []
    for b in COPY_BASES_BB2:
        calc = crc16_ccitt(buf, b + TABLE_OFF_BB2, TABLE_ENTRIES_BB2 * 2)
        stored = struct.unpack_from("<H", buf, b + TABLE_CRC_OFF_BB2)[0]
        if calc == stored:
            cnt = struct.unpack_from("<I", buf, b + TABLE_COUNTER_OFF_BB2)[0]
            valid_bases.append((cnt, b))
    if not valid_bases:
        raise ValueError("No se encontró tabla CRC válida en 0x36200 (layout BB2).")
    return max(valid_bases, key=lambda x: x[0])


def _bb2_main_digest(buf: bytes | bytearray, base: int) -> bytes:
    h = hashlib.sha256(DIGEST_SALT_BB2)
    for i, (off, ln) in enumerate(BB2_BLOCKS):
        h.update(struct.pack("<II", i, ln))
        h.update(buf[base + off:base + off + ln])
    h.update(buf[base + TABLE_OFF_BB2:base + TABLE_OFF_BB2 + 0xC4])
    return h.digest()


def verify_bb2_seal(raw_bytes: bytes) -> bool:
    data = normalize_save_bytes(raw_bytes)
    if not is_bb2_buffer(data):
        return False
    counter, base = _pick_bb2_active_base(data)
    digest = _bb2_main_digest(data, base)
    for slot in DEXEXT_SLOTS_BB2:
        if data[slot:slot + 8] == b"B2DEXEXT" and struct.unpack_from("<I", data, slot + 0x14)[0] == counter:
            plen = struct.unpack_from("<I", data, slot + 0x0C)[0]
            bind_ok = data[slot + 0x34:slot + 0x54] == digest
            hdr = bytearray(data[slot:slot + 0x80])
            hdr[0x54:0x74] = b"\x00" * 0x20
            self_digest = hashlib.sha256(bytes(hdr) + data[slot + 0x80:slot + 0x80 + plen]).digest()
            self_ok = data[slot + 0x54:slot + 0x74] == self_digest
            return bind_ok and self_ok
    return False


def reseal_bb2_save(raw_bytes: bytes, dirty_blocks: set[int] | None = None) -> bytes:
    """Recalcula CRC-16 de bloques modificados, espejo 0xC5000 y doble SHA-256 B2DEXEXT."""
    if len(raw_bytes) < 0x100000:
        raise ValueError("El archivo BB2 requiere mínimo 1 MB (1.048.576 bytes).")
    buf = bytearray(raw_bytes[:0x100000])
    trailer = raw_bytes[0x100000:]
    counter, base = _pick_bb2_active_base(buf)

    indices = list(range(len(BB2_BLOCKS))) if dirty_blocks is None else sorted(dirty_blocks)
    for idx in indices:
        off, ln = BB2_BLOCKS[idx]
        c = crc16_ccitt(buf, base + off, ln)
        struct.pack_into("<H", buf, base + off + ln + 2, c)
        struct.pack_into("<H", buf, base + TABLE_OFF_BB2 + idx * 2, c)

    t_crc = crc16_ccitt(buf, base + TABLE_OFF_BB2, TABLE_ENTRIES_BB2 * 2)
    struct.pack_into("<H", buf, base + TABLE_CRC_OFF_BB2, t_crc)

    src = bytes(buf[base:base + COPY_SPAN_BB2])
    for b in COPY_BASES_BB2:
        buf[b:b + COPY_SPAN_BB2] = src

    digest = _bb2_main_digest(buf, base)
    slot_found = None
    for slot in DEXEXT_SLOTS_BB2:
        if buf[slot:slot + 8] == b"B2DEXEXT" and struct.unpack_from("<I", buf, slot + 0x14)[0] == counter:
            slot_found = slot
            break
    if slot_found is None:
        raise RuntimeError("No se encontró el slot B2DEXEXT activo; no se pudo re-sellar el save.")

    hdr = bytearray(buf[slot_found:slot_found + 0x80])
    plen = struct.unpack_from("<I", hdr, 0x0C)[0]
    hdr[0x34:0x54] = digest
    hdr[0x54:0x74] = b"\x00" * 0x20
    self_digest = hashlib.sha256(bytes(hdr) + bytes(buf[slot_found + 0x80:slot_found + 0x80 + plen])).digest()
    hdr[0x54:0x74] = self_digest
    buf[slot_found:slot_found + 0x80] = hdr

    out = bytes(buf) + trailer
    if not verify_bb2_seal(out):
        raise RuntimeError("Falló la verificación interna del doble sello SHA-256 tras re-sellar.")
    return out


def _get_entry_bb2_item_id(entry: dict[str, Any]) -> int:
    if not isinstance(entry, dict) or entry.get("used") or entry.get("webOnly"):
        return 0
    action = str(entry.get("action") or "bag")
    item_key = str(entry.get("itemId") or "")
    rev = entry.get("revealed")
    rev_id = str(rev.get("id") or "") if isinstance(rev, dict) else ""

    if action in ("choose", "open_random", "open_tm", "open_egg"):
        if not entry.get("opened"):
            return 0
        if rev_id in _BB2_CANONICAL_ITEM_ID_BY_KEY:
            return _BB2_CANONICAL_ITEM_ID_BY_KEY[rev_id]
        if isinstance(rev, dict) and int(rev.get("bb2ItemId") or 0) > 0:
            return int(rev["bb2ItemId"])
        return 0

    if entry.get("opened") and rev_id in _BB2_CANONICAL_ITEM_ID_BY_KEY:
        return _BB2_CANONICAL_ITEM_ID_BY_KEY[rev_id]
    if item_key in _BB2_CANONICAL_ITEM_ID_BY_KEY:
        return _BB2_CANONICAL_ITEM_ID_BY_KEY[item_key]
    return int(entry.get("bb2ItemId") or 0)


def get_pending_bb2_entries(
    economy: dict[str, Any] | None,
    selected_uids: set[str] | None = None,
) -> list[tuple[dict[str, Any], int]]:
    if not isinstance(economy, dict):
        return []
    inv = economy.get("inventory")
    if not isinstance(inv, list):
        return []
    out: list[tuple[dict[str, Any], int]] = []
    for entry in inv:
        if selected_uids is not None and str(entry.get("uid") or "") not in selected_uids:
            continue
        item_id = _get_entry_bb2_item_id(entry)
        if item_id > 0:
            out.append((entry, item_id))
    return out


def redeem_pending_bb2_items(
    save_path: Path,
    economy: dict[str, Any],
    selected_uids: set[str] | None = None,
) -> list[dict[str, Any]]:
    """Inyecta objetos pendientes con bb2ItemId en la mochila BB2, crea .bak y re-sella SHA-256."""
    pending = get_pending_bb2_entries(economy, selected_uids=selected_uids)
    if not pending:
        return []

    raw_bytes = save_path.read_bytes()
    norm = normalize_save_bytes(raw_bytes)
    if not is_bb2_buffer(norm):
        raise ValueError(
            "El save seleccionado no es un archivo válido de Pokémon Boundless Black 2 (1 MB · B2DEXEXT)."
        )

    buf = bytearray(raw_bytes[:0x100000])
    trailer = raw_bytes[0x100000:]
    _, base = _pick_bb2_active_base(buf)

    bak_path = save_path.with_suffix(save_path.suffix + ".bak")
    bak_path.write_bytes(raw_bytes)

    now_ms = int(time.time() * 1000)
    redeemed: list[dict[str, Any]] = []
    history = list(economy.get("inventoryHistory") or [])

    for entry, bb2_id in pending:
        p = bb2_guess_pocket(bb2_id)
        meta = BB2_POCKETS[p]
        pocket_off = base + BAG_OFF_BB2 + meta["offset"]
        slots_list: list[list[int]] = []
        for i in range(meta["slots"]):
            o = pocket_off + i * 4
            it_id = struct.unpack_from("<H", buf, o)[0]
            if it_id:
                slots_list.append([it_id, struct.unpack_from("<H", buf, o + 2)[0]])

        qty_add = max(1, int(entry.get("qty") or 1))
        found_idx = next((idx for idx, pair in enumerate(slots_list) if pair[0] == bb2_id), -1)
        if found_idx != -1:
            total_qty = max(1, min(meta["maxQty"], slots_list[found_idx][1] + qty_add))
            slots_list[found_idx][1] = total_qty
        else:
            if len(slots_list) >= meta["slots"]:
                raise RuntimeError(f"El bolsillo {meta['nameEs']} está lleno ({meta['slots']} huecos).")
            total_qty = max(1, min(meta["maxQty"], qty_add))
            slots_list.append([bb2_id, total_qty])

        blob = bytearray(4 * meta["slots"])
        for i, (it_id, q) in enumerate(slots_list[:meta["slots"]]):
            struct.pack_into("<HH", blob, i * 4, it_id, max(1, min(meta["maxQty"], q)))
        buf[pocket_off:pocket_off + len(blob)] = blob

        entry["used"] = True
        entry["usedNote"] = "Canjeado por PokeData Launcher"
        entry["usedAt"] = now_ms

        item_label = str((entry.get("revealed") or {}).get("name") or entry.get("name") or f"Objeto #{bb2_id}")
        note_str = f"Canjeado en {save_path.name} ({meta['nameEs']} · +{qty_add}, total {total_qty})"
        history.insert(0, {
            "uid": f"hist_{now_ms:x}_{os.urandom(2).hex()}",
            "name": item_label,
            "note": note_str,
            "text": f"Canjeado por Launcher: {item_label} — {note_str}",
            "at": now_ms,
        })
        redeemed.append({
            "uid": entry.get("uid") or "",
            "name": item_label,
            "bb2ItemId": bb2_id,
            "qty": qty_add,
            "pocket": meta["nameEs"],
            "totalQty": total_qty,
        })

    economy["inventoryHistory"] = history[:80]
    sealed = reseal_bb2_save(bytes(buf) + trailer, dirty_blocks={BAG_IDX_BB2})

    tmp_path = save_path.with_suffix(save_path.suffix + ".tmp")
    tmp_path.write_bytes(sealed)
    os.replace(tmp_path, save_path)
    return redeemed


# ---------- Sincronización REST con Firebase RTDB ----------

def create_default_economy_state() -> dict[str, Any]:
    return {
        "coins": 200,
        "starterGrant200Applied": True,
        "tokens": {"general": 2, "direct": 1, "mystery": 1},
        "bonusSpins": 0,
        "scratchTickets": 0,
        "gachaLetters": {"Z": 0, "C": 0, "B": 0, "A": 0, "S": 0},
        "gachaPool": {"total": 200, "remaining": 200},
        "daily": {
            "lastFreeSpinDay": "",
            "lastFreeScratchDay": "",
            "lastFreeGachaDay": "",
            "playsToday": {"day": "", "roulette": 0, "scratch": 0, "gacha": 0},
        },
        "inventory": [],
        "inventoryHistory": [],
        "purchaseHistory": [],
        "rewardedBadges": [],
        "leagueRewarded": False,
        "badgeCleanStartDeaths": 0,
        "cleanStreakCount": 0,
        "cleanStreakClaimedCount": 0,
        "dailyCompletedCount": 0,
        "autoMissionsClaimed": {},
        "repeatableClaims": {},
        "pendingBb2Edits": [],
        "tradeStats": {
            "directCompleted": 0,
            "mysteryCompleted": 0,
            "donationsSent": 0,
            "donationsReceived": 0,
        },
        "tradeHistory": [],
        "dailyChallenge": {
            "day": "",
            "modes": {
                "classic": {"guesses": [], "solved": False},
                "pixel": {"guesses": [], "solved": False},
                "pokedex": {"guesses": [], "solved": False},
                "silhouette": {"guesses": [], "solved": False},
            },
            "claimed": False,
        },
        "config": {
            "initialCoins": 200,
            "coinsPerBadge": 25,
            "coinsPerLeague": 100,
            "coinsPerDaily": 10,
            "coinsPerCard": 0,
            "tokensPerBadge": 1,
            "tradesUseTokens": True,
            "mysteryPoolMode": "any",
            "rouletteExtraCost": 0,
            "scratchCost": 20,
            "scratchFreePerDay": 0,
            "gachaCost": 20,
            "gachaFreePerDay": 0,
            "gachaTotalCapsules": 200,
            "gachaFusionRatio": 3,
            "dailyCapPerGame": 0,
        },
    }


def _merge_economy(raw: Any) -> dict[str, Any]:
    base = create_default_economy_state()
    if not isinstance(raw, dict):
        return base
    out = dict(base)
    out.update(raw)
    out["tokens"] = {**base["tokens"], **(raw.get("tokens") if isinstance(raw.get("tokens"), dict) else {})}
    out["config"] = {**base["config"], **(raw.get("config") if isinstance(raw.get("config"), dict) else {})}
    out["gachaLetters"] = {**base["gachaLetters"], **(raw.get("gachaLetters") if isinstance(raw.get("gachaLetters"), dict) else {})}
    out["gachaPool"] = {**base["gachaPool"], **(raw.get("gachaPool") if isinstance(raw.get("gachaPool"), dict) else {})}
    out["tradeStats"] = {**base["tradeStats"], **(raw.get("tradeStats") if isinstance(raw.get("tradeStats"), dict) else {})}
    if not isinstance(out.get("inventory"), list):
        out["inventory"] = []
    if not isinstance(out.get("inventoryHistory"), list):
        out["inventoryHistory"] = []
    if not isinstance(out.get("rewardedBadges"), list):
        out["rewardedBadges"] = []
    out["leagueRewarded"] = bool(out.get("leagueRewarded", False))
    if not isinstance(out.get("autoMissionsClaimed"), dict):
        out["autoMissionsClaimed"] = {}
    if not isinstance(out.get("repeatableClaims"), dict):
        out["repeatableClaims"] = {}
    if not isinstance(out.get("pendingBb2Edits"), list):
        out["pendingBb2Edits"] = []
    return out


def _clean_firebase_url(db_url: str, allow_local_db: bool = False) -> str:
    clean_url = (db_url or "").strip().rstrip("/")
    if not clean_url:
        raise ValueError("Falta la URL de Firebase Realtime Database.")
    if not clean_url.startswith(("https://", "http://")):
        clean_url = "https://" + clean_url
    if "console.firebase.google.com" in clean_url:
        raise ValueError("Has pegado el enlace de la consola web, no la URL .firebasedatabase.app.")
    if not allow_local_db and (
        "firebasedatabase.app" not in clean_url and "firebaseio.com" not in clean_url
    ):
        raise ValueError(
            "La URL de Firebase debe contener .firebasedatabase.app o .firebaseio.com."
        )
    return clean_url


def _http_json(method: str, url: str, payload: dict[str, Any] | None = None) -> Any:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    headers = {"User-Agent": "PokeDataLocke-SyncWatcher/2.0"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=12) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw and raw != "null" else None


def fetch_room_from_firebase(
    db_url: str,
    room_code: str,
    allow_local_db: bool = False,
) -> dict[str, Any]:
    clean_url = _clean_firebase_url(db_url, allow_local_db=allow_local_db)
    room = normalize_room_code(room_code)
    if not room:
        raise ValueError("Falta el código de sala.")
    ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}.json"
    try:
        data = _http_json("GET", ep)
    except urllib.error.HTTPError as err:
        if err.code in (401, 403):
            raise RuntimeError("Permiso denegado (401/403) en Firebase. Revisa las reglas.") from err
        raise
    return data if isinstance(data, dict) else {"players": {}, "shared": None, "events": {}, "economyShared": None}


def push_randomizer_config_to_firebase(
    db_url: str,
    room_code: str,
    player_name: str,
    config: dict[str, Any],
    allow_local_db: bool = False,
) -> dict[str, Any]:
    clean_url = _clean_firebase_url(db_url, allow_local_db=allow_local_db)
    room = normalize_room_code(room_code)
    if not room:
        raise ValueError("Falta el código de sala.")
    now_ms = int(time.time() * 1000)
    payload = {
        "updatedAt": now_ms,
        "updatedBy": (player_name or "Entrenador").strip(),
        "config": config if isinstance(config, dict) else {},
    }
    ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}/randomizerConfig.json"
    _http_json("PUT", ep, payload)
    return payload


def fetch_player_from_firebase(
    db_url: str,
    room_code: str,
    player_name: str,
    allow_local_db: bool = False,
) -> dict[str, Any] | None:
    clean_url = _clean_firebase_url(db_url, allow_local_db=allow_local_db)
    room = normalize_room_code(room_code)
    if not room:
        raise ValueError("Falta el código de sala.")
    slug = make_player_slug(player_name)
    ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}/players/{urllib.parse.quote(slug)}.json"
    try:
        data = _http_json("GET", ep)
    except urllib.error.HTTPError as err:
        if err.code in (401, 403):
            raise RuntimeError("Permiso denegado (401/403) en Firebase. Revisa las reglas.") from err
        raise
    return data if isinstance(data, dict) else None


def push_player_economy_to_firebase(
    db_url: str,
    room_code: str,
    player_name: str,
    economy: dict[str, Any],
    avatar: str = "darkrai",
    allow_local_db: bool = False,
) -> dict[str, Any]:
    clean_url = _clean_firebase_url(db_url, allow_local_db=allow_local_db)
    room = normalize_room_code(room_code)
    if not room:
        raise ValueError("Falta el código de sala.")
    slug = make_player_slug(player_name)
    player_ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}/players/{urllib.parse.quote(slug)}.json"
    existing = fetch_player_from_firebase(clean_url, room, player_name, allow_local_db=allow_local_db) or {}
    now_ms = int(time.time() * 1000)
    payload = {
        **existing,
        "name": player_name.strip() or existing.get("name") or slug,
        "slug": slug,
        "avatar": avatar or existing.get("avatar") or "darkrai",
        "syncSource": "launcher",
        "updatedAt": now_ms,
        "economy": _merge_economy(economy),
    }
    _http_json("PUT", player_ep, payload)
    return payload


def sync_to_firebase(
    db_url: str,
    room_code: str,
    player_name: str,
    avatar: str,
    game_id: str,
    parsed: dict[str, Any],
    file_name: str,
    allow_local_db: bool = False,
) -> dict[str, Any]:
    clean_url = _clean_firebase_url(db_url, allow_local_db=allow_local_db)
    room = normalize_room_code(room_code)
    if not room:
        raise ValueError("Falta el código de sala (--room).")
    slug = make_player_slug(player_name)

    player_ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}/players/{urllib.parse.quote(slug)}.json"
    existing = None
    try:
        existing = _http_json("GET", player_ep)
    except urllib.error.HTTPError as err:
        if err.code in (401, 403):
            raise RuntimeError("Permiso denegado (401/403) en Firebase. Revisa las reglas.") from err

    existing_tracker = existing.get("tracker") if isinstance(existing, dict) and isinstance(existing.get("tracker"), dict) else {}
    resolved_game_id = str(existing_tracker.get("gameId") or game_id)
    merged_tracker = {
        **existing_tracker,
        "gameId": resolved_game_id,
        "badges": parsed["badges"],
        "lives": existing_tracker.get("lives", 10),
        "totalLives": existing_tracker.get("totalLives", max(10, int(existing_tracker.get("lives", 10)))),
    }

    # Preservar economía existente y otorgar recompensas automáticas por medallas nuevas
    eco = _merge_economy(existing.get("economy") if isinstance(existing, dict) else None)
    try:
        shared_cfg_ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}/economyShared/config.json"
        shared_cfg = _http_json("GET", shared_cfg_ep)
        if isinstance(shared_cfg, dict):
            eco["config"] = {**eco["config"], **shared_cfg}
    except Exception:
        pass

    coins_per_badge = max(0, int(eco["config"].get("coinsPerBadge", 25)))
    tokens_per_badge = max(0, int(eco["config"].get("tokensPerBadge", 1)))
    rewarded = list(eco.get("rewardedBadges") or [])
    new_badges_awarded = 0
    deaths_now = len(parsed["graveyard"])
    had_existing_player = isinstance(existing, dict) and isinstance(existing.get("economy"), dict)
    prev_deaths = int(eco.get("badgeCleanStartDeaths", 0))

    for idx, has_badge in enumerate(parsed["badges"][:8]):
        if not has_badge:
            continue
        bkey = f"{resolved_game_id}_{idx}"
        if bkey in rewarded:
            continue
        rewarded.append(bkey)
        new_badges_awarded += 1
        eco["coins"] = int(eco.get("coins", 0)) + coins_per_badge
        eco["tokens"]["general"] = int(eco["tokens"].get("general", 0)) + tokens_per_badge
        if deaths_now <= prev_deaths:
            eco["cleanStreakCount"] = int(eco.get("cleanStreakCount", 0)) + 1
    if new_badges_awarded > 0 or not had_existing_player:
        eco["badgeCleanStartDeaths"] = deaths_now
    eco["rewardedBadges"] = rewarded

    now_ms = int(time.time() * 1000)
    player_payload = {
        "name": player_name.strip() or slug,
        "slug": slug,
        "avatar": avatar or "darkrai",
        "syncSource": "launcher",
        "updatedAt": now_ms,
        "team": parsed["party"],
        "pc": parsed["pc"],
        "graveyard": parsed["graveyard"],
        "tracker": merged_tracker,
        "economy": eco,
    }
    _http_json("PUT", player_ep, player_payload)

    reward_note = (
        f" · +{new_badges_awarded * coins_per_badge} ₽ ({new_badges_awarded} med. nueva)"
        if new_badges_awarded > 0
        else ""
    )
    ev_id = f"ev_{now_ms:x}_{os.urandom(2).hex()}"
    event_payload = {
        "id": ev_id,
        "type": "save",
        "actor": player_payload["name"],
        "actorSlug": slug,
        "avatar": player_payload["avatar"],
        "text": f"Sync Launcher ({len(parsed['party'])} eq · {parsed['badgeCount']}/8 med. · {len(parsed['graveyard'])} bajas{reward_note})",
        "detail": file_name,
        "at": now_ms,
    }
    ev_ep = f"{clean_url}/rooms/{urllib.parse.quote(room)}/events/{urllib.parse.quote(ev_id)}.json"
    _http_json("PUT", ev_ep, event_payload)
    return {
        "player": player_payload,
        "event": event_payload,
        "newBadgesAwarded": new_badges_awarded,
        "coinsAwarded": new_badges_awarded * coins_per_badge,
    }


def read_stable_file(path: Path) -> tuple[bytes, str]:
    """Espera a que el emulador termine de escribir (tamaño + SHA-256 estables)."""
    first = path.read_bytes()
    h1 = hashlib.sha256(first).hexdigest()
    time.sleep(0.25)
    second = path.read_bytes()
    h2 = hashlib.sha256(second).hexdigest()
    if h1 == h2 and len(first) == len(second):
        return second, h2
    return second, h2


def main() -> int:
    cfg_db, cfg_room = load_cloud_config_defaults()
    parser = argparse.ArgumentParser(
        description="Puente local PokéData Locke: vigila un .sav/.dsv y lo sube a Firebase RTDB."
    )
    parser.add_argument("--save", required=True, help="Ruta al archivo .sav / .dsv / .srm del emulador")
    parser.add_argument("--db", default=os.getenv("POKEDATA_FB_URL", cfg_db), help="URL de Firebase Realtime Database")
    parser.add_argument("--room", default=os.getenv("POKEDATA_ROOM", cfg_room), help="Código de sala (ej. LOCKE-4821)")
    parser.add_argument("--player", default="Entrenador", help="Tu nombre visible en la sala")
    parser.add_argument("--avatar", default="darkrai", help="ID de sprite de avatar (ej. infernape, pikachu)")
    parser.add_argument("--game-id", default="boundless_b2", help="ID de edición si el jugador aún no existe en la sala")
    parser.add_argument("--gy-box", type=int, default=0, help="Número de caja marcada como Cementerio (1..40, 0 = ninguna)")
    parser.add_argument("--interval", type=float, default=2.0, help="Segundos entre comprobaciones (mínimo 0.8)")
    parser.add_argument("--once", action="store_true", help="Lee/sincroniza una sola vez y termina")
    parser.add_argument("--dry-run", action="store_true", help="Solo parsea y muestra resumen JSON sin subir a Firebase")
    parser.add_argument("--allow-local-db", action="store_true", help="Permite endpoints HTTP locales (solo para pruebas)")
    args = parser.parse_args()

    save_path = Path(args.save).expanduser().resolve()
    if not save_path.exists():
        print(f"[ERROR] No existe el archivo: {save_path}", file=sys.stderr)
        return 1

    if not args.dry_run and (not args.db or not args.room):
        print("[ERROR] Debes indicar --db y --room (o usar --dry-run para probar lectura local).", file=sys.stderr)
        return 2

    species_by_num, moves_by_num, items_by_g45 = load_repo_datasets()
    bb2_national = load_bb2_national_table()
    poll_s = max(0.8, float(args.interval))
    last_hash = ""
    last_summary_sig = ""

    def process_file(force: bool = False) -> None:
        nonlocal last_hash, last_summary_sig
        raw, sha = read_stable_file(save_path)
        if not force and sha == last_hash:
            return
        last_hash = sha
        parsed = parse_save_file(raw, args.gy_box, species_by_num, moves_by_num, items_by_g45, bb2_national)
        stamp = time.strftime("%H:%M:%S")
        summary = {
            "gameName": parsed["gameName"],
            "trainerName": parsed["trainerName"],
            "badges": parsed["badgeCount"],
            "partyCount": len(parsed["party"]),
            "pcCount": len(parsed["pc"]),
            "graveyardCount": len(parsed["graveyard"]),
            "sha256Short": sha[:10],
            "party": [
                {"speciesId": m["speciesId"], "nickname": m["nickname"], "level": m["level"], "item": m["item"]}
                for m in parsed["party"]
            ],
        }
        if "sealOk" in parsed:
            summary["sealOk"] = parsed["sealOk"]

        if args.dry_run:
            print(json.dumps(summary, ensure_ascii=False, indent=2))
            return

        sig = json.dumps([summary["badges"], summary["party"], summary["pcCount"], summary["graveyardCount"]], ensure_ascii=False)
        if not force and sig == last_summary_sig:
            print(f"[{stamp}] Archivo reescrito sin cambios de equipo/medallas (SHA {sha[:8]}).")
            return
        last_summary_sig = sig

        sync_to_firebase(
            db_url=args.db,
            room_code=args.room,
            player_name=args.player,
            avatar=args.avatar,
            game_id=args.game_id,
            parsed=parsed,
            file_name=save_path.name,
            allow_local_db=args.allow_local_db,
        )
        print(
            f"[{stamp}] Sync OK → {parsed['gameName']} · {parsed['trainerName']} · "
            f"{len(parsed['party'])} eq / {len(parsed['pc'])} PC / {len(parsed['graveyard'])} bajas · "
            f"{parsed['badgeCount']}/8 med. (SHA {sha[:8]})"
        )

    if args.once:
        try:
            process_file(force=True)
            return 0
        except Exception as err:
            print(f"[ERROR] {err}", file=sys.stderr)
            return 1

    print(f"Vigilando: {save_path} (cada {poll_s:.1f}s) · Sala: {normalize_room_code(args.room) or 'DRY-RUN'}")
    print("Pulsa Ctrl+C para detener.")

    # Uso opcional de watchdog si está instalado
    try:
        from watchdog.events import FileSystemEventHandler  # type: ignore
        from watchdog.observers import Observer  # type: ignore

        class _Handler(FileSystemEventHandler):
            def on_modified(self, event: Any) -> None:
                if Path(event.src_path).resolve() == save_path:
                    try:
                        process_file(force=False)
                    except Exception as err:
                        print(f"[WARN] {err}", file=sys.stderr)

        process_file(force=True)
        observer = Observer()
        observer.schedule(_Handler(), str(save_path.parent), recursive=False)
        observer.start()
        try:
            while True:
                time.sleep(1.0)
        except KeyboardInterrupt:
            pass
        finally:
            observer.stop()
            observer.join()
        return 0
    except ImportError:
        pass

    # Fallback nativo sin dependencias externas
    try:
        process_file(force=True)
        while True:
            time.sleep(poll_s)
            try:
                process_file(force=False)
            except Exception as err:
                print(f"[WARN] {err}", file=sys.stderr)
    except KeyboardInterrupt:
        print("\nWatcher detenido.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
