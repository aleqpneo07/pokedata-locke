/**
 * Lógica de negocio para Economía de Sala, Tienda, Inventario, Minijuegos,
 * Misiones Autoverificadas, Reto Diario (4 modos) e Intercambios Web.
 */

import {
  POOL_MINTS_21,
  POOL_COMP_COMMON,
  POOL_COMP_RARE,
  POOL_COMP_LEGENDARY,
  POOL_EVO_ITEMS,
  POOL_EGG_SPECIES,
  LEGENDARY_MYTHICAL_NUMS,
  SHOP_CATALOG,
  ROULETTE_PRIZES,
  SCRATCH_PRIZES,
  GACHAPON_LETTERS,
  AUTO_MISSIONS_CATALOG,
} from "../data/economyCatalog.js";
import { createEmptyMon, makeLockeUid } from "../storage.js";
import { cachedFetchJson } from "./cacheService.js";

export function createDefaultEconomyConfig() {
  return {
    initialCoins: 100,
    coinsPerBadge: 25,
    coinsPerLeague: 100,
    coinsPerDaily: 10,
    coinsPerCard: 0,
    tokensPerBadge: 1,
    tradesUseTokens: true,
    mysteryPoolMode: "any", // "any" | "similar_bst" | "base_only"
    rouletteExtraCost: 30,
    scratchCost: 20,
    scratchFreePerDay: 0,
    gachaCost: 20,
    gachaFreePerDay: 0,
    gachaTotalCapsules: 200,
    gachaFusionRatio: 3,
    dailyCapPerGame: 0, // 0 = sin límite diario total
  };
}

export function createDefaultEconomyState() {
  const cfg = createDefaultEconomyConfig();
  return {
    coins: cfg.initialCoins,
    tokens: { general: 2, direct: 1, mystery: 1 },
    bonusSpins: 0,
    scratchTickets: 0,
    gachaLetters: { Z: 0, C: 0, B: 0, A: 0, S: 0 },
    gachaPool: { total: cfg.gachaTotalCapsules, remaining: cfg.gachaTotalCapsules },
    daily: {
      lastFreeSpinDay: "",
      lastFreeScratchDay: "",
      lastFreeGachaDay: "",
      playsToday: { day: "", roulette: 0, scratch: 0, gacha: 0 },
    },
    inventory: [],
    inventoryHistory: [],
    purchaseHistory: [],
    rewardedBadges: [],
    leagueRewarded: false,
    badgeCleanStartDeaths: 0,
    cleanStreakCount: 0,
    cleanStreakClaimedCount: 0,
    autoMissionsClaimed: {},
    tradeStats: {
      directCompleted: 0,
      mysteryCompleted: 0,
      donationsSent: 0,
      donationsReceived: 0,
    },
    tradeHistory: [],
    dailyChallenge: {
      day: "",
      modes: {
        classic: { guesses: [], solved: false },
        pixel: { guesses: [], solved: false },
        pokedex: { guesses: [], solved: false },
        silhouette: { guesses: [], solved: false },
      },
      claimed: false,
    },
    config: cfg,
  };
}

