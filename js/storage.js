import {
  GAME_TEMPLATES,
  DEFAULT_LOCKE_RULES,
  DEFAULT_WHEEL_OPTIONS,
  DEFAULT_LOCKE_MISSIONS,
} from "./constants.js";
import { calcHpStat } from "./statsCalc.js";
import { createDefaultEconomyState, normalizeEconomyState } from "./services/economyService.js";

export const LOCKE_STORAGE_KEY = "pokedata_locke_v1";

export function makeLockeUid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function buildRoutesFromTemplate(gameId) {
  const tpl =
    GAME_TEMPLATES.find((g) => g.id === gameId) ||
    GAME_TEMPLATES.find((g) => g.id === "emerald") ||
    GAME_TEMPLATES[0];
  return tpl.routes.map((name, idx) => ({
    id: `rt_${tpl.id}_${idx}`,
    name,
    speciesId: "",
    nickname: "",
    status: "pending",
    monUid: "",
  }));
}

export function createDefaultLockeState() {
  const defaultGame = GAME_TEMPLATES.find((g) => g.id === "emerald") || GAME_TEMPLATES[0]; // Esmeralda by default
  return {
    localUpdatedAt: 0,
    team: [],
    pc: [],
    graveyard: [],
    randomizerOverrides: {},
    tracker: {
      gameId: defaultGame.id,
      lives: 10,
      totalLives: 10,
      clauses: {
        dupes: true,
        shiny: true,
        setMode: true,
        strictCap: false,
      },
      badges: new Array(8).fill(false),
      levelCap: defaultGame.badges[0].cap,
      routes: buildRoutesFromTemplate(defaultGame.id),
      seedNotes: "",
    },
    social: {
      players: [
        { id: "p_1", name: "Jugador 1", lives: 10, wins: 0, losses: 0 },
        { id: "p_2", name: "Colega", lives: 10, wins: 0, losses: 0 },
      ],
      matches: [],
      rules: DEFAULT_LOCKE_RULES.map((r) => ({ ...r })),
      wheelOptions: [...DEFAULT_WHEEL_OPTIONS],
      missions: DEFAULT_LOCKE_MISSIONS.map((m) => ({ ...m })),
      events: [],
    },
    saveConfig: {
      graveyardBox: 0,
    },
    cards: {
      history: [],
      disabledIds: [],
    },
    economy: createDefaultEconomyState(),
  };
}

