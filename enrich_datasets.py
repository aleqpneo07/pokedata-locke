"""Enriches data/moves.json with accuracy/pp/priority and generates data/items.json & data/abilities.json
from PokéAPI official CSVs (preserving data/pokemon.json and data/typechart.json untouched).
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
POKEAPI_CSV_BASE = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv"
HEADERS = {"User-Agent": "PokeData-Enricher/1.0"}


def fetch_csv(filename: str) -> list[dict[str, str]]:
    url = f"{POKEAPI_CSV_BASE}/{filename}"
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        text = resp.read().decode("utf-8")
    return list(csv.DictReader(io.StringIO(text)))


def to_id(text: str) -> str:
    return re.sub(r"[^a-z0-9]", "", text.lower())


def normalize_apostrophe(text: str) -> str:
    return text.replace("\u2019", "'").replace("\u2018", "'")


def enrich_moves() -> int:
    moves_path = OUT_DIR / "moves.json"
    moves_list: list[dict[str, Any]] = json.loads(moves_path.read_text(encoding="utf-8"))

    csv_rows = fetch_csv("moves.csv")
    by_num: dict[int, dict[str, Any]] = {}
    by_slug: dict[str, dict[str, Any]] = {}
    for row in csv_rows:
        acc_raw = (row.get("accuracy") or "").strip()
        pp_raw = (row.get("pp") or "").strip()
        prio_raw = (row.get("priority") or "").strip()
        info = {
            "acc": int(acc_raw) if acc_raw else True,
            "pp": int(pp_raw) if pp_raw else 0,
            "prio": int(prio_raw) if prio_raw else 0,
        }
        mid = int(row["id"])
        by_num[mid] = info
        by_slug[to_id(row["identifier"])] = info

    for mv in moves_list:
        meta = by_num.get(mv["num"]) or by_slug.get(mv["id"])
        if meta:
            mv["acc"] = meta["acc"]
            mv["pp"] = meta["pp"]
            mv["prio"] = meta["prio"]
        else:
            mv["acc"] = True if mv.get("cat") == "Status" else 100
            mv["pp"] = mv.get("pp", 10)
            mv["prio"] = mv.get("prio", 0)

    moves_path.write_text(
        json.dumps(moves_list, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    return len(moves_list)


def build_items() -> list[dict[str, Any]]:
    items_rows = fetch_csv("items.csv")
    names_rows = fetch_csv("item_names.csv")
    cats_rows = fetch_csv("item_categories.csv")
    fmap_rows = fetch_csv("item_flag_map.csv")
    gidx_rows = fetch_csv("item_game_indices.csv")

    cat_map: dict[str, tuple[str, str]] = {}
    for c in cats_rows:
        cat_map[c["id"]] = (c["identifier"], c["pocket_id"])

    holdable_ids = {r["item_id"] for r in fmap_rows if r["item_flag_id"] in {"5", "6", "7"}}

    en_names: dict[str, str] = {}
    es_names: dict[str, str] = {}
    for r in names_rows:
        lang = r["local_language_id"]
        if lang == "9":
            en_names[r["item_id"]] = normalize_apostrophe(r["name"].strip())
        elif lang == "7":
            es_names[r["item_id"]] = normalize_apostrophe(r["name"].strip())

    gidx_map: dict[str, dict[str, int]] = {}
    for r in gidx_rows:
        gidx_map.setdefault(r["item_id"], {})[r["generation_id"]] = int(r["game_index"])

    allowed_cats = {
        "held-items",
        "choice",
        "effort-training",
        "bad-held-items",
        "plates",
        "species-specific",
        "type-enhancement",
        "type-protection",
        "in-a-pinch",
        "picky-healing",
        "jewels",
        "mega-stones",
        "memories",
        "z-crystals",
        "evolution",
        "scarves",
        "medicine",
        "other",
        "baking-only",
    }
    extra_slugs = {
        "red-orb",
        "blue-orb",
        "adamant-crystal",
        "lustrous-globe",
        "griseous-core",
    }

    by_id: dict[str, dict[str, Any]] = {}
    for row in items_rows:
        iid = row["id"]
        slug = row["identifier"]
        name_en = en_names.get(iid)
        if not name_en:
            continue

        cat_ident, pocket_id = cat_map.get(row["category_id"], ("", ""))
        gidx = gidx_map.get(iid, {})
        g3 = gidx.get("3")
        g45 = gidx.get("5") if "5" in gidx else gidx.get("4")

        include = (
            (iid in holdable_ids)
            or (cat_ident in allowed_cats)
            or (slug in extra_slugs)
            or ((g3 is not None or g45 is not None) and pocket_id not in {"4", "6", "8"})
        )
        if not include:
            continue

        item_id = to_id(name_en)
        if not item_id or item_id in by_id:
            continue

        obj: dict[str, Any] = {
            "id": item_id,
            "name": name_en,
            "nameEs": es_names.get(iid, name_en),
        }
        if g3 is not None:
            obj["g3"] = g3
        if g45 is not None:
            obj["g45"] = g45
        by_id[item_id] = obj

    items_list = sorted(by_id.values(), key=lambda x: x["name"])
    (OUT_DIR / "items.json").write_text(
        json.dumps(items_list, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    return items_list


def build_abilities() -> list[dict[str, Any]]:
    ab_rows = fetch_csv("abilities.csv")
    ab_names = fetch_csv("ability_names.csv")

    en_names: dict[str, str] = {}
    es_names: dict[str, str] = {}
    for r in ab_names:
        lang = r["local_language_id"]
        if lang == "9":
            en_names[r["ability_id"]] = normalize_apostrophe(r["name"].strip())
        elif lang == "7":
            es_names[r["ability_id"]] = normalize_apostrophe(r["name"].strip())

    abilities_list: list[dict[str, Any]] = []
    for row in ab_rows:
        if row.get("is_main_series") != "1":
            continue
        aid = row["id"]
        name_en = en_names.get(aid)
        if not name_en:
            continue
        abilities_list.append({
            "num": int(aid),
            "id": to_id(name_en),
            "name": name_en,
            "nameEs": es_names.get(aid, name_en),
        })

    abilities_list.sort(key=lambda x: x["num"])
    (OUT_DIR / "abilities.json").write_text(
        json.dumps(abilities_list, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    return abilities_list


def main() -> None:
    print("Enriching moves.json from PokéAPI moves.csv...")
    mv_count = enrich_moves()
    print("Building items.json from PokéAPI CSVs...")
    items_list = build_items()
    print("Building abilities.json from PokéAPI CSVs...")
    ab_list = build_abilities()

    sample_moves = {
        m["id"]: m
        for m in json.loads((OUT_DIR / "moves.json").read_text(encoding="utf-8"))
        if m["id"] in {"hurricane", "flamethrower", "aerialace"}
    }
    sample_items = {
        it["id"]: it
        for it in items_list
        if it["id"] in {"leftovers", "lifeorb", "charizarditex", "heavydutyboots", "focussash", "redorb"}
    }
    print("Done!", json.dumps({
        "moves": mv_count,
        "items": len(items_list),
        "abilities": len(ab_list),
        "sample_moves": sample_moves,
        "sample_items": sample_items,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