export function normalizeEconomyState(raw) {
  const base = createDefaultEconomyState();
  if (!raw || typeof raw !== "object") return base;
  const cfg = { ...base.config, ...(raw.config && typeof raw.config === "object" ? raw.config : {}) };
  const totalCaps = Math.max(10, Math.min(999, Number(raw.gachaPool?.total) || cfg.gachaTotalCapsules || 200));
  const remCaps = Math.max(0, Math.min(totalCaps, raw.gachaPool?.remaining ?? totalCaps));
  return {
    coins: Math.max(0, Number.isFinite(Number(raw.coins)) ? Number(raw.coins) : base.coins),
    tokens: {
      general: Math.max(0, Number(raw.tokens?.general) ?? base.tokens.general),
      direct: Math.max(0, Number(raw.tokens?.direct) ?? base.tokens.direct),
      mystery: Math.max(0, Number(raw.tokens?.mystery) ?? base.tokens.mystery),
    },
    bonusSpins: Math.max(0, Number(raw.bonusSpins) || 0),
    scratchTickets: Math.max(0, Number(raw.scratchTickets) || 0),
    gachaLetters: {
      Z: Math.max(0, Number(raw.gachaLetters?.Z) || 0),
      C: Math.max(0, Number(raw.gachaLetters?.C) || 0),
      B: Math.max(0, Number(raw.gachaLetters?.B) || 0),
      A: Math.max(0, Number(raw.gachaLetters?.A) || 0),
      S: Math.max(0, Number(raw.gachaLetters?.S) || 0),
    },
    gachaPool: { total: totalCaps, remaining: remCaps },
    daily: {
      lastFreeSpinDay: String(raw.daily?.lastFreeSpinDay || ""),
      lastFreeScratchDay: String(raw.daily?.lastFreeScratchDay || ""),
      lastFreeGachaDay: String(raw.daily?.lastFreeGachaDay || ""),
      playsToday: {
        day: String(raw.daily?.playsToday?.day || ""),
        roulette: Math.max(0, Number(raw.daily?.playsToday?.roulette) || 0),
        scratch: Math.max(0, Number(raw.daily?.playsToday?.scratch) || 0),
        gacha: Math.max(0, Number(raw.daily?.playsToday?.gacha) || 0),
      },
    },
    inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
    inventoryHistory: Array.isArray(raw.inventoryHistory) ? raw.inventoryHistory.slice(0, 80) : [],
    purchaseHistory: Array.isArray(raw.purchaseHistory) ? raw.purchaseHistory.slice(0, 100) : [],
    rewardedBadges: Array.isArray(raw.rewardedBadges) ? raw.rewardedBadges : [],
    leagueRewarded: Boolean(raw.leagueRewarded),
    badgeCleanStartDeaths: Math.max(0, Number(raw.badgeCleanStartDeaths) || 0),
    cleanStreakCount: Math.max(0, Number(raw.cleanStreakCount) || 0),
    cleanStreakClaimedCount: Math.max(0, Number(raw.cleanStreakClaimedCount) || 0),
    autoMissionsClaimed:
      raw.autoMissionsClaimed && typeof raw.autoMissionsClaimed === "object"
        ? { ...raw.autoMissionsClaimed }
        : {},
    tradeStats: {
      directCompleted: Math.max(0, Number(raw.tradeStats?.directCompleted) || 0),
      mysteryCompleted: Math.max(0, Number(raw.tradeStats?.mysteryCompleted) || 0),
      donationsSent: Math.max(0, Number(raw.tradeStats?.donationsSent) || 0),
      donationsReceived: Math.max(0, Number(raw.tradeStats?.donationsReceived) || 0),
    },
    tradeHistory: Array.isArray(raw.tradeHistory) ? raw.tradeHistory.slice(0, 80) : [],
    dailyChallenge: {
      day: String(raw.dailyChallenge?.day || ""),
      modes: {
        classic: {
          guesses: Array.isArray(raw.dailyChallenge?.modes?.classic?.guesses) ? raw.dailyChallenge.modes.classic.guesses : [],
          solved: Boolean(raw.dailyChallenge?.modes?.classic?.solved),
        },
        pixel: {
          guesses: Array.isArray(raw.dailyChallenge?.modes?.pixel?.guesses) ? raw.dailyChallenge.modes.pixel.guesses : [],
          solved: Boolean(raw.dailyChallenge?.modes?.pixel?.solved),
        },
        pokedex: {
          guesses: Array.isArray(raw.dailyChallenge?.modes?.pokedex?.guesses) ? raw.dailyChallenge.modes.pokedex.guesses : [],
          solved: Boolean(raw.dailyChallenge?.modes?.pokedex?.solved),
        },
        silhouette: {
          guesses: Array.isArray(raw.dailyChallenge?.modes?.silhouette?.guesses) ? raw.dailyChallenge.modes.silhouette.guesses : [],
          solved: Boolean(raw.dailyChallenge?.modes?.silhouette?.solved),
        },
      },
      claimed: Boolean(raw.dailyChallenge?.claimed),
    },
    config: cfg,
  };
}

