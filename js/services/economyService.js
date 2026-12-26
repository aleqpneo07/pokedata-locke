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
    initialCoins: 200,
    coinsPerBadge: 25,
    coinsPerLeague: 100,
    coinsPerDaily: 10,
    coinsPerCard: 0,
    tokensPerBadge: 1,
    tradesUseTokens: true,
    mysteryPoolMode: "any", // "any" | "similar_bst" | "base_only"
    rouletteExtraCost: 0, // Tiradas solo gratis (1/día) o por misión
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
    starterGrant200Applied: true,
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
    dailyCompletedCount: 0,
    autoMissionsClaimed: {},
    repeatableClaims: {},
    pendingBb2Edits: [],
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

const _ECO_MINT_MAP = new Map(POOL_MINTS_21.map((m) => [m.id, m]));
const _ECO_SHOP_MAP = new Map(SHOP_CATALOG.map((s) => [s.id, s]));
const _ECO_FIXED_BATTLE_IDS = {
  weaknesspolicy: { bb2ItemId: 815, bb2Pocket: 0 },
  assaultvest: { bb2ItemId: 813, bb2Pocket: 0 },
  safetygoggles: { bb2ItemId: 816, bb2Pocket: 0 },
  heavydutyboots: { bb2ItemId: 814, bb2Pocket: 0 },
  boosterenergy: { bb2ItemId: 742, bb2Pocket: 0 },
};

function _migrateLegacyInventoryEntry(entry) {
  if (!entry || typeof entry !== "object") return entry;
  if (entry.used) return entry;
  const out = { ...entry };
  const itemId = String(out.itemId || "");
  const rev = out.opened && out.revealed && typeof out.revealed === "object" ? { ...out.revealed } : null;
  const revId = rev ? String(rev.id || "") : "";
  const isDirectAbilityOrMint = [
    "mint",
    "ability_capsule",
    "ability_capsule_blind",
    "ability_patch",
    "ability_patch_blind",
  ].includes(out.action);
  const shopDef = _ECO_SHOP_MAP.get(itemId);

  if (
    itemId === "abilitycapsule" ||
    itemId === "abilitycapsule_nerfed" ||
    out.action === "ability_capsule" ||
    out.action === "ability_capsule_blind"
  ) {
    out.action = "bag";
    out.directEffect = false;
    out.pocket = "medicine";
    out.bb2ItemId = 770;
    out.bb2Pocket = 3;
    return out;
  }

  if (
    itemId === "abilitypatch" ||
    itemId === "abilitypatch_nerfed" ||
    out.action === "ability_patch" ||
    out.action === "ability_patch_blind"
  ) {
    out.action = "bag";
    out.directEffect = false;
    out.pocket = "medicine";
    out.bb2ItemId = 771;
    out.bb2Pocket = 3;
    return out;
  }

  const mintMatch = _ECO_MINT_MAP.get(revId) || _ECO_MINT_MAP.get(itemId);
  if (mintMatch || isDirectAbilityOrMint) {
    out.action = "bag";
    out.directEffect = false;
    if (mintMatch) {
      out.pocket = "medicine";
      out.bb2ItemId = mintMatch.bb2ItemId;
      out.bb2Pocket = 3;
      out.natureId = mintMatch.natureId;
      if (rev) {
        rev.bb2ItemId = mintMatch.bb2ItemId;
        rev.bb2Pocket = 3;
        out.revealed = rev;
      }
    }
    return out;
  }

  const battleFix = _ECO_FIXED_BATTLE_IDS[revId] || _ECO_FIXED_BATTLE_IDS[itemId];
  if (battleFix) {
    out.bb2ItemId = battleFix.bb2ItemId;
    out.bb2Pocket = battleFix.bb2Pocket;
    if (rev) {
      rev.bb2ItemId = battleFix.bb2ItemId;
      rev.bb2Pocket = battleFix.bb2Pocket;
      out.revealed = rev;
    }
    return out;
  }

  if (shopDef?.bb2ItemId && (!out.bb2ItemId || (itemId === "abilitycapsule" && out.bb2ItemId === 645))) {
    out.bb2ItemId = shopDef.bb2ItemId;
    out.bb2Pocket = Number.isInteger(shopDef.bb2Pocket) ? shopDef.bb2Pocket : out.bb2Pocket ?? null;
  }
  return out;
}

