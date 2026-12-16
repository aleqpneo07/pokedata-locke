"""Builds and cross-verifies the official Pokémon, Moves & Type Effectiveness datasets.

Sources:
1. Pokémon Showdown pokedex.json & moves.json - base stats, types, abilities, forms (Mega, Gmax, Regional, etc.), evolution methods, moves.
2. PokéAPI official CSVs & Type endpoint - official stats cross-verification, Spanish names (species, abilities, moves, items), and 18-type damage matrix.
"""

from __future__ import annotations

import csv
import io
import json
import re
import urllib.request
from pathlib import Path
from typing import Any

OUT_DIR = Path(__file__).parent / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SHOWDOWN_POKEDEX_URL = "https://play.pokemonshowdown.com/data/pokedex.json"
SHOWDOWN_MOVES_URL = "https://play.pokemonshowdown.com/data/moves.json"
POKEAPI_CSV_BASE = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv"
POKEAPI_TYPE_BASE = "https://pokeapi.co/api/v2/type"

HEADERS = {"User-Agent": "PokeData-Builder/2.0"}


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8")


def fetch_json(url: str) -> Any:
    return json.loads(fetch_text(url))


def to_id(text: str) -> str:
    return re.sub(r"[^a-z0-9]", "", text.lower())


def compute_sprite_id(entry: dict[str, Any]) -> str:
    base_species = entry.get("baseSpecies")
    forme = entry.get("forme")
    if base_species and forme:
        return f"{to_id(base_species)}-{to_id(forme)}"
    return to_id(entry["name"])


def get_generation(num: int, forme: str | None = None) -> int:
    if forme:
        f_lower = forme.lower()
        if "alola" in f_lower:
            return 7
        if "galar" in f_lower or "gmax" in f_lower or "eternamax" in f_lower or "crowned" in f_lower:
            return 8
        if "hisui" in f_lower:
            return 8
        if "paldea" in f_lower:
            return 9
    if num <= 151:
        return 1
    if num <= 251:
        return 2
    if num <= 386:
        return 3
    if num <= 493:
        return 4
    if num <= 649:
        return 5
    if num <= 721:
        return 6
    if num <= 809:
        return 7
    if num <= 905:
        return 8
    return 9


def classify_form(entry: dict[str, Any]) -> str:
    forme = entry.get("forme") or ""
    if not forme:
        return "base"
    fl = forme.lower()
    if "mega" in fl or "primal" in fl:
        return "mega"
    if "gmax" in fl or "eternamax" in fl:
        return "gmax"
    if any(r in fl for r in ("alola", "galar", "hisui", "paldea")):
        return "regional"
    return "alternate"


def load_spanish_species_names() -> dict[int, str]:
    text = fetch_text(f"{POKEAPI_CSV_BASE}/pokemon_species_names.csv")
    es_names: dict[int, str] = {}
    for row in csv.DictReader(io.StringIO(text)):
        if row["local_language_id"] == "7":
            es_names[int(row["pokemon_species_id"])] = row["name"]
    return es_names


def load_spanish_lookup(base_csv: str, names_csv: str, fk_col: str) -> dict[str, str]:
    base_text = fetch_text(f"{POKEAPI_CSV_BASE}/{base_csv}")
    names_text = fetch_text(f"{POKEAPI_CSV_BASE}/{names_csv}")

    id_to_slug: dict[str, str] = {}
    for row in csv.DictReader(io.StringIO(base_text)):
        id_to_slug[row["id"]] = to_id(row["identifier"])

    en_to_es: dict[str, str] = {}
    for row in csv.DictReader(io.StringIO(names_text)):
        if row["local_language_id"] == "7":
            slug = id_to_slug.get(row[fk_col])
            if slug:
                en_to_es[slug] = row["name"]
    return en_to_es


def load_pokeapi_stats_for_verification() -> dict[str, dict[str, int]]:
    """Loads PokéAPI base stats keyed by normalized identifier (to_id) for cross-checking."""
    pokemon_csv = fetch_text(f"{POKEAPI_CSV_BASE}/pokemon.csv")
    stats_csv = fetch_text(f"{POKEAPI_CSV_BASE}/pokemon_stats.csv")

    stat_map = {"1": "hp", "2": "atk", "3": "def", "4": "spa", "5": "spd", "6": "spe"}
    id_to_key: dict[str, str] = {}
    for row in csv.DictReader(io.StringIO(pokemon_csv)):
        id_to_key[row["id"]] = to_id(row["identifier"])

    result: dict[str, dict[str, int]] = {}
    for row in csv.DictReader(io.StringIO(stats_csv)):
        key = id_to_key.get(row["pokemon_id"])
        st = stat_map.get(row["stat_id"])
        if key and st:
            result.setdefault(key, {})[st] = int(row["base_stat"])
    return result


