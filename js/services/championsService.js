/**
 * Motor de cálculo y servicios para Pokémon Champions (Nivel 50 · Sistema 0–32 / 66 SP).
 * - Fórmulas oficiales de Champions Lv. 50, daño con 16 rolls, enfrentamientos vs meta,
 *   percentiles de stats, niveles de velocidad (Speed Tiers), índices de habilidades/objetos/movs
 *   y persistencia localStorage del Constructor de Equipos.
 * - Prefijo interno _chs* para compatibilidad con bundle_singlefile.py (IIFE).
 */

import { NATURES, TYPES_ORDER } from "../constants.js";
import { computeTypeDefenses } from "../typeEffectiveness.js";
import {
  CHAMPIONS_META_POKEMON,
  CHAMPIONS_ITEMS_META,
  CHAMPIONS_ABILITIES_META,
  CHAMPIONS_MOVES_META,
} from "../data/championsData.js";

export const CHAMPIONS_MAX_SP = 32;
export const CHAMPIONS_TOTAL_SP = 66;
const _CHS_TEAMS_KEY = "pokedata_champions_teams_v1";

const _CHS_META_MAP = new Map(CHAMPIONS_META_POKEMON.map((m) => [m.id, m]));
const _CHS_TYPE_BOOST_ITEMS = {
  miracleseed: "Grass",
  charcoal: "Fire",
  mysticwater: "Water",
  magnet: "Electric",
  dragonfang: "Dragon",
  blackglasses: "Dark",
  sharpbeak: "Flying",
  silkscarf: "Normal",
  silverpowder: "Bug",
  hardstone: "Rock",
  poisonbarb: "Poison",
  softsand: "Ground",
  nevermeltice: "Ice",
  blackbelt: "Fighting",
  twistedspoon: "Psychic",
  spelltag: "Ghost",
  metalcoat: "Steel",
  fairyfeather: "Fairy",
};
const _CHS_RESIST_BERRIES = {
  shucaberry: "Ground",
  occaberry: "Fire",
  yacheberry: "Ice",
  chopleberry: "Fighting",
  passhoberry: "Water",
  wacanberry: "Electric",
  babiriberry: "Steel",
  colburberry: "Dark",
  roseliberry: "Fairy",
  kasibberry: "Ghost",
  tangaberry: "Bug",
  chartiberry: "Rock",
  cobaberry: "Flying",
  payapaberry: "Psychic",
  rindoBerry: "Grass",
  rindoberry: "Grass",
  kebiaberry: "Poison",
};
const _CHS_SOUND_MOVES = new Set(["hypervoice", "psychicnoise", "snarl", "perishsong", "bugbuzz", "boomburst", "overdrive"]);

