/**
 * Vista de Inicio minimalista (hero centrado + 4 tarjetas de acceso rápido)
 * y vista de Notas de actualización (changelog real de PokéData Locke).
 * Compatible con ES Modules nativos y bundle_singlefile.py.
 */

import { rfIcon } from "./retroIcons.js";

export const LAUNCHER_FALLBACK_VERSION = "v2.1.0";
export const LAUNCHER_DOWNLOAD_URL =
  "https://github.com/aleqpneo07/pokedata-locke/releases/latest/download/PokeData-Launcher.exe";
export const LAUNCHER_RELEASES_URL =
  "https://github.com/aleqpneo07/pokedata-locke/releases/latest";
export const LAUNCHER_API_LATEST =
  "https://api.github.com/repos/aleqpneo07/pokedata-locke/releases/latest";

const LAUNCHER_CACHE_KEY = "pokedata_launcher_release_v1";
const LAUNCHER_CACHE_TTL_MS = 30 * 60 * 1000;

function _applyLauncherDom(info) {
  if (!info || typeof document === "undefined") return;
  document.querySelectorAll("[data-launcher-ver]").forEach((el) => {
    el.textContent = info.version || LAUNCHER_FALLBACK_VERSION;
  });
  document.querySelectorAll("[data-launcher-dl]").forEach((el) => {
    if (el.tagName === "A" && info.downloadUrl) {
      el.setAttribute("href", info.downloadUrl);
    }
  });
}

export async function fetchLatestLauncherRelease() {
  const fallback = {
    version: LAUNCHER_FALLBACK_VERSION,
    downloadUrl: LAUNCHER_DOWNLOAD_URL,
    releaseUrl: LAUNCHER_RELEASES_URL,
  };
  if (typeof location === "undefined" || location.protocol === "file:") {
    return fallback;
  }
  try {
    const raw = localStorage.getItem(LAUNCHER_CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw);
      if (cached && Date.now() - Number(cached.at || 0) < LAUNCHER_CACHE_TTL_MS && cached.version) {
        _applyLauncherDom(cached);
        return cached;
      }
    }
  } catch {}

  try {
    const res = await fetch(LAUNCHER_API_LATEST, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const assets = Array.isArray(data?.assets) ? data.assets : [];
    const exeAsset = assets.find((a) =>
      String(a?.name || "").toLowerCase().endsWith(".exe")
    );
    const info = {
      version: String(data?.tag_name || LAUNCHER_FALLBACK_VERSION),
      downloadUrl: String(exeAsset?.browser_download_url || LAUNCHER_DOWNLOAD_URL),
      releaseUrl: String(data?.html_url || LAUNCHER_RELEASES_URL),
      at: Date.now(),
    };
    try {
      localStorage.setItem(LAUNCHER_CACHE_KEY, JSON.stringify(info));
    } catch {}
    _applyLauncherDom(info);
    return info;
  } catch {
    return fallback;
  }
}