def build_type_chart() -> dict[str, dict[str, float]]:
    """Fetches all 18 official types from PokéAPI and builds attack -> defense multiplier map."""
    types_chart: dict[str, dict[str, float]] = {}
    type_names: list[str] = []

    raw_types = []
    for type_id in range(1, 19):
        tdata = fetch_json(f"{POKEAPI_TYPE_BASE}/{type_id}")
        name = tdata["name"].capitalize()
        type_names.append(name)
        raw_types.append((name, tdata["damage_relations"]))

    for atk_name, rel in raw_types:
        row: dict[str, float] = {d: 1.0 for d in type_names}
        for target in rel["double_damage_to"]:
            row[target["name"].capitalize()] = 2.0
        for target in rel["half_damage_to"]:
            row[target["name"].capitalize()] = 0.5
        for target in rel["no_damage_to"]:
            row[target["name"].capitalize()] = 0.0
        types_chart[atk_name] = row

    return types_chart


def format_evo_method(
    entry: dict[str, Any],
    es_items: dict[str, str],
    es_moves: dict[str, str],
) -> str | None:
    if not entry.get("prevo"):
        return None
    evo_type = entry.get("evoType")
    evo_level = entry.get("evoLevel")
    evo_item = entry.get("evoItem")
    evo_move = entry.get("evoMove")
    evo_cond = entry.get("evoCondition")
    evo_region = entry.get("evoRegion")

    item_es = es_items.get(to_id(evo_item), evo_item) if evo_item else None
    move_es = es_moves.get(to_id(evo_move), evo_move) if evo_move else None

    cond_map = {
        "during the day": "Día",
        "at night": "Noche",
        "at dusk": "Crepúsculo",
        "in rain": "Lluvia",
        "with a Fairy-type move": "Con mov. tipo Hada",
    }
    cond_txt = ""
    if evo_cond:
        cond_txt = cond_map.get(evo_cond, evo_cond)

    parts: list[str] = []
    if evo_type == "useItem" and item_es:
        parts.append(item_es)
    elif evo_type == "trade":
        parts.append(f"Intercambio + {item_es}" if item_es else "Intercambio")
    elif evo_type == "levelFriendship":
        parts.append(f"Amistad ({cond_txt})" if cond_txt else "Amistad")
    elif evo_type == "levelHold" and item_es:
        parts.append(f"Subir nv. equipando {item_es}")
    elif evo_type == "levelMove" and move_es:
        parts.append(f"Subir nv. sabiendo {move_es}")
    elif evo_type == "levelExtra":
        parts.append(f"Subir nv. ({cond_txt})" if cond_txt else "Subir nv. especial")
    elif evo_level:
        parts.append(f"Nv. {evo_level}")
    elif evo_type == "other":
        parts.append(cond_txt or "Método especial")
    else:
        parts.append("Evolución")

    if evo_level and evo_type not in (None, "levelFriendship", "levelHold", "levelMove", "levelExtra"):
        parts.insert(0, f"Nv. {evo_level}")
    elif cond_txt and evo_type not in ("levelFriendship", "levelExtra", "other"):
        parts.append(cond_txt)

    if evo_region:
        parts.append(f"en {evo_region}")

    return " · ".join(parts)


def build_moves_dataset(es_moves: dict[str, str]) -> list[dict[str, Any]]:
    print("Fetching Pokémon Showdown moves.json...")
    raw_moves: dict[str, dict[str, Any]] = fetch_json(SHOWDOWN_MOVES_URL)
    moves_list: list[dict[str, Any]] = []

    for key, mv in raw_moves.items():
        if mv.get("isNonstandard") in ("CAP", "Custom"):
            continue
        num = mv.get("num", 0)
        if not num or num <= 0:
            continue
        name = mv.get("name", key)
        mv_type = mv.get("type", "Normal")
        cat = mv.get("category", "Status")
        power = int(mv.get("basePower", 0) or 0)
        name_es = es_moves.get(to_id(name), name)

        moves_list.append({
            "id": key,
            "num": int(num),
            "name": name,
            "nameEs": name_es,
            "type": mv_type,
            "cat": cat,
            "power": power,
        })

    moves_list.sort(key=lambda m: m["num"])
    return moves_list