function _chsClean(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function _chsNatureMod(natureId, statKey) {
  const n = NATURES[Number(natureId) || 0] || NATURES[0];
  if (!n || !n.up || !n.down || n.up === n.down) return 1;
  if (n.up === statKey) return 1.1;
  if (n.down === statKey) return 0.9;
  return 1;
}

export function getChampionsMetaEntry(speciesId) {
  return _CHS_META_MAP.get(speciesId) || null;
}

export function spToClassicEv(sp) {
  const s = Math.max(0, Math.min(CHAMPIONS_MAX_SP, Math.floor(Number(sp) || 0)));
  if (s <= 0) return 0;
  return Math.min(252, 4 + (s - 1) * 8);
}

export function clampChampionsSpMap(spObj) {
  const keys = ["hp", "atk", "def", "spa", "spd", "spe"];
  const out = {};
  let used = 0;
  for (const k of keys) {
    const raw = Math.max(0, Math.min(CHAMPIONS_MAX_SP, Math.floor(Number(spObj?.[k]) || 0)));
    const allow = Math.min(raw, Math.max(0, CHAMPIONS_TOTAL_SP - used));
    out[k] = allow;
    used += allow;
  }
  return out;
}

export function calcChampionsStat(base, sp, isHp, natureMod = 1) {
  const b = Math.max(1, Number(base) || 50);
  const s = Math.max(0, Math.min(CHAMPIONS_MAX_SP, Math.floor(Number(sp) || 0)));
  if (isHp) {
    return b === 1 ? 1 : b + s + 75;
  }
  return Math.floor((b + s + 20) * natureMod);
}

export function calcChampionsStats6(pokeStats, spObj, natureId = 0) {
  const cleanSp = clampChampionsSpMap(spObj);
  const hp = calcChampionsStat(pokeStats?.hp, cleanSp.hp, true, 1);
  const atk = calcChampionsStat(pokeStats?.atk, cleanSp.atk, false, _chsNatureMod(natureId, "atk"));
  const def = calcChampionsStat(pokeStats?.def, cleanSp.def, false, _chsNatureMod(natureId, "def"));
  const spa = calcChampionsStat(pokeStats?.spa, cleanSp.spa, false, _chsNatureMod(natureId, "spa"));
  const spd = calcChampionsStat(pokeStats?.spd, cleanSp.spd, false, _chsNatureMod(natureId, "spd"));
  const spe = calcChampionsStat(pokeStats?.spe, cleanSp.spe, false, _chsNatureMod(natureId, "spe"));
  const spUsed = cleanSp.hp + cleanSp.atk + cleanSp.def + cleanSp.spa + cleanSp.spd + cleanSp.spe;
  return {
    hp,
    atk,
    def,
    spa,
    spd,
    spe,
    total: hp + atk + def + spa + spd + spe,
    spUsed,
    spLeft: Math.max(0, CHAMPIONS_TOTAL_SP - spUsed),
    sp: cleanSp,
  };
}

export function calcChampionsSpeedBenchmarks(baseSpe) {
  const b = Math.max(1, Number(baseSpe) || 50);
  const mk = (val) => ({ val, x15: Math.floor(val * 1.5), x2: val * 2 });
  return {
    min: mk(Math.floor((b + 20) * 0.9)),
    uninvested: mk(b + 20),
    maxNeutral: mk(b + 32 + 20),
    maxPlus: mk(Math.floor((b + 32 + 20) * 1.1)),
  };
}

export function computeChampionsBasePercentiles(poke, metaList, byId) {
  const keys = ["hp", "atk", "def", "spa", "spd", "spe"];
  const pool = metaList.map((m) => byId.get(m.id)).filter(Boolean);
  const out = {};
  if (!poke || pool.length === 0) return out;
  for (const k of keys) {
    const val = Number(poke.stats?.[k]) || 0;
    const gte = pool.filter((p) => (Number(p.stats?.[k]) || 0) >= val).length;
    const pct = Math.max(1, Math.min(100, Math.round((gte / pool.length) * 100)));
    out[k] = pct;
  }
  return out;
}

export function computeStabCoverage(types, typeChart) {
  const superEffective = [];
  const resisted = [];
  const immune = [];
  const neutral = [];
  const atkTypes = (types || []).filter(Boolean);
  for (const defType of TYPES_ORDER) {
    let best = 0;
    for (const at of atkTypes) {
      const m = Number(typeChart?.[at]?.[defType] ?? 1);
      if (m > best) best = m;
    }
    if (best >= 2) superEffective.push(defType);
    else if (best === 0) immune.push(defType);
    else if (best < 1) resisted.push(defType);
    else neutral.push(defType);
  }
  return { superEffective, resisted, immune, neutral };
}

export function computeChampionsSpeedTiers(targetPoke, metaList, byId) {
  const list = metaList
    .map((m) => byId.get(m.id))
    .filter(Boolean)
    .map((sp) => ({
      id: sp.id,
      name: sp.name,
      nameEs: sp.displayEs || sp.nameEs || sp.name,
      baseSpe: Number(sp.stats?.spe) || 0,
      maxSpe: calcChampionsSpeedBenchmarks(sp.stats?.spe).maxPlus.val,
    }));

  const targetBase = Number(targetPoke?.stats?.spe) || 0;
  const targetMax = calcChampionsSpeedBenchmarks(targetBase).maxPlus.val;

  const buckets = Array.from({ length: 20 }, (_, i) => ({
    min: i * 10,
    max: i * 10 + 9,
    count: 0,
  }));
  for (const e of list) {
    const idx = Math.max(0, Math.min(19, Math.floor(e.baseSpe / 10)));
    buckets[idx].count += 1;
  }
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));
  const targetBucketIdx = Math.max(0, Math.min(19, Math.floor(targetBase / 10)));

  const fasterThan = list.filter((e) => e.baseSpe < targetBase);
  const tied = list.filter((e) => e.baseSpe === targetBase && e.id !== targetPoke?.id);
  const slowerThan = list.filter((e) => e.baseSpe > targetBase);

  const above = [...slowerThan].sort((a, b) => a.baseSpe - b.baseSpe).slice(0, 4).reverse();
  const below = [...fasterThan].sort((a, b) => b.baseSpe - a.baseSpe).slice(0, 4);

  return {
    buckets,
    maxBucket,
    targetBucketIdx,
    targetBase,
    targetMax,
    fasterCount: fasterThan.length,
    fasterPct: list.length ? Math.round((fasterThan.length / list.length) * 100) : 0,
    slowerCount: slowerThan.length,
    tiedCount: tied.length,
    above,
    tied: tied.slice(0, 3),
    below,
    total: list.length,
  };
}

