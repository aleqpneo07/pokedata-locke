/**
 * Fondos dinámicos de la Arena Showdown (24 escenarios oficiales de Pokémon Showdown).
 * - Selección aleatoria automática en cada combate (sin repetir el inmediatamente anterior).
 * - Efecto Ken Burns y partículas ligeras por bioma 100 % CSS GPU (sin rAF extra).
 * - Fallback offline mediante degradado CSS acorde a cada escenario.
 * - Prefijo interno _bbg* para compatibilidad con bundle_singlefile.py (IIFE).
 */

export const PS_BG_BASE = "https://play.pokemonshowdown.com/fx/";
const _BBG_STORAGE_KEY = "pokedata_arena_bg_pref_v1";

export const ARENA_BACKGROUNDS = [
  // Escenarios Showdown (16)
  {
    id: "forest",
    group: "Escenarios Showdown",
    label: "🌲 Bosque Esmeralda",
    file: "bg-forest.png",
    ambient: "fireflies",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #4b8f5e 0%, #6cb16e 42%, #3a7538 45%, #234b24 100%)",
  },
  {
    id: "meadow",
    group: "Escenarios Showdown",
    label: "🌸 Pradera Florida",
    file: "bg-meadow.png",
    ambient: "petals",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #6dbcf2 0%, #bce6fc 42%, #7fc85e 45%, #4a8c31 100%)",
  },
  {
    id: "route",
    group: "Escenarios Showdown",
    label: "🌿 Ruta Pokémon",
    file: "bg-route.png",
    ambient: "sunbeams",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #5daee8 0%, #a9daf8 42%, #87c45f 45%, #558b3c 100%)",
  },
  {
    id: "beach",
    group: "Escenarios Showdown",
    label: "🏖️ Playa Tropical",
    file: "bg-beach.png",
    ambient: "sunbeams",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #59b4f2 0%, #9ee0fa 36%, #2b9ad4 41%, #edd49b 46%, #d5b473 100%)",
  },
  {
    id: "beachshore",
    group: "Escenarios Showdown",
    label: "🌊 Orilla del Mar",
    file: "bg-beachshore.png",
    ambient: "water",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #74c2f4 0%, #c6eafd 34%, #2c8ec7 42%, #e6cea0 54%, #cbb07a 100%)",
  },
  {
    id: "river",
    group: "Escenarios Showdown",
    label: "🏞️ Ribera del Río",
    file: "bg-river.png",
    ambient: "fireflies",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #6bb5e8 0%, #b5e0f5 38%, #4790b8 46%, #66a354 58%, #3c6c33 100%)",
  },
  {
    id: "deepsea",
    group: "Escenarios Showdown",
    label: "🫧 Fondo Marino",
    file: "bg-deepsea.png",
    ambient: "bubbles",
    darkTone: true,
    fallbackGradient: "linear-gradient(180deg, #0b2d52 0%, #10497c 46%, #0c355c 50%, #071f38 100%)",
  },
  {
    id: "city",
    group: "Escenarios Showdown",
    label: "🏙️ Ciudad Luminosa",
    file: "bg-city.png",
    ambient: "bokeh",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #4f78a8 0%, #96b8d8 42%, #6d7888 45%, #475262 100%)",
  },
  {
    id: "desert",
    group: "Escenarios Showdown",
    label: "🏜️ Desierto Árido",
    file: "bg-desert.png",
    ambient: "sand",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #86c1e8 0%, #f1d9a7 42%, #deb266 46%, #b6843d 100%)",
  },
  {
    id: "mountain",
    group: "Escenarios Showdown",
    label: "⛰️ Cumbre Montañosa",
    file: "bg-mountain.png",
    ambient: "mist",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #6b9ec9 0%, #bed6ea 40%, #8f969e 46%, #596069 100%)",
  },
  {
    id: "thunderplains",
    group: "Escenarios Showdown",
    label: "⚡ Llanura Eléctrica",
    file: "bg-thunderplains.png",
    ambient: "sparks",
    darkTone: true,
    fallbackGradient: "linear-gradient(180deg, #1d2948 0%, #374a75 44%, #3c4d35 48%, #222e22 100%)",
  },
  {
    id: "volcanocave",
    group: "Escenarios Showdown",
    label: "🌋 Cueva Volcánica",
    file: "bg-volcanocave.png",
    ambient: "embers",
    darkTone: true,
    fallbackGradient: "linear-gradient(180deg, #2d1414 0%, #6d2619 42%, #441812 48%, #1d0d0d 100%)",
  },
  {
    id: "icecave",
    group: "Escenarios Showdown",
    label: "❄️ Caverna Helada",
    file: "bg-icecave.png",
    ambient: "snow",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #4b7da8 0%, #a9daf5 42%, #86bddb 46%, #45779c 100%)",
  },
  {
    id: "dampcave",
    group: "Escenarios Showdown",
    label: "💎 Gruta Cristalina",
    file: "bg-dampcave.png",
    ambient: "crystal",
    darkTone: true,
    fallbackGradient: "linear-gradient(180deg, #1a2436 0%, #2d445f 42%, #1d3145 48%, #121c2a 100%)",
  },
  {
    id: "earthycave",
    group: "Escenarios Showdown",
    label: "🪨 Cueva Terrosa",
    file: "bg-earthycave.png",
    ambient: "dust",
    darkTone: true,
    fallbackGradient: "linear-gradient(180deg, #2e221b 0%, #594333 44%, #453326 48%, #261b13 100%)",
  },
  {
    id: "space",
    group: "Escenarios Showdown",
    label: "🌌 Espacio Exterior",
    file: "bg-space.jpg",
    ambient: "stars",
    darkTone: true,
    fallbackGradient: "radial-gradient(circle at 70% 25%, #3b2d7a 0%, #141936 45%, #070914 100%)",
  },

  // Ilustraciones Pokémon HD (4)
  {
    id: "charizards",
    group: "Ilustraciones Pokémon HD",
    label: "🔥 Cielo Charizard (HD)",
    file: "client-bg-charizards.jpg",
    ambient: "embers",
    darkTone: true,
    fallbackGradient: "linear-gradient(180deg, #3c1f2e 0%, #9b3e28 48%, #532422 100%)",
  },
  {
    id: "shaymin",
    group: "Ilustraciones Pokémon HD",
    label: "🌺 Jardín Shaymin (HD)",
    file: "client-bg-shaymin.jpg",
    ambient: "petals",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #5cb2f0 0%, #a8e0ba 46%, #4c9a45 100%)",
  },
  {
    id: "horizon",
    group: "Ilustraciones Pokémon HD",
    label: "🌅 Horizonte Pokémon (HD)",
    file: "client-bg-horizon.jpg",
    ambient: "sunbeams",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #4b8fe2 0%, #f5b982 48%, #3c657c 100%)",
  },
  {
    id: "ocean",
    group: "Ilustraciones Pokémon HD",
    label: "🌊 Océano Abierto (HD)",
    file: "client-bg-ocean.jpg",
    ambient: "water",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #3f9ce0 0%, #83d2fa 45%, #1c6ca8 50%, #0d4575 100%)",
  },

  // Clásicos Gen 3 / Gen 4 (4)
  {
    id: "gen4",
    group: "Clásicos Gen 3 / Gen 4",
    label: "🏆 Estadio Sinnoh",
    file: "bg-gen4.png",
    ambient: "stadium",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #62a9e5 0%, #c0e4fb 42%, #72bc5c 45%, #4a8c38 100%)",
  },
  {
    id: "gen4_snow",
    group: "Clásicos Gen 3 / Gen 4",
    label: "🌨️ Ruta Nevada Sinnoh",
    file: "bg-gen4-snow.png",
    ambient: "snow",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #7da8c9 0%, #dceaf4 42%, #eef5fb 46%, #bfd4e3 100%)",
  },
  {
    id: "gen4_water",
    group: "Clásicos Gen 3 / Gen 4",
    label: "💧 Lago Sinnoh",
    file: "bg-gen4-water.png",
    ambient: "water",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #64b2ed 0%, #b8e3fa 40%, #3792cf 45%, #1f6499 100%)",
  },
  {
    id: "gen3_arena",
    group: "Clásicos Gen 3 / Gen 4",
    label: "🏟️ Arena Hoenn",
    file: "bg-gen3-arena.png",
    ambient: "stadium",
    darkTone: false,
    fallbackGradient: "linear-gradient(180deg, #6cb4de 0%, #b6dbf0 42%, #c9c099 45%, #9c9169 100%)",
  },
];

