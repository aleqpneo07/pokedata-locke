/**
 * Carga modular de guías de edición (data/editions/*.json) con soporte offline
 * (window.__POKEDATA_BUNDLE__.editions), caché IndexedDB y respaldo desde GAME_TEMPLATES.
 */

import { cachedFetchJson } from "./cacheService.js";

const _edSvcMemCache = new Map();

export function buildFallbackEditionGuide(tpl) {
  const badges = Array.isArray(tpl?.badges) ? tpl.badges : [];
  const lastCap = badges.length > 0 ? Number(badges[badges.length - 1].cap) || 50 : 50;
  return {
    id: tpl?.id || "custom",
    name: tpl?.name || "Edición personalizada",
    region: "Región personalizada",
    platform: "Emulador / Consola",
    notes: "Plantilla generada automáticamente desde la configuración base. Puedes ajustar cualquier Level Cap en el Tracker o añadir tu propio archivo en data/editions/.",
    gyms: badges.map((b, idx) => ({
      index: idx,
      badge: b.name,
      leader: b.leader,
      city: `Gimnasio ${idx + 1}`,
      type: "Variado",
      cap: b.cap,
      teamSize: 3,
      tips: "Ajusta tu equipo y revisa debilidades en la Pokédex antes de entrar al gimnasio.",
    })),
    league: {
      cap: Math.min(100, lastCap + 8),
      eliteFour: [],
      champion: {
        name: "Campeón / Final de Run",
        type: "Variado",
        tips: "Asegura cobertura equilibrada, objetos competitivos y plan de cambios antes de la Liga.",
      },
    },
    keyBattles: [],
  };
}

export async function loadEditionGuide(gameId, fallbackTemplates = []) {
  const id = String(gameId || "emerald");
  if (_edSvcMemCache.has(id)) {
    return _edSvcMemCache.get(id);
  }

  // 1) Offline single-file bundle
  const bundled =
    typeof window !== "undefined" &&
    window.__POKEDATA_BUNDLE__ &&
    window.__POKEDATA_BUNDLE__.editions &&
    window.__POKEDATA_BUNDLE__.editions[id];
  if (bundled && typeof bundled === "object") {
    _edSvcMemCache.set(id, bundled);
    return bundled;
  }

  // 2) JSON modular con caché (en HTTP/HTTPS)
  if (typeof location !== "undefined" && location.protocol !== "file:") {
    try {
      const data = await cachedFetchJson(`data/editions/${encodeURIComponent(id)}.json`, 1000 * 60 * 60 * 24);
      if (data && typeof data === "object" && Array.isArray(data.gyms)) {
        _edSvcMemCache.set(id, data);
        return data;
      }
    } catch {
      // Continuamos al respaldo generado desde GAME_TEMPLATES
    }
  }

  // 3) Respaldo desde GAME_TEMPLATES (bw, xy, sm, swsh, custom, etc.)
  const tpl =
    fallbackTemplates.find((g) => g.id === id) ||
    fallbackTemplates.find((g) => g.id === "emerald") ||
    fallbackTemplates[0];
  const generated = buildFallbackEditionGuide(tpl);
  _edSvcMemCache.set(id, generated);
  return generated;
}