function _chsTypeEff(moveType, defTypes, typeChart) {
  let mult = 1;
  for (const dt of defTypes || []) {
    if (!dt) continue;
    mult *= Number(typeChart?.[moveType]?.[dt] ?? 1);
  }
  return mult;
}

function _chsStageMult(stage) {
  const s = Math.max(-6, Math.min(6, Math.floor(Number(stage) || 0)));
  return s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
}

export function getChampionsCalcPresetSp(presetKey, sp) {
  if (presetKey === "meta") {
    const meta = _CHS_META_MAP.get(sp?.id);
    if (meta?.spreads?.[0]) {
      return {
        sp: clampChampionsSpMap(meta.spreads[0].sp),
        nature: Number.isInteger(meta.spreads[0].nature) ? meta.spreads[0].nature : 0,
      };
    }
    const isPhys = (sp?.stats?.atk || 0) >= (sp?.stats?.spa || 0);
    return {
      sp: isPhys
        ? { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }
        : { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 },
      nature: isPhys ? 3 : 15,
    };
  }
  if (presetKey === "phys_fast") {
    return { sp: { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }, nature: 13 };
  }
  if (presetKey === "phys_adamant") {
    return { sp: { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }, nature: 3 };
  }
  if (presetKey === "spa_fast") {
    return { sp: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 }, nature: 10 };
  }
  if (presetKey === "spa_modest") {
    return { sp: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 }, nature: 15 };
  }
  if (presetKey === "bulky_phys") {
    return { sp: { hp: 32, atk: 0, def: 32, spa: 0, spd: 2, spe: 0 }, nature: 5 };
  }
  if (presetKey === "bulky_spa") {
    return { sp: { hp: 32, atk: 0, def: 2, spa: 0, spd: 32, spe: 0 }, nature: 20 };
  }
  return { sp: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, nature: 0 };
}