const _BBG_AMBIENT_COUNTS = {
  fireflies: 12,
  petals: 14,
  sunbeams: 4,
  water: 10,
  bubbles: 14,
  bokeh: 10,
  sand: 14,
  mist: 4,
  sparks: 12,
  embers: 16,
  snow: 16,
  crystal: 10,
  dust: 12,
  stars: 16,
  stadium: 6,
};

function _bbgBuildAmbientHtml(kind) {
  const count = _BBG_AMBIENT_COUNTS[kind] || 0;
  if (count <= 0) return "";
  const parts = [];
  for (let i = 0; i < count; i++) {
    const x = ((i * 37 + 11) % 94) + 3;
    const y = ((i * 53 + 7) % 82) + 6;
    const d = ((i * 0.73) % 6.5).toFixed(2);
    const t = (4.2 + ((i * 1.31) % 5.6)).toFixed(2);
    const s = (0.72 + ((i * 0.29) % 0.78)).toFixed(2);
    parts.push(
      `<span class="ps-amb-p" style="--x:${x}%;--y:${y}%;--d:-${d}s;--t:${t}s;--s:${s}"></span>`
    );
  }
  return parts.join("");
}

export function getArenaBackgroundById(bgId) {
  if (!bgId) return ARENA_BACKGROUNDS[0];
  return ARENA_BACKGROUNDS.find((b) => b.id === bgId) || ARENA_BACKGROUNDS[0];
}

