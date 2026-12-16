import { TYPE_META } from "./constants.js";

function normalizeSearchText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-_.:']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function expandQuerySynonyms(tokens) {
  return tokens.map((t) => {
    if (t === "gigamax" || t === "dinamax" || t === "dynamax") return "gmax";
    return t;
  });
}

/**
 * Builds searchable text once per Pokémon entry for O(1) per-item filtering.
 */
export function indexPokemon(pokemonList) {
  return pokemonList.map((p) => {
    const typeEs = p.types.map((t) => TYPE_META[t]?.es || t).join(" ");
    const formeExtra = p.forme === "Gmax" ? "gigamax dinamax gmax" : (p.forme || "");
    const searchBlob = normalizeSearchText(
      `${p.num} ${p.name} ${p.nameEs} ${p.displayEs} ${formeExtra} ${p.types.join(" ")} ${typeEs}`
    );
    return {
      ...p,
      _normName: normalizeSearchText(p.name),
      _normEs: normalizeSearchText(p.nameEs),
      _searchBlob: searchBlob,
    };
  });
}

export function searchPokemon(indexedList, rawQuery, limit = 15) {
  const q = normalizeSearchText(rawQuery.replace(/^#/, ""));
  if (!q) return [];

  if (/^\d+$/.test(q)) {
    const targetNum = parseInt(q, 10);
    const exact = indexedList.filter((p) => p.num === targetNum);
    if (exact.length > 0) return exact.slice(0, limit);
  }

  const tokens = expandQuerySynonyms(q.split(" ").filter(Boolean));
  const scored = [];

  for (const p of indexedList) {
    let allMatch = true;
    for (const tok of tokens) {
      if (!p._searchBlob.includes(tok)) {
        allMatch = false;
        break;
      }
    }
    if (!allMatch) continue;

    let score = 0;
    if (p._normName === q || p._normEs === q) score += 1000;
    else if (p._normName.startsWith(q) || p._normEs.startsWith(q)) score += 500;
    else if (p._normName.includes(q) || p._normEs.includes(q)) score += 200;

    if (p.formCategory === "base") score += 40;
    else if (p.formCategory === "mega") score += 20;
    else if (p.formCategory === "gmax") score += 15;

    scored.push({ item: p, score: score - p.num * 0.001 });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

export function indexMoves(movesList) {
  return movesList.map((m) => {
    const typeEs = TYPE_META[m.type]?.es || m.type;
    const catEs = m.cat === "Physical" ? "fisico" : m.cat === "Special" ? "especial" : "estado";
    return {
      ...m,
      _normName: normalizeSearchText(m.name),
      _normEs: normalizeSearchText(m.nameEs),
      _searchBlob: normalizeSearchText(`${m.name} ${m.nameEs} ${m.type} ${typeEs} ${m.cat} ${catEs}`),
    };
  });
}

export function searchMoves(indexedMoves, rawQuery, limit = 14) {
  const q = normalizeSearchText(rawQuery);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);
  const scored = [];

  for (const m of indexedMoves) {
    let ok = true;
    for (const tok of tokens) {
      if (!m._searchBlob.includes(tok)) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    let score = 0;
    if (m._normEs === q || m._normName === q) score += 1000;
    else if (m._normEs.startsWith(q) || m._normName.startsWith(q)) score += 500;
    else if (m._normEs.includes(q) || m._normName.includes(q)) score += 200;
    if (m.power > 0) score += 20;

    scored.push({ item: m, score });
  }

  scored.sort((a, b) => b.score - a.score || b.item.power - a.item.power);
  return scored.slice(0, limit).map((s) => s.item);
}

const ITEM_SYNONYM_BLOBS = {
  focussash: "banda focus",
  eviolite: "mineral evolutivo",
  choicespecs: "gafas elegidas",
  choiceband: "cinta elegida",
  choicescarf: "panuelo elegido",
  rockyhelmet: "casco espina",
};

export function indexItems(itemsList) {
  return (itemsList || []).map((it) => ({
    ...it,
    _normName: normalizeSearchText(it.name),
    _normEs: normalizeSearchText(it.nameEs || it.name),
    _searchBlob: normalizeSearchText(`${it.id} ${it.name} ${it.nameEs || ""} ${ITEM_SYNONYM_BLOBS[it.id] || ""}`),
  }));
}

export function searchItems(indexedItems, rawQuery, limit = 14) {
  const q = normalizeSearchText(rawQuery);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);
  const scored = [];

  for (const it of indexedItems) {
    let ok = true;
    for (const tok of tokens) {
      if (!it._searchBlob.includes(tok)) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    let score = 0;
    if (it._normEs === q || it._normName === q) score += 1000;
    else if (it._normEs.startsWith(q) || it._normName.startsWith(q)) score += 500;
    else if (it._normEs.includes(q) || it._normName.includes(q)) score += 200;

    scored.push({ item: it, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map((s) => s.item);
}

export function indexAbilities(abilitiesList) {
  return (abilitiesList || []).map((ab) => ({
    ...ab,
    _normName: normalizeSearchText(ab.name),
    _normEs: normalizeSearchText(ab.nameEs || ab.name),
    _searchBlob: normalizeSearchText(`${ab.id} ${ab.name} ${ab.nameEs || ""}`),
  }));
}

export function searchAbilities(indexedAbilities, rawQuery, limit = 12) {
  const q = normalizeSearchText(rawQuery);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);
  const scored = [];

  for (const ab of indexedAbilities) {
    let ok = true;
    for (const tok of tokens) {
      if (!ab._searchBlob.includes(tok)) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    let score = 0;
    if (ab._normEs === q || ab._normName === q) score += 1000;
    else if (ab._normEs.startsWith(q) || ab._normName.startsWith(q)) score += 500;
    else if (ab._normEs.includes(q) || ab._normName.includes(q)) score += 200;

    scored.push({ item: ab, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map((s) => s.item);
}
