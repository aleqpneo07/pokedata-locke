import { COMPETITIVE_ITEMS, STAT_STAGES, NATURES } from "./constants.js";
import { computeTypeDefenses } from "./typeEffectiveness.js";

/**
 * Official Pokémon Gen 3-9 stat formulas, Speed Checker, and Locke Damage Calculator.
 */

export function spToEv(sp) {
  const n = Math.max(0, Math.min(32, Math.round(Number(sp) || 0)));
  return n <= 0 ? 0 : Math.min(252, n * 8 - 4);
}

export function evToSp(ev) {
  const n = Math.max(0, Math.min(252, Math.round(Number(ev) || 0)));
  return n <= 0 ? 0 : Math.min(32, Math.floor((n + 4) / 8));
}

export function calcHpStat(base, level, iv, ev) {
  if (base === 1) return 1; // Shedinja special rule
  return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
}

export function calcOtherStat(base, level, iv, ev, natureMod) {
  const raw = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
  return Math.floor(raw * natureMod);
}

export function calcExactStat(statKey, base, level, iv = 15, ev = 0, natureMod = 1.0) {
  if (statKey === "hp") {
    return calcHpStat(base, level, iv, ev);
  }
  return calcOtherStat(base, level, iv, ev, natureMod);
}

export function getNatureModForStat(natureId, statKey) {
  if (statKey === "hp") return 1.0;
  const nat = NATURES.find((n) => n.id === Number(natureId) || n.en.toLowerCase() === String(natureId).toLowerCase());
  if (!nat) return 1.0;
  if (nat.up === statKey) return 1.1;
  if (nat.down === statKey) return 0.9;
  return 1.0;
}

export function getStatMinMax(statKey, base, level = 100) {
  if (statKey === "hp") {
    return {
      min: calcHpStat(base, level, 0, 0),
      max: calcHpStat(base, level, 31, 252),
    };
  }
  return {
    min: calcOtherStat(base, level, 0, 0, 0.9),
    max: calcOtherStat(base, level, 31, 252, 1.1),
  };
}

export function isItemCompatible(item, pokemon) {
  if (!item || !pokemon) return true;
  if (item.requiresEvo && (!pokemon.evos || pokemon.evos.length === 0)) {
    return false;
  }
  if (item.speciesOnly && !item.speciesOnly.includes(pokemon.baseSpecies)) {
    return false;
  }
  return true;
}

export function getBoosterTargetStat(pokemon, level) {
  const order = ["atk", "def", "spa", "spd", "spe"];
  let bestKey = "atk";
  let bestVal = -1;
  for (const k of order) {
    const val = getStatMinMax(k, pokemon.stats[k], level).max;
    if (val > bestVal) {
      bestVal = val;
      bestKey = k;
    }
  }
  return bestKey;
}

export function getStatModifierInfo(pokemon, statKey, level, itemId, stage) {
  const item = COMPETITIVE_ITEMS.find((it) => it.id === itemId) || COMPETITIVE_ITEMS[0];
  const compatible = isItemCompatible(item, pokemon);

  let itemMult = 1;
  let modKind = "none";

  if (compatible && item.id !== "none") {
    if (item.kind === "booster") {
      const target = getBoosterTargetStat(pokemon, level);
      if (statKey === target) {
        itemMult = statKey === "spe" ? 1.5 : 1.3;
        modKind = "stat";
      }
    } else if (item.mods[statKey]) {
      itemMult = item.mods[statKey];
      modKind = item.kind;
    }
  }

  let stageMult = 1;
  if (statKey !== "hp" && stage !== 0) {
    const stObj = STAT_STAGES.find((s) => s.stage === stage);
    if (stObj) stageMult = stObj.mult;
  }

  return {
    item,
    compatible,
    itemMult,
    stageMult,
    totalMult: itemMult * stageMult,
    modKind,
  };
}

export function getStageMultiplier(stage) {
  const s = Number(stage) || 0;
  if (s >= 0) return (2 + s) / 2;
  return 2 / (2 - s);
}

/**
 * Speed Checker for Randomlocke / Nuzlocke combat.
 */