export function convertParsedShowdownMonToChampions(parsedMon, byId, evToSpFn) {
  if (!parsedMon || !parsedMon.speciesId) return null;
  const spObj = byId?.get(parsedMon.speciesId);
  if (!spObj) return null;
  const toSp = (ev) => {
    if (typeof evToSpFn === "function") return evToSpFn(ev);
    const n = Math.max(0, Math.min(252, Number(ev) || 0));
    if (n <= 0) return 0;
    return Math.min(CHAMPIONS_MAX_SP, Math.round((n - 4) / 8) + 1);
  };
  const evs = parsedMon.evs || {};
  const rawSp = {
    hp: toSp(evs.hp),
    atk: toSp(evs.atk),
    def: toSp(evs.def),
    spa: toSp(evs.spa),
    spd: toSp(evs.spd),
    spe: toSp(evs.spe),
  };
  const totalRaw = rawSp.hp + rawSp.atk + rawSp.def + rawSp.spa + rawSp.spd + rawSp.spe;
  const finalSp =
    totalRaw > 0
      ? clampChampionsSpMap(rawSp)
      : createChampionsMonFromMeta(spObj.id, byId)?.sp || { hp: 2, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  return {
    speciesId: spObj.id,
    item: parsedMon.item && parsedMon.item !== "none" ? _chsClean(parsedMon.item) : "",
    ability: parsedMon.ability || spObj.abilities?.[0]?.name || "",
    nature: Number.isInteger(Number(parsedMon.nature)) ? Number(parsedMon.nature) : 0,
    sp: finalSp,
    moves: Array.isArray(parsedMon.moves) && parsedMon.moves.length > 0 ? parsedMon.moves.slice(0, 4) : ["protect"],
  };
}

export function calcChampionsDamage({
  attacker,
  defender,
  move,
  atkSp = null,
  defSp = null,
  atkNature = 0,
  defNature = 0,
  atkItem = "",
  defItem = "",
  atkAbility = "",
  defAbility = "",
  atkStage = 0,
  defStage = 0,
  isCrit = false,
  helpingHand = false,
  reflect = false,
  lightScreen = false,
  doubles = true,
  weather = "",
  terrain = "",
  typeChart = {},
}) {
  const aStats = attacker ? calcChampionsStats6(attacker.stats, atkSp || {}, atkNature) : { spe: 0 };
  const dStats = defender ? calcChampionsStats6(defender.stats, defSp || {}, defNature) : { spe: 0, hp: 1 };
  const effAtkStage = Math.max(-6, Math.min(6, Math.floor(Number(atkStage) || 0)));
  const effDefStage = Math.max(-6, Math.min(6, Math.floor(Number(defStage) || 0)));
  const atkSpe = Math.floor(aStats.spe * (_chsClean(atkItem) === "choicescarf" ? 1.5 : 1));
  const defSpe = Math.floor(dStats.spe * (_chsClean(defItem) === "choicescarf" ? 1.5 : 1));

  if (!attacker || !defender || !move || !move.power || move.cat === "Status") {
    return {
      minDmg: 0,
      maxDmg: 0,
      minPct: 0,
      maxPct: 0,
      ohkoChance: 0,
      twoHkoChance: 0,
      koBadge: "—",
      koKind: "none",
      rolls: [],
      eff: 1,
      atkSpe,
      defSpe,
      defHp: Math.max(1, dStats.hp),
    };
  }

  const aAbClean = _chsClean(atkAbility);
  const dAbClean = _chsClean(defAbility);
  const aItClean = _chsClean(atkItem);
  const dItClean = _chsClean(defItem);
  const mvMeta = CHAMPIONS_MOVES_META[move.id] || null;
  const isSpread = Boolean(mvMeta?.roles?.includes("spread"));

  let moveType = move.type || "Normal";
  let power = Number(move.power) || 0;
  if (move.id === "acrobatics" && !aItClean) power = 110;
  if (move.id === "knockoff" && dItClean && !dItClean.endsWith("ite")) power = Math.round(power * 1.5);
  if (move.id === "expandingforce" && terrain === "psychic") power = 120;

  let abPowerMult = helpingHand ? 1.5 : 1;
  if (aAbClean === "aerilate" && moveType === "Normal") {
    moveType = "Flying";
    abPowerMult *= 1.2;
  } else if (aAbClean === "pixilate" && moveType === "Normal") {
    moveType = "Fairy";
    abPowerMult *= 1.2;
  } else if (aAbClean === "liquidvoice" && _CHS_SOUND_MOVES.has(move.id)) {
    moveType = "Water";
  }
  if (aAbClean === "dragonsmaw" && moveType === "Dragon") abPowerMult *= 1.5;
  if (aAbClean === "transistor" && moveType === "Electric") abPowerMult *= 1.3;
  if (aAbClean === "toughclaws" && mvMeta?.mechanics?.includes("contact")) abPowerMult *= 1.3;

  // Inmunidades por habilidad defensiva
  if (
    (dAbClean === "flashfire" && moveType === "Fire") ||
    (dAbClean === "levitate" && moveType === "Ground") ||
    (dAbClean === "lightningrod" && moveType === "Electric")
  ) {
    return {
      minDmg: 0,
      maxDmg: 0,
      minPct: 0,
      maxPct: 0,
      ohkoChance: 0,
      twoHkoChance: 0,
      koBadge: "Inmune",
      koKind: "immune",
      rolls: [],
      eff: 0,
      atkSpe,
      defSpe,
      defHp: Math.max(1, dStats.hp),
    };
  }

  const eff = _chsTypeEff(moveType, defender.types, typeChart);
  if (eff === 0) {
    return {
      minDmg: 0,
      maxDmg: 0,
      minPct: 0,
      maxPct: 0,
      ohkoChance: 0,
      twoHkoChance: 0,
      koBadge: "Inmune",
      koKind: "immune",
      rolls: [],
      eff: 0,
      atkSpe,
      defSpe,
      defHp: Math.max(1, dStats.hp),
    };
  }

  const isPhys = move.cat === "Physical";
  let A = move.id === "bodypress" ? aStats.def : isPhys ? aStats.atk : aStats.spa;
  let D =
    move.id === "psyshock" || move.id === "psystrike"
      ? dStats.def
      : isPhys
      ? dStats.def
      : dStats.spd;

  const appliedAtkStage = isCrit && effAtkStage < 0 ? 0 : effAtkStage;
  const appliedDefStage = isCrit && effDefStage > 0 ? 0 : effDefStage;
  A = Math.max(1, Math.floor(A * _chsStageMult(appliedAtkStage)));
  D = Math.max(1, Math.floor(D * _chsStageMult(appliedDefStage)));

  if (isPhys && aAbClean === "hugepower") A = Math.floor(A * 2);
  if (isPhys && aItClean === "choiceband") A = Math.floor(A * 1.5);
  if (!isPhys && aItClean === "choicespecs") A = Math.floor(A * 1.5);
  if (!isPhys && dItClean === "assaultvest") D = Math.floor(D * 1.5);
  if (isPhys && weather === "snow" && defender.types?.includes("Ice")) D = Math.floor(D * 1.5);

  let itemMult = 1;
  if (aItClean === "lifeorb") itemMult *= 1.3;
  else if (isPhys && aItClean === "muscleband") itemMult *= 1.1;
  else if (!isPhys && aItClean === "wiseglasses") itemMult *= 1.1;
  else if (_CHS_TYPE_BOOST_ITEMS[aItClean] === moveType) itemMult *= 1.2;

  let berryMult = 1;
  if (eff >= 2 && _CHS_RESIST_BERRIES[dItClean] === moveType) {
    berryMult = 0.5;
  }

  let fieldMult = 1;
  if (weather === "sun") {
    if (moveType === "Fire") fieldMult *= 1.5;
    if (moveType === "Water") fieldMult *= 0.5;
  } else if (weather === "rain") {
    if (moveType === "Water") fieldMult *= 1.5;
    if (moveType === "Fire") fieldMult *= 0.5;
  }
  if (terrain === "grassy") {
    if (moveType === "Grass" && attacker.types?.includes("Flying") === false) fieldMult *= 1.3;
    if (move.id === "earthquake") fieldMult *= 0.5;
  } else if (terrain === "electric" && moveType === "Electric") {
    fieldMult *= 1.3;
  } else if (terrain === "psychic" && moveType === "Psychic") {
    fieldMult *= 1.3;
  }

  const spreadMult = doubles && isSpread ? 0.75 : 1;
  const critMult = isCrit ? 1.5 : 1;
  const screenActive = !isCrit && ((isPhys && reflect) || (!isPhys && lightScreen));
  const screenMult = screenActive ? (doubles ? 2732 / 4096 : 0.5) : 1;
  const hasStab = (attacker.types || []).includes(moveType);
  const stabMult = hasStab ? (aAbClean === "adaptability" ? 2.0 : 1.5) : 1;
  const multiscaleMult = dAbClean === "multiscale" ? 0.5 : 1;

  const baseDmg = Math.floor(Math.floor((22 * power * abPowerMult * (A / Math.max(1, D))) / 50) + 2);
  const rolls = [];
  for (let i = 85; i <= 100; i++) {
    let d = Math.floor((baseDmg * i) / 100);
    d = Math.floor(d * spreadMult);
    d = Math.floor(d * fieldMult);
    d = Math.floor(d * critMult);
    d = Math.floor(d * stabMult);
    d = Math.floor(d * eff);
    d = Math.floor(d * itemMult);
    d = Math.floor(d * berryMult);
    d = Math.floor(d * screenMult);
    d = Math.floor(d * multiscaleMult);
    rolls.push(Math.max(1, d));
  }

  const hp = Math.max(1, dStats.hp);
  const minDmg = rolls[0];
  const maxDmg = rolls[rolls.length - 1];
  const minPct = Number(((minDmg / hp) * 100).toFixed(1));
  const maxPct = Number(((maxDmg / hp) * 100).toFixed(1));
  const ohkoCount = rolls.filter((r) => r >= hp).length;
  const ohkoChance = Number(((ohkoCount / 16) * 100).toFixed(1));

  let twoHkoHits = 0;
  for (const r1 of rolls) {
    for (const r2 of rolls) {
      if (r1 + r2 >= hp) twoHkoHits++;
    }
  }
  const twoHkoChance = Number(((twoHkoHits / 256) * 100).toFixed(1));

  let koBadge = "3HKO+";
  let koKind = "chip";
  if (ohkoChance >= 100) {
    koBadge = "OHKO";
    koKind = "ohko";
  } else if (ohkoChance > 0) {
    koBadge = `${Math.round(ohkoChance)}% OHKO`;
    koKind = "ohko_roll";
  } else if (twoHkoChance >= 100) {
    koBadge = "2HKO";
    koKind = "twohko";
  } else if (twoHkoChance >= 20) {
    koBadge = `${Math.round(twoHkoChance)}% 2HKO`;
    koKind = "twohko_roll";
  }

  return {
    minDmg,
    maxDmg,
    minPct,
    maxPct,
    ohkoChance,
    twoHkoChance,
    koBadge,
    koKind,
    rolls,
    eff,
    atkSpe,
    defSpe,
    defHp: hp,
    moveName: move.nameEs || move.name,
  };
}

function _chsDefaultSetForPoke(sp, movesById) {
  const meta = _CHS_META_MAP.get(sp?.id);
  if (meta) {
    const spread = meta.spreads?.[0] || { nature: meta.natures?.[0]?.id || 0, sp: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 } };
    return {
      speciesId: sp.id,
      item: meta.items?.[0]?.id || "",
      ability: meta.abilities?.[0]?.name || sp.abilities?.[0]?.name || "",
      nature: spread.nature,
      sp: { ...spread.sp },
      moves: (meta.moves || []).slice(0, 4).map((m) => m.id),
    };
  }
  const bestMoves = [];
  for (const mv of movesById.values()) {
    if (mv.power >= 80 && sp?.types?.includes(mv.type) && mv.cat !== "Status") {
      bestMoves.push(mv.id);
      if (bestMoves.length >= 2) break;
    }
  }
  if (bestMoves.length === 0) bestMoves.push("tackle");
  const isPhys = (sp?.stats?.atk || 0) >= (sp?.stats?.spa || 0);
  return {
    speciesId: sp?.id || "",
    item: "lifeorb",
    ability: sp?.abilities?.[0]?.name || "",
    nature: isPhys ? 3 : 15,
    sp: isPhys
      ? { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }
      : { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 },
    moves: bestMoves,
  };
}