export const CHANGELOG_ENTRIES = [
  {
    version: "v2.10",
    tag: "Actual",
    title: "Grandes mejoras de calidad de vida en Locke y Pokémon Champions",
    summary:
      "Controles interactivos directos en Mi Run, filtros inteligentes en Equipo/PC/Tracker/Guía/Economía y una actualización profunda del hub de Pokémon Champions con Calculadora 1v1 bidireccional e importador Showdown.",
    bullets: [
      "Mi Run interactivo: ajusta vidas (±1), alterna medallas (1..8) y cláusulas en 1 clic, edita notas de la seed inline, vigila alertas de debilidad crítica y accede rápido a misiones listas o tirada diaria.",
      "Equipo, PC y Cementerio: steppers ±1 Nv. por Pokémon, botón +1 Nv. a todos, aviso visual de Level Cap y barra de búsqueda/filtro por tipo/orden en PC y bajas.",
      "Tracker y Guía de Edición: barra de progreso con píldoras de estado rápidas, sprites en rutas, salto a «Siguiente pendiente», badge «Próximo» y análisis en vivo de tu equipo contra cada líder y Alto Mando.",
      "Economía y Sala: «Canjear todas» en Misiones, buscadores en Misiones e Inventario, «Enviar todos al Save BB2» en lote, filtro «Solo asequibles» en Tienda y sprites clicables de colegas en la Sala.",
      "Pokémon Champions: buscador rápido inline y navegación ‹/› en perfil, presets y meta-restore en Stats, filtros en Enfrentamientos, botones «Limpiar filtros» en todas las BD e importador/duplicador/reordenación de ranuras + Dex completa y Escala de Velocidades en Constructor.",
      "Calc. 1v1 bidireccional: botón ⇄ Intercambiar, objeto/habilidad/naturaleza/boost (−6..+6)/SP editables por lado, Crítico, Refuerzo, Reflejo, Pantalla Luz, carga desde tu equipo del Constructor, orden de velocidad, rolls OHKO resaltados y contraataque estimado del defensor.",
    ],
  },
  {
    version: "v2.9",
    tag: "UI",
    title: "Rediseño integral retrofuturista (Silph OS), tipografía legible e iconos SVG",
    summary:
      "Renovación visual completa de toda la web con estética retrofuturista moderna en modo oscuro y claro, tipografía de alta legibilidad, iconografía SVG vectorial propia y escenarios holográficos para los sprites.",
    bullets: [
      "Sistema tipográfico ultra legible: Chakra Petch en titulares/KPIs, Plus Jakarta Sans en interfaz/tablas y JetBrains Mono tabular para estadísticas y cifras.",
      "Iconos vectoriales SVG monoline propios (rfIcon) sustituyendo emojis en la navegación, controles de Pokédex, Inicio y hub de Pokémon Champions.",
      "Estética retrofuturista Neo-Silph (oscuro) y Apollo Lab (claro) con fondos de rejilla técnica, paneles translúcidos, acentos cian/violeta/coral y horizonte sintético en Champions.",
      "Sprites de alta resolución suavizados (sin pixelación forzada) integrados sobre plataformas de proyección holográfica y pods de contención.",
    ],
  },
  {
    version: "v2.8",
    tag: "Champions",
    title: "Hub competitivo Pokémon Champions (Reg. M-D) y estética 8-bit Pixel-RPG",
    summary:
      "Nueva sección Champions con base de datos real del Reglamento M-D, sistema oficial de Puntos de Stat (0–32 / 66 SP) al Nv. 50 y capa visual 8-bit armonizada en toda la web (tema oscuro y claro).",
    bullets: [
      "Perfil competitivo por Pokémon con formas Mega, uso real, victorias, barras segmentadas de stats base, daños recibidos y sub-pestañas Sets, Enfrentamientos, Stats, Equipos y Movimientos.",
      "Calculadora Nv. 50 con reparto 0–32 / 66 SP, benchmarks de velocidad e histograma interactivo de Speed Tiers.",
      "Constructor de equipos de 6 ranuras con vista previa 18 tipos, cobertura defensiva, exportación Showdown y envío directo a la Arena.",
      "Bases filtrables de Habilidades, Objetos (con costes en VP y etiqueta Z-A), Movimientos (prioridad, roles y mecánicas) y Calculadora 1v1 con 16 rolls.",
      "Estética 8-bit Pixel-RPG (Silkscreen, marcos duros, fondo pixel-dot y paisaje pixel art) respetando Dark/Light mode y sin tocar el motor de combate ni el editor BB2.",
    ],
  },
  {
    version: "v2.7",
    tag: "Launcher",
    title: "Descarga directa del Launcher, auto-actualizador e imágenes de objetos",
    summary:
      "Enlace permanente en la web para bajar siempre la última versión de PokeData-Launcher.exe vía GitHub Releases, auto-actualizador integrado en 1 clic e imágenes oficiales en toda la tienda e inventario.",
    bullets: [
      "Botón de descarga directa siempre actualizado en Inicio y en Locke → Save (GitHub Releases latest).",
      "Workflow automático de GitHub Actions para compilar y publicar PokeData-Launcher.exe al actualizar el launcher.",
      "Auto-actualizador integrado en el launcher (Ajustes → Actualizaciones) y banner en Inicio cuando hay nueva versión.",
      "Sprites oficiales de objetos (136/136) en Tienda, Inventario web, Selectores, Ruleta Diaria e Inventario del Launcher.",
      "Auditoría completa de misiones (Shiny real y nivel real de PC por EXP), recompensas (premio de Liga 8/8 y racha limpia) e intercambios P2P atómicos.",
    ],
  },
  {
    version: "v2.6",
    tag: "Diseño",
    title: "Rediseño minimalista y nueva navegación",
    summary:
      "Interfaz más limpia con barra superior de 4 secciones (Inicio, Locke, Wiki y Notas), sub-barra contextual de una sola línea y página de inicio centrada.",
    bullets: [
      "Cabecera compacta con acceso a Inicio, Locke, Wiki y Notas, más estado de sala y perfil con saldo ₽.",
      "Sub-barra contextual dentro de Locke (Mi Run, Equipo, Tracker, Guía, Misiones, Minijuegos, Tienda, Inventario, Intercambios, Cartas, Arena, Sala y Save).",
      "Sub-barra de Wiki dedicada con Pokédex, Calculadoras, Tabla de Tipos, Comparador, Aleatorio y buscador integrado.",
      "Nueva vista de Notas de actualización con el historial real del proyecto.",
    ],
  },
  {
    version: "v2.5",
    tag: "Launcher",
    title: "PokéData Launcher (.exe) y sincronización bidireccional",
    summary:
      "Aplicación de escritorio Windows para lanzar tus emuladores, sincronizar saves con la web cerrada y canjear objetos en Boundless Black 2.",
    bullets: [
      "Sincronización bidireccional con Firebase RTDB y reconexión automática que respeta siempre el guardado más reciente (localUpdatedAt).",
      "Preservación de economía y recompensas automáticas por medallas nuevas y rachas limpias desde sync_watcher.py.",
      "Inyección de objetos pendientes con bb2ItemId en saves BB2 creando backup .bak y doble sello SHA-256 B2DEXEXT.",
      "Panel de escritorio con Biblioteca, Canjes, 12 misiones autoverificadas, detección de emuladores y lanzador CLI de Randomizer.",
    ],
  },
  {
    version: "v2.4",
    tag: "Economía",
    title: "Tienda de sala, minijuegos, misiones, reto diario e intercambios",
    summary:
      "Ecosistema completo de economía colaborativa dentro de tu sala con 8 bolsillos, minijuegos diarios y comercio web.",
    bullets: [
      "Tienda con 73 objetos (megapiedras, 21 mentas, Cápsula/Parche Habilidad, Master Ball, Amuleto Iris, Captura extra y tokens).",
      "Minijuegos: Ruleta CS:GO, Rasca y Gana y Gachapón de 200 cápsulas.",
      "12 misiones autoverificadas y Reto Diario con 4 modos (Clásico, Píxel, Pokédex y Silueta).",
      "Intercambios web en tiempo real: Directo, Misterioso y Donación.",
    ],
  },
  {
    version: "v2.3",
    tag: "Auto-Sync",
    title: "Auto-sincronización en vivo con emulador",
    summary:
      "Actualiza tu equipo, cajas, cementerio y medallas automáticamente cada vez que guardas partida en el emulador.",
    bullets: [
      "Método A nativo en el navegador mediante File System Access API (Chrome / Edge / Brave) con huella SHA-256.",
      "Método B opcional con script puente Python (tools/sync_watcher.py) compatible con GBA, NDS y Boundless Black 2.",
      "Indicador de estado en vivo en la barra de navegación.",
    ],
  },
  {
    version: "v2.2",
    tag: "Multijugador",
    title: "Salas multijugador en tiempo real (Offline-First)",
    summary:
      "Juega y comparte tu progreso al instante con colegas desde GitHub Pages usando Firebase Realtime Database.",
    bullets: [
      "Modo híbrido: funciona al 100% en local y se sincroniza en vivo al conectar una sala.",
      "16 avatares de entrenador, equipos y medallas en directo, feed de eventos y tablero de misiones compartidas.",
      "Enlaces de invitación directos (?room=…) y copias de seguridad JSON.",
    ],
  },
  {
    version: "v2.1",
    tag: "Ecosistema",
    title: "Dashboard Mi Run y Guías de Edición",
    summary:
      "Centro de control para gestionar vidas, cláusulas, level caps, Cementerio y jefes de cada edición.",
    bullets: [
      "Vista Mi Run con KPIs de vidas, medallas, próximo líder y últimas bajas.",
      "Guías estructuradas en JSON (incluyendo Pokémon Boundless Black 2) con líderes, Alto Mando y combates clave.",
      "Diálogos integrados y notificaciones toast en sustitución de alertas nativas.",
    ],
  },
  {
    version: "v2.0",
    tag: "Combate",
    title: "Arena Showdown 1v1, Cartas y Editor Boundless Black 2",
    summary:
      "Combates PvP e IA con interfaz estilo Showdown, mazo de cartas de reto y editor binario nativo con sellado SHA-256.",
    bullets: [
      "Arena Showdown con Team Preview, EVs/IVs actuales, habilidades, objetos y sincronización online.",
      "Apartado de Cartas minimalistas para aplicar castigos y beneficios aleatorios.",
      "Editor nativo para Boundless Black 2 (1 MB · 40 cajas · B2DEXEXT) y exportación .txt a Showdown.",
    ],
  },
  {
    version: "v1.0",
    tag: "Base",
    title: "Pokédex Rápida Gen 1–9, Tabla de Tipos y Calculadoras",
    summary:
      "Primera versión con estadísticas oficiales contrastadas, formas alternativas y herramientas de cálculo de combate.",
    bullets: [
      "Buscador instantáneo con Mega, Dinamax, Gigamax y formas regionales.",
      "Tabla defensiva y modal de 18 tipos con multiplicadores claros (×4, ×2, ½, ¼, 0).",
      "Sprites animados, efecto de objetos competitivos, comparador 2/3 Pokémon y calculadoras de velocidad y daño.",
    ],
  },
];