export function loadLockeState() {
  const base = createDefaultLockeState();
  try {
    const raw = localStorage.getItem(LOCKE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    const rawLives = Number(parsed.tracker?.lives);
    const fallbackTotal = Math.max(10, Number.isFinite(rawLives) ? rawLives : 10);
    return {
      localUpdatedAt: Math.max(0, Number(parsed.localUpdatedAt) || 0),
      team: Array.isArray(parsed.team) ? parsed.team.slice(0, 6) : base.team,
      pc: Array.isArray(parsed.pc) ? parsed.pc : base.pc,
      graveyard: Array.isArray(parsed.graveyard) ? parsed.graveyard : base.graveyard,
      randomizerOverrides:
        parsed.randomizerOverrides && typeof parsed.randomizerOverrides === "object"
          ? parsed.randomizerOverrides
          : {},
      tracker: {
        ...base.tracker,
        ...(parsed.tracker || {}),
        totalLives: Math.max(1, Number(parsed.tracker?.totalLives) || fallbackTotal),
        clauses: {
          ...base.tracker.clauses,
          ...(parsed.tracker?.clauses && typeof parsed.tracker.clauses === "object"
            ? parsed.tracker.clauses
            : {}),
        },
        badges: Array.isArray(parsed.tracker?.badges)
          ? parsed.tracker.badges.slice(0, 8)
          : base.tracker.badges,
        routes: Array.isArray(parsed.tracker?.routes)
          ? parsed.tracker.routes
          : base.tracker.routes,
      },
      social: {
        ...base.social,
        ...(parsed.social || {}),
        players: Array.isArray(parsed.social?.players)
          ? parsed.social.players
          : base.social.players,
        matches: Array.isArray(parsed.social?.matches) ? parsed.social.matches : [],
        rules: Array.isArray(parsed.social?.rules)
          ? parsed.social.rules
          : base.social.rules,
        wheelOptions: Array.isArray(parsed.social?.wheelOptions)
          ? parsed.social.wheelOptions
          : base.social.wheelOptions,
        missions: Array.isArray(parsed.social?.missions)
          ? parsed.social.missions
          : base.social.missions,
        events: Array.isArray(parsed.social?.events)
          ? parsed.social.events.slice(0, 40)
          : [],
      },
      saveConfig: {
        ...base.saveConfig,
        ...(parsed.saveConfig || {}),
      },
      cards: {
        history: Array.isArray(parsed.cards?.history) ? parsed.cards.history : [],
        disabledIds: Array.isArray(parsed.cards?.disabledIds) ? parsed.cards.disabledIds : [],
      },
      economy: normalizeEconomyState(parsed.economy),
    };
  } catch (err) {
    console.warn("No se pudo leer localStorage, usando estado inicial:", err);
    return base;
  }
}

export function saveLockeState(data, opts = {}) {
  try {
    if (opts.bumpTimestamp !== false && data && typeof data === "object") {
      data.localUpdatedAt = Date.now();
    }
    localStorage.setItem(LOCKE_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn("Error guardando estado en localStorage:", err);
  }
}

export function createEmptyMon(species, level = 5, extras = {}) {
  const lvl = Math.max(1, Math.min(100, Number(level) || 5));
  const estHp = calcHpStat(species.stats.hp, lvl, 15, 0);
  return {
    uid: extras.uid || makeLockeUid("mon"),
    pid: extras.pid || null,
    speciesId: species.id,
    nickname: extras.nickname || "",
    level: lvl,
    route: extras.route || "",
    hpCur: extras.hpCur ?? estHp,
    hpMax: extras.hpMax ?? estHp,
    nature: extras.nature ?? 0,
    ability: extras.ability || (species.abilities[0]?.name || ""),
    item: extras.item || "none",
    teraType: extras.teraType || "",
    gender: extras.gender || "",
    moves: Array.isArray(extras.moves) ? extras.moves.slice(0, 4) : [],
    ivs: extras.ivs || null,
    evs: extras.evs || null,
    realStats: extras.realStats || null,
    customTypes: extras.customTypes || null,
    customAbility: extras.customAbility || "",
    metLocation: extras.metLocation || "",
    isShiny: Boolean(extras.isShiny),
    deathCause: extras.deathCause || "",
    deathDate: extras.deathDate || "",
    deathRoute: extras.deathRoute || "",
  };
}

export function getOverrideKey(monOrSpeciesId, pid = null) {
  if (typeof monOrSpeciesId === "object" && monOrSpeciesId !== null) {
    if (monOrSpeciesId.pid) return `pid:${monOrSpeciesId.pid}`;
    return `sp:${monOrSpeciesId.speciesId}`;
  }
  return pid ? `pid:${pid}` : `sp:${monOrSpeciesId}`;
}

export function applySavedRandomizerOverride(mon, overrides) {
  if (!overrides || !mon) return mon;
  const pidKey = mon.pid ? `pid:${mon.pid}` : null;
  const spKey = `sp:${mon.speciesId}`;
  const ov = (pidKey && overrides[pidKey]) || overrides[spKey];
  if (!ov) return mon;
  return {
    ...mon,
    customTypes: Array.isArray(ov.types) && ov.types.length > 0 ? [...ov.types] : mon.customTypes,
    customAbility: typeof ov.ability === "string" && ov.ability ? ov.ability : mon.customAbility,
  };
}

export function exportStateToJsonFile(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `pokedata-locke-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importStateFromJsonText(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("El archivo JSON no tiene un formato válido.");
  }
  const base = createDefaultLockeState();
  const rawLives = Number(parsed.tracker?.lives);
  const fallbackTotal = Math.max(10, Number.isFinite(rawLives) ? rawLives : 10);
  return {
    localUpdatedAt: Math.max(0, Number(parsed.localUpdatedAt) || 0),
    team: Array.isArray(parsed.team) ? parsed.team.slice(0, 6) : base.team,
    pc: Array.isArray(parsed.pc) ? parsed.pc : base.pc,
    graveyard: Array.isArray(parsed.graveyard) ? parsed.graveyard : base.graveyard,
    randomizerOverrides:
      parsed.randomizerOverrides && typeof parsed.randomizerOverrides === "object"
        ? parsed.randomizerOverrides
        : {},
    tracker: {
      ...base.tracker,
      ...(parsed.tracker || {}),
      totalLives: Math.max(1, Number(parsed.tracker?.totalLives) || fallbackTotal),
      clauses: {
        ...base.tracker.clauses,
        ...(parsed.tracker?.clauses && typeof parsed.tracker.clauses === "object"
          ? parsed.tracker.clauses
          : {}),
      },
      badges: Array.isArray(parsed.tracker?.badges)
        ? parsed.tracker.badges.slice(0, 8)
        : base.tracker.badges,
      routes: Array.isArray(parsed.tracker?.routes)
        ? parsed.tracker.routes
        : base.tracker.routes,
    },
    social: {
      ...base.social,
      ...(parsed.social || {}),
      players: Array.isArray(parsed.social?.players)
        ? parsed.social.players
        : base.social.players,
      matches: Array.isArray(parsed.social?.matches) ? parsed.social.matches : [],
      rules: Array.isArray(parsed.social?.rules)
        ? parsed.social.rules
        : base.social.rules,
      wheelOptions: Array.isArray(parsed.social?.wheelOptions)
        ? parsed.social.wheelOptions
        : base.social.wheelOptions,
      missions: Array.isArray(parsed.social?.missions)
        ? parsed.social.missions
        : base.social.missions,
      events: Array.isArray(parsed.social?.events)
        ? parsed.social.events.slice(0, 40)
        : [],
    },
    saveConfig: { ...base.saveConfig, ...(parsed.saveConfig || {}) },
    cards: {
      history: Array.isArray(parsed.cards?.history) ? parsed.cards.history : [],
      disabledIds: Array.isArray(parsed.cards?.disabledIds) ? parsed.cards.disabledIds : [],
    },
    economy: normalizeEconomyState(parsed.economy),
  };
}