export function computeMetaMatchups({
  poke,
  customSet = null,
  metaList = CHAMPIONS_META_POKEMON,
  byId,
  movesById,
  typeChart,
  doubles = true,
  limit = 20,
}) {
  if (!poke) return { summary: { ohkos: 0, twoHkos: 0, survives: 0, outspeeds: 0, total: 0 }, rows: [] };
  const mySet = customSet || _chsDefaultSetForPoke(poke, movesById);
  const myStats = calcChampionsStats6(poke.stats, mySet.sp, mySet.nature);
  const myMoves = (mySet.moves || [])
    .map((mid) => movesById.get(mid))
    .filter((m) => m && m.power > 0 && m.cat !== "Status");

  const opponents = [...metaList]
    .sort((a, b) => b.usage - a.usage)
    .slice(0, limit);

  let ohkos = 0;
  let twoHkos = 0;
  let survives = 0;
  let outspeeds = 0;
  const rows = [];

  for (const oppMeta of opponents) {
    const oppSp = byId.get(oppMeta.id);
    if (!oppSp) continue;
    const oppSet = _chsDefaultSetForPoke(oppSp, movesById);
    const oppStats = calcChampionsStats6(oppSp.stats, oppSet.sp, oppSet.nature);
    const oppMoves = (oppSet.moves || [])
      .map((mid) => movesById.get(mid))
      .filter((m) => m && m.power > 0 && m.cat !== "Status");

    let myBest = null;
    for (const mv of myMoves) {
      const r = calcChampionsDamage({
        attacker: poke,
        defender: oppSp,
        move: mv,
        atkSp: mySet.sp,
        defSp: oppSet.sp,
        atkNature: mySet.nature,
        defNature: oppSet.nature,
        atkItem: mySet.item,
        defItem: oppSet.item,
        atkAbility: mySet.ability,
        defAbility: oppSet.ability,
        doubles,
        typeChart,
      });
      if (!myBest || r.maxPct > myBest.maxPct) {
        myBest = { ...r, moveId: mv.id, moveName: mv.nameEs || mv.name };
      }
    }

    let oppBest = null;
    for (const mv of oppMoves) {
      const r = calcChampionsDamage({
        attacker: oppSp,
        defender: poke,
        move: mv,
        atkSp: oppSet.sp,
        defSp: mySet.sp,
        atkNature: oppSet.nature,
        defNature: mySet.nature,
        atkItem: oppSet.item,
        defItem: mySet.item,
        atkAbility: oppSet.ability,
        defAbility: mySet.ability,
        doubles,
        typeChart,
      });
      if (!oppBest || r.maxPct > oppBest.maxPct) {
        oppBest = { ...r, moveId: mv.id, moveName: mv.nameEs || mv.name };
      }
    }

    if (myBest?.ohkoChance >= 100) ohkos += 1;
    else if (myBest && (myBest.twoHkoChance >= 100 || myBest.maxPct >= 50)) twoHkos += 1;
    if (!oppBest || oppBest.maxPct < 100) survives += 1;
    const first = myStats.spe > oppStats.spe ? "me" : myStats.spe < oppStats.spe ? "opp" : "tie";
    if (first === "me") outspeeds += 1;

    rows.push({
      oppId: oppSp.id,
      oppName: oppSp.displayEs || oppSp.nameEs || oppSp.name,
      oppUsage: oppMeta.usage,
      oppAbility: oppSet.ability,
      oppItem: oppSet.item,
      myBest: myBest || { moveName: "—", koBadge: "—", koKind: "none", minPct: 0, maxPct: 0 },
      oppBest: oppBest || { moveName: "—", koBadge: "—", koKind: "none", minPct: 0, maxPct: 0 },
      first,
      mySpe: myStats.spe,
      oppSpe: oppStats.spe,
    });
  }

  return {
    summary: { ohkos, twoHkos, survives, outspeeds, total: rows.length },
    rows,
  };
}

