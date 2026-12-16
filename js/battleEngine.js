import { NATURES } from "./constants.js";

/**
 * Real Pokémon Showdown battle engine wrapper (@pkmn/sim + @pkmn/randoms via ESM CDN).
 * Supports:
 * - Gen 3/5/7/8/9 Random Battles vs AI or 1v1 Online (Firebase Host-Authoritative)
 * - Custom Locke Team battles (gen9customgame) using the player's actual Locke / .sav team
 */

export const SHOWDOWN_FORMATS = [
  { id: "gen9randombattle", label: "Gen 9 Random Battle (Tera)", mode: "random" },
  { id: "gen8randombattle", label: "Gen 8 Random Battle (Dinamax)", mode: "random" },
  { id: "gen7randombattle", label: "Gen 7 Random Battle (Megas)", mode: "random" },
  { id: "gen5randombattle", label: "Gen 5 Random Battle (Blanco/Negro)", mode: "random" },
  { id: "gen3randombattle", label: "Gen 3 Random Battle (GBA)", mode: "random" },
  { id: "gen9customgame",   label: "Equipo del Locke (Sin restricciones)", mode: "locke" },
];

let cachedShowdownModules = null;

export async function loadShowdownEngine() {
  if (cachedShowdownModules) return cachedShowdownModules;
  const [sim, randoms] = await Promise.all([
    import("https://esm.sh/@pkmn/sim@0.11.2"),
    import("https://esm.sh/@pkmn/randoms@0.11.2"),
  ]);
  if (sim.Teams && randoms.TeamGenerators) {
    sim.Teams.setGeneratorFactory(randoms.TeamGenerators);
  }
  cachedShowdownModules = { sim, randoms };
  return cachedShowdownModules;
}

export function toShowdownSpriteId(speciesDetails) {
  const raw = String(speciesDetails || "")
    .split(",")[0]
    .trim()
    .replace(/-\*$/, "")
    .trim();
  const parts = raw.split("-");
  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (parts.length === 1) return clean(raw);
  const base = clean(parts[0]);
  const forme = clean(parts.slice(1).join(""));
  if (!forme) return base;
  // Keep multi-word species without form hyphen intact (e.g., Ho-Oh, Porygon-Z, Chien-Pao)
  const knownHyphenSpecies = new Set(["hooh", "porygonz", "jangmoo", "hakamoo", "kommoo", "chienpao", "wochien", "chiyu", "tinglu"]);
  if (knownHyphenSpecies.has(base + forme)) return base + forme;
  return `${base}-${forme}`;
}

function parseHpCondition(condStr) {
  const s = String(condStr || "").trim();
  if (!s || s === "0 fnt") {
    return { hpCur: 0, hpMax: 100, hpPct: 0, status: "", fainted: true };
  }
  const [hpPart, statusPart] = s.split(" ");
  const [curStr, maxStr] = (hpPart || "100/100").split("/");
  const hpCur = parseInt(curStr, 10) || 0;
  const hpMax = parseInt(maxStr, 10) || 100;
  const hpPct = hpMax > 0 ? Math.max(0, Math.min(100, Math.round((hpCur / hpMax) * 100))) : 0;
  return {
    hpCur,
    hpMax,
    hpPct,
    status: (statusPart || "").toUpperCase(),
    fainted: hpCur <= 0,
  };
}