function _hcEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderHomeView(rootEl, ctx) {
  if (!rootEl) return;
  const {
    gameName = "Edición Nuzlocke",
    teamCount = 0,
    badgeCount = 0,
    lives = 10,
    totalLives = 10,
    roomCode = "",
    isOnline = false,
    coins = 0,
    ecoNotifyCount = 0,
    pokemonCount = 0,
    movesCount = 0,
    onOpenLocke,
    onOpenWiki,
    onNavigate,
  } = ctx || {};

  const roomLabel = isOnline && roomCode ? `Sala ${roomCode}` : "Modo local";
  const ecoMeta =
    ecoNotifyCount > 0
      ? `<span class="home-card-badge is-alert">${ecoNotifyCount} pendiente${ecoNotifyCount === 1 ? "" : "s"}</span>`
      : `<span class="home-card-badge">${isOnline ? "En directo" : "Offline-first"}</span>`;

  rootEl.innerHTML = `
    <section class="home-hero">
      <div class="home-hero-spotlight" aria-hidden="true"></div>
      <div class="home-os-badge"><span class="home-os-dot" aria-hidden="true"></span><span>POKÉDATA OS // GEN 1–9 + CHAMPIONS</span></div>
      <div class="home-hero-emblem">
        <img src="assets/logo.png" alt="PokéData Locke" class="home-hero-logo" width="164" height="164" />
      </div>
      <div class="home-hero-wordmark">PokéData Locke</div>
      <h1 class="home-hero-title">¡Organiza tus Lockes con tus amigos!</h1>
      <p class="home-hero-sub">
        Gestiona tu run, consulta la Pokédex al instante, sincroniza tu emulador en directo y compite en salas privadas… ¡Todo en un mismo sitio!
      </p>
      <div class="home-hero-actions">
        <button type="button" class="btn btn-primary home-cta-btn" id="home-cta-locke">${rfIcon("locke")}<span>Entrar a mi Locke</span></button>
        <button type="button" class="btn btn-ghost home-cta-btn" id="home-cta-wiki">${rfIcon("wiki")}<span>Explorar Wiki</span></button>
        <a
          href="${LAUNCHER_DOWNLOAD_URL}"
          class="btn btn-ghost home-cta-btn home-cta-download"
          id="home-cta-launcher"
          data-launcher-dl="1"
          target="_blank"
          rel="noopener noreferrer"
          title="Descarga siempre la última versión de PokéData Launcher (.exe para Windows)"
        >
          ${rfIcon("download")}<span>Descargar Launcher</span><span class="home-cta-ver" data-launcher-ver="1">${LAUNCHER_FALLBACK_VERSION}</span>
        </a>
      </div>
    </section>

    <section class="home-quick-grid" aria-label="Resumen rápido">
      <button type="button" class="card home-quick-card" data-home-nav="run">
        <div class="home-card-top">
          <span class="home-card-title-row">${rfIcon("locke", "rf-ico-sm")}<span class="home-card-kicker">Tu Run actual</span></span>
          <span class="home-card-idx">01</span>
        </div>
        <span class="home-card-badge" title="${_hcEsc(gameName)}">${_hcEsc(gameName)}</span>
        <div class="home-card-stats">
          <span><strong>${teamCount}/6</strong> equipo</span>
          <span><strong>${badgeCount}/8</strong> medallas</span>
          <span><strong>${lives}/${totalLives}</strong> vidas</span>
        </div>
        <span class="home-card-foot">Abrir Mi Run →</span>
      </button>

      <button type="button" class="card home-quick-card" data-home-nav="room">
        <div class="home-card-top">
          <span class="home-card-title-row">${rfIcon("teams", "rf-ico-sm")}<span class="home-card-kicker">Sala &amp; Economía</span></span>
          <span class="home-card-idx">02</span>
        </div>
        ${ecoMeta}
        <div class="home-card-stats">
          <span><strong>${_hcEsc(roomLabel)}</strong></span>
          <span><strong>₽ ${Number(coins) || 0}</strong></span>
        </div>
        <span class="home-card-foot">${ecoNotifyCount > 0 ? "Ver misiones disponibles →" : "Ir a Sala Multijugador →"}</span>
      </button>

      <button type="button" class="card home-quick-card" data-home-nav="wiki">
        <div class="home-card-top">
          <span class="home-card-title-row">${rfIcon("wiki", "rf-ico-sm")}<span class="home-card-kicker">Wiki &amp; Pokédex</span></span>
          <span class="home-card-idx">03</span>
        </div>
        <span class="home-card-badge">Gen 1–9</span>
        <div class="home-card-stats">
          <span><strong>${Number(pokemonCount).toLocaleString("es-ES")}</strong> formas</span>
          <span><strong>${Number(movesCount)}</strong> movs</span>
        </div>
        <span class="home-card-foot">Abrir Pokédex y calculadoras →</span>
      </button>

      <button type="button" class="card home-quick-card is-champions" data-home-nav="champions">
        <div class="home-card-top">
          <span class="home-card-title-row">${rfIcon("champions", "rf-ico-sm")}<span class="home-card-kicker">Pokémon Champions</span></span>
          <span class="home-card-idx">04</span>
        </div>
        <span class="home-card-badge">Reg. M-D</span>
        <div class="home-card-stats">
          <span><strong>0–32 SP</strong> Nv. 50</span>
          <span><strong>Meta</strong> real</span>
        </div>
        <span class="home-card-foot">Abrir hub competitivo →</span>
      </button>
    </section>
  `;

  rootEl.querySelector("#home-cta-locke")?.addEventListener("click", () => onOpenLocke?.());
  rootEl.querySelector("#home-cta-wiki")?.addEventListener("click", () => onOpenWiki?.());
  rootEl.querySelector('[data-home-nav="run"]')?.addEventListener("click", () => onNavigate?.("dashboard"));
  rootEl.querySelector('[data-home-nav="room"]')?.addEventListener("click", () => {
    if (ecoNotifyCount > 0) onNavigate?.("economy", "missions");
    else onNavigate?.("social");
  });
  rootEl.querySelector('[data-home-nav="wiki"]')?.addEventListener("click", () => onNavigate?.("pokedex"));
  rootEl.querySelector('[data-home-nav="champions"]')?.addEventListener("click", () => onNavigate?.("champions"));
  fetchLatestLauncherRelease().catch(() => {});
}