export function buildChampionsAbilitiesIndex(abilities, byId) {
  const usageMap = new Map();
  const usersMap = new Map();
  for (const mp of CHAMPIONS_META_POKEMON) {
    const sp = byId.get(mp.id);
    if (!sp) continue;
    for (const ab of mp.abilities || []) {
      const key = _chsClean(ab.name);
      const contrib = (mp.usage * (ab.pct || 0)) / 100;
      usageMap.set(key, (usageMap.get(key) || 0) + contrib);
      if (!usersMap.has(key)) usersMap.set(key, []);
      usersMap.get(key).push({ id: sp.id, name: sp.name, usage: mp.usage, isMega: sp.formCategory === "mega", types: sp.types || [] });
    }
  }

  return (abilities || []).map((ab) => {
    const key = _chsClean(ab.name);
    const meta = CHAMPIONS_ABILITIES_META[key] || null;
    const users = (usersMap.get(key) || []).sort((a, b) => b.usage - a.usage);
    const typeSet = new Set();
    let hasMegaUser = false;
    let onlyMega = users.length > 0;
    for (const u of users) {
      if (u.isMega) hasMegaUser = true;
      else onlyMega = false;
      for (const t of u.types) typeSet.add(t);
    }
    const rawUsage = usageMap.get(key) || 0;
    return {
      id: ab.id || key,
      num: ab.num,
      name: ab.name,
      nameEs: ab.nameEs || ab.name,
      roles: meta?.roles || ["other"],
      reg: meta?.reg || "M-A",
      descEs: meta?.descEs || "Efecto oficial de combate en Pokémon Champions.",
      usage: Number(Math.min(100, rawUsage).toFixed(1)),
      users,
      types: [...typeSet],
      hasMegaUser,
      onlyMega: users.length > 0 && onlyMega,
      inMeta: users.length > 0,
    };
  });
}

