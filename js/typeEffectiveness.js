import { TYPES_ORDER, DEFENSIVE_ABILITY_MODS } from "./constants.js";

/**
 * Computes the defensive multiplier against each of the 18 attacking types
 * for defendingTypes (1 or 2 types), optionally applying a defensive ability override.
 */
export function computeTypeDefenses(typeChart, defendingTypes, abilityOverride = "") {
  const result = {};
  const abMod = abilityOverride ? DEFENSIVE_ABILITY_MODS[abilityOverride] : null;

  for (const atkType of TYPES_ORDER) {
    const row = typeChart[atkType] || {};
    let mult = 1;
    for (const defType of defendingTypes) {
      const m = row[defType];
      if (typeof m === "number") {
        mult *= m;
      }
    }

    if (abMod) {
      if (abMod.typeMods && Object.prototype.hasOwnProperty.call(abMod.typeMods, atkType)) {
        const tm = abMod.typeMods[atkType];
        if (tm === 0) mult = 0;
        else mult *= tm;
      }
      if (abMod.special === "wonderguard" && mult < 2) {
        mult = 0;
      } else if (abMod.special === "filter" && mult >= 2) {
        mult *= 0.75;
      }
    }

    result[atkType] = mult;
  }
  return result;
}

/**
 * Groups attacking types by multiplier bucket, preserving standard + special ability buckets.
 */
export function groupTypeDefenses(defenseMap) {
  const buckets = new Map();
  for (const atkType of TYPES_ORDER) {
    const mult = defenseMap[atkType];
    if (!buckets.has(mult)) buckets.set(mult, []);
    buckets.get(mult).push(atkType);
  }
  return buckets;
}

export function formatMultiplier(mult) {
  if (mult === 4) return "×4";
  if (mult === 3) return "×3";
  if (mult === 2) return "×2";
  if (mult === 1.5) return "×1.5";
  if (mult === 1.25) return "×1.25";
  if (mult === 1) return "×1";
  if (mult === 0.75) return "×0.75";
  if (mult === 0.5) return "1/2";
  if (mult === 0.25) return "1/4";
  if (mult === 0) return "0";
  return `×${Number(mult.toFixed(2))}`;
}

export function getMultiplierClass(mult) {
  if (mult >= 3) return "mult-4";
  if (mult > 1) return "mult-2";
  if (mult === 1) return "mult-1";
  if (mult > 0.25) return "mult-half";
  if (mult > 0) return "mult-quarter";
  return "mult-0";
}

/**
 * Computes defensive & offensive coverage summary for the active 6-Pokémon team.
 */
export function computeTeamCoverage(typeChart, teamList, byId, movesById) {
  const defensive = [];
  const moveTypes = new Set();

  for (const mon of teamList) {
    for (const mvId of mon.moves || []) {
      const mv = movesById.get(mvId);
      if (mv && mv.cat !== "Status") {
        moveTypes.add(mv.type);
      }
    }
  }

  for (const atkType of TYPES_ORDER) {
    let weak = 0;
    let quadWeak = 0;
    let resist = 0;
    let immune = 0;

    for (const mon of teamList) {
      const sp = byId.get(mon.speciesId);
      if (!sp) continue;
      const types =
        mon.customTypes && mon.customTypes.length > 0 ? mon.customTypes : sp.types;
      const ab = mon.customAbility || "";
      const map = computeTypeDefenses(typeChart, types, ab);
      const m = map[atkType];
      if (m >= 4) {
        weak += 1;
        quadWeak += 1;
      } else if (m > 1) {
        weak += 1;
      } else if (m === 0) {
        immune += 1;
      } else if (m < 1) {
        resist += 1;
      }
    }

    const critical = teamList.length > 0 && weak >= 3 && resist + immune === 0;
    defensive.push({ type: atkType, weak, quadWeak, resist, immune, critical });
  }

  const offensiveCovered = [];
  const offensiveMissing = [];
  for (const defType of TYPES_ORDER) {
    let best = 0;
    for (const mType of moveTypes) {
      const m = typeChart[mType]?.[defType] ?? 1;
      if (m > best) best = m;
    }
    if (best >= 2) offensiveCovered.push(defType);
    else offensiveMissing.push(defType);
  }

  return {
    defensive,
    moveTypes: Array.from(moveTypes),
    offensiveCovered,
    offensiveMissing,
  };
}