export function renderChangelogView(rootEl) {
  if (!rootEl) return;
  const cardsHtml = CHANGELOG_ENTRIES.map((entry, idx) => {
    const isLatest = idx === 0;
    const bulletsHtml = entry.bullets.map((b) => `<li>${_hcEsc(b)}</li>`).join("");
    return `
      <article class="card changelog-card${isLatest ? " is-latest" : ""}">
        <div class="changelog-card-head">
          <div class="changelog-version-row">
            <span class="changelog-version">${_hcEsc(entry.version)}</span>
            <span class="changelog-tag${isLatest ? " is-current" : ""}">${_hcEsc(entry.tag)}</span>
          </div>
        </div>
        <h2 class="changelog-card-title">${_hcEsc(entry.title)}</h2>
        <p class="changelog-card-summary">${_hcEsc(entry.summary)}</p>
        <ul class="changelog-bullets">${bulletsHtml}</ul>
      </article>
    `;
  }).join("");

  rootEl.innerHTML = `
    <section class="changelog-shell">
      <header class="changelog-head">
        <span class="dash-kicker">Historial del proyecto</span>
        <h1 class="changelog-title">Notas de actualización</h1>
        <p class="changelog-sub">
          Cambios y mejoras que hemos ido incorporando en PokéData Locke, desde la Pokédex base hasta el launcher de escritorio.
        </p>
      </header>
      <div class="changelog-list">${cardsHtml}</div>
    </section>
  `;
}