export function loadArenaBgPrefs() {
  try {
    const raw = localStorage.getItem(_BBG_STORAGE_KEY);
    if (!raw) return { mode: "random", dynamic: true };
    const parsed = JSON.parse(raw);
    const mode =
      parsed && parsed.mode && (parsed.mode === "random" || ARENA_BACKGROUNDS.some((b) => b.id === parsed.mode))
        ? parsed.mode
        : "random";
    const dynamic = parsed?.dynamic !== false;
    return { mode, dynamic };
  } catch {
    return { mode: "random", dynamic: true };
  }
}

export function saveArenaBgPrefs(prefs) {
  try {
    const safe = {
      mode:
        prefs?.mode === "random" || ARENA_BACKGROUNDS.some((b) => b.id === prefs?.mode)
          ? prefs.mode
          : "random",
      dynamic: prefs?.dynamic !== false,
    };
    localStorage.setItem(_BBG_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage quota errors
  }
}

export function pickRandomArenaBackground(excludeId = null) {
  const pool =
    excludeId && ARENA_BACKGROUNDS.length > 1
      ? ARENA_BACKGROUNDS.filter((b) => b.id !== excludeId)
      : ARENA_BACKGROUNDS;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] || ARENA_BACKGROUNDS[0];
}

export function populateArenaBgSelect(selectEl, currentMode = "random") {
  if (!selectEl) return;
  const groups = [];
  const byGroup = new Map();
  for (const bg of ARENA_BACKGROUNDS) {
    if (!byGroup.has(bg.group)) {
      byGroup.set(bg.group, []);
      groups.push(bg.group);
    }
    byGroup.get(bg.group).push(bg);
  }
  const groupHtml = groups
    .map((g) => {
      const opts = byGroup
        .get(g)
        .map(
          (bg) =>
            `<option value="${bg.id}"${currentMode === bg.id ? " selected" : ""}>${bg.label}</option>`
        )
        .join("");
      return `<optgroup label="${g}">${opts}</optgroup>`;
    })
    .join("");
  selectEl.innerHTML = `<option value="random"${currentMode === "random" ? " selected" : ""}>🎲 Aleatorio (cada combate)</option>${groupHtml}`;
  selectEl.value = currentMode === "random" || ARENA_BACKGROUNDS.some((b) => b.id === currentMode) ? currentMode : "random";
}

export function applyArenaBackground(stageCenterEl, bgId, opts = {}) {
  if (!stageCenterEl) return null;
  const bg = getArenaBackgroundById(bgId);
  const dynamic = opts.dynamic !== false;
  const layerEl = stageCenterEl.querySelector("#ps-bg-layer");
  const imgEl = stageCenterEl.querySelector("#ps-bg-img");
  const ambEl = stageCenterEl.querySelector("#ps-bg-ambient");
  const pillLabel = stageCenterEl.querySelector("#arena-bg-pill-label");

  stageCenterEl.classList.add("has-custom-bg");
  stageCenterEl.classList.toggle("is-bg-dynamic", dynamic);
  stageCenterEl.classList.toggle("is-bg-dark", Boolean(bg.darkTone));
  stageCenterEl.dataset.activeBg = bg.id;

  if (layerEl) {
    layerEl.style.background = bg.fallbackGradient;
  }

  if (imgEl) {
    const targetSrc = `${PS_BG_BASE}${bg.file}`;
    if (imgEl.dataset.bgSrc !== targetSrc) {
      imgEl.dataset.bgSrc = targetSrc;
      imgEl.classList.remove("is-loaded");
      imgEl.onload = () => {
        if (imgEl.dataset.bgSrc === targetSrc) {
          imgEl.classList.add("is-loaded");
        }
      };
      imgEl.onerror = () => {
        if (imgEl.dataset.bgSrc === targetSrc) {
          imgEl.classList.remove("is-loaded");
        }
      };
      imgEl.src = targetSrc;
    } else if (imgEl.complete && imgEl.naturalWidth > 0) {
      imgEl.classList.add("is-loaded");
    }
  }

  if (ambEl && ambEl.dataset.renderedBg !== bg.id) {
    ambEl.dataset.renderedBg = bg.id;
    ambEl.dataset.ambient = bg.ambient || "none";
    ambEl.innerHTML = _bbgBuildAmbientHtml(bg.ambient);
  }

  if (pillLabel) {
    pillLabel.textContent = bg.label;
  }

  return bg;
}

export function applyArenaWeatherOverlay(weatherEl, weatherText, dynamicEnabled = true) {
  if (!weatherEl) return;
  weatherEl.classList.remove("is-weather-rain", "is-weather-sun", "is-weather-sand", "is-weather-snow");
  if (!dynamicEnabled || !weatherText) return;
  const w = String(weatherText).toLowerCase();
  if (w.includes("rain") || w.includes("lluvia") || w.includes("primordial")) {
    weatherEl.classList.add("is-weather-rain");
  } else if (w.includes("sun") || w.includes("sol") || w.includes("desolate")) {
    weatherEl.classList.add("is-weather-sun");
  } else if (w.includes("sand") || w.includes("arena")) {
    weatherEl.classList.add("is-weather-sand");
  } else if (w.includes("snow") || w.includes("hail") || w.includes("nieve") || w.includes("granizo")) {
    weatherEl.classList.add("is-weather-snow");
  }
}