def main() -> None:
    print("Fetching Pokémon Showdown pokedex.json...")
    raw_dex: dict[str, dict[str, Any]] = fetch_json(SHOWDOWN_POKEDEX_URL)

    print("Fetching PokéAPI Spanish species, abilities, moves & items...")
    es_species = load_spanish_species_names()
    es_abilities = load_spanish_lookup("abilities.csv", "ability_names.csv", "ability_id")
    es_moves = load_spanish_lookup("moves.csv", "move_names.csv", "move_id")
    es_items = load_spanish_lookup("items.csv", "item_names.csv", "item_id")

    print("Fetching PokéAPI base stats for cross-verification...")
    pokeapi_stats = load_pokeapi_stats_for_verification()

    print("Building official 18-type effectiveness chart from PokéAPI...")
    type_chart = build_type_chart()

    moves_list = build_moves_dataset(es_moves)

    valid_entries: dict[str, dict[str, Any]] = {}
    for key, entry in raw_dex.items():
        if entry.get("isNonstandard") in ("CAP", "Custom"):
            continue
        if entry.get("isCosmeticForme"):
            continue
        num = entry.get("num", 0)
        if not num or num <= 0:
            continue
        if "baseStats" not in entry or "types" not in entry:
            continue
        valid_entries[key] = entry

    species_forms: dict[str, list[str]] = {}
    for key, entry in valid_entries.items():
        base_sp = entry.get("baseSpecies") or entry["name"]
        species_forms.setdefault(base_sp, []).append(key)

    pokemon_list: list[dict[str, Any]] = []
    verified_count = 0
    diff_samples: list[str] = []

    for key, entry in valid_entries.items():
        num: int = entry["num"]
        name: str = entry["name"]
        base_species: str = entry.get("baseSpecies") or name
        forme: str | None = entry.get("forme")
        types: list[str] = entry["types"]
        bs = entry["baseStats"]
        stats = {
            "hp": int(bs["hp"]),
            "atk": int(bs["atk"]),
            "def": int(bs["def"]),
            "spa": int(bs["spa"]),
            "spd": int(bs["spd"]),
            "spe": int(bs["spe"]),
        }
        bst = sum(stats.values())

        pa_key = to_id(name)
        if pa_key in pokeapi_stats and len(pokeapi_stats[pa_key]) == 6:
            pa_s = pokeapi_stats[pa_key]
            if pa_s == stats:
                verified_count += 1
            else:
                diff_samples.append(f"{name}: Showdown={stats} vs PokeAPI={pa_s}")

        abilities_raw: dict[str, str] = entry.get("abilities", {})
        abilities = []
        for slot, ab_name in abilities_raw.items():
            abilities.append({
                "name": ab_name,
                "nameEs": es_abilities.get(to_id(ab_name), ab_name),
                "isHidden": slot == "H",
            })

        prevo = to_id(entry["prevo"]) if entry.get("prevo") else None
        evos = [to_id(e) for e in entry.get("evos", []) if to_id(e) in valid_entries]
        if prevo and prevo not in valid_entries:
            prevo = None

        evo_method = format_evo_method(entry, es_items, es_moves) if prevo else None

        sp_es = es_species.get(num, base_species)
        display_es = sp_es if not forme else f"{sp_es} ({forme})"

        req_item = entry.get("requiredItem")
        req_item_es = es_items.get(to_id(req_item), req_item) if req_item else None

        item = {
            "id": key,
            "num": num,
            "name": name,
            "baseSpecies": base_species,
            "nameEs": sp_es,
            "displayEs": display_es,
            "forme": forme,
            "formCategory": classify_form(entry),
            "spriteId": compute_sprite_id(entry),
            "types": types,
            "stats": stats,
            "bst": bst,
            "abilities": abilities,
            "heightm": entry.get("heightm", 0),
            "weightkg": entry.get("weightkg", 0),
            "gen": entry.get("gen") or get_generation(num, forme),
            "cannotDynamax": bool(entry.get("cannotDynamax", False)),
            "requiredItem": req_item_es,
            "prevo": prevo,
            "evoMethod": evo_method,
            "evos": evos,
            "forms": species_forms.get(base_species, [key]),
        }
        pokemon_list.append(item)

    form_rank = {"base": 0, "mega": 1, "gmax": 2, "regional": 3, "alternate": 4}
    pokemon_list.sort(key=lambda p: (p["num"], form_rank.get(p["formCategory"], 5), p["name"]))

    (OUT_DIR / "pokemon.json").write_text(
        json.dumps(pokemon_list, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    (OUT_DIR / "typechart.json").write_text(
        json.dumps(type_chart, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (OUT_DIR / "moves.json").write_text(
        json.dumps(moves_list, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    counts = {
        "total": len(pokemon_list),
        "moves": len(moves_list),
        "verified_exact_match": verified_count,
        "pokeapi_diffs": len(diff_samples),
    }
    print("Build complete! Summary:", json.dumps(counts, indent=2))


if __name__ == "__main__":
    main()