export function normalizeEconomyState(raw) {
  const base = createDefaultEconomyState();
  if (!raw || typeof raw !== "object") return base;
  const cfg = { ...base.config, ...(raw.config && typeof raw.config === "object" ? raw.config : {}) };
  const rawHasCoins = raw.coins !== undefined && raw.coins !== null && Number.isFinite(Number(raw.coins));
  const prevInit = Number(raw.config?.initialCoins);
  const prevInitLow = !Number.isFinite(prevInit) || prevInit <= 100;
  const needsStarterGrant = !raw.starterGrant200Applied;
  let finalCoins = Math.max(0, rawHasCoins ? Number(raw.coins) : base.coins);
  if (needsStarterGrant && rawHasCoins && prevInitLow) {
    finalCoins += 100;
  }
  if (needsStarterGrant && prevInitLow) {
    cfg.initialCoins = 200;
  }
  const totalCaps = Math.max(10, Math.min(999, Number(raw.gachaPool?.total) || cfg.gachaTotalCapsules || 200));
  const remCaps = Math.max(0, Math.min(totalCaps, raw.gachaPool?.remaining ?? totalCaps));
  return {
    coins: finalCoins,
    starterGrant200Applied: true,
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
    inventory: Array.isArray(raw.inventory) ? raw.inventory.map(_migrateLegacyInventoryEntry) : [],
    inventoryHistory: Array.isArray(raw.inventoryHistory) ? raw.inventoryHistory.slice(0, 80) : [],
    purchaseHistory: Array.isArray(raw.purchaseHistory) ? raw.purchaseHistory.slice(0, 100) : [],
    rewardedBadges: Array.isArray(raw.rewardedBadges) ? raw.rewardedBadges : [],
    leagueRewarded: Boolean(raw.leagueRewarded),
    badgeCleanStartDeaths: Math.max(0, Number(raw.badgeCleanStartDeaths) || 0),
    cleanStreakCount: Math.max(0, Number(raw.cleanStreakCount) || 0),
    cleanStreakClaimedCount: Math.max(0, Number(raw.cleanStreakClaimedCount) || 0),
    dailyCompletedCount: Math.max(
      0,
      Number.isFinite(Number(raw.dailyCompletedCount))
        ? Number(raw.dailyCompletedCount)
        : raw.dailyChallenge?.claimed
        ? 1
        : 0
    ),
    autoMissionsClaimed:
      raw.autoMissionsClaimed && typeof raw.autoMissionsClaimed === "object"
        ? { ...raw.autoMissionsClaimed }
        : {},
    repeatableClaims: (() => {
      const out = {};
      if (raw.repeatableClaims && typeof raw.repeatableClaims === "object") {
        for (const [k, v] of Object.entries(raw.repeatableClaims)) {
          const n = Math.floor(Number(v) || 0);
          if (n > 0) out[k] = n;
        }
      }
      return out;
    })(),
    pendingBb2Edits: Array.isArray(raw.pendingBb2Edits)
      ? raw.pendingBb2Edits.filter((x) => x && typeof x === "object").slice(-25)
      : [],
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
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getUtcResetCountdown(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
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

function _isCustomNick(mon, byId) {
  const nick = String(mon?.nickname || "").trim();
  if (!nick) return false;
  const sp = byId.get(mon.speciesId);
  return !sp || nick.toLowerCase() !== String(sp.name || "").toLowerCase();
}

function _ecoSrvCleanAb(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function _ecoSrvLookupAb(rawNameOrId, { romMeta = null, abilitiesByNum = null, abilitiesByClean = null } = {}) {
  if (typeof rawNameOrId === "number" && rawNameOrId > 0) {
    const romName = Array.isArray(romMeta?.abilities) ? romMeta.abilities[rawNameOrId] : "";
    const numObj = abilitiesByNum?.get(rawNameOrId) || null;
    const baseName = romName || numObj?.name || "";
    const clean = _ecoSrvCleanAb(baseName);
    const cleanObj = clean ? abilitiesByClean?.get(clean) : null;
    return {
      name: cleanObj?.name || baseName,
      nameEs: cleanObj?.nameEs || numObj?.nameEs || baseName,
    };
  }
  const raw = String(rawNameOrId || "").trim();
  if (!raw) return { name: "", nameEs: "" };
  const clean = _ecoSrvCleanAb(raw);
  const cleanObj = clean ? abilitiesByClean?.get(clean) : null;
  return {
    name: cleanObj?.name || raw,
    nameEs: cleanObj?.nameEs || raw,
  };
}

export function resolveMonAbilityOptions(
  mon,
  sp,
  { romMeta = null, natDexToRom = null, abilitiesByNum = null, abilitiesByClean = null } = {}
) {
  const ctx = { romMeta, abilitiesByNum, abilitiesByClean };
  const currentRaw = mon?.ability || mon?.customAbility || sp?.abilities?.[0]?.name || "";
  const current = _ecoSrvLookupAb(currentRaw, ctx);
  const curClean = _ecoSrvCleanAb(current.name);

  if (romMeta?.personal && sp?.num && typeof natDexToRom === "function") {
    const romSp = natDexToRom(sp.num);
    let p = romMeta.personal[romSp];
    const formIdx = Number(mon?.form) || 0;
    if (p && formIdx && p.formIndex && formIdx < p.formCount && p.formIndex + formIdx - 1 < romMeta.personal.length) {
      p = romMeta.personal[p.formIndex + formIdx - 1];
    }
    if (p && Array.isArray(p.abilities) && p.abilities.length > 0) {
      const seen = new Set();
      const normalSlots = [];
      for (const id of [p.abilities[0], p.abilities[1]]) {
        if (!id) continue;
        const resolved = _ecoSrvLookupAb(Number(id), ctx);
        const ck = _ecoSrvCleanAb(resolved.name);
        if (ck && !seen.has(ck)) {
          seen.add(ck);
          normalSlots.push(resolved);
        }
      }
      const otherNormals = normalSlots.filter((a) => _ecoSrvCleanAb(a.name) !== curClean);
      const hidRaw = p.abilities[2] ? _ecoSrvLookupAb(Number(p.abilities[2]), ctx) : null;
      const hiddenSlot = hidRaw && hidRaw.name ? hidRaw : null;
      return {
        source: "rom",
        current,
        normalSlots,
        otherNormals,
        hiddenSlot,
      };
    }
  }

  const seen = new Set();
  const normalSlots = [];
  let hiddenSlot = null;
  for (const ab of sp?.abilities || []) {
    if (!ab?.name) continue;
    const resolved = _ecoSrvLookupAb(ab.name, ctx);
    if (ab.isHidden) {
      if (!hiddenSlot) hiddenSlot = resolved;
    } else {
      const ck = _ecoSrvCleanAb(resolved.name);
      if (ck && !seen.has(ck)) {
        seen.add(ck);
        normalSlots.push(resolved);
      }
    }
  }
  const otherNormals = normalSlots.filter((a) => _ecoSrvCleanAb(a.name) !== curClean);
  return {
    source: "vanilla",
    current,
    normalSlots,
    otherNormals,
    hiddenSlot,
  };
}

export function pickRandomValidAbility(allAbilities, excludeNames = []) {
  const excluded = new Set(
    ["wonderguard", "noability", ...(excludeNames || [])].map((n) => _ecoSrvCleanAb(n))
  );
  const pool = (Array.isArray(allAbilities) ? allAbilities : []).filter((ab) => {
    const nm = String(ab?.name || "").trim();
    if (!nm) return false;
    return !excluded.has(_ecoSrvCleanAb(nm));
  });
  if (pool.length === 0) return { name: "", nameEs: "" };
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    name: picked.name,
    nameEs: picked.nameEs || picked.name,
  };
}

export function evaluateAutoMissions(locke, byId) {
  const eco = locke.economy || createDefaultEconomyState();
  const team = Array.isArray(locke.team) ? locke.team : [];
  const pc = Array.isArray(locke.pc) ? locke.pc : [];
  const graveyard = Array.isArray(locke.graveyard) ? locke.graveyard : [];
  const living = [...team, ...pc];
  const allCaught = [...team, ...pc, ...graveyard];
  const badgesCount = Array.isArray(locke.tracker?.badges) ? locke.tracker.badges.filter(Boolean).length : 0;

  const maxLevel = living.reduce((m, mon) => Math.max(m, Number(mon.level) || 0), 0);
  const livingLv35Count = living.filter((mon) => (Number(mon.level) || 0) >= 35).length;
  const teamLv40Count = team.filter((mon) => (Number(mon.level) || 0) >= 40).length;
  const teamLv60Count = team.filter((mon) => (Number(mon.level) || 0) >= 60).length;
  const hasBst550 = team.some((mon) => {
    const sp = byId.get(mon.speciesId);
    return sp && (Number(sp.bst) || 0) >= 550;
  });
  const hasShiny = living.some((mon) => Boolean(mon.isShiny));
  const hasNick = living.some((mon) => _isCustomNick(mon, byId));
  const teamNickCount = team.filter((mon) => _isCustomNick(mon, byId)).length;
  const teamItemsCount = team.filter((mon) => {
    const it = String(mon.item || "").trim().toLowerCase();
    return Boolean(it && it !== "none" && it !== "ninguno" && it !== "0");
  }).length;

  // Tipos compartidos (monotipo) y diversidad de tipos en equipo activo
  let bestSharedType = 0;
  const allTeamTypes = new Set();
  if (team.length > 0) {
    const typeCounts = new Map();
    for (const mon of team) {
      const sp = byId.get(mon.speciesId);
      const types = Array.isArray(mon.customTypes) && mon.customTypes.length > 0 ? mon.customTypes : sp?.types || [];
      for (const t of new Set(types)) {
        if (!t) continue;
        allTeamTypes.add(t);
        const c = (typeCounts.get(t) || 0) + 1;
        typeCounts.set(t, c);
        if (c > bestSharedType) bestSharedType = c;
      }
    }
  }
  const teamDistinctTypes = allTeamTypes.size;

  // Conteo total por tipo entre todas las capturas (equipo + PC + bajas)
  const typeCountsAll = new Map();
  for (const mon of allCaught) {
    const sp = byId.get(mon.speciesId);
    const types = Array.isArray(mon.customTypes) && mon.customTypes.length > 0 ? mon.customTypes : sp?.types || [];
    for (const t of new Set(types)) {
      if (!t) continue;
      typeCountsAll.set(t, (typeCountsAll.get(t) || 0) + 1);
    }
  }
  const distinctCaughtTypes = typeCountsAll.size;

  // Solo evoluciones finales (equipo activo y todas las capturas)
  const finalEvoCount = team.reduce((acc, mon) => {
    const sp = byId.get(mon.speciesId);
    return acc + (sp && isFinalEvolution(sp) ? 1 : 0);
  }, 0);
  const allCaughtFinalEvoCount = allCaught.reduce((acc, mon) => {
    const sp = byId.get(mon.speciesId);
    return acc + (sp && isFinalEvolution(sp) ? 1 : 0);
  }, 0);

  // Compras en Tienda (incluye bolsillo "battle")
  const purchases = Array.isArray(eco.purchaseHistory) ? eco.purchaseHistory : [];
  const battleNames = new Set(
    SHOP_CATALOG.filter((it) => it.pocket === "battle").map((it) => String(it.name || "").toLowerCase())
  );
  const boughtBattleItem = purchases.some(
    (h) => h && (h.pocket === "battle" || battleNames.has(String(h.itemName || "").toLowerCase()))
  );
  const dailyDoneCount = Math.max(
    Number(eco.dailyCompletedCount) || 0,
    eco.dailyChallenge?.claimed ? 1 : 0
  );
  const totalTradesCount =
    (Number(eco.tradeStats?.directCompleted) || 0) +
    (Number(eco.tradeStats?.mysteryCompleted) || 0) +
    (Number(eco.tradeStats?.donationsSent) || 0);
  const repClaims = eco.repeatableClaims && typeof eco.repeatableClaims === "object" ? eco.repeatableClaims : {};

  return AUTO_MISSIONS_CATALOG.map((mission) => {
    let current = 0;
    let met = false;
    let claimed = Boolean(eco.autoMissionsClaimed?.[mission.id]);
    let claimable = false;
    let claimedCount = claimed ? 1 : 0;
    let cyclesReady = 0;
    let totalRaw = 0;

    if (mission.repeatable && Number(mission.repeatStep) > 0) {
      const step = Number(mission.repeatStep);
      if (mission.typeTag) {
        totalRaw = typeCountsAll.get(mission.typeTag) || 0;
      } else if (mission.id === "rep_catch_10") {
        totalRaw = allCaught.length;
      } else if (mission.id === "rep_lv35_3") {
        totalRaw = livingLv35Count;
      } else if (mission.id === "rep_evolved_5") {
        totalRaw = allCaughtFinalEvoCount;
      } else if (mission.id === "rep_trades_3") {
        totalRaw = totalTradesCount;
      } else if (mission.id === "rep_shop_5") {
        totalRaw = purchases.length;
      }
      claimedCount = Math.max(0, Math.floor(Number(repClaims[mission.id]) || 0));
      const cycleRaw = Math.max(0, totalRaw - claimedCount * step);
      cyclesReady = Math.floor(cycleRaw / step);
      current = cyclesReady > 0 ? step : cycleRaw;
      met = cyclesReady > 0;
      claimed = false;
      claimable = cyclesReady > 0;
      return {
        mission,
        current,
        target: step,
        met,
        claimed,
        claimable,
        claimedCount,
        cyclesReady,
        totalRaw,
      };
    }

    if (mission.id.startsWith("am_coll_")) {
      current = living.length;
      met = current >= mission.target;
    } else if (mission.id === "am_team_full") {
      current = team.length;
      met = team.length >= 6;
    } else if (mission.id.startsWith("am_badge_")) {
      current = badgesCount;
      met = badgesCount >= mission.target;
    } else if (mission.id === "am_level_20" || mission.id === "am_level_35" || mission.id === "am_level_50" || mission.id === "am_level_65" || mission.id === "am_level_80") {
      current = maxLevel;
      met = maxLevel >= mission.target;
    } else if (mission.id === "am_team_lv40") {
      current = teamLv40Count;
      met = teamLv40Count >= 6;
    } else if (mission.id === "am_team_lv60") {
      current = teamLv60Count;
      met = teamLv60Count >= 6;
    } else if (mission.id === "am_types_12_box") {
      current = distinctCaughtTypes;
      met = distinctCaughtTypes >= 12;
    } else if (mission.id === "am_types_all_18") {
      current = distinctCaughtTypes;
      met = distinctCaughtTypes >= 18;
    } else if (mission.id === "am_daily_3") {
      current = dailyDoneCount;
      met = dailyDoneCount >= 3;
    } else if (mission.id === "am_daily_7") {
      current = dailyDoneCount;
      met = dailyDoneCount >= 7;
    } else if (mission.id === "am_bst_550") {
      current = hasBst550 ? 1 : 0;
      met = hasBst550;
    } else if (mission.id === "am_monotype") {
      current = bestSharedType;
      met = team.length === 6 && bestSharedType >= 6;
    } else if (mission.id === "am_team_diversity") {
      current = teamDistinctTypes;
      met = teamDistinctTypes >= 8;
    } else if (mission.id === "am_team_items") {
      current = teamItemsCount;
      met = team.length === 6 && teamItemsCount >= 6;
    } else if (mission.id === "am_team_nicknames") {
      current = teamNickCount;
      met = team.length === 6 && teamNickCount >= 6;
    } else if (mission.id === "am_shiny_coins") {
      current = hasShiny ? 1 : 0;
      met = hasShiny;
    } else if (mission.id === "am_first_shop" || mission.id === "am_shop_3") {
      current = purchases.length;
      met = purchases.length >= mission.target;
    } else if (mission.id === "am_shop_battle") {
      current = boughtBattleItem ? 1 : 0;
      met = boughtBattleItem;
    } else if (mission.id === "am_direct_trade") {
      current = eco.tradeStats.directCompleted;
      met = current >= 1;
    } else if (mission.id === "am_mystery_trade") {
      current = eco.tradeStats.mysteryCompleted;
      met = current >= 1;
    } else if (mission.id === "am_donate_mon") {
      current = eco.tradeStats.donationsSent;
      met = current >= 1;
    } else if (mission.id === "am_daily_first") {
      current = dailyDoneCount;
      met = dailyDoneCount >= 1;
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
      claimedCount = eco.cleanStreakClaimedCount;
    }

    claimable = met && !claimed;
    return {
      mission,
      current,
      target: mission.target,
      met,
      claimed,
      claimable,
      claimedCount,
      cyclesReady: claimable ? 1 : 0,
      totalRaw: current,
    };
  });
}

export function buildRedemptionGuide(kind, payload = {}) {
  const item = payload.item || null;
  const itemName = item?.name || payload.itemName || "tu recompensa";
  const amount = Number(payload.amount) || 0;
  const source = payload.source || "";

  if (kind === "mission_coins" || kind === "daily_coins" || kind === "league_coins") {
    const target = payload.shopTarget || null;
    return {
      title: `💰 +${amount} ₽ añadidos a tu monedero`,
      subtitle: payload.title || "Ya están listos para gastar.",
      steps: [
        "Tus monedas se han sumado automáticamente al saldo de tu barra superior.",
        target
          ? "Pulsa el botón de abajo para ir directo a la sección recomendada de la Tienda."
          : "Entra en Locke → Tienda para comprar objetos competitivos, mentas, caramelos o megapiedras.",
      ],
      actions: [
        target
          ? {
              label: target.label || "🏪 Ver en Tienda",
              nav: { subtab: "shop", pocket: target.pocket || "all", highlightId: target.highlightId || "" },
            }
          : { label: "🏪 Ir a la Tienda", nav: { subtab: "shop", pocket: "all" } },
      ],
    };
  }

  if (kind === "mission_spins" || kind === "instant_spin") {
    return {
      title: `🎰 +${amount || 1} tirada(s) bonus de Ruleta`,
      subtitle: "No caduca y se consume antes que la tirada gratis diaria.",
      steps: [
        "Ve a Locke → Minijuegos → Ruleta Diaria.",
        "Pulsa «Girar Ruleta» para usar tu tirada dorada (recuerda que las tiradas no se compran; se resetea 1 gratis cada día a las 00:00).",
      ],
      actions: [{ label: "🎰 Ir a la Ruleta", nav: { subtab: "minigames" } }],
    };
  }

  if (kind === "instant_item" || item?.action === "instant") {
    if (item?.instant === "bonus_spin") {
      return buildRedemptionGuide("instant_spin", { amount: 1 });
    }
    return {
      title: `🎟️ ${itemName} activado`,
      subtitle: source ? `Obtenido desde ${source}.` : "Ya sumado a tus tokens.",
      steps: [
        "Tu token se ha añadido automáticamente al contador de Intercambios.",
        "Ve a Locke → Intercambios y elige Directo, Misterioso o Donar para gastarlo.",
      ],
      actions: [{ label: "🔄 Ir a Intercambios", nav: { subtab: "trades", tradeMode: "direct" } }],
    };
  }

  if (kind === "shop_item" && item) {
    const act = item.action || "bag";
    if (act === "open_egg") {
      return {
        title: `🥚 ${itemName} guardado en tu Inventario`,
        subtitle: "Eclosiónalo en la web cuando quieras.",
        steps: [
          "Abre Locke → Inventario.",
          "Pulsa «Abrir» en el Huevo y dale 3 toques para revelar tu Pokémon legendario o singular sorpresa (Nv. 15).",
          "Si juegas en Boundless Black 2, puedes añadir ese mismo Pokémon a tu partida desde Locke → Save → Editor BB2.",
        ],
        actions: [{ label: "🥚 Abrir en Inventario", nav: { subtab: "inventory" } }],
      };
    }
    if (act === "open_random" || act === "choose" || act === "open_tm") {
      return {
        title: `🎁 ${itemName} guardado en tu Inventario`,
        subtitle: act === "choose" ? "Primero elige el objeto exacto que quieres." : "Primero ábrelo para revelar qué te ha tocado.",
        steps: [
          "Abre Locke → Inventario.",
          act === "choose"
            ? "Pulsa «Elegir» en el objeto y selecciona el premio que prefieras."
            : "Pulsa «Abrir» en el objeto para revelar el premio aleatorio.",
          "Después podrás inyectarlo en Boundless Black 2 (Launcher o Locke → Save) o aplicarlo en tu equipo.",
        ],
        actions: [{ label: "🎒 Abrir en Inventario", nav: { subtab: "inventory" } }],
      };
    }
    if (act === "mint" || act === "ability_capsule" || act === "ability_capsule_blind" || act === "ability_patch" || act === "ability_patch_blind") {
      return {
        title: `✨ ${itemName} listo en tu Inventario`,
        subtitle: "Efecto directo sobre un Pokémon de tu Equipo o PC.",
        steps: [
          "Abre Locke → Inventario y pulsa «Aplicar» en el objeto.",
          "Elige el Pokémon al que quieres cambiar la naturaleza o habilidad.",
          item.bb2ItemId
            ? "Si además lo quieres dentro de la mochila del juego BB2, ciérralo y usa PokéData Launcher → Inventario o Locke → Save → Inyectar en BB2."
            : "Si juegas en emulador, recuerda aplicar ese mismo cambio en tu partida o en Locke → Save → Editor BB2.",
        ],
        actions: [{ label: "🎒 Aplicar en Inventario", nav: { subtab: "inventory" } }],
      };
    }
    if (act === "extra_capture") {
      return {
        title: `📍 ${itemName} guardada en tu Inventario`,
        subtitle: "Permiso extra para capturar en cualquier ruta.",
        steps: [
          "Realiza tu captura extra en el juego respetando las normas de tu Locke.",
          "Cuando la hagas, abre Locke → Inventario y pulsa «Marcar usada» para dejar constancia de la ruta y el Pokémon.",
        ],
        actions: [{ label: "🎒 Ver en Inventario", nav: { subtab: "inventory" } }],
      };
    }
    if (item.bb2ItemId) {
      return {
        title: `💾 ${itemName} guardado en tu Inventario`,
        subtitle: "Cómo meterlo dentro de tu partida de Boundless Black 2:",
        steps: [
          "Opción rápida (Launcher): cierra el emulador, abre PokéData Launcher → Inventario, márcalo y pulsa «Canjear seleccionados».",
          "Opción web: ve a Locke → Save, carga tu .sav/.dsv de 1 MB, vuelve a Locke → Inventario y pulsa «💾 Inyectar en BB2» (luego descarga el SAV re-sellado).",
        ],
        actions: [
          { label: "🎒 Ir a Inventario", nav: { subtab: "inventory" } },
          { label: "💾 Ir a Save", nav: { tab: "save" } },
        ],
      };
    }
    return {
      title: `🎒 ${itemName} guardado en tu Inventario`,
      subtitle: "Disponible para usar o marcar cuando lo canjees en tu partida.",
      steps: [
        "Abre Locke → Inventario para ver el objeto y su historial.",
        "Aplícalo en tu emulador/partida y márcalo como usado cuando termines.",
      ],
      actions: [{ label: "🎒 Ir a Inventario", nav: { subtab: "inventory" } }],
    };
  }

  if (kind === "inv_injected_bb2") {
    return {
      title: `💾 ${itemName} inyectado en tu save BB2`,
      subtitle: "Solo falta guardar y reemplazar el archivo en tu emulador.",
      steps: [
        "Ve a Locke → Save → Editor Boundless Black 2 y pulsa «Archivo → Exportar SAV re-sellado».",
        "Cierra DeSmuME / melonDS antes de copiar el nuevo .sav/.dsv en la carpeta Battery (conserva tu copia .bak).",
      ],
      actions: [{ label: "💾 Ir a Save (Exportar)", nav: { tab: "save" } }],
    };
  }

  if (kind === "inv_opened" || kind === "inv_chosen") {
    const canBb2 = Boolean(payload.bb2ItemId);
    return {
      title: `🎉 Premio listo: ${itemName}`,
      subtitle: "Ya aparece revelado en tu Inventario.",
      steps: canBb2
        ? [
            "Para pasarlo a Boundless Black 2: cierra el emulador y canjéalo desde PokéData Launcher → Inventario (pulsa «Canjear seleccionados»), o carga tu save en Locke → Save y pulsa «💾 Enviar a Save BB2».",
            "Después vuelve a abrir el juego y lo tendrás en su bolsillo correspondiente (Medicinas para mentas/cápsulas/parches).",
          ]
        : [
            "Úsalo en tu partida y márcalo como canjeado cuando termines.",
          ],
      actions: canBb2
        ? [
            { label: "🎒 Ver en Inventario", nav: { subtab: "inventory" } },
            { label: "💾 Ir a Save", nav: { tab: "save" } },
          ]
        : [{ label: "🎒 Ver en Inventario", nav: { subtab: "inventory" } }],
    };
  }

  if (kind === "inv_applied_mon" || kind === "inv_revived" || kind === "inv_egg") {
    return {
      title: `✅ ${payload.title || "Cambio aplicado"}`,
      subtitle: payload.subtitle || "Actualizado en tu Equipo / PC.",
      steps: [
        "El cambio ya está reflejado en tu Equipo / PC de la web.",
        "Si juegas en Boundless Black 2 o emulador, recuerda reflejar el mismo cambio en tu partida (o usando Locke → Save → Editor BB2).",
      ],
      actions: [{ label: "💾 Ir a Save", nav: { tab: "save" } }],
    };
  }

  return null;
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
    bb2Pocket: Number.isInteger(shopItem.bb2Pocket) ? shopItem.bb2Pocket : null,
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