export function calcSpeedCheck({
  mySpeed,
  myStage = 0,
  myItem = "none",
  myParalyzed = false,
  rivalBaseSpe,
  rivalLevel,
  rivalStage = 0,
  rivalItem = "none",
}) {
  let myMult = getStageMultiplier(myStage);
  if (myItem === "choicescarf") myMult *= 1.5;
  if (myItem === "ironball") myMult *= 0.5;
  if (myParalyzed) myMult *= 0.5;
  const effMy = Math.floor(Number(mySpeed) * myMult);

  let rMult = getStageMultiplier(rivalStage);
  if (rivalItem === "choicescarf") rMult *= 1.5;
  if (rivalItem === "ironball") rMult *= 0.5;

  const min = Math.floor(calcOtherStat(rivalBaseSpe, rivalLevel, 0, 0, 0.9) * rMult);
  const neutral = Math.floor(calcOtherStat(rivalBaseSpe, rivalLevel, 15, 0, 1.0) * rMult);
  const maxWild = Math.floor(calcOtherStat(rivalBaseSpe, rivalLevel, 31, 0, 1.1) * rMult);
  const maxTrained = Math.floor(calcOtherStat(rivalBaseSpe, rivalLevel, 31, 252, 1.1) * rMult);

  let verdict = "tie_risk";
  let verdictText = "Depende de IVs / Naturaleza del rival";
  if (effMy > maxTrained) {
    verdict = "faster";
    verdictText = "Eres MÁS RÁPIDO seguro (supera incluso 31 IV + 252 EV)";
  } else if (effMy > maxWild) {
    verdict = "likely_faster";
    verdictText = "Más rápido en aventura (supera 31 IV sin EVs)";
  } else if (effMy < min) {
    verdict = "slower";
    verdictText = "Eres MÁS LENTO incluso con 0 IV y naturaleza desfavorable";
  }

  return {
    effMy,
    rivalRange: { min, neutral, maxWild, maxTrained },
    verdict,
    verdictText,
  };
}

/**
 * Simplified official Gen 5-9 Damage Calculator for Randomlocke / Nuzlocke.
 */