export function buildChampionsItemsIndex(items, byId) {
  const usageMap = new Map();
  const usersMap = new Map();
  for (const mp of CHAMPIONS_META_POKEMON) {
    const sp = byId.get(mp.id);
    if (!sp) continue;
    for (const it of mp.items || []) {
      const key = it.id;
      const contrib = (mp.usage * (it.pct || 0)) / 100;
      usageMap.set(key, (usageMap.get(key) || 0) + contrib);
      if (!usersMap.has(key)) usersMap.set(key, []);
      usersMap.get(key).push({ id: sp.id, name: sp.name, usage: mp.usage, types: sp.types || [] });
    }
  }

  return (items || [])
    .map((it) => {
      const meta = CHAMPIONS_ITEMS_META[it.id] || null;
      const users = (usersMap.get(it.id) || []).sort((a, b) => b.usage - a.usage);
      const isMegaStone = /(ite|itex|itey|itez)$/.test(it.id) || meta?.category === "mega";
      const isBerry = it.id.endsWith("berry") || meta?.category === "berry";
      if (!meta && users.length === 0 && !isMegaStone && !isBerry) return null;
      const category = meta?.category || (isMegaStone ? "mega" : isBerry ? "berry" : "held");
      const vp = meta?.vp ?? (isMegaStone ? 2000 : isBerry ? 400 : 700);
      const vpTag = meta?.vpTag || (vp === 0 ? "Gratis" : `${vp} VP`);
      const types = new Set(meta?.typeTag ? [meta.typeTag] : []);
      for (const u of users) for (const t of u.types) types.add(t);
      return {
        id: it.id,
        name: it.name,
        nameEs: it.nameEs || it.name,
        category,
        vp,
        vpTag,
        effects: meta?.effects || (isMegaStone ? ["power"] : isBerry ? ["resist_berry"] : ["other"]),
        typeTag: meta?.typeTag || "",
        types: [...types],
        reg: meta?.reg || "M-A",
        descEs: meta?.descEs || (isMegaStone ? "Megapiedra para activar la Megaevolución en combate." : isBerry ? "Baya consumible de apoyo o reducción de daño." : "Objeto equipado de combate competitivo."),
        usage: Number(Math.min(100, usageMap.get(it.id) || 0).toFixed(1)),
        users,
        inMeta: users.length > 0 || Boolean(meta),
      };
    })
    .filter(Boolean);
}