export function packLockeTeamForSim(sim, teamList, byId, movesById, itemsById = null, abilitiesByClean = null, itemsByClean = null) {
  const sets = [];
  const fallbackItemMap = {
    choicescarf: "Choice Scarf",
    choiceband: "Choice Band",
    choicespecs: "Choice Specs",
    assaultvest: "Assault Vest",
    eviolite: "Eviolite",
    lifeorb: "Life Orb",
    weaknesspolicy: "Weakness Policy",
    boosterenergy: "Booster Energy",
    muscleband: "Muscle Band",
    wiseglasses: "Wise Glasses",
    expertbelt: "Expert Belt",
    ironball: "Iron Ball",
    lightball: "Light Ball",
    thickclub: "Thick Club",
  };

  for (const mon of (teamList || []).slice(0, 6)) {
    const sp = byId.get(mon.speciesId);
    if (!sp) continue;
    const natObj = NATURES.find((n) => n.id === Number(mon.nature)) || NATURES[0];
    const moveNames = (mon.moves || [])
      .map((mid) => movesById.get(mid)?.name)
      .filter(Boolean);
    if (moveNames.length === 0) {
      moveNames.push("Tackle", "Quick Attack");
    }

    let itemName = "";
    if (mon.item && mon.item !== "none") {
      const cleanIt = String(mon.item).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
      itemName =
        itemsById?.get(mon.item)?.name ||
        itemsByClean?.get(cleanIt)?.name ||
        fallbackItemMap[mon.item] ||
        fallbackItemMap[cleanIt] ||
        String(mon.item);
    }

    // Prioritize mon.ability (the actual Randomlocke/.sav/.txt/Teambuilder ability) over mon.customAbility
    const rawAb = mon.ability || mon.customAbility || sp.abilities[0]?.name || "";
    const cleanAb = String(rawAb).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const resolvedAb = abilitiesByClean?.get(cleanAb)?.name || rawAb;

    sets.push({
      name: mon.nickname || sp.name,
      species: sp.name,
      item: itemName,
      ability: resolvedAb,
      moves: moveNames.slice(0, 4),
      nature: natObj.en,
      teraType: mon.teraType || "",
      evs: mon.evs || { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      ivs: mon.ivs || { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      level: Math.max(1, Math.min(100, Number(mon.level) || 50)),
      shiny: Boolean(mon.isShiny),
      gender: mon.gender || "",
    });
  }

  return sim.Teams.pack(sets);
}

export function createBattleViewState(p1Name, p2Name, formatLabel) {
  return {
    formatLabel,
    turn: 0,
    inTeamPreview: false,
    weather: "",
    fieldEffects: [],
    ended: false,
    winner: "",
    protocolLines: [],
    p1: { name: p1Name, active: null, roster: {}, previewTeam: [], sideConditions: {} },
    p2: { name: p2Name, active: null, roster: {}, previewTeam: [], sideConditions: {} },
    log: [],
  };
}

function getSideKeyFromIdent(ident) {
  return String(ident || "").startsWith("p2") ? "p2" : "p1";
}

function getDisplayNameFromIdent(ident) {
  const parts = String(ident || "").split(": ");
  return parts[1] || ident || "Pokémon";
}

const WEATHER_ES = {
  SunnyDay: "☀️ Sol intenso",
  DesolateLand: "☀️ Sol abrasador",
  RainDance: "🌧️ Lluvia",
  PrimordialSea: "🌧️ Diluvio",
  Sandstorm: "🏜️ Tormenta de arena",
  Hail: "❄️ Granizo",
  Snow: "❄️ Nieve",
  DeltaStream: "🌪️ Turbulencias",
  none: "",
};

const FIELD_ES = {
  "Electric Terrain": "⚡ Campo Eléctrico",
  "Grassy Terrain": "🌿 Campo de Hierba",
  "Misty Terrain": "🌫️ Campo de Niebla",
  "Psychic Terrain": "🔮 Campo Psíquico",
  "Trick Room": "🌀 Espacio Raro",
  "Gravity": "⬇️ Gravedad",
  "Magic Room": "✨ Zona Mágica",
  "Wonder Room": "🔄 Zona Extraña",
};

export const SIDE_COND_ES = {
  "Stealth Rock": "🪨 Trampa Rocas",
  "Spikes": "📌 Púas",
  "Toxic Spikes": "☠️ Púas Tóxicas",
  "Sticky Web": "🕸️ Red Viscosa",
  "Reflect": "🛡️ Reflejo",
  "Light Screen": "🔷 Pantalla Luz",
  "Aurora Veil": "❄️ Velo Aurora",
  "Tailwind": "💨 Viento Afín",
  "Safeguard": "✨ Velo Sagrado",
  "Mist": "🌫️ Neblina",
  "Lucky Chant": "🍀 Conjuro",
};

const STAT_ES_SHORT = {
  atk: "Ataque",
  def: "Defensa",
  spa: "At. Esp.",
  spd: "Def. Esp.",
  spe: "Velocidad",
  accuracy: "Precisión",
  evasion: "Evasión",
};

const FROM_REASON_ES = {
  "Stealth Rock": "Trampa Rocas",
  "Spikes": "Púas",
  "Recoil": "Retroceso",
  "psn": "Veneno",
  "tox": "Veneno grave",
  "brn": "Quemadura",
  "Sandstorm": "Tormenta de arena",
  "Hail": "Granizo",
  "Leech Seed": "Drenadoras",
  "Curse": "Maldición",
  "Salt Cure": "Salazón",
  "item: Life Orb": "Vidasfera",
  "item: Leftovers": "Restos",
  "item: Black Sludge": "Lodo Negro",
  "item: Rocky Helmet": "Casco Dentado",
  "item: Sitrus Berry": "Baya Zidra",
  "item: Shell Bell": "Cascabel Concha",
  "ability: Rough Skin": "Piel Tosca",
  "ability: Iron Barbs": "Punta Acero",
  "ability: Poison Heal": "Antídoto",
  "ability: Dry Skin": "Piel Seca",
  "ability: Water Absorb": "Absorbe Agua",
  "ability: Volt Absorb": "Absorbe Elec.",
  "drain": "Absorción",
};

function cleanTagKey(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function translateAbilityName(rawAb, abilitiesByClean) {
  const clean = cleanTagKey(rawAb);
  const found = abilitiesByClean?.get(clean);
  if (found) return found.nameEs || found.name;
  return rawAb;
}

function translateItemName(rawItem, itemsByClean) {
  const clean = cleanTagKey(rawItem);
  const found = itemsByClean?.get(clean);
  if (found) return found.nameEs || found.name;
  return FROM_REASON_ES[`item: ${rawItem}`] || rawItem;
}

function resolveFromMeta(view, parts, defaultSideKey, itemsByClean, abilitiesByClean) {
  const fromPart = parts.find((p) => p && p.startsWith("[from] "));
  if (!fromPart) return { reason: "", kind: "" };

  const ofPart = parts.find((p) => p && p.startsWith("[of] "));
  const ownerSide = ofPart ? getSideKeyFromIdent(ofPart.slice(5).trim()) : defaultSideKey;
  const ownerActive = view[ownerSide]?.active;

  const raw = fromPart.slice(7).trim();
  if (/^ability:\s*/i.test(raw)) {
    const abRaw = raw.replace(/^ability:\s*/i, "").trim();
    const abEs = translateAbilityName(abRaw, abilitiesByClean);
    if (ownerActive && view[ownerSide]?.roster[ownerActive.species]) {
      view[ownerSide].roster[ownerActive.species].revealedAbility = abRaw;
    }
    return { reason: abEs, kind: "ability", raw: abRaw };
  }
  if (/^item:\s*/i.test(raw)) {
    const itRaw = raw.replace(/^item:\s*/i, "").trim();
    const itEs = translateItemName(itRaw, itemsByClean);
    if (ownerActive && view[ownerSide]?.roster[ownerActive.species]) {
      view[ownerSide].roster[ownerActive.species].revealedItem = itRaw;
    }
    return { reason: itEs, kind: "item", raw: itRaw };
  }
  const clean = raw.replace(/^move:\s*/i, "");
  return { reason: FROM_REASON_ES[clean] || FROM_REASON_ES[raw] || clean, kind: "other", raw };
}

const VOLATILE_ES = {
  Substitute: "🎭 Sustituto",
  "Leech Seed": "🌱 Drenadoras",
  confusion: "💫 Confusión",
  Taunt: "🤬 Mofa",
  Encore: "🔁 Otra Vez",
  Curse: "👻 Maldición",
  "Perish Song": "🎵 Canto Mortal",
  "Salt Cure": "🧂 Salazón",
  Focus: "🎯 Foco",
  Protosynthesis: "☀️ Paleosíntesis",
  Quark: "⚡ Carga Cuark",
};

/**
 * Applies a SINGLE Showdown protocol line to `view` and returns { fx, delayMs }
 * so the UI can animate every action, HP bar change, Mega Evolution, hazard, ability, and item step-by-step!
 */
export function applyBattleProtocolLine(view, rawLine, movesById, itemsByClean = null, abilitiesByClean = null) {
  if (!rawLine || !rawLine.startsWith("|")) return { fx: null, delayMs: 0 };
  const parts = rawLine.split("|");
  const cmd = parts[1];

  if (cmd === "poke") {
    const sideKey = parts[2] === "p2" ? "p2" : "p1";
    const details = parts[3] || "";
    const speciesName = details.split(",")[0].trim();
    const lvlMatch = details.match(/L(\d+)/);
    const level = lvlMatch ? Number(lvlMatch[1]) : 100;
    const gender = /,\s*M\b/.test(details) ? "♂" : /,\s*F\b/.test(details) ? "♀" : "";
    const hasItem = (parts[4] || "").trim().toLowerCase() === "item";
    const sid = toShowdownSpriteId(details);
    if (!Array.isArray(view[sideKey].previewTeam)) {
      view[sideKey].previewTeam = [];
    }
    if (speciesName) {
      view[sideKey].previewTeam.push({
        slot: view[sideKey].previewTeam.length + 1,
        species: speciesName,
        spriteId: sid,
        level,
        gender,
        hasItem,
      });
      if (!view[sideKey].roster[speciesName]) {
        view[sideKey].roster[speciesName] = {
          species: speciesName,
          spriteId: sid,
          level,
          gender,
          hasItem,
          hpPct: 100,
          fainted: false,
          status: "",
          moves: [],
        };
      }
    }
    return { fx: null, delayMs: 0 };
  }

  if (cmd === "teampreview") {
    view.inTeamPreview = true;
    return { fx: null, delayMs: 0 };
  }

  if (cmd === "start") {
    view.inTeamPreview = false;
    return { fx: null, delayMs: 0 };
  }

  if (cmd === "turn") {
    view.inTeamPreview = false;
    view.turn = Number(parts[2]) || view.turn + 1;
    view.log.push({ kind: "turn", text: `— Turno ${view.turn} —` });
    return { fx: null, delayMs: 240 };
  }

  if (cmd === "switch" || cmd === "drag" || cmd === "replace") {
    view.inTeamPreview = false;
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const details = parts[3] || "";
    const speciesName = details.split(",")[0].trim();
    const lvlMatch = details.match(/L(\d+)/);
    const level = lvlMatch ? Number(lvlMatch[1]) : 100;
    const gender = /,\s*M\b/.test(details) ? "♂" : /,\s*F\b/.test(details) ? "♀" : "";
    const cond = parseHpCondition(parts[4]);
    const sid = toShowdownSpriteId(details);

    const prevRoster = view[sideKey].roster[speciesName] || { moves: [] };
    const monObj = {
      ident: parts[2],
      name: displayName,
      species: speciesName,
      spriteId: sid,
      level,
      gender,
      ...cond,
      teraType: prevRoster.teraType || "",
      boosts: {},
      volatiles: [],
    };
    view[sideKey].active = monObj;
    view[sideKey].roster[speciesName] = {
      ...prevRoster,
      species: speciesName,
      spriteId: sid,
      level,
      hpPct: cond.hpPct,
      fainted: cond.fainted,
      status: cond.status,
    };
    view.log.push({
      kind: "info",
      text: `${view[sideKey].name} sacó a ${displayName} (${speciesName} L${level}).`,
    });
    return { fx: { type: "switch", side: sideKey }, delayMs: 420 };
  }

  if (cmd === "detailschange" || cmd === "-formechange") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const details = parts[3] || "";
    const newSpecies = details.split(",")[0].trim();
    const newSid = toShowdownSpriteId(details);
    const active = view[sideKey].active;
    if (active && newSpecies) {
      const oldSpecies = active.species;
      const oldRoster = view[sideKey].roster[oldSpecies] || { moves: [] };
      active.species = newSpecies;
      active.spriteId = newSid;
      if (oldSpecies && oldSpecies !== newSpecies && cmd === "detailschange") {
        delete view[sideKey].roster[oldSpecies];
      }
      view[sideKey].roster[newSpecies] = {
        ...oldRoster,
        species: newSpecies,
        spriteId: newSid,
        level: active.level,
        hpPct: active.hpPct,
        fainted: active.fainted,
        status: active.status,
      };
    }
    const isMega = /-mega\b|-megax\b|-megay\b|-primal\b|-ultra\b/i.test(newSid);
    return {
      fx: { type: isMega ? "mega" : "forme", side: sideKey, species: newSpecies },
      delayMs: isMega ? 780 : 480,
    };
  }

  if (cmd === "-mega" || cmd === "-primal" || cmd === "-burst") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const label = cmd === "-primal" ? "Regresión Primigenia" : cmd === "-burst" ? "Ultraexplosión" : "Megaevolución";
    view.log.push({
      kind: "eff",
      text: `🧬 ¡${getDisplayNameFromIdent(parts[2])} activó ${label}!`,
    });
    return { fx: { type: "mega", side: sideKey }, delayMs: 420 };
  }

  if (cmd === "-terastallize") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const teraType = parts[3] || "";
    if (view[sideKey].active) {
      view[sideKey].active.teraType = teraType;
      const sp = view[sideKey].active.species;
      if (view[sideKey].roster[sp]) view[sideKey].roster[sp].teraType = teraType;
    }
    view.log.push({
      kind: "eff",
      text: `💎 ¡${getDisplayNameFromIdent(parts[2])} se teracristalizó a tipo ${teraType}!`,
    });
    return { fx: { type: "tera", side: sideKey, teraType }, delayMs: 650 };
  }

  if (cmd === "move") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const mvRaw = parts[3] || "";
    const mvKey = String(mvRaw || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const mvObj = movesById ? movesById.get(mvKey) : null;
    const mvEs = mvObj?.nameEs || mvRaw;
    const active = view[sideKey].active;
    if (active && view[sideKey].roster[active.species]) {
      const rm = view[sideKey].roster[active.species].moves || [];
      if (!rm.includes(mvEs)) rm.push(mvEs);
      view[sideKey].roster[active.species].moves = rm;
    }
    view.log.push({ kind: "move", text: `${displayName} usó ${mvEs}!` });
    return {
      fx: {
        type: "move",
        side: sideKey,
        moveType: mvObj?.type || "Normal",
        moveCat: mvObj?.cat || "Physical",
        moveName: mvEs,
      },
      delayMs: 520,
    };
  }

  if (cmd === "-damage" || cmd === "-heal" || cmd === "-sethp") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const cond = parseHpCondition(parts[3]);
    const active = view[sideKey].active;
    const prevPct = active ? active.hpPct : 100;
    const meta = resolveFromMeta(view, parts, sideKey, itemsByClean, abilitiesByClean);
    const reason = meta.reason;
    const reasonSuffix = reason ? ` por ${reason}` : "";

    if (active) {
      Object.assign(active, cond);
      const prevR = view[sideKey].roster[active.species] || { moves: [] };
      view[sideKey].roster[active.species] = {
        ...prevR,
        species: active.species,
        spriteId: active.spriteId,
        level: active.level,
        hpPct: cond.hpPct,
        fainted: cond.fainted,
        status: cond.status,
      };
    }

    if (cmd === "-damage" || (cmd === "-sethp" && cond.hpPct < prevPct)) {
      const lost = Math.max(0, prevPct - cond.hpPct);
      view.log.push({
        kind: "dmg",
        text: `(${getDisplayNameFromIdent(parts[2])} perdió ${lost}% de PS${reasonSuffix} → ${cond.hpPct}%).`,
      });
      return {
        fx: { type: "damage", side: sideKey, delta: lost, pct: cond.hpPct, reason },
        delayMs: 560,
      };
    }

    const gained = Math.max(0, cond.hpPct - prevPct);
    view.log.push({
      kind: "info",
      text: `💚 ${getDisplayNameFromIdent(parts[2])} recuperó PS${reasonSuffix} (${cond.hpPct}%).`,
    });
    return {
      fx: gained > 0 ? { type: "heal", side: sideKey, delta: gained, pct: cond.hpPct, reason } : null,
      delayMs: 500,
    };
  }

  if (cmd === "-sidestart") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const condName = String(parts[3] || "").replace(/^move:\s*/i, "").trim();
    if (condName) {
      const cur = view[sideKey].sideConditions[condName] || 0;
      const maxLayers = condName === "Spikes" ? 3 : condName === "Toxic Spikes" ? 2 : 1;
      view[sideKey].sideConditions[condName] = Math.min(maxLayers, cur + 1);
      const lbl = SIDE_COND_ES[condName] || condName;
      view.log.push({ kind: "info", text: `Campo (${view[sideKey].name}): ${lbl} activo.` });
    }
    return { fx: { type: "hazard", side: sideKey }, delayMs: 360 };
  }

  if (cmd === "-sideend") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const condName = String(parts[3] || "").replace(/^move:\s*/i, "").trim();
    if (condName) {
      delete view[sideKey].sideConditions[condName];
      const lbl = SIDE_COND_ES[condName] || condName;
      view.log.push({ kind: "info", text: `Campo (${view[sideKey].name}): desapareció ${lbl}.` });
    }
    return { fx: null, delayMs: 260 };
  }

  if (cmd === "-fieldstart") {
    const raw = String(parts[2] || "").replace(/^move:\s*/i, "").trim();
    const lbl = FIELD_ES[raw] || raw;
    if (lbl && !view.fieldEffects.includes(lbl)) {
      // Replace previous terrain if a new terrain starts
      if (raw.includes("Terrain")) {
        view.fieldEffects = view.fieldEffects.filter((f) => !f.includes("Campo "));
      }
      view.fieldEffects.push(lbl);
    }
    view.log.push({ kind: "info", text: `🌐 Efecto de campo: ${lbl} activo.` });
    return { fx: null, delayMs: 320 };
  }

  if (cmd === "-fieldend") {
    const raw = String(parts[2] || "").replace(/^move:\s*/i, "").trim();
    const lbl = FIELD_ES[raw] || raw;
    view.fieldEffects = view.fieldEffects.filter((f) => f !== lbl);
    view.log.push({ kind: "info", text: `🌐 Terminó ${lbl}.` });
    return { fx: null, delayMs: 220 };
  }

  if (cmd === "-start") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const raw = String(parts[3] || "").replace(/^move:\s*/i, "").trim();
    const lbl = VOLATILE_ES[raw] || (raw.startsWith("perish") ? `🎵 Canto (${raw.slice(6)})` : "");
    if (lbl && view[sideKey].active) {
      if (!Array.isArray(view[sideKey].active.volatiles)) view[sideKey].active.volatiles = [];
      if (!view[sideKey].active.volatiles.includes(lbl)) {
        view[sideKey].active.volatiles.push(lbl);
      }
      view.log.push({ kind: "info", text: `${getDisplayNameFromIdent(parts[2])}: ${lbl}.` });
    }
    return { fx: null, delayMs: 260 };
  }

  if (cmd === "-end") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const raw = String(parts[3] || "").replace(/^move:\s*/i, "").trim();
    const lbl = VOLATILE_ES[raw] || "";
    if (lbl && view[sideKey].active && Array.isArray(view[sideKey].active.volatiles)) {
      view[sideKey].active.volatiles = view[sideKey].active.volatiles.filter((v) => v !== lbl);
    }
    return { fx: null, delayMs: 180 };
  }

  if (cmd === "-ability") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const rawAb = parts[3] || "";
    const abEs = translateAbilityName(rawAb, abilitiesByClean);
    const active = view[sideKey]?.active;
    if (active && view[sideKey]?.roster[active.species]) {
      view[sideKey].roster[active.species].revealedAbility = rawAb;
    }
    view.log.push({ kind: "info", text: `⚡ [${abEs}] ${displayName} activó ${abEs}.` });
    return { fx: { type: "ability", side: sideKey, label: `⚡ ${abEs}` }, delayMs: 480 };
  }

  if (cmd === "-item") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const rawItem = parts[3] || "";
    const itemEs = translateItemName(rawItem, itemsByClean);
    const active = view[sideKey]?.active;
    if (active && view[sideKey]?.roster[active.species]) {
      view[sideKey].roster[active.species].revealedItem = rawItem;
      view[sideKey].roster[active.species].consumedItem = false;
    }
    view.log.push({ kind: "info", text: `🎒 ${displayName} lleva ${itemEs}.` });
    return { fx: { type: "item", side: sideKey, label: `🎒 ${itemEs}` }, delayMs: 420 };
  }

  if (cmd === "-enditem") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const rawItem = parts[3] || "";
    const itemEs = translateItemName(rawItem, itemsByClean);
    const active = view[sideKey]?.active;
    if (active && view[sideKey]?.roster[active.species]) {
      view[sideKey].roster[active.species].revealedItem = rawItem;
      view[sideKey].roster[active.species].consumedItem = true;
    }
    const isEat = parts.some((p) => p === "[eat]");
    const meta = resolveFromMeta(view, parts, sideKey, itemsByClean, abilitiesByClean);
    let verb = "consumió";
    if (isEat) verb = "se comió";
    else if (meta.raw && /knock\s*off|thief|covet|trick|switcheroo/i.test(meta.raw)) verb = "perdió";
    view.log.push({ kind: "info", text: `🎒 ${displayName} ${verb} ${itemEs}!` });
    return { fx: { type: "item", side: sideKey, label: `🎒 ${itemEs}` }, delayMs: 480 };
  }

  if (cmd === "-activate") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const rawEff = parts[3] || "";
    const active = view[sideKey]?.active;
    if (/^ability:/i.test(rawEff)) {
      const rawAb = rawEff.replace(/^ability:\s*/i, "").trim();
      const abEs = translateAbilityName(rawAb, abilitiesByClean);
      if (active && view[sideKey]?.roster[active.species]) {
        view[sideKey].roster[active.species].revealedAbility = rawAb;
      }
      view.log.push({ kind: "info", text: `⚡ [${abEs}] Se activó ${abEs} de ${displayName}!` });
      return { fx: { type: "ability", side: sideKey, label: `⚡ ${abEs}` }, delayMs: 460 };
    }
    if (/^item:/i.test(rawEff)) {
      const rawItem = rawEff.replace(/^item:\s*/i, "").trim();
      const itemEs = translateItemName(rawItem, itemsByClean);
      if (active && view[sideKey]?.roster[active.species]) {
        view[sideKey].roster[active.species].revealedItem = rawItem;
      }
      view.log.push({ kind: "info", text: `🎒 ${displayName} activó ${itemEs}!` });
      return { fx: { type: "item", side: sideKey, label: `🎒 ${itemEs}` }, delayMs: 460 };
    }
    const cleanEff = rawEff.replace(/^move:\s*/i, "").trim();
    if (cleanEff) {
      view.log.push({ kind: "info", text: `✨ ${displayName}: se activó ${cleanEff}.` });
    }
    return { fx: null, delayMs: 260 };
  }

  if (cmd === "-supereffective") {
    view.log.push({ kind: "eff", text: "🔥 ¡Es supereficaz!" });
    return { fx: null, delayMs: 180 };
  }
  if (cmd === "-resisted") {
    view.log.push({ kind: "info", text: "🛡️ No es muy eficaz…" });
    return { fx: null, delayMs: 160 };
  }
  if (cmd === "-immune") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const displayName = getDisplayNameFromIdent(parts[2]);
    const meta = resolveFromMeta(view, parts, sideKey, itemsByClean, abilitiesByClean);
    if (meta.kind === "ability" && meta.reason) {
      view.log.push({ kind: "info", text: `🛡️ ¡No afecta a ${displayName} (${meta.reason})!` });
      return { fx: { type: "ability", side: sideKey, label: `⚡ ${meta.reason}` }, delayMs: 460 };
    }
    if (meta.kind === "item" && meta.reason) {
      view.log.push({ kind: "info", text: `🛡️ ¡No afecta a ${displayName} (${meta.reason})!` });
      return { fx: { type: "item", side: sideKey, label: `🎒 ${meta.reason}` }, delayMs: 460 };
    }
    view.log.push({ kind: "info", text: `🚫 No afecta a ${displayName}.` });
    return { fx: null, delayMs: 260 };
  }
  if (cmd === "-crit") {
    view.log.push({ kind: "eff", text: "💥 ¡Golpe crítico!" });
    return { fx: null, delayMs: 180 };
  }
  if (cmd === "-miss") {
    view.log.push({ kind: "info", text: "💨 ¡El ataque falló!" });
    return { fx: null, delayMs: 320 };
  }
  if (cmd === "-fail") {
    view.log.push({ kind: "info", text: "⚠️ Pero falló…" });
    return { fx: null, delayMs: 260 };
  }
  if (cmd === "cant") {
    const reason = parts[3] || "";
    const mapCant = { par: "está paralizado", slp: "está dormido", frz: "está congelado", flinch: "retrocedió" };
    view.log.push({
      kind: "status",
      text: `⚠️ ${getDisplayNameFromIdent(parts[2])} no pudo moverse (${mapCant[reason] || reason}).`,
    });
    return { fx: null, delayMs: 420 };
  }

  if (cmd === "-status") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const st = String(parts[3] || "").toUpperCase();
    if (view[sideKey].active) {
      view[sideKey].active.status = st;
      const sp = view[sideKey].active.species;
      if (view[sideKey].roster[sp]) view[sideKey].roster[sp].status = st;
    }
    const STATUS_ES_MSG = {
      TOX: "quedó gravemente envenenado (TOX)",
      PSN: "quedó envenenado (PSN)",
      BRN: "sufrió una quemadura (BRN)",
      PAR: "quedó paralizado (PAR)",
      SLP: "se quedó dormido (SLP)",
      FRZ: "quedó congelado (FRZ)",
    };
    const statusMsg = STATUS_ES_MSG[st] || `sufrió estado ${st}`;
    view.log.push({
      kind: "status",
      text: `⚠️ ${getDisplayNameFromIdent(parts[2])} ${statusMsg}.`,
    });
    return { fx: { type: "boost", side: sideKey, dir: "down", label: st }, delayMs: 420 };
  }

  if (cmd === "-curestatus") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    if (view[sideKey].active) {
      view[sideKey].active.status = "";
      const sp = view[sideKey].active.species;
      if (view[sideKey].roster[sp]) view[sideKey].roster[sp].status = "";
    }
    view.log.push({ kind: "info", text: `✨ ${getDisplayNameFromIdent(parts[2])} se curó de su estado.` });
    return { fx: null, delayMs: 280 };
  }

  if (cmd === "-boost" || cmd === "-unboost" || cmd === "-setboost") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const statKey = parts[3];
    const amt = Number(parts[4]) || 1;
    const delta = cmd === "-setboost" ? amt : (cmd === "-boost" ? 1 : -1) * amt;
    if (view[sideKey].active) {
      const cur = view[sideKey].active.boosts[statKey] || 0;
      view[sideKey].active.boosts[statKey] =
        cmd === "-setboost" ? Math.max(-6, Math.min(6, amt)) : Math.max(-6, Math.min(6, cur + delta));
    }
    const lbl = STAT_ES_SHORT[statKey] || statKey;
    view.log.push({
      kind: "info",
      text: `${delta > 0 ? "📈" : "📉"} ${getDisplayNameFromIdent(parts[2])} ${
        delta > 0 ? "subió" : "bajó"
      } ${lbl} (${delta > 0 ? `+${delta}` : delta}).`,
    });
    return {
      fx: {
        type: "boost",
        side: sideKey,
        dir: delta > 0 ? "up" : "down",
        label: `${delta > 0 ? "▲" : "▼"} ${lbl}`,
      },
      delayMs: 400,
    };
  }

  if (cmd === "-clearboost" || cmd === "-clearallboost") {
    if (cmd === "-clearallboost") {
      if (view.p1.active) view.p1.active.boosts = {};
      if (view.p2.active) view.p2.active.boosts = {};
      view.log.push({ kind: "info", text: "🔄 Se eliminaron todos los cambios de características." });
    } else {
      const sideKey = getSideKeyFromIdent(parts[2]);
      if (view[sideKey].active) view[sideKey].active.boosts = {};
    }
    return { fx: null, delayMs: 260 };
  }

  if (cmd === "-weather") {
    view.weather = WEATHER_ES[parts[2]] ?? parts[2] ?? "";
    return { fx: null, delayMs: 220 };
  }

  if (cmd === "faint") {
    const sideKey = getSideKeyFromIdent(parts[2]);
    const active = view[sideKey].active;
    if (active) {
      active.hpCur = 0;
      active.hpPct = 0;
      active.fainted = true;
      view[sideKey].roster[active.species] = {
        ...(view[sideKey].roster[active.species] || {}),
        species: active.species,
        spriteId: active.spriteId,
        level: active.level,
        hpPct: 0,
        fainted: true,
        status: "",
      };
    }
    view.log.push({ kind: "faint", text: `💀 ¡${getDisplayNameFromIdent(parts[2])} se debilitó!` });
    return { fx: { type: "faint", side: sideKey }, delayMs: 620 };
  }

  if (cmd === "win") {
    view.ended = true;
    view.winner = parts[2] || "";
    view.log.push({ kind: "win", text: `🏆 ¡${view.winner} ha ganado el combate!` });
    return { fx: null, delayMs: 300 };
  }

  if (cmd === "tie") {
    view.ended = true;
    view.winner = "Empate";
    view.log.push({ kind: "win", text: "🤝 El combate terminó en empate." });
    return { fx: null, delayMs: 300 };
  }

  return { fx: null, delayMs: 0 };
}