export function calcLockeDamage({
  atkPoke,
  defPoke,
  atkLevel,
  defLevel,
  move,
  atkStatOverride = null,
  defStatOverride = null,
  defHpOverride = null,
  atkStage = 0,
  defStage = 0,
  atkItem = "none",
  isCrit = false,
  stabOverride = null,
  customDefTypes = null,
  customDefAbility = "",
  rivalIv = 15,
  typeChart,
}) {
  if (!move || move.cat === "Status" || (move.power || 0) <= 0) {
    return {
      minDmg: 0,
      maxDmg: 0,
      defHp: defHpOverride || calcHpStat(defPoke.stats.hp, defLevel, rivalIv, 0),
      minPct: 0,
      maxPct: 0,
      eff: 1,
      stab: false,
      koLabel: "Movimiento de Estado (0 daño)",
    };
  }

  const isPhys = move.cat === "Physical";
  const atkKey = isPhys ? "atk" : "spa";
  const defKey = isPhys ? "def" : "spd";

  const baseAtkStat =
    atkStatOverride && atkStatOverride > 0
      ? Number(atkStatOverride)
      : calcOtherStat(atkPoke.stats[atkKey], atkLevel, 15, 0, 1.0);
  const baseDefStat =
    defStatOverride && defStatOverride > 0
      ? Number(defStatOverride)
      : calcOtherStat(defPoke.stats[defKey], defLevel, rivalIv, 0, 1.0);
  const defHp =
    defHpOverride && defHpOverride > 0
      ? Number(defHpOverride)
      : calcHpStat(defPoke.stats.hp, defLevel, rivalIv, 0);

  // Crits ignore negative attack stages and positive defense stages
  const effAtkStage = isCrit && atkStage < 0 ? 0 : atkStage;
  const effDefStage = isCrit && defStage > 0 ? 0 : defStage;

  let A = Math.floor(baseAtkStat * getStageMultiplier(effAtkStage));
  let D = Math.max(1, Math.floor(baseDefStat * getStageMultiplier(effDefStage)));

  if (atkItem === "choiceband" && isPhys) A = Math.floor(A * 1.5);
  if (atkItem === "choicespecs" && !isPhys) A = Math.floor(A * 1.5);
  if (atkItem === "lightball" && atkPoke.baseSpecies === "Pikachu") A *= 2;
  if (atkItem === "thickclub" && isPhys && ["Cubone", "Marowak"].includes(atkPoke.baseSpecies)) {
    A *= 2;
  }

  const defTypes =
    customDefTypes && customDefTypes.length > 0 ? customDefTypes : defPoke.types;
  const defMap = computeTypeDefenses(typeChart, defTypes, customDefAbility);
  const eff = defMap[move.type] ?? 1;

  if (eff === 0) {
    return {
      minDmg: 0,
      maxDmg: 0,
      defHp,
      minPct: 0,
      maxPct: 0,
      eff: 0,
      stab: false,
      koLabel: "Inmune (0 daño)",
    };
  }

  const stab =
    stabOverride !== null ? stabOverride : atkPoke.types.includes(move.type);

  const baseDmg =
    Math.floor(
      Math.floor(Math.floor((2 * atkLevel) / 5 + 2) * move.power * (A / D)) / 50
    ) + 2;

  let mod = 1;
  if (isCrit) mod *= 1.5;
  if (stab) mod *= 1.5;
  mod *= eff;
  if (atkItem === "lifeorb") mod *= 1.3;
  else if (atkItem === "muscleband" && isPhys) mod *= 1.1;
  else if (atkItem === "wiseglasses" && !isPhys) mod *= 1.1;
  else if (atkItem === "expertbelt" && eff > 1) mod *= 1.2;

  const minDmg = Math.max(1, Math.floor(Math.floor(baseDmg * 0.85) * mod));
  const maxDmg = Math.max(1, Math.floor(baseDmg * mod));
  const minPct = Number(((minDmg / defHp) * 100).toFixed(1));
  const maxPct = Number(((maxDmg / defHp) * 100).toFixed(1));

  let koLabel = "Sobrevive cómodo";
  if (minDmg >= defHp) koLabel = "OHKO garantizado (1 golpe)";
  else if (maxDmg >= defHp) koLabel = "Posible OHKO (depende del roll)";
  else if (minDmg * 2 >= defHp) koLabel = "2HKO garantizado (2 golpes)";
  else if (maxDmg * 2 >= defHp) koLabel = "Posible 2HKO";
  else if (maxDmg * 3 >= defHp) koLabel = "3HKO aprox.";

  return { minDmg, maxDmg, defHp, minPct, maxPct, eff, stab, koLabel };
}

export function getStatBarColor(val) {
  if (val < 30) return "#f34444";
  if (val < 60) return "#ff7f0f";
  if (val < 90) return "#ffdd57";
  if (val < 120) return "#a0e515";
  if (val < 150) return "#23cd5e";
  return "#00c2b8";
}

export function getStatBarPercent(val, maxRef = 200) {
  return Math.min(100, Math.round((val / maxRef) * 100));
}

export function inferRoleSummary(stats) {
  const { hp, atk, def, spa, spd, spe } = stats;
  const avgDef = (def + spd) / 2;
  const bulkScore = hp * 0.7 + avgDef * 1.1;
  const offense = Math.max(atk, spa);
  const offScore = offense * 1.35;

  if (atk >= 95 && spa >= 95 && Math.abs(atk - spa) <= 20) {
    return spe >= 95 ? "Atacante Mixto Veloz" : "Atacante Mixto";
  }
  if (offScore >= bulkScore) {
    if (atk > spa + 12) return spe >= 98 ? "Sweeper Físico" : "Atacante Físico";
    if (spa > atk + 12) return spe >= 98 ? "Sweeper Especial" : "Atacante Especial";
    return spe >= 98 ? "Atacante Mixto Veloz" : "Equilibrado";
  }
  if (def > spd + 25) return "Muralla Física";
  if (spd > def + 25) return "Muralla Especial";
  return hp + avgDef >= 170 ? "Tanque / Soporte" : "Equilibrado";
}