export function getUtcDayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function getUtcResetCountdown(now = new Date()) {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  const diffSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const s = String(diffSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function ensureDailyReset(eco, now = new Date()) {
  const day = getUtcDayKey(now);
  if (eco.daily.playsToday.day !== day) {
    eco.daily.playsToday = { day, roulette: 0, scratch: 0, gacha: 0 };
  }
  if (eco.dailyChallenge.day !== day) {
    eco.dailyChallenge = {
      day,
      modes: {
        classic: { guesses: [], solved: false },
        pixel: { guesses: [], solved: false },
        pokedex: { guesses: [], solved: false },
        silhouette: { guesses: [], solved: false },
      },
      claimed: false,
    };
  }
  return day;
}

export function getPokemonStage(sp, byId) {
  if (!sp) return 1;
  let stage = 1;
  let cur = sp;
  const seen = new Set();
  while (cur && cur.prevo && !seen.has(cur.id)) {
    seen.add(cur.id);
    const parent = byId.get(String(cur.prevo).toLowerCase().replace(/[^a-z0-9]/g, ""));
    if (!parent) break;
    stage += 1;
    cur = parent;
  }
  return Math.min(3, stage);
}

export function isFinalEvolution(sp) {
  if (!sp) return false;
  return !Array.isArray(sp.evos) || sp.evos.length === 0;
}

export function evaluateAutoMissions(locke, byId) {
  const eco = locke.economy || createDefaultEconomyState();
  const team = Array.isArray(locke.team) ? locke.team : [];
  const pc = Array.isArray(locke.pc) ? locke.pc : [];
  const living = [...team, ...pc];

  const maxLevel = living.reduce((m, mon) => Math.max(m, Number(mon.level) || 0), 0);
  const hasShiny = living.some((mon) => Boolean(mon.isShiny));
  const hasNick = living.some((mon) => {
    const nick = String(mon.nickname || "").trim();
    if (!nick) return false;
    const sp = byId.get(mon.speciesId);
    return !sp || nick.toLowerCase() !== String(sp.name || "").toLowerCase();
  });

  // Equipo monotipo (máx Pokémon compartiendo 1 tipo)
  let bestSharedType = 0;
  if (team.length > 0) {
    const typeCounts = new Map();
    for (const mon of team) {
      const sp = byId.get(mon.speciesId);
      const types = Array.isArray(mon.customTypes) && mon.customTypes.length > 0 ? mon.customTypes : sp?.types || [];
      for (const t of new Set(types)) {
        const c = (typeCounts.get(t) || 0) + 1;
        typeCounts.set(t, c);
        if (c > bestSharedType) bestSharedType = c;
      }
    }
  }

  // Solo evoluciones finales (cuenta cuántos del equipo activo son evolución final)
  const finalEvoCount = team.reduce((acc, mon) => {
    const sp = byId.get(mon.speciesId);
    return acc + (sp && isFinalEvolution(sp) ? 1 : 0);
  }, 0);

  return AUTO_MISSIONS_CATALOG.map((mission) => {
    let current = 0;
    let met = false;
    let claimed = Boolean(eco.autoMissionsClaimed?.[mission.id]);
    let claimable = false;

    if (mission.id.startsWith("am_coll_")) {
      current = living.length;
      met = current >= mission.target;
    } else if (mission.id === "am_monotype") {
      current = bestSharedType;
      met = team.length === 6 && bestSharedType >= 6;
    } else if (mission.id === "am_shiny_coins" || mission.id === "am_shiny_revive") {
      current = hasShiny ? 1 : 0;
      met = hasShiny;
    } else if (mission.id === "am_level_35") {
      current = maxLevel;
      met = maxLevel >= 35;
    } else if (mission.id === "am_direct_trade") {
      current = eco.tradeStats.directCompleted;
      met = current >= 1;
    } else if (mission.id === "am_mystery_trade") {
      current = eco.tradeStats.mysteryCompleted;
      met = current >= 1;
    } else if (mission.id === "am_nickname") {
      current = hasNick ? 1 : 0;
      met = hasNick;
    } else if (mission.id === "am_final_evos") {
      current = finalEvoCount;
      met = team.length === 6 && finalEvoCount === 6;
    } else if (mission.id === "am_clean_streak") {
      const avail = Math.max(0, eco.cleanStreakCount - eco.cleanStreakClaimedCount);
      current = avail;
      met = avail > 0;
      claimed = false;
    }

    claimable = met && !claimed;
    return {
      mission,
      current,
      target: mission.target,
      met,
      claimed,
      claimable,
      claimedCount: mission.id === "am_clean_streak" ? eco.cleanStreakClaimedCount : claimed ? 1 : 0,
    };
  });
}

export function getEconomyNotificationCount(locke, byId) {
  const eco = locke.economy;
  if (!eco) return 0;
  const missionsReady = evaluateAutoMissions(locke, byId).filter((r) => r.claimable).length;
  const dc = eco.dailyChallenge;
  const day = getUtcDayKey();
  const solvedCount =
    dc.day === day
      ? ["classic", "pixel", "pokedex", "silhouette"].filter((k) => dc.modes[k]?.solved).length
      : 0;
  const dailyReady = dc.day === day && solvedCount === 4 && !dc.claimed ? 1 : 0;
  const badgeCnt = Array.isArray(locke.tracker?.badges) ? locke.tracker.badges.filter(Boolean).length : 0;
  const leagueReady = badgeCnt >= 8 && !eco.leagueRewarded && (Number(eco.config?.coinsPerLeague) || 0) > 0 ? 1 : 0;
  return missionsReady + dailyReady + leagueReady;
}

function _ecoSvcHash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function _ecoSvcMulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyChallengeTargets(dayKey, salt, allPokemon) {
  const pool = allPokemon.filter((p) => !p.forme && p.num >= 1 && p.num <= 1025);
  if (pool.length < 4) {
    return {
      classic: pool[0] || allPokemon[0],
      pixel: pool[1] || allPokemon[0],
      pokedex: pool[2] || allPokemon[0],
      silhouette: pool[3] || allPokemon[0],
    };
  }
  const rng = _ecoSvcMulberry32(_ecoSvcHash32(`${dayKey}|${salt || "local"}`));
  const picked = [];
  const used = new Set();
  while (picked.length < 4) {
    const idx = Math.floor(rng() * pool.length);
    const cand = pool[idx];
    if (!used.has(cand.id)) {
      used.add(cand.id);
      picked.push(cand);
    }
  }
  return {
    classic: picked[0],
    pixel: picked[1],
    pokedex: picked[2],
    silhouette: picked[3],
  };
}

export function compareClassicGuess(guessSp, targetSp, byId) {
  const gt1 = guessSp.types[0] || "";
  const gt2 = guessSp.types[1] || "Ninguno";
  const tt1 = targetSp.types[0] || "";
  const tt2 = targetSp.types[1] || "Ninguno";

  const type1State = gt1 === tt1 ? "match" : gt1 === tt2 ? "partial" : "miss";
  const type2State = gt2 === tt2 ? "match" : gt2 !== "Ninguno" && gt2 === tt1 ? "partial" : "miss";

  const gStage = getPokemonStage(guessSp, byId);
  const tStage = getPokemonStage(targetSp, byId);

  const numCmp = (a, b) => ({
    val: a,
    state: a === b ? "match" : "miss",
    dir: a === b ? "" : a < b ? "up" : "down",
  });

  return {
    gen: numCmp(Number(guessSp.gen) || 1, Number(targetSp.gen) || 1),
    type1: { val: gt1, state: type1State },
    type2: { val: gt2, state: type2State },
    stage: numCmp(gStage, tStage),
    bst: numCmp(Number(guessSp.bst) || 0, Number(targetSp.bst) || 0),
    heightm: numCmp(Number(guessSp.heightm) || 0, Number(targetSp.heightm) || 0),
    weightkg: numCmp(Number(guessSp.weightkg) || 0, Number(targetSp.weightkg) || 0),
  };
}

function _ecoSvcMaskName(text, sp) {
  let out = String(text || "").replace(/[\f\n\r]+/g, " ").replace(/\s+/g, " ").trim();
  const names = [sp?.name, sp?.nameEs, sp?.baseSpecies].filter(Boolean);
  for (const n of names) {
    const escaped = String(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "gi"), "█████");
  }
  return out;
}

export async function fetchDailyPokedexClue(sp) {
  if (!sp) return "Sin descripción disponible.";
  const fallback = `Especie introducida en la Generación ${sp.gen}. Destaca con un total de estadísticas base de ${sp.bst}, una altura media de ${sp.heightm} m y un peso aproximado de ${sp.weightkg} kg.`;
  if (typeof location !== "undefined" && location.protocol === "file:") {
    return fallback;
  }
  try {
    const data = await cachedFetchJson(
      `https://pokeapi.co/api/v2/pokemon-species/${sp.num}`,
      1000 * 60 * 60 * 24 * 14
    );
    const entries = Array.isArray(data?.flavor_text_entries) ? data.flavor_text_entries : [];
    const es = entries.find((e) => e.language?.name === "es");
    const en = entries.find((e) => e.language?.name === "en");
    const raw = (es || en)?.flavor_text;
    if (raw) return _ecoSvcMaskName(raw, sp);
  } catch {
    // Fallback offline silencioso
  }
  return fallback;
}

export function getPreviewPoolItems(poolKey, moves = []) {
  if (poolKey === "mints21") return POOL_MINTS_21;
  if (poolKey === "compCommon") return POOL_COMP_COMMON;
  if (poolKey === "compRare") return POOL_COMP_RARE;
  if (poolKey === "compLegendary") return POOL_COMP_LEGENDARY;
  if (poolKey === "compAll") return [...POOL_COMP_COMMON, ...POOL_COMP_RARE, ...POOL_COMP_LEGENDARY];
  if (poolKey === "evoItems") return POOL_EVO_ITEMS;
  if (poolKey === "tms") {
    return moves
      .filter((m) => (Number(m.basePower) || 0) >= 60 || m.category === "Status")
      .slice(0, 60)
      .map((m) => ({ id: m.id, name: `MT ${m.nameEs || m.name}`, type: m.type }));
  }
  return [];
}

export function createInventoryEntryFromShopItem(shopItem) {
  return {
    uid: makeLockeUid("inv"),
    itemId: shopItem.id,
    name: shopItem.name,
    pocket: shopItem.pocket,
    action: shopItem.action || "bag",
    directEffect: Boolean(shopItem.directEffect),
    webOnly: Boolean(shopItem.webOnly),
    bb2ItemId: shopItem.bb2ItemId || null,
    qty: Number(shopItem.qty) || 1,
    natureId: Number.isInteger(shopItem.natureId) ? shopItem.natureId : null,
    previewPool: shopItem.previewPool || null,
    opened: false,
    revealed: null,
    used: false,
    usedNote: "",
    acquiredAt: Date.now(),
  };
}

export function rollRoulettePrize() {
  const total = ROULETTE_PRIZES.reduce((acc, p) => acc + p.weight, 0);
  let r = Math.random() * total;
  for (const p of ROULETTE_PRIZES) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return ROULETTE_PRIZES[0];
}

export function rollScratchTicket() {
  const r = Math.random() * 100;
  let acc = 0;
  for (const p of SCRATCH_PRIZES) {
    acc += p.pct;
    if (r <= acc) {
      return {
        won: true,
        prize: p,
        slots: [p.speciesId, p.speciesId, p.speciesId],
      };
    }
  }
  // Sin premio (3.9%): 3 símbolos distintos
  const ids = SCRATCH_PRIZES.map((x) => x.speciesId);
  return {
    won: false,
    prize: null,
    slots: [ids[0], ids[1], ids[2]],
  };
}

export function rollGachaCapsule() {
  const total = GACHAPON_LETTERS.reduce((acc, x) => acc + x.weight, 0);
  let r = Math.random() * total;
  for (const entry of GACHAPON_LETTERS) {
    r -= entry.weight;
    if (r <= 0) return { ...entry, isMasterBall: entry.letter === "S" };
  }
  return { ...GACHAPON_LETTERS[0], isMasterBall: false };
}

export function getShopItemById(shopId) {
  return SHOP_CATALOG.find((x) => x.id === shopId) || null;
}

export function getAvailableTradeTokens(eco, mode) {
  if (!eco.config.tradesUseTokens) return Infinity;
  const spec = mode === "mystery" ? eco.tokens.mystery : eco.tokens.direct;
  return spec + eco.tokens.general;
}

export function consumeTradeToken(eco, mode, isFreeCard = false) {
  if (!eco.config.tradesUseTokens || isFreeCard) return true;
  if (mode === "mystery") {
    if (eco.tokens.mystery > 0) {
      eco.tokens.mystery -= 1;
      return true;
    }
  } else {
    if (eco.tokens.direct > 0) {
      eco.tokens.direct -= 1;
      return true;
    }
  }
  if (eco.tokens.general > 0) {
    eco.tokens.general -= 1;
    return true;
  }
  return false;
}

export function getMaxGenForGameId(gameId) {
  const map = {
    frlg: 3,
    emerald: 3,
    platinum: 4,
    hgss: 4,
    bw: 5,
    b2w2: 5,
    boundless_b2: 9,
    xy: 6,
    sm: 7,
    swsh: 8,
    sv: 9,
    custom: 9,
  };
  return map[gameId] || 9;
}

export function rollMysteryTradeMon(donatedMon, allPokemon, byId, moves, poolMode = "any", maxGen = 9) {
  const donatedSp = byId.get(donatedMon.speciesId);
  const donatedBst = Number(donatedSp?.bst) || 400;

  let candidates = allPokemon.filter(
    (p) =>
      !p.forme &&
      p.num >= 1 &&
      p.num <= 1025 &&
      !LEGENDARY_MYTHICAL_NUMS.has(p.num) &&
      (Number(p.gen) || 1) <= maxGen &&
      p.id !== donatedMon.speciesId
  );

  if (poolMode === "base_only") {
    const baseOnly = candidates.filter((p) => !p.prevo);
    if (baseOnly.length > 0) candidates = baseOnly;
  } else if (poolMode === "similar_bst") {
    let near = candidates.filter((p) => Math.abs((Number(p.bst) || 400) - donatedBst) <= 65);
    if (near.length < 5) {
      near = candidates.filter((p) => Math.abs((Number(p.bst) || 400) - donatedBst) <= 120);
    }
    if (near.length > 0) candidates = near;
  }

  if (candidates.length === 0) {
    candidates = allPokemon.filter((p) => !p.forme && p.num >= 1 && !LEGENDARY_MYTHICAL_NUMS.has(p.num));
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  const abs = Array.isArray(picked.abilities) && picked.abilities.length > 0 ? picked.abilities : [{ name: "Pressure" }];
  const randAb = abs[Math.floor(Math.random() * abs.length)].name;

  const movePool = moves.filter((m) => (Number(m.basePower) || 0) >= 35 || m.category === "Status");
  const pickedMoves = [];
  const usedMoveIds = new Set();
  let guard = 0;
  while (pickedMoves.length < 4 && guard < 40 && movePool.length > 0) {
    guard += 1;
    const mv = movePool[Math.floor(Math.random() * movePool.length)];
    if (!usedMoveIds.has(mv.id)) {
      usedMoveIds.add(mv.id);
      pickedMoves.push(mv.id);
    }
  }

  return createEmptyMon(picked, donatedMon.level || 5, {
    nickname: donatedMon.nickname || "",
    ability: randAb,
    moves: pickedMoves,
    route: "Intercambio Misterioso",
  });
}

export function pickRandomEggSpecies(byId) {
  const valid = POOL_EGG_SPECIES.map((id) => byId.get(id)).filter(Boolean);
  if (valid.length === 0) return null;
  return valid[Math.floor(Math.random() * valid.length)];
}