export function buildChampionsMovesIndex(moves) {
  const usageMap = new Map();
  const usersMap = new Map();
  for (const mp of CHAMPIONS_META_POKEMON) {
    for (const mv of mp.moves || []) {
      const contrib = (mp.usage * (mv.pct || 0)) / 100;
      usageMap.set(mv.id, (usageMap.get(mv.id) || 0) + contrib);
      if (!usersMap.has(mv.id)) usersMap.set(mv.id, []);
      usersMap.get(mv.id).push({ id: mp.id, usage: mp.usage });
    }
  }

  return (moves || []).map((mv) => {
    const meta = CHAMPIONS_MOVES_META[mv.id] || null;
    const users = (usersMap.get(mv.id) || []).sort((a, b) => b.usage - a.usage);
    const roles = meta?.roles ? [...meta.roles] : [];
    const mechanics = meta?.mechanics ? [...meta.mechanics] : [];
    if (!meta) {
      if ((mv.prio || 0) > 0) roles.push("priority");
      if (mv.acc === true && mv.cat !== "Status") mechanics.push("never_miss");
    }
    return {
      id: mv.id,
      name: mv.name,
      nameEs: mv.nameEs || mv.name,
      type: mv.type,
      cat: mv.cat,
      power: mv.power || 0,
      acc: mv.acc,
      pp: mv.pp || 0,
      prio: mv.prio || 0,
      roles,
      mechanics,
      target: meta?.target || (roles.includes("spread") ? "Rivales" : mv.cat === "Status" ? "Propio/Campo" : "1 rival"),
      descEs: meta?.descEs || (mv.power > 0 ? `Ataque de tipo ${mv.type} (${mv.cat === "Physical" ? "Físico" : "Especial"}).` : "Movimiento de estado táctico."),
      usage: Number(Math.min(100, (usageMap.get(mv.id) || 0) / 6).toFixed(1)),
      users,
      inMeta: users.length > 0 || Boolean(meta),
    };
  });
}

export function createChampionsMonFromMeta(speciesId, byId) {
  const sp = byId.get(speciesId);
  if (!sp) return null;
  const meta = _CHS_META_MAP.get(speciesId);
  if (meta) {
    const spr = meta.spreads?.[0] || { nature: meta.natures?.[0]?.id || 0, sp: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 } };
    return {
      speciesId: sp.id,
      item: meta.items?.[0]?.id || "",
      ability: meta.abilities?.[0]?.name || sp.abilities?.[0]?.name || "",
      nature: spr.nature,
      sp: clampChampionsSpMap(spr.sp),
      moves: (meta.moves || []).slice(0, 4).map((m) => m.id),
    };
  }
  const isPhys = (sp.stats?.atk || 0) >= (sp.stats?.spa || 0);
  return {
    speciesId: sp.id,
    item: "focussash",
    ability: sp.abilities?.[0]?.name || "",
    nature: isPhys ? 3 : 15,
    sp: isPhys
      ? { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }
      : { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 },
    moves: ["protect"],
  };
}

export function loadChampionsTeams() {
  try {
    const raw = localStorage.getItem(_CHS_TEAMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [
    {
      id: "ch_team_default",
      name: "Mi equipo Champions",
      reg: "M-D",
      mons: [],
    },
  ];
}

export function saveChampionsTeams(teams) {
  try {
    localStorage.setItem(_CHS_TEAMS_KEY, JSON.stringify(teams));
  } catch {}
}

export function exportChampionsSetToShowdown(mon, byId, movesById, itemsById) {
  const sp = byId.get(mon?.speciesId);
  if (!sp) return "";
  const it = mon.item ? itemsById.get(mon.item)?.name || mon.item : "";
  const head = it ? `${sp.name} @ ${it}` : sp.name;
  const nat = NATURES[Number(mon.nature) || 0] || NATURES[0];
  const spClean = clampChampionsSpMap(mon.sp);
  const evParts = [
    ["HP", spClean.hp],
    ["Atk", spClean.atk],
    ["Def", spClean.def],
    ["SpA", spClean.spa],
    ["SpD", spClean.spd],
    ["Spe", spClean.spe],
  ]
    .filter(([, v]) => v > 0)
    .map(([lbl, v]) => `${spToClassicEv(v)} ${lbl}`);

  const lines = [head];
  if (mon.ability) lines.push(`Ability: ${mon.ability}`);
  lines.push("Level: 50");
  if (evParts.length > 0) lines.push(`EVs: ${evParts.join(" / ")}`);
  lines.push(`${nat.en} Nature`);
  for (const mid of (mon.moves || []).slice(0, 4)) {
    const mv = movesById.get(mid);
    if (mv) lines.push(`- ${mv.name}`);
  }
  return lines.join("\n");
}

export function exportChampionsTeamToShowdown(team, byId, movesById, itemsById) {
  return (team?.mons || [])
    .map((m) => exportChampionsSetToShowdown(m, byId, movesById, itemsById))
    .filter(Boolean)
    .join("\n\n");
}

export function computeChampionsTeamCoverage(mons, byId, typeChart) {
  const out = {};
  for (const t of TYPES_ORDER) out[t] = { weak: 0, resist: 0, immune: 0 };
  for (const m of mons || []) {
    const sp = byId.get(m?.speciesId);
    if (!sp) continue;
    const def = computeTypeDefenses(typeChart, sp.types);
    for (const t of TYPES_ORDER) {
      const mult = Number(def[t] ?? 1);
      if (mult === 0) out[t].immune += 1;
      else if (mult >= 2) out[t].weak += 1;
      else if (mult < 1) out[t].resist += 1;
    }
  }
  return out;
}