export function applyBattleProtocolChunk(view, chunk, movesById, itemsByClean = null, abilitiesByClean = null) {
  const lines = String(chunk || "").split("\n");
  for (const rawLine of lines) {
    if (!rawLine.startsWith("|")) continue;
    view.protocolLines.push(rawLine);
    applyBattleProtocolLine(view, rawLine, movesById, itemsByClean, abilitiesByClean);
  }
  if (view.log.length > 160) {
    view.log = view.log.slice(-160);
  }
}

export async function createShowdownBattleSession({
  formatId,
  formatLabel,
  p1Name,
  p2Name,
  p1PackedTeam = null,
  p2PackedTeam = null,
  vsAi = true,
  teamPreview = true,
  movesById,
  itemsByClean = null,
  abilitiesByClean = null,
  onViewUpdate,
  onP1Request,
  onP2Request,
  onP1Error = null,
  onP2Error = null,
}) {
  const { sim } = await loadShowdownEngine();
  const BattleStreamCtor = sim.BattleStreams?.BattleStream || sim.BattleStream;
  const getPlayerStreamsFn = sim.BattleStreams?.getPlayerStreams || sim.getPlayerStreams;
  const stream = new BattleStreamCtor();
  const streams = getPlayerStreamsFn(stream);
  const view = createBattleViewState(p1Name, p2Name, formatLabel);
  let destroyed = false;
  let p1Rqid = 0;
  let p2Rqid = 0;
  let lastP1Req = null;
  let lastP2Req = null;

  // Prepare teams
  let p1Team = p1PackedTeam;
  let p2Team = p2PackedTeam;

  if (!p1Team) {
    p1Team = sim.Teams.pack(sim.Teams.generate(formatId === "gen9customgame" ? "gen9randombattle" : formatId));
  }
  if (!p2Team) {
    p2Team = sim.Teams.pack(sim.Teams.generate(formatId === "gen9customgame" ? "gen9randombattle" : formatId));
  }

  // Read omniscient log stream for shared visual battlefield
  (async () => {
    for await (const chunk of streams.omniscient) {
      if (destroyed) break;
      applyBattleProtocolChunk(view, chunk, movesById, itemsByClean, abilitiesByClean);
      onViewUpdate?.(view);
    }
  })();

  // Read P1 private stream for P1 request JSON and choice errors
  (async () => {
    for await (const chunk of streams.p1) {
      if (destroyed) break;
      for (const line of chunk.split("\n")) {
        if (line.startsWith("|request|")) {
          const raw = line.slice(9).trim();
          if (raw) {
            try {
              const req = JSON.parse(raw);
              req.rqid = ++p1Rqid;
              lastP1Req = req;
              onP1Request?.(req);
            } catch {}
          }
        } else if (line.startsWith("|error|")) {
          const errMsg = line.slice(7).trim();
          onP1Error?.(errMsg);
          if (lastP1Req) {
            const retryReq = { ...lastP1Req, rqid: ++p1Rqid, choiceError: errMsg };
            lastP1Req = retryReq;
            onP1Request?.(retryReq);
          }
        }
      }
    }
  })();

  // P2: AI or Online Guest
  if (vsAi) {
    const ai = new sim.RandomPlayerAI(streams.p2);
    void ai.start();
  } else {
    (async () => {
      for await (const chunk of streams.p2) {
        if (destroyed) break;
        for (const line of chunk.split("\n")) {
          if (line.startsWith("|request|")) {
            const raw = line.slice(9).trim();
            if (raw) {
              try {
                const req = JSON.parse(raw);
                req.rqid = ++p2Rqid;
                lastP2Req = req;
                onP2Request?.(req);
              } catch {}
            }
          } else if (line.startsWith("|error|")) {
            const errMsg = line.slice(7).trim();
            onP2Error?.(errMsg);
            if (lastP2Req) {
              const retryReq = { ...lastP2Req, rqid: ++p2Rqid, choiceError: errMsg };
              lastP2Req = retryReq;
              onP2Request?.(retryReq);
            }
          }
        }
      }
    })();
  }

  // Kick off the official Showdown battle!
  const fmtInfo = sim.Dex?.formats?.get?.(formatId);
  const ruleset = Array.isArray(fmtInfo?.ruleset) ? fmtInfo.ruleset : [];
  const hasBuiltInTp = ruleset.some((r) => /team\s*preview/i.test(r));
  let effectiveFormatId = formatId;
  if (!String(formatId).includes("@@@")) {
    if (teamPreview && !hasBuiltInTp) effectiveFormatId = `${formatId}@@@Team Preview`;
    else if (!teamPreview && hasBuiltInTp) effectiveFormatId = `${formatId}@@@-Team Preview`;
  }
  const spec = { formatid: effectiveFormatId };
  const p1spec = { name: p1Name, team: p1Team };
  const p2spec = { name: p2Name, team: p2Team };

  void streams.omniscient.write(
    `>start ${JSON.stringify(spec)}\n` +
      `>player p1 ${JSON.stringify(p1spec)}\n` +
      `>player p2 ${JSON.stringify(p2spec)}`
  );

  return {
    getView: () => view,
    submitP1Choice: (choice) => {
      if (!destroyed) void streams.p1.write(choice);
    },
    submitP2Choice: (choice) => {
      if (!destroyed) void streams.p2.write(choice);
    },
    forfeit: (side = "p1") => {
      if (!destroyed) void streams.omniscient.write(`>forcelose ${side}`);
    },
    destroy: () => {
      destroyed = true;
      try {
        stream.destroy();
      } catch {}
    },
  };
}
