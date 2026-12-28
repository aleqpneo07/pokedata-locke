import {
  TYPES_ORDER,
  TYPE_META,
  STAT_META,
  COMPETITIVE_ITEMS,
  SHOWDOWN_POPULAR_ITEMS,
  SPECIES_SPECIFIC_ITEMS_MAP,
  STAT_STAGES,
  DEFENSIVE_ABILITIES,
  DEFENSIVE_ABILITY_MODS,
  NATURES,
  GAME_TEMPLATES,
  TRAINER_AVATARS,
  CARD_RARITY_META,
  LOCKE_CARDS,
  getFormLabel,
  getSpriteUrls,
  getItemSpriteUrl,
} from "./constants.js";
import {
  computeTypeDefenses,
  groupTypeDefenses,
  formatMultiplier,
  getMultiplierClass,
  computeTeamCoverage,
} from "./typeEffectiveness.js";
import {
  spToEv,
  evToSp,
  calcExactStat,
  getNatureModForStat,
  getStatMinMax,
  getStatModifierInfo,
  getStatBarColor,
  getStatBarPercent,
  inferRoleSummary,
  calcSpeedCheck,
  calcLockeDamage,
} from "./statsCalc.js";
import { indexPokemon, searchPokemon, indexMoves, searchMoves, indexItems, searchItems, indexAbilities, searchAbilities } from "./search.js";
import {
  makeLockeUid,
  buildRoutesFromTemplate,
  createDefaultLockeState,
  loadLockeState,
  saveLockeState,
  createEmptyMon,
  applySavedRandomizerOverride,
  exportStateToJsonFile,
  importStateFromJsonText,
} from "./storage.js";
import {
  showUiToast,
  openUiConfirm,
  openUiPrompt,
  isUiDialogOpen,
} from "./services/uiFeedback.js";
import { loadEditionGuide } from "./services/editionsService.js";
import {
  isFileSystemAccessSupported,
  createAutoSyncController,
} from "./services/autoSyncService.js";
import { renderDashboardView } from "./modules/dashboardView.js";
import { renderEditionGuideView } from "./modules/editionGuideView.js";
import {
  parseSaveBinary,
  parseBoundlessBlack2SaveInstance,
  parseShowdownText,
  exportTeamToShowdownText,
} from "./saveParser.js";
import {
  BB2_BOX_COUNT,
  BB2_BOX_SLOTS,
  BB2_POCKETS,
  BB2_NATIONAL,
  Bb2Pk5,
  Bb2SaveFile,
  isBoundlessBlack2Buffer,
  bb2NatDexToRom,
  bb2RomToNatDex,
  bb2GuessVanillaPocket,
  bb2ExpForLevel,
  bb2LevelForExp,
  bb2CalcStats,
  bb2StatsObjToGen5Arr,
  bb2ExtractLightRomMeta,
  bb2LoadCachedRomMeta,
  bb2SaveCachedRomMeta,
  bb2ClearCachedRomMeta,
} from "./bb2Editor.js";
import {
  loadFirebaseConfig,
  saveFirebaseConfig,
  normalizeFirebaseUrl,
  normalizeRoomCode,
  generateRoomCode,
  makePlayerSlug,
  createFirebaseRoomClient,
} from "./firebaseSync.js";
import {
  CLOUD_CONFIG,
  getResolvedCloudDbUrl,
  isCloudConfigured,
} from "../config/cloud-config.js";
import {
  renderAvatarPicker,
  renderLivePlayersGrid,
  renderRoomEventsFeed,
  renderMissionsBoard,
} from "./modules/multiplayerView.js";
import {
  SHOP_CATALOG,
  ROULETTE_PRIZES,
  GACHAPON_LETTERS,
} from "./data/economyCatalog.js";
import {
  createDefaultEconomyConfig,
  normalizeEconomyState,
  ensureDailyReset,
  getUtcDayKey,
  getUtcResetCountdown,
  getEconomyNotificationCount,
  getDailyChallengeTargets,
  fetchDailyPokedexClue,
  getPreviewPoolItems,
  createInventoryEntryFromShopItem,
  rollRoulettePrize,
  rollScratchTicket,
  rollGachaCapsule,
  getShopItemById,
  getAvailableTradeTokens,
  consumeTradeToken,
  getMaxGenForGameId,
  rollMysteryTradeMon,
  pickRandomEggSpecies,
  evaluateAutoMissions,
  buildRedemptionGuide,
  resolveMonAbilityOptions,
  pickRandomValidAbility,
} from "./services/economyService.js";
import { renderEconomyHub } from "./modules/economyView.js";
import { rfIcon } from "./modules/retroIcons.js";
import { renderHomeView, renderChangelogView, fetchLatestLauncherRelease } from "./modules/homeAndChangelogView.js";
import { CHAMPIONS_META_POKEMON, CHAMPIONS_TEAMS } from "./data/championsData.js";
import {
  CHAMPIONS_MAX_SP,
  CHAMPIONS_TOTAL_SP,
  clampChampionsSpMap,
  spToClassicEv,
  calcChampionsStats6,
  buildChampionsAbilitiesIndex,
  buildChampionsItemsIndex,
  buildChampionsMovesIndex,
  createChampionsMonFromMeta,
  loadChampionsTeams,
  saveChampionsTeams,
  exportChampionsSetToShowdown,
  exportChampionsTeamToShowdown,
  getChampionsMetaEntry,
  getChampionsCalcPresetSp,
  convertParsedShowdownMonToChampions,
} from "./services/championsService.js";
import { renderChampionsHub } from "./modules/championsView.js";
import {
  preloadBattleFxSprites,
  playArenaMoveAnimation,
  playArenaEventAnimation,
  clearArenaAnimations,
} from "./modules/battleAnimations.js";
import {
  ARENA_BACKGROUNDS,
  loadArenaBgPrefs,
  saveArenaBgPrefs,
  pickRandomArenaBackground,
  getArenaBackgroundById,
  populateArenaBgSelect,
  applyArenaBackground,
  applyArenaWeatherOverlay,
} from "./modules/battleBackgrounds.js";
import {
  loadArenaSeriesMode,
  saveArenaSeriesMode,
  createArenaSeries,
  normalizeArenaSeries,
  recordArenaSeriesGame,
  renderArenaSeriesBarHtml,
  renderArenaSeriesEndPanelHtml,
} from "./modules/arenaSeries.js";
import {
  SHOWDOWN_FORMATS,
  SIDE_COND_ES,
  toShowdownSpriteId,
  loadShowdownEngine,
  packLockeTeamForSim,
  createBattleViewState,
  applyBattleProtocolLine,
  createShowdownBattleSession,
} from "./battleEngine.js";

const state = {
  pokemon: [],
  byId: new Map(),
  byNum: new Map(),
  moves: [],
  movesById: new Map(),
  movesByNum: new Map(),
  items: [],
  itemsById: new Map(),
  itemsByG3: new Map(),
  itemsByG45: new Map(),
  itemsByClean: new Map(),
  abilities: [],
  abilitiesByNum: new Map(),
  abilitiesByClean: new Map(),
  typeChart: {},
  activeTab: "pokedex",
  guideGameId: null,
  guideFilter: "all",
  guideQuery: "",
  current: null,
  animated: true,
  shiny: false,
  dynamax: false,
  calcLevel: 100,
  selectedItem: "none",
  statStage: 0,
  overrideType1: "",
  overrideType2: "",
  overrideAbility: "",
  bb2: {
    save: null,
    fileName: "",
    romMeta: null,
    activeSubtab: "rewards",
    activePocket: 0,
    activeBoxView: 0,
    rightView: "box",
    lastBox: 0,
    edTab: "main",
    selectedSlot: null,
    pendingTragedyTarget: null,
    changelog: [],
    changeCount: 0,
    injTargetSlot: null,
    pendingMysterySwap: null,
  },
  catalogCategory: "all",
  catalogType1: "",
  catalogType2: "",
  catalogSort: "num",
  catalogPageSize: 48,
  catalogLimit: 48,
  compareA: null,
  compareB: null,
  compareC: null,
  compareUseC: false,
  compareLevel: 100,
  ddActiveIndex: -1,
  ddResults: [],
  locke: loadLockeState(),
  teamAddSpecies: null,
  arenaTbAddSpecies: null,
  arenaTbTab: "overview", // "overview" | "new" | 0..5
  arenaTbPane: "item",    // "item" | "ability" | "move" | "species" | "stats" | "io"
  arenaTbMoveSlot: 0,     // 0..3
  arenaTbFilter: "",
  arenaTbShowIo: false,
  tbStatScale: "sp32",    // "sp32" (0..32, max 66) | "ev252" (0..252, max 510)
  editingMonRef: null, // { listKey, uid, tempMoves, tempEvs, tempIvs, tempItem }
  combat: {
    spdRival: null,
    dmgAtk: null,
    dmgDef: null,
    dmgMove: null,
  },
  wheelAngle: 0,
  wheelSpinning: false,
  autoSync: null,
  lastParsedSave: null,
  fbClient: null,
  fbRoomData: null,
  fbViewingSlug: null,
  fbSelectedAvatar: "darkrai",
  fbWasConnected: false,
  fbEventsFilter: "all",
  missionsFilter: "all",
  socialSubtab: "live",
  lastSharedSyncedAt: 0,
  lastLockeTab: "dashboard",
  lastWikiTab: "pokedex",
  ecoSubtab: "shop",
  ecoShopPocket: "all",
  ecoShopQuery: "",
  ecoShopAffordableOnly: false,
  ecoInvQuery: "",
  ecoMissionsQuery: "",
  ecoShowHistory: false,
  ecoShowConfig: false,
  ecoShowUsedInv: false,
  ecoShowCompletedMissions: false,
  ecoMissionsView: "missions",
  ecoMissionsFilter: "pending",
  ecoRedeemGuide: null,
  ecoShopHighlightId: "",
  ecoShopHighlightTimer: null,
  ecoDailyMode: "classic",
  ecoPixelColor: true,
  ecoDailyPokedexClue: "",
  ecoDailyClueForId: "",
  ecoTradeMode: "direct",
  ecoLocalTradeReceiveSp: null,
  ecoRouletteSpinning: false,
  ecoRouletteReel: null,
  ecoRouletteOffsetPx: 0,
  ecoLastRouletteResult: "",
  ecoScratchActive: null,
  ecoLastGacha: null,
  ecoLastMysteryResult: null,
  ecoEggCrackState: null,
  ecoActiveInvPicker: null,
  ecoLastSharedAt: 0,
  ecoUtcTimer: null,
  ecoPendingRouletteWinner: null,
  ecoRouletteTimer: null,
  ecoUnloadBound: false,
  arena: {
    session: null,
    role: "local", // "local" | "host" | "guest"
    battleId: null,
    startingBattleId: null,
    view: null,
    myRequest: null,
    waitingChoice: false,
    gimmick: "", // "" | "terastallize" | "mega" | "dynamax"
    lastHandledP2Rqid: null,
    lastGuestReqKey: null,
    p2Request: null,
    bgMode: "random",
    bgDynamic: true,
    activeBgId: null,
    series: null,
    seriesMode: 3,
    seriesNextGameLaunching: 0,
    concededBattleId: null,
    localFormat: null,
    onlineMeta: null,
    onlineP1Packed: null,
    onlineP2Packed: null,
  },
  cardsPool: "all",
  cardsFilter: "all",
  cardsWeighted: true,
  cardsLastDrawn: null,
  cardsDrawing: false,
  champions: {
    subview: "pokemon",
    selectedId: "heatran",
    profileTab: "sets",
    showRoster: false,
    customSp: null,
    customNature: null,
    doubles: true,
    teamFilter: "all",
    rosterQuery: "",
    rosterType: "",
    rosterReg: "",
    rosterSort: "usage",
    rosterMegaOnly: false,
    rosterAllDex: false,
    muFilter: "all",
    muQuery: "",
    abFilters: { q: "", roles: [], types: [], mega: "all", reg: "", sort: "usage" },
    itFilters: { q: "", cat: "all", types: [], effects: [], vp: "", sort: "usage" },
    mvFilters: { q: "", types: [], cat: "", roles: [], mechs: [], sort: "usage" },
    teams: loadChampionsTeams(),
    activeTeamIdx: 0,
    activeSlotIdx: 0,
    builderForceAdd: false,
    builderShowImport: false,
    builderQuery: "",
    builderType: "",
    builderMegaOnly: false,
    builderAllDex: false,
    builderSort: "usage",
    builderPreviewId: "primarina",
    calc: {
      atkId: "heatran",
      defId: "rillaboom",
      moveId: "heatwave",
      doubles: true,
      weather: "",
      terrain: "",
      isCrit: false,
      helpingHand: false,
      reflect: false,
      lightScreen: false,
      atkNature: null,
      atkItem: null,
      atkAbility: null,
      atkPreset: "meta",
      atkSp: null,
      atkStage: 0,
      defNature: null,
      defItem: null,
      defAbility: null,
      defPreset: "meta",
      defSp: null,
      defStage: 0,
    },
    abilitiesIndex: null,
    itemsIndex: null,
    movesIndex: null,
  },
};

function getMyClientId() {
  const key = "pokedata_fb_client_id";
  try {
    let cid = sessionStorage.getItem(key);
    if (!cid) {
      cid = makeLockeUid("cli");
      sessionStorage.setItem(key, cid);
    }
    return cid;
  } catch {
    if (!state._memClientId) state._memClientId = makeLockeUid("cli");
    return state._memClientId;
  }
}

function toArraySafe(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === "object") {
    return Object.keys(val)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => val[k]);
  }
  return [];
}

function sanitizeForFirebase(val) {
  if (val === undefined) return null;
  if (val === null || typeof val !== "object") return val;
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeForFirebase(item));
  }
  const out = {};
  for (const [k, v] of Object.entries(val)) {
    if (v === undefined) continue;
    const safeKey = String(k).replace(/[.#$\/\[\]]/g, "_");
    out[safeKey] = sanitizeForFirebase(v);
  }
  return out;
}

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function attachSpriteWithFallback(imgEl, pokemon, shiny = false, animated = false) {
  const urls = getSpriteUrls(pokemon, shiny, animated);
  let idx = 0;
  imgEl.alt = pokemon.name;
  imgEl.onerror = () => {
    idx += 1;
    if (idx < urls.length) {
      imgEl.src = urls[idx];
    } else {
      imgEl.onerror = null;
      imgEl.src =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="#64748b" stroke-width="4"/><path d="M6 32h18a8 8 0 0 0 16 0h18" fill="none" stroke="#64748b" stroke-width="4"/><circle cx="32" cy="32" r="5" fill="#64748b"/></svg>`
        );
    }
  };
  imgEl.src = urls[0];
}

function renderTypeBadge(typeName, small = false) {
  const meta = TYPE_META[typeName] || { es: typeName, color: "#64748b", text: "#fff" };
  const cls = small ? "type-badge type-badge-sm" : "type-badge";
  return `<span class="${cls}" style="background:${meta.color};color:${meta.text}">${escapeHtml(
    meta.es
  )}</span>`;
}

function canDynamax(p) {
  return Boolean(p && !p.cannotDynamax && p.formCategory !== "mega");
}

function refreshMetaBadgesUi() {
  const teamCountEl = $("tab-team-count");
  if (teamCountEl) teamCountEl.textContent = `${state.locke.team.length}/6`;
  const capEl = $("tab-cap-pill");
  if (capEl) capEl.textContent = `Cap ${state.locke.tracker.levelCap}`;
  const coinsVal = Number(state.locke.economy?.coins) || 0;
  const coinsPill = $("tab-coins-pill");
  if (coinsPill) coinsPill.textContent = `₽ ${coinsVal}`;
  const topbarCoins = $("topbar-coins-val");
  if (topbarCoins) topbarCoins.textContent = `₽ ${coinsVal}`;

  const ecoNotify = getEconomyNotificationCount(state.locke, state.byId);
  const ecoDot = $("tab-eco-dot");
  if (ecoDot) ecoDot.classList.toggle("hidden", ecoNotify === 0);

  const mySlug = state.fbClient?.playerSlug || "";
  const nowMs = Date.now();
  const isTradeExp = (t) => Boolean(t.expiresAt && Number(t.expiresAt) < nowMs && !(t.fromConfirmed && t.toConfirmed));
  const incomingTrades = mySlug
    ? Object.values(state.fbRoomData?.trades || {}).filter(
        (t) =>
          t &&
          ((t.kind === "direct" && t.status === "open" && !isTradeExp(t) && t.toSlug === mySlug) ||
            (t.kind === "donation" && t.toSlug === mySlug))
      ).length
    : 0;
  const tradesDot = $("tab-trades-dot");
  if (tradesDot) tradesDot.classList.toggle("hidden", incomingTrades === 0);

  const topbarEcoDot = $("topbar-eco-dot");
  if (topbarEcoDot) topbarEcoDot.classList.toggle("hidden", ecoNotify === 0 && incomingTrades === 0);

  const mgDot = $("tab-minigames-dot");
  if (mgDot) {
    const today = getUtcDayKey();
    const hasFreeSpin = state.locke.economy?.daily?.lastFreeSpinDay !== today;
    mgDot.classList.toggle("hidden", !hasFreeSpin);
  }

  const nameEl = $("topbar-player-name");
  if (nameEl) {
    const resolvedName =
      state.fbClient?.playerName ||
      $("fb-player-name")?.value.trim() ||
      loadFirebaseConfig().playerName ||
      "Entrenador";
    nameEl.textContent = resolvedName;
  }

  const avImg = $("topbar-avatar-img");
  if (avImg && state.byId?.size) {
    const avId = state.fbSelectedAvatar || loadFirebaseConfig().avatar || "darkrai";
    const avSp = state.byId.get(avId) || state.byId.get("darkrai");
    if (avSp && avImg.dataset.avatarId !== avSp.id) {
      avImg.dataset.avatarId = avSp.id;
      attachSpriteWithFallback(avImg, avSp, false, false);
    }
  }

  const atbCount = $("arena-tb-count");
  if (atbCount) atbCount.textContent = `(${state.locke.team.length}/6)`;

  if (state.activeTab === "home") {
    renderHomeTab();
  }
}

function persistAndRefreshMeta(syncShared = false) {
  saveLockeState(state.locke);
  refreshMetaBadgesUi();
  if (state.fbClient) {
    state.fbClient.schedulePush(state.locke, syncShared);
  }
}

function formatMoveAcc(mv) {
  if (!mv) return "—";
  if (mv.acc === true) return "∞";
  return mv.acc ? `${mv.acc}%` : "—";
}

function getItemDisplayLabel(itemId) {
  if (!itemId || itemId === "none") return "";
  const obj = state.itemsById?.get(itemId);
  if (obj) {
    return obj.nameEs && obj.nameEs !== obj.name ? `${obj.nameEs} (${obj.name})` : obj.name;
  }
  const comp = COMPETITIVE_ITEMS.find((it) => it.id === itemId);
  return comp ? comp.short : itemId;
}

function getItemShortLabel(itemId) {
  if (!itemId || itemId === "none") return "";
  const obj = state.itemsById?.get(itemId);
  if (obj) return obj.nameEs || obj.name;
  const comp = COMPETITIVE_ITEMS.find((it) => it.id === itemId);
  return comp ? comp.short : itemId;
}

function getAbilityDisplayLabel(rawAb) {
  if (!rawAb) return "—";
  const found = state.abilitiesByClean?.get(cleanLookupKey(rawAb));
  if (!found) return rawAb;
  return found.nameEs && found.nameEs !== found.name ? `${found.nameEs} (${found.name})` : found.name;
}

function resolveItemTextToId(rawText) {
  const txt = String(rawText || "").trim();
  if (!txt) return "none";
  const kFull = cleanLookupKey(txt);
  if (state.itemsByClean?.has(kFull)) return state.itemsByClean.get(kFull).id;

  const parenMatch = txt.match(/\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const kParen = cleanLookupKey(parenMatch[1]);
    if (state.itemsByClean?.has(kParen)) return state.itemsByClean.get(kParen).id;
    const beforeParen = cleanLookupKey(txt.slice(0, parenMatch.index));
    if (state.itemsByClean?.has(beforeParen)) return state.itemsByClean.get(beforeParen).id;
  }

  const hits = searchItems(state.items || [], txt, 1);
  if (hits.length > 0) {
    const qNorm = kFull;
    if (cleanLookupKey(hits[0].name) === qNorm || cleanLookupKey(hits[0].nameEs) === qNorm) {
      return hits[0].id;
    }
    if (hits[0]._searchBlob.includes(txt.toLowerCase())) {
      return hits[0].id;
    }
  }
  return null;
}

function showGlobalToast(msg, kind = "info") {
  showUiToast(msg, kind);
}

function getGameTemplateById(gameId) {
  return (
    GAME_TEMPLATES.find((g) => g.id === gameId) ||
    GAME_TEMPLATES.find((g) => g.id === "emerald") ||
    GAME_TEMPLATES[0]
  );
}

const TAB_SECTION_MAP = {
  home: "home",
  changelog: "changelog",
  champions: "champions",
  pokedex: "wiki",
  combat: "wiki",
  dashboard: "locke",
  team: "locke",
  tracker: "locke",
  guide: "locke",
  economy: "locke",
  cards: "locke",
  arena: "locke",
  social: "locke",
  save: "locke",
};

function syncSubnavActiveState() {
  const section = TAB_SECTION_MAP[state.activeTab] || "home";
  document.querySelectorAll("#primary-nav .primary-nav-link").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === section);
  });

  const bar = $("subnav-bar");
  const lockeNav = $("subnav-locke");
  const champNav = $("subnav-champions");
  const wikiNav = $("subnav-wiki");
  if (bar) bar.classList.toggle("hidden", section !== "locke" && section !== "wiki" && section !== "champions");
  if (lockeNav) lockeNav.classList.toggle("hidden", section !== "locke");
  if (champNav) champNav.classList.toggle("hidden", section !== "champions");
  if (wikiNav) wikiNav.classList.toggle("hidden", section !== "wiki");

  document.querySelectorAll("#subnav-bar .subnav-link[data-tab]").forEach((btn) => {
    const matchTab = btn.dataset.tab === state.activeTab;
    const matchEco =
      btn.dataset.tab !== "economy" || !btn.dataset.ecoSubtab || btn.dataset.ecoSubtab === state.ecoSubtab;
    const matchChamp =
      btn.dataset.tab !== "champions" || !btn.dataset.champView || btn.dataset.champView === state.champions.subview;
    btn.classList.toggle("active", matchTab && matchEco && matchChamp);
  });
}

function renderHomeTab() {
  const root = $("home-root");
  if (!root) return;
  const tpl = getGameTemplateById(state.locke.tracker.gameId);
  const badgeCount = Array.isArray(state.locke.tracker.badges)
    ? state.locke.tracker.badges.filter(Boolean).length
    : 0;
  renderHomeView(root, {
    gameName: tpl?.name || "Nuzlocke",
    teamCount: state.locke.team.length,
    badgeCount,
    lives: Number(state.locke.tracker.lives) || 0,
    totalLives: Number(state.locke.tracker.totalLives) || 10,
    roomCode: state.fbClient?.roomCode || "",
    isOnline: Boolean(state.fbClient),
    coins: Number(state.locke.economy?.coins) || 0,
    ecoNotifyCount: getEconomyNotificationCount(state.locke, state.byId),
    pokemonCount: state.pokemon?.length || 0,
    movesCount: state.moves?.length || 0,
    onOpenLocke: () => switchTab(state.lastLockeTab || "dashboard"),
    onOpenWiki: () => switchTab(state.lastWikiTab || "pokedex"),
    onNavigate: (tab, ecoSubtab) => switchTab(tab, ecoSubtab ? { ecoSubtab } : undefined),
  });
}

function renderChangelogTab() {
  renderChangelogView($("changelog-root"));
}

function ensureChampionsIndexes() {
  const ch = state.champions;
  if (!ch.abilitiesIndex && state.abilities.length) {
    ch.abilitiesIndex = buildChampionsAbilitiesIndex(state.abilities, state.byId);
  }
  if (!ch.itemsIndex && state.items.length) {
    ch.itemsIndex = buildChampionsItemsIndex(state.items, state.byId);
  }
  if (!ch.movesIndex && state.moves.length) {
    ch.movesIndex = buildChampionsMovesIndex(state.moves);
  }
}

function getEffectiveChampSpread(speciesId) {
  const sp = state.byId.get(speciesId);
  const meta = getChampionsMetaEntry(speciesId);
  const fallback = {
    nature: meta?.natures?.[0]?.id ?? ((sp?.stats?.atk || 0) >= (sp?.stats?.spa || 0) ? 3 : 15),
    sp:
      (sp?.stats?.atk || 0) >= (sp?.stats?.spa || 0)
        ? { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }
        : { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 },
  };
  return meta?.spreads?.[0] || fallback;
}

function clampChampStatChange(currentSp, statKey, requestedVal) {
  const keys = ["hp", "atk", "def", "spa", "spd", "spe"];
  const base = {};
  let otherUsed = 0;
  for (const k of keys) {
    base[k] = Math.max(0, Math.min(CHAMPIONS_MAX_SP, Math.floor(Number(currentSp?.[k]) || 0)));
    if (k !== statKey) otherUsed += base[k];
  }
  const allow = Math.min(CHAMPIONS_MAX_SP, Math.max(0, CHAMPIONS_TOTAL_SP - otherUsed));
  const nextVal = Math.max(0, Math.min(allow, Math.floor(Number(requestedVal) || 0)));
  base[statKey] = nextVal;
  return base;
}

function copyTextWithToast(text, okMsg = "Copiado al portapapeles.") {
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showGlobalToast(okMsg, "success"))
      .catch(() => showGlobalToast("No se pudo copiar automáticamente.", "warn"));
  } else {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showGlobalToast(okMsg, "success");
    } catch {
      showGlobalToast("No se pudo copiar automáticamente.", "warn");
    }
  }
}

function toggleArrayItem(arr, item) {
  const list = Array.isArray(arr) ? [...arr] : [];
  const idx = list.indexOf(item);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(item);
  return list;
}

function renderChampionsTab(focusId = null) {
  const root = $("champions-root");
  if (!root || !state.pokemon.length) return;
  ensureChampionsIndexes();
  const ch = state.champions;
  let caret = null;
  if (focusId) {
    const prev = document.getElementById(focusId);
    if (prev && typeof prev.selectionStart === "number") {
      caret = [prev.selectionStart, prev.selectionEnd];
    }
  }

  const getActiveTeam = () => {
    if (!Array.isArray(ch.teams) || ch.teams.length === 0) {
      ch.teams = loadChampionsTeams();
    }
    ch.activeTeamIdx = Math.max(0, Math.min(ch.teams.length - 1, ch.activeTeamIdx || 0));
    return ch.teams[ch.activeTeamIdx];
  };

  renderChampionsHub(root, {
    ch,
    pokemon: state.pokemon,
    byId: state.byId,
    movesById: state.movesById,
    itemsById: state.itemsById,
    abilitiesByClean: state.abilitiesByClean,
    typeChart: state.typeChart,
    abilitiesIndex: ch.abilitiesIndex || [],
    itemsIndex: ch.itemsIndex || [],
    movesIndex: ch.movesIndex || [],
    attachSprite: attachSpriteWithFallback,
    onSubview: (view) => {
      ch.subview = view || "pokemon";
      syncSubnavActiveState();
      renderChampionsTab();
    },
    onSelectMon: (id) => {
      if (!state.byId.has(id)) return;
      ch.selectedId = id;
      ch.customSp = null;
      ch.customNature = null;
      ch.subview = "pokemon";
      syncSubnavActiveState();
      renderChampionsTab();
    },
    onProfileTab: (tab) => {
      ch.profileTab = tab || "sets";
      renderChampionsTab();
    },
    onToggleRoster: (force) => {
      ch.showRoster = typeof force === "boolean" ? force : !ch.showRoster;
      renderChampionsTab();
    },
    onRosterFilter: (patch, fid) => {
      Object.assign(ch, patch || {});
      renderChampionsTab(fid || null);
    },
    onStepMetaMon: (delta) => {
      const sorted = [...CHAMPIONS_META_POKEMON].sort((a, b) => b.usage - a.usage);
      if (!sorted.length) return;
      const curIdx = sorted.findIndex((m) => m.id === ch.selectedId);
      const nextIdx = curIdx === -1 ? 0 : (curIdx + delta + sorted.length) % sorted.length;
      ch.selectedId = sorted[nextIdx].id;
      ch.customSp = null;
      ch.customNature = null;
      renderChampionsTab();
    },
    attachQuickSearch: (inputEl, ddEl, onPick) => {
      inputEl.addEventListener("input", () => {
        const q = inputEl.value.trim();
        if (!q) {
          ddEl.classList.add("hidden");
          return;
        }
        const hits = searchPokemon(state.pokemon, q, 8);
        renderDropdown(ddEl, hits, -1, (picked) => {
          ddEl.classList.add("hidden");
          inputEl.value = "";
          onPick(picked);
        });
      });
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Escape") ddEl.classList.add("hidden");
        else if (e.key === "Enter") {
          const hits = searchPokemon(state.pokemon, inputEl.value.trim(), 1);
          if (hits[0]) {
            ddEl.classList.add("hidden");
            inputEl.value = "";
            onPick(hits[0]);
          }
        }
      });
    },
    onCopyCurrentSet: () => {
      const sp = state.byId.get(ch.selectedId);
      if (!sp) return;
      const meta = getChampionsMetaEntry(sp.id);
      const def = getEffectiveChampSpread(sp.id);
      const mon = {
        speciesId: sp.id,
        item: meta?.items?.[0]?.id || "",
        ability: meta?.abilities?.[0]?.name || sp.abilities?.[0]?.name || "",
        nature: Number.isInteger(ch.customNature) ? ch.customNature : def.nature,
        sp: ch.customSp || def.sp,
        moves: (meta?.moves || []).slice(0, 4).map((m) => m.id),
      };
      copyTextWithToast(
        exportChampionsSetToShowdown(mon, state.byId, state.movesById, state.itemsById),
        `Set de ${sp.displayEs || sp.name} copiado (formato Showdown).`
      );
    },
    onSendCurrentToBuilder: () => {
      const team = getActiveTeam();
      const mon = createChampionsMonFromMeta(ch.selectedId, state.byId);
      if (!mon) return;
      const def = getEffectiveChampSpread(ch.selectedId);
      mon.sp = clampChampionsSpMap(ch.customSp || def.sp);
      mon.nature = Number.isInteger(ch.customNature) ? ch.customNature : def.nature;
      const emptyIdx = team.mons.findIndex((x) => !x);
      if (emptyIdx >= 0) {
        team.mons[emptyIdx] = mon;
        ch.activeSlotIdx = emptyIdx;
      } else if (team.mons.length < 6) {
        team.mons.push(mon);
        ch.activeSlotIdx = team.mons.length - 1;
      } else {
        team.mons[ch.activeSlotIdx || 0] = mon;
      }
      saveChampionsTeams(ch.teams);
      ch.builderForceAdd = false;
      ch.subview = "builder";
      syncSubnavActiveState();
      renderChampionsTab();
      showGlobalToast("Añadido al Constructor de Equipos Champions.", "success");
    },
    onOpenCalcForMon: () => {
      const sp = state.byId.get(ch.selectedId);
      const meta = getChampionsMetaEntry(ch.selectedId);
      const atkMove = (meta?.moves || []).find((m) => (state.movesById.get(m.id)?.power || 0) > 0);
      ch.calc.atkId = sp?.id || ch.selectedId;
      if (atkMove) ch.calc.moveId = atkMove.id;
      if (ch.calc.defId === ch.calc.atkId) {
        ch.calc.defId = ch.calc.atkId === "rillaboom" ? "heatran" : "rillaboom";
      }
      ch.subview = "calc";
      syncSubnavActiveState();
      renderChampionsTab();
    },
    onApplySpread: (spreadObj) => {
      if (!spreadObj) return;
      ch.customSp = clampChampionsSpMap(spreadObj.sp);
      if (Number.isInteger(Number(spreadObj.nature))) {
        ch.customNature = Number(spreadObj.nature);
      }
      renderChampionsTab();
      showGlobalToast("Reparto de Puntos de Stat aplicado.", "info");
    },
    onChangeNature: (natId) => {
      ch.customNature = Number(natId) || 0;
      renderChampionsTab();
    },
    onResetSp: () => {
      ch.customSp = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      renderChampionsTab();
    },
    onApplyStatsPreset: (presetKey) => {
      const sp = state.byId.get(ch.selectedId);
      const p = getChampionsCalcPresetSp(presetKey, sp);
      ch.customSp = clampChampionsSpMap(p.sp);
      ch.customNature = p.nature;
      renderChampionsTab();
      showGlobalToast(presetKey === "meta" ? "Reparto meta oficial restaurado." : "Preset de SP aplicado.", "info");
    },
    onChangeSp: (statKey, val) => {
      const cur = ch.customSp || getEffectiveChampSpread(ch.selectedId).sp;
      const next = clampChampStatChange(cur, statKey, val);
      ch.customSp = next;
      const sp = state.byId.get(ch.selectedId);
      const nat = Number.isInteger(ch.customNature) ? ch.customNature : getEffectiveChampSpread(ch.selectedId).nature;
      const stats6 = calcChampionsStats6(sp?.stats, next, nat);
      const slider = root.querySelector(`[data-ch-sp-slider="${statKey}"]`);
      if (slider) {
        slider.value = String(next[statKey]);
        const row = slider.closest(".ch-sp-row");
        const stepSpan = row?.querySelector(".ch-sp-stepper span");
        const finalEl = row?.querySelector(".ch-sp-final");
        if (stepSpan) stepSpan.textContent = String(next[statKey]);
        if (finalEl) finalEl.textContent = String(stats6[statKey]);
        const footer = slider.closest(".ch-panel")?.querySelector(".ch-sp-footer");
        if (footer) {
          footer.innerHTML = `<span>Total Base: <strong>${sp?.bst || 0}</strong></span><span>Quedan <strong>${stats6.spLeft}</strong> de ${CHAMPIONS_TOTAL_SP} puntos</span><span>Total Nv. 50: <strong>${stats6.total}</strong></span>`;
        }
      }
    },
    onStepSp: (statKey, delta) => {
      const cur = ch.customSp || getEffectiveChampSpread(ch.selectedId).sp;
      ch.customSp = clampChampStatChange(cur, statKey, (cur[statKey] || 0) + delta);
      renderChampionsTab();
    },
    onToggleDoubles: (flag) => {
      ch.doubles = Boolean(flag);
      renderChampionsTab();
    },
    onMuFilter: (patch, fid) => {
      Object.assign(ch, patch || {});
      renderChampionsTab(fid || null);
    },
    onOpenCalcVs: (oppId) => {
      const meta = getChampionsMetaEntry(ch.selectedId);
      const atkMove = (meta?.moves || []).find((m) => (state.movesById.get(m.id)?.power || 0) > 0);
      Object.assign(ch.calc, {
        atkId: ch.selectedId,
        defId: oppId,
        atkNature: Number.isInteger(ch.customNature) ? ch.customNature : null,
        atkSp: ch.customSp ? clampChampionsSpMap(ch.customSp) : null,
        atkItem: null,
        atkAbility: null,
        atkPreset: ch.customSp ? "custom" : "meta",
        atkStage: 0,
        defNature: null,
        defSp: null,
        defItem: null,
        defAbility: null,
        defPreset: "meta",
        defStage: 0,
        doubles: ch.doubles !== false,
      });
      if (atkMove) ch.calc.moveId = atkMove.id;
      ch.subview = "calc";
      syncSubnavActiveState();
      renderChampionsTab();
    },
    onTeamFilter: (filter) => {
      ch.teamFilter = filter || "all";
      renderChampionsTab();
    },
    onImportTournamentTeam: (teamId) => {
      const src = CHAMPIONS_TEAMS.find((t) => t.id === teamId);
      if (!src) return;
      const cloned = {
        id: `ch_imp_${Date.now()}`,
        name: `${src.player} (${src.badge})`,
        reg: "M-D",
        mons: src.mons.map((m) => {
          const base = createChampionsMonFromMeta(m.speciesId, state.byId);
          return {
            ...(base || { speciesId: m.speciesId, sp: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 }, nature: 0, moves: ["protect"] }),
            item: m.item || base?.item || "",
            ability: m.ability || base?.ability || "",
            nature: Number.isInteger(m.nature) ? m.nature : (base?.nature ?? 0),
            sp: clampChampionsSpMap(m.sp || base?.sp),
            moves: Array.isArray(m.moves) && m.moves.length ? [...m.moves] : (base?.moves || ["protect"]),
          };
        }),
      };
      ch.teams.push(cloned);
      ch.activeTeamIdx = ch.teams.length - 1;
      ch.activeSlotIdx = 0;
      ch.builderForceAdd = false;
      saveChampionsTeams(ch.teams);
      ch.subview = "builder";
      syncSubnavActiveState();
      renderChampionsTab();
      showGlobalToast(`Equipo de ${src.player} cargado en el Constructor.`, "success");
    },
    onAbFilter: (patch, fid) => {
      Object.assign(ch.abFilters, patch || {});
      renderChampionsTab(fid || null);
    },
    onAbClearFilters: () => {
      ch.abFilters = { q: "", roles: [], types: [], mega: "all", reg: "", sort: ch.abFilters.sort || "usage" };
      renderChampionsTab();
    },
    onAbToggleRole: (roleId) => {
      ch.abFilters.roles = toggleArrayItem(ch.abFilters.roles, roleId);
      renderChampionsTab();
    },
    onAbToggleType: (t) => {
      ch.abFilters.types = toggleArrayItem(ch.abFilters.types, t);
      renderChampionsTab();
    },
    onItFilter: (patch, fid) => {
      Object.assign(ch.itFilters, patch || {});
      renderChampionsTab(fid || null);
    },
    onItClearFilters: () => {
      ch.itFilters = { q: "", cat: "all", types: [], effects: [], vp: "", sort: ch.itFilters.sort || "usage" };
      renderChampionsTab();
    },
    onItToggleType: (t) => {
      ch.itFilters.types = toggleArrayItem(ch.itFilters.types, t);
      renderChampionsTab();
    },
    onItToggleEffect: (eff) => {
      ch.itFilters.effects = toggleArrayItem(ch.itFilters.effects, eff);
      renderChampionsTab();
    },
    onMvFilter: (patch, fid) => {
      Object.assign(ch.mvFilters, patch || {});
      renderChampionsTab(fid || null);
    },
    onMvClearFilters: () => {
      ch.mvFilters = { q: "", types: [], cat: "", roles: [], mechs: [], sort: ch.mvFilters.sort || "usage" };
      renderChampionsTab();
    },
    onOpenCalcWithMove: (mvId) => {
      const mvEntry = (ch.movesIndex || []).find((m) => m.id === mvId);
      const userId = mvEntry?.users?.[0]?.id || ch.calc.atkId || "heatran";
      Object.assign(ch.calc, {
        atkId: userId,
        moveId: mvId,
        atkNature: null,
        atkItem: null,
        atkAbility: null,
        atkPreset: "meta",
        atkSp: null,
        atkStage: 0,
      });
      if (ch.calc.defId === userId) {
        ch.calc.defId = userId === "rillaboom" ? "heatran" : "rillaboom";
      }
      ch.subview = "calc";
      syncSubnavActiveState();
      renderChampionsTab();
    },
    onMvToggleType: (t) => {
      ch.mvFilters.types = toggleArrayItem(ch.mvFilters.types, t);
      renderChampionsTab();
    },
    onMvToggleRole: (roleId) => {
      ch.mvFilters.roles = toggleArrayItem(ch.mvFilters.roles, roleId);
      renderChampionsTab();
    },
    onMvToggleMech: (mc) => {
      ch.mvFilters.mechs = toggleArrayItem(ch.mvFilters.mechs, mc);
      renderChampionsTab();
    },
    onBuilderSelectTeam: (idx) => {
      ch.activeTeamIdx = Math.max(0, Math.min(ch.teams.length - 1, idx || 0));
      ch.activeSlotIdx = 0;
      ch.builderForceAdd = false;
      renderChampionsTab();
    },
    onBuilderRenameTeam: (name) => {
      const team = getActiveTeam();
      team.name = String(name || "").slice(0, 48);
      saveChampionsTeams(ch.teams);
      const sel = root.querySelector("#ch-b-team-sel");
      const opt = sel?.options?.[ch.activeTeamIdx];
      if (opt) opt.textContent = `${team.name || "Sin nombre"} (${team.mons.length}/6)`;
    },
    onBuilderNewTeam: () => {
      ch.teams.push({
        id: `ch_team_${Date.now()}`,
        name: `Equipo Champions ${ch.teams.length + 1}`,
        reg: "M-D",
        mons: [],
      });
      ch.activeTeamIdx = ch.teams.length - 1;
      ch.activeSlotIdx = 0;
      ch.builderForceAdd = true;
      ch.builderShowImport = false;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderDuplicateTeam: () => {
      const team = getActiveTeam();
      const copy = {
        id: `ch_team_${Date.now()}`,
        name: `${team.name || "Equipo"} (Copia)`.slice(0, 48),
        reg: team.reg || "M-D",
        mons: team.mons.map((m) => ({
          ...m,
          sp: { ...(m.sp || {}) },
          moves: Array.isArray(m.moves) ? [...m.moves] : [],
        })),
      };
      ch.teams.push(copy);
      ch.activeTeamIdx = ch.teams.length - 1;
      ch.activeSlotIdx = 0;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
      showGlobalToast(`Equipo "${team.name}" duplicado.`, "success");
    },
    onBuilderDeleteTeam: async () => {
      const team = getActiveTeam();
      const ok = await openUiConfirm({
        title: "Eliminar equipo Champions",
        message: `¿Eliminar "${team.name}"? Esta acción no se puede deshacer.`,
        confirmText: "Eliminar",
        cancelText: "Cancelar",
        danger: true,
      });
      if (!ok) return;
      if (ch.teams.length <= 1) {
        ch.teams = [{ id: `ch_team_${Date.now()}`, name: "Mi equipo Champions", reg: "M-D", mons: [] }];
        ch.activeTeamIdx = 0;
      } else {
        ch.teams.splice(ch.activeTeamIdx, 1);
        ch.activeTeamIdx = Math.max(0, ch.activeTeamIdx - 1);
      }
      ch.activeSlotIdx = 0;
      ch.builderForceAdd = ch.teams[ch.activeTeamIdx].mons.length === 0;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
      showGlobalToast("Equipo eliminado.", "info");
    },
    onBuilderToggleImport: (force) => {
      ch.builderShowImport = typeof force === "boolean" ? force : !ch.builderShowImport;
      renderChampionsTab();
    },
    onBuilderImportShowdown: (rawText, createNew = false) => {
      const txt = String(rawText || "").trim();
      if (!txt) {
        showGlobalToast("Pega primero un equipo en formato Showdown.", "warn");
        return;
      }
      const parsed = parseShowdownText(txt, getSaveParserContext());
      const converted = parsed
        .slice(0, 6)
        .map((m) => convertParsedShowdownMonToChampions(m, state.byId, evToSp))
        .filter(Boolean);
      if (!converted.length) {
        showGlobalToast("No se reconoció ningún Pokémon en el texto pegado.", "warn");
        return;
      }
      if (createNew) {
        ch.teams.push({
          id: `ch_imp_${Date.now()}`,
          name: `Importado (${converted.length}/6)`,
          reg: "M-D",
          mons: converted,
        });
        ch.activeTeamIdx = ch.teams.length - 1;
      } else {
        const team = getActiveTeam();
        team.mons = converted;
      }
      ch.activeSlotIdx = 0;
      ch.builderForceAdd = false;
      ch.builderShowImport = false;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
      showGlobalToast(`Importados ${converted.length} Pokémon al sistema 0–32 SP.`, "success");
    },
    onBuilderSwapSlots: (idxA, idxB) => {
      const team = getActiveTeam();
      if (idxA < 0 || idxB < 0 || idxA >= team.mons.length || idxB >= team.mons.length) return;
      const tmp = team.mons[idxA];
      team.mons[idxA] = team.mons[idxB];
      team.mons[idxB] = tmp;
      ch.activeSlotIdx = idxB;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderSendSlotToCalc: () => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      const firstDmg = (cur.moves || []).find((mid) => (state.movesById.get(mid)?.power || 0) > 0);
      Object.assign(ch.calc, {
        atkId: cur.speciesId,
        atkItem: cur.item || "",
        atkAbility: cur.ability || "",
        atkNature: Number.isInteger(Number(cur.nature)) ? Number(cur.nature) : 0,
        atkSp: clampChampionsSpMap(cur.sp),
        atkPreset: "custom",
        atkStage: 0,
      });
      if (firstDmg) ch.calc.moveId = firstDmg;
      if (ch.calc.defId === cur.speciesId) {
        ch.calc.defId = cur.speciesId === "rillaboom" ? "heatran" : "rillaboom";
      }
      ch.subview = "calc";
      syncSubnavActiveState();
      renderChampionsTab();
    },
    onBuilderFilter: (patch) => {
      Object.assign(ch, patch || {});
      renderChampionsTab();
    },
    onBuilderApplyPreset: (presetKey) => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      const p = getChampionsCalcPresetSp(presetKey, state.byId.get(cur.speciesId));
      cur.sp = clampChampionsSpMap(p.sp);
      cur.nature = p.nature;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderStepSp: (statKey, delta) => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      cur.sp = clampChampStatChange(cur.sp, statKey, (cur.sp?.[statKey] || 0) + delta);
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderExport: () => {
      const team = getActiveTeam();
      const txt = exportChampionsTeamToShowdown(team, state.byId, state.movesById, state.itemsById);
      if (!txt) {
        showGlobalToast("Añade al menos 1 Pokémon al equipo para exportar.", "warn");
        return;
      }
      copyTextWithToast(txt, `Equipo "${team.name}" copiado en formato Showdown.`);
    },
    onBuilderSendToArena: async () => {
      const team = getActiveTeam();
      if (!team.mons.length) {
        showGlobalToast("El equipo Champions está vacío.", "warn");
        return;
      }
      if (state.locke.team.length > 0) {
        const ok = await openUiConfirm({
          title: "Enviar equipo a la Arena",
          message: `Tu equipo actual del Locke (${state.locke.team.length}/6) será reemplazado por "${team.name}" (${team.mons.length}/6, Nv. 50) para probarlo en la Arena. ¿Continuar?`,
          confirmLabel: "Sí, reemplazar",
        });
        if (!ok) return;
      }
      state.locke.team = team.mons
        .slice(0, 6)
        .map((m) => {
          const sp = state.byId.get(m.speciesId);
          if (!sp) return null;
          const cleanSp = clampChampionsSpMap(m.sp);
          return createEmptyMon(sp, 50, {
            route: "Pokémon Champions",
            item: m.item || "none",
            ability: m.ability || sp.abilities?.[0]?.name || "",
            nature: Number(m.nature) || 0,
            moves: (m.moves || []).slice(0, 4),
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            evs: {
              hp: spToClassicEv(cleanSp.hp),
              atk: spToClassicEv(cleanSp.atk),
              def: spToClassicEv(cleanSp.def),
              spa: spToClassicEv(cleanSp.spa),
              spd: spToClassicEv(cleanSp.spd),
              spe: spToClassicEv(cleanSp.spe),
            },
          });
        })
        .filter(Boolean);
      persistAndRefreshMeta(true);
      const fmtSel = $("arena-format");
      if (fmtSel) fmtSel.value = "gen9customgame";
      switchTab("arena");
      showGlobalToast(`Equipo "${team.name}" listo en Arena (Nv. 50).`, "success");
    },
    onBuilderSelectSlot: (idx) => {
      ch.activeSlotIdx = Math.max(0, Math.min(5, idx || 0));
      const team = getActiveTeam();
      ch.builderForceAdd = !team.mons[ch.activeSlotIdx];
      if (team.mons[ch.activeSlotIdx]) ch.builderPreviewId = team.mons[ch.activeSlotIdx].speciesId;
      renderChampionsTab();
    },
    onBuilderRemoveSlot: (idx) => {
      const team = getActiveTeam();
      team.mons.splice(idx, 1);
      ch.activeSlotIdx = Math.max(0, Math.min(5, idx));
      ch.builderForceAdd = !team.mons[ch.activeSlotIdx];
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderForceAdd: () => {
      ch.builderForceAdd = true;
      renderChampionsTab();
    },
    onBuilderApplyMetaSet: () => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      const metaMon = createChampionsMonFromMeta(cur.speciesId, state.byId);
      if (metaMon) {
        team.mons[ch.activeSlotIdx] = metaMon;
        saveChampionsTeams(ch.teams);
        renderChampionsTab();
        showGlobalToast("Set de torneo aplicado.", "success");
      }
    },
    onBuilderSearch: (q, fid) => {
      ch.builderQuery = q;
      renderChampionsTab(fid || null);
    },
    onBuilderSort: (sortKey) => {
      ch.builderSort = sortKey || "usage";
      renderChampionsTab();
    },
    onBuilderPreview: (id) => {
      if (!state.byId.has(id)) return;
      ch.builderPreviewId = id;
      renderChampionsTab();
    },
    onBuilderAddMon: (id) => {
      const team = getActiveTeam();
      const mon = createChampionsMonFromMeta(id, state.byId);
      if (!mon) return;
      team.mons[ch.activeSlotIdx] = mon;
      ch.builderPreviewId = id;
      ch.builderForceAdd = false;
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderEditMon: (patch) => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      Object.assign(cur, patch || {});
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderEditMove: (mi, mid) => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      const arr = Array.isArray(cur.moves) ? [...cur.moves] : ["", "", "", ""];
      while (arr.length < 4) arr.push("");
      arr[mi] = mid;
      cur.moves = arr.filter(Boolean);
      saveChampionsTeams(ch.teams);
      renderChampionsTab();
    },
    onBuilderEditSp: (statKey, val) => {
      const team = getActiveTeam();
      const cur = team.mons[ch.activeSlotIdx];
      if (!cur) return;
      const next = clampChampStatChange(cur.sp, statKey, val);
      cur.sp = next;
      saveChampionsTeams(ch.teams);
      const sp = state.byId.get(cur.speciesId);
      const stats6 = calcChampionsStats6(sp?.stats, next, cur.nature);
      const slider = root.querySelector(`[data-ch-b-sp="${statKey}"]`);
      if (slider) {
        slider.value = String(next[statKey]);
        const row = slider.closest(".ch-sp-row");
        const stepSpan = row?.querySelector(".ch-sp-stepper span");
        const finalEl = row?.querySelector(".ch-sp-final");
        if (stepSpan) stepSpan.textContent = String(next[statKey]);
        if (finalEl) finalEl.textContent = String(stats6[statKey]);
        const footer = slider.closest(".ch-panel")?.querySelector(".ch-sp-footer");
        if (footer) {
          footer.innerHTML = `<span>Quedan <strong>${stats6.spLeft}</strong> de ${CHAMPIONS_TOTAL_SP} SP</span><span>Total Nv. 50: <strong>${stats6.total}</strong></span>`;
        }
      }
    },
    onCalcChange: (patch) => {
      Object.assign(ch.calc, patch || {});
      if (patch && "atkId" in patch) {
        Object.assign(ch.calc, { atkNature: null, atkItem: null, atkAbility: null, atkPreset: "meta", atkSp: null, atkStage: 0 });
        const meta = getChampionsMetaEntry(patch.atkId);
        const atkMove = (meta?.moves || []).find((m) => (state.movesById.get(m.id)?.power || 0) > 0);
        if (atkMove) ch.calc.moveId = atkMove.id;
      }
      if (patch && "defId" in patch) {
        Object.assign(ch.calc, { defNature: null, defItem: null, defAbility: null, defPreset: "meta", defSp: null, defStage: 0 });
      }
      renderChampionsTab();
    },
    onCalcToggle: (key) => {
      if (!key) return;
      ch.calc[key] = !ch.calc[key];
      renderChampionsTab();
    },
    onCalcSetPreset: (side, presetKey) => {
      if (presetKey === "custom") return;
      const sp = state.byId.get(side === "atk" ? ch.calc.atkId : ch.calc.defId);
      const p = getChampionsCalcPresetSp(presetKey, sp);
      if (side === "atk") {
        Object.assign(ch.calc, { atkPreset: presetKey, atkSp: p.sp, atkNature: p.nature });
      } else {
        Object.assign(ch.calc, { defPreset: presetKey, defSp: p.sp, defNature: p.nature });
      }
      renderChampionsTab();
    },
    onCalcLoadFromTeam: (side, slotIdx) => {
      const team = getActiveTeam();
      const tm = team.mons[slotIdx];
      if (!tm) return;
      if (side === "atk") {
        Object.assign(ch.calc, {
          atkId: tm.speciesId,
          atkItem: tm.item || "",
          atkAbility: tm.ability || "",
          atkNature: Number.isInteger(Number(tm.nature)) ? Number(tm.nature) : 0,
          atkSp: clampChampionsSpMap(tm.sp),
          atkPreset: "custom",
          atkStage: 0,
        });
        const firstDmg = (tm.moves || []).find((mid) => (state.movesById.get(mid)?.power || 0) > 0);
        if (firstDmg) ch.calc.moveId = firstDmg;
      } else {
        Object.assign(ch.calc, {
          defId: tm.speciesId,
          defItem: tm.item || "",
          defAbility: tm.ability || "",
          defNature: Number.isInteger(Number(tm.nature)) ? Number(tm.nature) : 0,
          defSp: clampChampionsSpMap(tm.sp),
          defPreset: "custom",
          defStage: 0,
        });
      }
      renderChampionsTab();
    },
    onCalcSwap: (overrideMoveId = "") => {
      const c = ch.calc;
      const prevAtk = {
        id: c.atkId, item: c.atkItem, ability: c.atkAbility, nature: c.atkNature, preset: c.atkPreset, sp: c.atkSp, stage: c.atkStage,
      };
      c.atkId = c.defId;
      c.atkItem = c.defItem;
      c.atkAbility = c.defAbility;
      c.atkNature = c.defNature;
      c.atkPreset = c.defPreset;
      c.atkSp = c.defSp;
      c.atkStage = c.defStage;
      c.defId = prevAtk.id;
      c.defItem = prevAtk.item;
      c.defAbility = prevAtk.ability;
      c.defNature = prevAtk.nature;
      c.defPreset = prevAtk.preset;
      c.defSp = prevAtk.sp;
      c.defStage = prevAtk.stage;
      if (overrideMoveId) {
        c.moveId = overrideMoveId;
      } else {
        const meta = getChampionsMetaEntry(c.atkId);
        const atkMove = (meta?.moves || []).find((m) => (state.movesById.get(m.id)?.power || 0) > 0);
        if (atkMove) c.moveId = atkMove.id;
      }
      renderChampionsTab();
    },
  });

  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus();
      if (caret && typeof el.setSelectionRange === "function") {
        try {
          el.setSelectionRange(caret[0], caret[1]);
        } catch {}
      }
    }
  }
}

function switchTab(tabName, opts = {}) {
  state.activeTab = tabName;
  if (tabName === "economy" && opts.ecoSubtab) {
    state.ecoSubtab = opts.ecoSubtab;
    state.ecoActiveInvPicker = null;
  }
  if (tabName === "champions" && opts.champView) {
    state.champions.subview = opts.champView;
  }
  const section = TAB_SECTION_MAP[tabName] || "home";
  if (section === "locke") state.lastLockeTab = tabName;
  else if (section === "wiki") state.lastWikiTab = tabName;

  try {
    localStorage.setItem("pokedata_active_tab", tabName);
  } catch {}
  document.body.classList.toggle("arena-wide", tabName === "arena");
  syncSubnavActiveState();
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });

  if (tabName === "home") renderHomeTab();
  else if (tabName === "changelog") renderChangelogTab();
  else if (tabName === "champions") renderChampionsTab();
  else if (tabName === "dashboard") renderDashboardTab();
  else if (tabName === "team") renderTeamTab();
  else if (tabName === "tracker") renderTrackerTab();
  else if (tabName === "guide") renderGuideTab();
  else if (tabName === "combat") renderCombatTab();
  else if (tabName === "arena") renderArenaTeambuilder();
  else if (tabName === "cards") renderCardsTab();
  else if (tabName === "economy") renderEconomyTab();
  else if (tabName === "social") renderSocialTab();
  else if (tabName === "save") {
    updateWatcherCommandPreview();
    if (state.autoSync) renderAutoSyncStatusUi(state.autoSync.getStatus());
    fetchLatestLauncherRelease().catch(() => {});
  }
}

/* =========================================================
 * TAB 1: POKÉDEX RÁPIDA + OVERRIDE RANDOMIZER
 * ========================================================= */

function getEffectiveDetailTypes(p) {
  const t1 = state.overrideType1 || p.types[0];
  const t2 = state.overrideType2;
  if (t2 && t2 !== t1) return [t1, t2];
  return [t1];
}

function isDetailOverridden(p) {
  const eff = getEffectiveDetailTypes(p);
  const orig = p.types;
  const typesChanged = eff.length !== orig.length || eff.some((t, i) => t !== orig[i]);
  return typesChanged || Boolean(state.overrideAbility);
}

function loadOverridesForSpecies(p) {
  const saved = state.locke.randomizerOverrides[`sp:${p.id}`];
  if (saved) {
    state.overrideType1 = saved.types?.[0] || p.types[0];
    state.overrideType2 = saved.types?.[1] || "";
    state.overrideAbility = saved.ability || "";
  } else {
    state.overrideType1 = p.types[0];
    state.overrideType2 = p.types[1] || "";
    state.overrideAbility = "";
  }
  $("override-type1").value = state.overrideType1;
  $("override-type2").value = state.overrideType2;
  $("override-ability").value = state.overrideAbility;
}

function selectPokemon(pokeId, pushHash = true) {
  const p = state.byId.get(pokeId);
  if (!p) return;

  const prev = state.current;
  state.current = p;
  if (!canDynamax(p)) {
    state.dynamax = false;
  } else if (p.formCategory === "gmax") {
    state.dynamax = true;
  } else if (prev?.formCategory === "gmax") {
    state.dynamax = false;
  }

  loadOverridesForSpecies(p);

  if (pushHash) {
    history.replaceState(null, "", `#${p.id}`);
  }

  renderDetail();
}

function renderDetail() {
  const p = state.current;
  if (!p) return;

  $("pokemon-detail").classList.remove("hidden");

  const formSwitcher = $("form-switcher");
  const formIds = p.forms || [p.id];
  if (formIds.length > 1) {
    formSwitcher.classList.remove("hidden");
    formSwitcher.innerHTML = formIds
      .map((fid) => {
        const fp = state.byId.get(fid);
        if (!fp) return "";
        const active = fp.id === p.id ? "active" : "";
        const catCls = `cat-${fp.formCategory}`;
        return `<button type="button" class="form-pill ${catCls} ${active}" data-form-id="${escapeHtml(
          fp.id
        )}"><span class="form-dot"></span>${escapeHtml(getFormLabel(fp))}</button>`;
      })
      .join("");
  } else {
    formSwitcher.classList.add("hidden");
    formSwitcher.innerHTML = "";
  }

  $("det-num").textContent = `#${String(p.num).padStart(4, "0")}`;
  $("det-gen").textContent = `Gen ${p.gen}`;
  $("override-active-badge").classList.toggle("hidden", !isDetailOverridden(p));

  $("det-name").textContent = p.name;
  const subEl = $("det-subtitle");
  if (p.nameEs && p.nameEs.toLowerCase() !== p.baseSpecies.toLowerCase()) {
    subEl.textContent = `Nombre ES: ${p.displayEs}`;
    subEl.classList.remove("hidden");
  } else if (p.forme) {
    subEl.textContent = `Forma: ${getFormLabel(p)}`;
    subEl.classList.remove("hidden");
  } else {
    subEl.classList.add("hidden");
  }

  const effTypes = getEffectiveDetailTypes(p);
  const primaryColor = TYPE_META[effTypes[0]]?.color || "#3b82f6";
  const secondaryColor = TYPE_META[effTypes[1]]?.color || primaryColor;
  $("artwork-glow").style.background = `radial-gradient(circle at 50% 45%, ${primaryColor}, ${secondaryColor} 55%, transparent 78%)`;
  attachSpriteWithFallback($("det-sprite"), p, state.shiny, state.animated);

  $("btn-animated").classList.toggle("active", state.animated);
  $("btn-shiny").classList.toggle("active", state.shiny);

  const dmaxAllowed = canDynamax(p);
  const dmaxBtn = $("btn-dynamax");
  dmaxBtn.disabled = !dmaxAllowed;
  dmaxBtn.classList.toggle("active", state.dynamax && dmaxAllowed);

  $("det-types").innerHTML = effTypes.map((t) => renderTypeBadge(t)).join("");

  $("det-abilities").innerHTML = p.abilities
    .map((ab) => {
      const enSub =
        ab.nameEs.toLowerCase() !== ab.name.toLowerCase()
          ? ` <span class="ability-en">(${escapeHtml(ab.name)})</span>`
          : "";
      const hiddenBadge = ab.isHidden ? `<span class="hidden-tag">Oculta</span>` : "";
      return `<li class="ability-item"><span>${escapeHtml(ab.nameEs)}${enSub}</span>${hiddenBadge}</li>`;
    })
    .join("");

  $("det-height").textContent = p.heightm ? `${p.heightm} m` : "—";
  $("det-weight").textContent = p.weightkg ? `${p.weightkg} kg` : "—";

  const itemWrap = $("det-item-wrap");
  if (p.requiredItem) {
    $("det-item").textContent = p.requiredItem;
    itemWrap.classList.remove("hidden");
  } else {
    itemWrap.classList.add("hidden");
  }

  // Evolution links with method/level
  const evoWrap = $("det-evo-wrap");
  const evoEl = $("det-evo");
  const evoChips = [];
  if (p.prevo && state.byId.has(p.prevo)) {
    const pre = state.byId.get(p.prevo);
    const mTag = p.evoMethod ? `<span class="evo-method-tag">${escapeHtml(p.evoMethod)}</span>` : "";
    evoChips.push(
      `<div class="evo-chip-wrap"><button type="button" class="evo-chip" data-select-id="${escapeHtml(
        pre.id
      )}">← ${escapeHtml(pre.name)}</button>${mTag}</div>`
    );
  }
  for (const eid of p.evos || []) {
    const ev = state.byId.get(eid);
    if (ev) {
      const mTag = ev.evoMethod ? `<span class="evo-method-tag">${escapeHtml(ev.evoMethod)}</span>` : "";
      evoChips.push(
        `<div class="evo-chip-wrap"><button type="button" class="evo-chip" data-select-id="${escapeHtml(
          ev.id
        )}">${escapeHtml(ev.name)} →</button>${mTag}</div>`
      );
    }
  }
  if (evoChips.length > 0) {
    evoEl.innerHTML = evoChips.join("");
    evoWrap.classList.remove("hidden");
  } else {
    evoWrap.classList.add("hidden");
  }

  renderStatsTable(p);
  renderTypeDefenses(p);
}

function renderStatsTable(p) {
  $("det-role").textContent = inferRoleSummary(p.stats);
  $("dynamax-banner").classList.toggle("hidden", !state.dynamax);

  const itemObj =
    COMPETITIVE_ITEMS.find((it) => it.id === state.selectedItem) || COMPETITIVE_ITEMS[0];
  const hasModifier = state.selectedItem !== "none" || state.statStage !== 0 || state.dynamax;

  const itemBanner = $("item-info-banner");
  if (itemObj.id !== "none") {
    const firstSample = getStatModifierInfo(p, "atk", state.calcLevel, itemObj.id, state.statStage);
    let msg = `🎒 <strong>${escapeHtml(itemObj.short)}:</strong> ${escapeHtml(itemObj.desc)}`;
    let isWarn = false;

    if (!firstSample.compatible) {
      isWarn = true;
      msg = `⚠️ <strong>${escapeHtml(itemObj.short)} no aplica a ${escapeHtml(p.name)}:</strong> ${escapeHtml(itemObj.desc)}`;
    } else if (p.requiredItem) {
      isWarn = true;
      msg += ` <em>(Nota: ${escapeHtml(p.name)} requiere <strong>${escapeHtml(p.requiredItem)}</strong>).</em>`;
    }
    itemBanner.innerHTML = msg;
    itemBanner.classList.toggle("is-warning", isWarn);
    itemBanner.classList.remove("hidden");
  } else {
    itemBanner.classList.add("hidden");
  }

  $("th-eff").classList.toggle("hidden", !hasModifier);

  const rowsHtml = STAT_META.map((s) => {
    const baseVal = p.stats[s.key];
    const isDmaxHp = state.dynamax && s.key === "hp";
    const { min, max } = getStatMinMax(s.key, baseVal, state.calcLevel);
    const modInfo = getStatModifierInfo(
      p,
      s.key,
      state.calcLevel,
      state.selectedItem,
      state.statStage
    );

    const effMult = isDmaxHp ? 2 : modInfo.totalMult;
    const effMax = Math.floor(max * effMult);
    const barVal = isDmaxHp ? baseVal * 2 : Math.round(baseVal * Math.min(effMult, 2.5));
    const pct = getStatBarPercent(barVal, isDmaxHp || effMult > 1 ? 300 : 200);
    const color = isDmaxHp ? "#e11d48" : getStatBarColor(baseVal);
    const dmaxTag = isDmaxHp ? `<span class="dynamax-hp-tag">×2</span>` : "";

    let effCell = "";
    if (hasModifier) {
      if (effMult === 1) {
        effCell = `<td class="col-eff" style="color:var(--text-dim);font-weight:500">${max}</td>`;
      } else {
        const cls =
          effMult < 1
            ? "eff-nerfed"
            : modInfo.modKind === "damage" && modInfo.stageMult === 1
            ? "eff-damage"
            : "eff-boosted";
        const multLabel =
          modInfo.modKind === "damage" && modInfo.stageMult === 1
            ? `×${Number(effMult.toFixed(2))} daño`
            : `×${Number(effMult.toFixed(2))}`;
        effCell = `<td class="col-eff ${cls}">${effMax}<span class="eff-mult-tag">${multLabel}</span></td>`;
      }
    }

    return `
      <tr>
        <td class="col-stat">${s.label}</td>
        <td class="col-val">${baseVal}${dmaxTag}</td>
        <td class="col-bar">
          <div class="stat-track">
            <div class="stat-fill" style="width:${pct}%;background:${color}"></div>
          </div>
        </td>
        <td class="col-minmax">${isDmaxHp ? min * 2 : min}</td>
        <td class="col-minmax">${isDmaxHp ? max * 2 : max}</td>
        ${effCell}
      </tr>
    `;
  }).join("");

  $("stats-tbody").innerHTML = rowsHtml;
  $("det-bst").textContent = p.bst;
  $("det-bst-note").textContent = hasModifier
    ? `Nivel ${state.calcLevel} · "Con Objeto" muestra el Máx (31 IV, 252 EV, nat. +) con el multiplicador aplicado`
    : `Nivel ${state.calcLevel} · Mín (0 IV/EV, nat. -) / Máx (31 IV, 252 EV, nat. +)`;
}

function renderDefenseBucketsHtml(defenseMap) {
  const buckets = groupTypeDefenses(defenseMap);
  const sortedMults = Array.from(buckets.keys())
    .filter((m) => m !== 1 && buckets.get(m).length > 0)
    .sort((a, b) => b - a);

  const titleFor = (m) => {
    if (m >= 4) return "Súper débil (×4)";
    if (m > 1) return `Débil contra (${formatMultiplier(m)})`;
    if (m === 0) return "Inmune a (0)";
    if (m <= 0.25) return "Muy resistente a (1/4)";
    return `Resistente a (${formatMultiplier(m)})`;
  };

  const html = sortedMults
    .map((m) => {
      const chips = buckets.get(m).map((t) => renderTypeBadge(t)).join("");
      return `
        <div class="def-bucket">
          <span class="def-mult-pill ${getMultiplierClass(m)}">${formatMultiplier(m)}</span>
          <div class="def-bucket-meta">
            <span class="def-bucket-title">${titleFor(m)}</span>
            <div class="def-chips">${chips}</div>
          </div>
        </div>
      `;
    })
    .join("");

  return html || `<p class="card-desc">Daño neutro (×1) frente a todos los tipos.</p>`;
}

function renderTypeDefenses(p) {
  const effTypes = getEffectiveDetailTypes(p);
  const defenseMap = computeTypeDefenses(state.typeChart, effTypes, state.overrideAbility);
  $("defense-groups").innerHTML = renderDefenseBucketsHtml(defenseMap);

  const notes = [];
  if (state.overrideAbility && DEFENSIVE_ABILITIES[state.overrideAbility]) {
    const abInfo = DEFENSIVE_ABILITIES[state.overrideAbility];
    notes.push(
      `<div>🎲 <strong>Override activo (${escapeHtml(abInfo.es)}):</strong> ${escapeHtml(abInfo.note)}</div>`
    );
  } else {
    for (const ab of p.abilities) {
      const info = DEFENSIVE_ABILITIES[ab.name];
      if (info) {
        notes.push(
          `<div>⚠️ <strong>${escapeHtml(ab.nameEs)}:</strong> ${escapeHtml(info.note)}</div>`
        );
      }
    }
  }
  const notesEl = $("ability-notes");
  if (notes.length > 0) {
    notesEl.innerHTML = notes.join("");
    notesEl.classList.remove("hidden");
  } else {
    notesEl.classList.add("hidden");
  }

  $("type-defense-grid").innerHTML = TYPES_ORDER.map((t) => {
    const meta = TYPE_META[t];
    const mult = defenseMap[t];
    return `
      <div class="type-cell">
        <div class="type-cell-head" style="background:${meta.color};color:${meta.text}">${meta.es}</div>
        <div class="type-cell-val ${getMultiplierClass(mult)}">${formatMultiplier(mult)}</div>
      </div>
    `;
  }).join("");
}

/* Search Dropdown */
function renderDropdown(container, results, activeIndex, onPick) {
  if (results.length === 0) {
    container.innerHTML = `<div class="dd-empty">No se encontraron Pokémon con ese nombre.</div>`;
    container.classList.remove("hidden");
    return;
  }

  container.innerHTML = results
    .map((p, idx) => {
      const active = idx === activeIndex ? "active" : "";
      const formLabel = p.forme ? ` · ${getFormLabel(p)}` : "";
      const badges = p.types.map((t) => renderTypeBadge(t, true)).join("");
      return `
        <button type="button" class="dd-item ${active}" data-dd-idx="${idx}" role="option">
          <img class="dd-sprite" data-poke-id="${escapeHtml(p.id)}" alt="" />
          <div class="dd-info">
            <div class="dd-name-row">
              <span class="dd-num">#${String(p.num).padStart(3, "0")}</span>
              <span>${escapeHtml(p.name)}</span>
            </div>
            <div class="dd-sub">${escapeHtml(p.nameEs)}${escapeHtml(formLabel)}</div>
          </div>
          <div class="dd-right">
            ${badges}
            <span class="dd-bst">${p.bst}</span>
          </div>
        </button>
      `;
    })
    .join("");

  container.querySelectorAll(".dd-sprite").forEach((img) => {
    const poke = state.byId.get(img.dataset.pokeId);
    if (poke) attachSpriteWithFallback(img, poke, false, false);
  });

  container.querySelectorAll(".dd-item").forEach((btn) => {
    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const i = Number(btn.dataset.ddIdx);
      onPick(results[i]);
    });
  });

  container.classList.remove("hidden");
}

function attachAutocomplete(inputEl, ddEl, onPick, getDefaultFn = null) {
  let activeIdx = -1;
  let lastRes = [];

  const show = (q) => {
    lastRes = q
      ? searchPokemon(state.pokemon, q, 12)
      : getDefaultFn
      ? getDefaultFn()
      : [];
    if (lastRes.length === 0 && !q) {
      ddEl.classList.add("hidden");
      return;
    }
    activeIdx = lastRes.length > 0 ? 0 : -1;
    renderDropdown(ddEl, lastRes, activeIdx, (picked) => {
      onPick(picked);
      ddEl.classList.add("hidden");
    });
  };

  inputEl.addEventListener("focus", () => {
    if (getDefaultFn) {
      inputEl.select();
      show("");
    }
  });

  inputEl.addEventListener("input", () => {
    show(inputEl.value.trim());
  });

  inputEl.addEventListener("keydown", (e) => {
    if (ddEl.classList.contains("hidden")) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (lastRes.length > 0) {
        activeIdx = (activeIdx + 1) % lastRes.length;
        renderDropdown(ddEl, lastRes, activeIdx, (picked) => {
          onPick(picked);
          ddEl.classList.add("hidden");
        });
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (lastRes.length > 0) {
        activeIdx = (activeIdx - 1 + lastRes.length) % lastRes.length;
        renderDropdown(ddEl, lastRes, activeIdx, (picked) => {
          onPick(picked);
          ddEl.classList.add("hidden");
        });
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = lastRes[activeIdx >= 0 ? activeIdx : 0];
      if (target) {
        onPick(target);
        ddEl.classList.add("hidden");
      }
    } else if (e.key === "Escape") {
      ddEl.classList.add("hidden");
    }
  });

  document.addEventListener("click", (e) => {
    if (!inputEl.contains(e.target) && !ddEl.contains(e.target)) {
      ddEl.classList.add("hidden");
    }
  });
}

/* Catalog Filtering & Grid */
function getFilteredCatalog() {
  const cat = state.catalogCategory;
  const t1 = state.catalogType1;
  const t2 = state.catalogType2;
  const sortBy = state.catalogSort;

  const list = state.pokemon.filter((p) => {
    if (cat !== "all" && p.formCategory !== cat) return false;
    if (t1 && !p.types.includes(t1)) return false;
    if (t2 && !p.types.includes(t2)) return false;
    return true;
  });

  if (sortBy === "num") return list;
  if (sortBy === "bst") return [...list].sort((a, b) => b.bst - a.bst || a.num - b.num);
  return [...list].sort((a, b) => b.stats[sortBy] - a.stats[sortBy] || b.bst - a.bst);
}

function renderCatalog() {
  const filtered = getFilteredCatalog();
  const visible = filtered.slice(0, state.catalogLimit);
  $("catalog-count-desc").textContent = `Mostrando ${visible.length} de ${filtered.length} Pokémon/formas`;

  const grid = $("catalog-grid");
  grid.innerHTML = visible
    .map((p) => {
      const formLine = p.forme
        ? `<div class="poke-card-form">${escapeHtml(getFormLabel(p))}</div>`
        : `<div class="poke-card-form">&nbsp;</div>`;
      const badges = p.types.map((t) => renderTypeBadge(t, true)).join("");
      return `
        <button type="button" class="poke-card" data-select-id="${escapeHtml(p.id)}">
          <div class="poke-card-top">
            <span>#${String(p.num).padStart(4, "0")}</span>
            <span class="poke-card-bst">BST ${p.bst}</span>
          </div>
          <img class="poke-card-sprite" loading="lazy" data-poke-id="${escapeHtml(p.id)}" alt="" />
          <div class="poke-card-name">${escapeHtml(p.name)}</div>
          ${formLine}
          <div class="poke-card-types">${badges}</div>
        </button>
      `;
    })
    .join("");

  grid.querySelectorAll(".poke-card-sprite").forEach((img) => {
    const poke = state.byId.get(img.dataset.pokeId);
    if (poke) attachSpriteWithFallback(img, poke, false, false);
  });

  const loadMoreBtn = $("btn-load-more");
  if (visible.length < filtered.length) {
    loadMoreBtn.classList.remove("hidden");
    loadMoreBtn.textContent = `Cargar más (${filtered.length - visible.length} restantes)`;
  } else {
    loadMoreBtn.classList.add("hidden");
  }

  const clearBtn = $("btn-clear-catalog-filters");
  if (clearBtn) {
    const hasFilter =
      state.catalogCategory !== "all" ||
      Boolean(state.catalogType1) ||
      Boolean(state.catalogType2) ||
      state.catalogSort !== "num";
    clearBtn.classList.toggle("hidden", !hasFilter);
  }
}

/* =========================================================
 * COMPARADOR (2 O 3 POKÉMON)
 * ========================================================= */

function renderCompareFormPills(poke, side) {
  const forms = poke.forms || [poke.id];
  if (forms.length <= 1) return "";
  return `
    <div class="compare-forms-row">
      ${forms
        .map((fid) => {
          const fp = state.byId.get(fid);
          if (!fp) return "";
          const active = fp.id === poke.id ? "active" : "";
          return `<button type="button" class="form-pill ${active}" data-cmp-side="${side}" data-cmp-form="${escapeHtml(
            fp.id
          )}">${escapeHtml(getFormLabel(fp))}</button>`;
        })
        .join("")}
    </div>
  `;
}

function renderCompare() {
  const a = state.compareA;
  const b = state.compareB;
  const c = state.compareUseC ? state.compareC : null;
  const container = $("compare-result");

  if (!a || !b) {
    container.innerHTML = `<p class="card-desc">Elige al menos dos Pokémon para comparar sus stats y debilidades.</p>`;
    return;
  }

  const lvl = state.compareLevel;
  const slots = c ? [a, b, c] : [a, b];
  const sideLabels = c ? ["A", "B", "C"] : ["A", "B"];
  const colsCls = c ? "cols-3" : "";

  const headersHtml = slots
    .map((pk, idx) => {
      const side = sideLabels[idx];
      return `
        <div class="compare-poke-box">
          <div class="compare-poke-top">
            <img id="cmp-img-${side}" alt="" />
            <div>
              <div style="font-weight:800;font-size:1.02rem">${escapeHtml(pk.name)}</div>
              <div class="types-row" style="margin-top:4px">${pk.types.map((t) => renderTypeBadge(t, true)).join("")}</div>
              <div class="dd-sub" style="margin-top:4px">Total BST: <strong>${pk.bst}</strong> · ${escapeHtml(inferRoleSummary(pk.stats))}</div>
            </div>
          </div>
          ${renderCompareFormPills(pk, side)}
        </div>
      `;
    })
    .join("");

  let statsBlockHtml = "";
  if (!c) {
    const defA = computeTypeDefenses(state.typeChart, a.types);
    const defB = computeTypeDefenses(state.typeChart, b.types);
    const speA = getStatMinMax("spe", a.stats.spe, lvl).max;
    const speB = getStatMinMax("spe", b.stats.spe, lvl).max;
    const speedText =
      speA === speB
        ? `⚡ Empate de Velocidad (${a.stats.spe} base · ${speA} máx Nv.${lvl})`
        : speA > speB
        ? `⚡ ${a.name} más rápido (+${a.stats.spe - b.stats.spe} base · ${speA} vs ${speB})`
        : `⚡ ${b.name} más rápido (+${b.stats.spe - a.stats.spe} base · ${speB} vs ${speA})`;

    const bestStab = (atkTypes, defMap) => Math.max(0, ...atkTypes.map((t) => defMap[t] ?? 1));
    const statRows = STAT_META.map((s) => {
      const va = a.stats[s.key];
      const vb = b.stats[s.key];
      const maxA = getStatMinMax(s.key, va, lvl).max;
      const maxB = getStatMinMax(s.key, vb, lvl).max;
      const diff = va - vb;
      const diffStr = diff > 0 ? `+${diff}` : `${diff}`;
      const diffCls = diff > 0 ? "diff-pos" : diff < 0 ? "diff-neg" : "diff-zero";

      return `
        <div class="compare-stat-row">
          <div style="font-weight:700">${s.label}</div>
          <div class="compare-bar-left">
            <span class="cmp-sub-val">(${maxA})</span>
            <div class="stat-track" style="flex:1">
              <div class="stat-fill" style="width:${getStatBarPercent(va)}%;background:${getStatBarColor(va)}"></div>
            </div>
            <strong style="font-family:var(--font-mono);width:34px;text-align:right">${va}</strong>
          </div>
          <div style="text-align:center" class="${diffCls}">${diffStr}</div>
          <div class="compare-bar-right">
            <strong style="font-family:var(--font-mono);width:34px">${vb}</strong>
            <div class="stat-track" style="flex:1">
              <div class="stat-fill" style="width:${getStatBarPercent(vb)}%;background:${getStatBarColor(vb)}"></div>
            </div>
            <span class="cmp-sub-val">(${maxB})</span>
          </div>
        </div>
      `;
    }).join("");

    const bstDiff = a.bst - b.bst;
    statsBlockHtml = `
      <div class="compare-summary-bar">
        <span class="cmp-insight-pill">${escapeHtml(speedText)}</span>
        <span class="cmp-insight-pill">🎯 STAB ${escapeHtml(a.name)} → ${escapeHtml(b.name)}: hasta <strong>${formatMultiplier(bestStab(a.types, defB))}</strong></span>
        <span class="cmp-insight-pill">🎯 STAB ${escapeHtml(b.name)} → ${escapeHtml(a.name)}: hasta <strong>${formatMultiplier(bestStab(b.types, defA))}</strong></span>
      </div>
      <div>
        ${statRows}
        <div class="compare-stat-row" style="border-bottom:none;padding-top:12px">
          <div style="font-weight:800">Total BST</div>
          <div style="text-align:right;font-family:var(--font-mono);font-weight:800">${a.bst}</div>
          <div style="text-align:center" class="${bstDiff > 0 ? "diff-pos" : bstDiff < 0 ? "diff-neg" : "diff-zero"}">${bstDiff > 0 ? `+${bstDiff}` : bstDiff}</div>
          <div style="font-family:var(--font-mono);font-weight:800">${b.bst}</div>
        </div>
      </div>
    `;
  } else {
    // 3-Pokémon comparison table
    const rows = STAT_META.map((s) => {
      const vals = slots.map((pk) => pk.stats[s.key]);
      const best = Math.max(...vals);
      const cells = slots
        .map((pk) => {
          const v = pk.stats[s.key];
          const maxV = getStatMinMax(s.key, v, lvl).max;
          const cls = v === best ? "cmp-best" : "";
          return `<td class="${cls}"><span style="font-family:var(--font-mono)">${v}</span> <span class="cmp-sub-val">(${maxV})</span></td>`;
        })
        .join("");
      return `<tr><td>${s.label}</td>${cells}</tr>`;
    }).join("");

    const bestBst = Math.max(...slots.map((pk) => pk.bst));
    const bstCells = slots
      .map((pk) => `<td class="${pk.bst === bestBst ? "cmp-best" : ""}" style="font-family:var(--font-mono)">${pk.bst}</td>`)
      .join("");

    statsBlockHtml = `
      <table class="compare-table-3">
        <thead>
          <tr>
            <th>Stat (Nv. ${lvl})</th>
            ${slots.map((pk) => `<th>${escapeHtml(pk.name)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${rows}
          <tr><td>Total BST</td>${bstCells}</tr>
        </tbody>
      </table>
    `;
  }

  const defensesHtml = slots
    .map((pk) => {
      const map = computeTypeDefenses(state.typeChart, pk.types);
      return `
        <div class="compare-def-col">
          <span class="block-label">Debilidades · ${escapeHtml(pk.name)}</span>
          <div class="defense-groups">${renderDefenseBucketsHtml(map)}</div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="compare-headers ${colsCls}">${headersHtml}</div>
    ${statsBlockHtml}
    <div class="dd-sub" style="margin-top:6px">Entre paréntesis: stat Máx en Nv. ${lvl} (31 IV, 252 EV, nat. favorable).</div>
    <div class="compare-defenses-grid ${colsCls}">${defensesHtml}</div>
  `;

  slots.forEach((pk, idx) => {
    const img = $(`cmp-img-${sideLabels[idx]}`);
    if (img) attachSpriteWithFallback(img, pk, false, false);
  });
}

function setupCompareSearch(inputId, ddId, clearId, side) {
  const input = $(inputId);
  const dd = $(ddId);
  const clearBtn = $(clearId);

  const pick = (poke) => {
    if (side === "A") state.compareA = poke;
    else if (side === "B") state.compareB = poke;
    else state.compareC = poke;
    input.value = poke.name;
    renderCompare();
  };

  attachAutocomplete(input, dd, pick, () =>
    state.pokemon.filter((p) => p.formCategory === "base").slice(0, 12)
  );

  clearBtn.addEventListener("click", () => {
    input.value = "";
    input.focus();
  });
}

/* =========================================================
 * TAB 2: GESTOR DE EQUIPO, PC Y CEMENTERIO
 * ========================================================= */

function getMonEffectiveTypes(mon, sp) {
  return mon.customTypes && mon.customTypes.length > 0 ? mon.customTypes : sp.types;
}

function renderTeamTab() {
  const { team, pc, graveyard } = state.locke;
  $("team-active-count").textContent = team.length;
  $("pc-count").textContent = pc.length;
  $("gy-count").textContent = graveyard.length;

  // 6 active slots
  const teamGrid = $("team-slots-grid");
  const slotsHtml = [];
  for (let i = 0; i < 6; i++) {
    const mon = team[i];
    if (!mon) {
      slotsHtml.push(`<div class="team-slot-card team-slot-empty">Hueco ${i + 1} vacío</div>`);
      continue;
    }
    const sp = state.byId.get(mon.speciesId);
    if (!sp) continue;

    const effTypes = getMonEffectiveTypes(mon, sp);
    const hasOverride = Boolean(
      (mon.customTypes && mon.customTypes.length > 0) || mon.customAbility
    );
    const displayName = mon.nickname ? `${mon.nickname} (${sp.name})` : sp.name;
    const itemShort = getItemShortLabel(mon.item);
    const natObj = NATURES.find((n) => n.id === Number(mon.nature)) || NATURES[0];
    const abText = `${
      mon.customAbility
        ? `🎲 ${DEFENSIVE_ABILITIES[mon.customAbility]?.es || mon.customAbility}`
        : mon.ability || sp.abilities[0]?.nameEs || ""
    } · ${natObj.es}${itemShort ? ` · 🎒 ${itemShort}` : ""}`;

    const moveChips = (mon.moves || [])
      .map((mid) => {
        const mv = state.movesById.get(mid);
        if (!mv) return "";
        const c = TYPE_META[mv.type]?.color || "#64748b";
        return `<span class="move-chip"><span class="move-dot" style="background:${c}"></span>${escapeHtml(mv.nameEs)}</span>`;
      })
      .join("");

    const cap = Number(state.locke.tracker?.levelCap) || 100;
    const isOverCap = Number(mon.level) > cap;

    slotsHtml.push(`
      <div class="team-slot-card ${isOverCap ? "is-overcap" : ""}">
        <div class="team-slot-head">
          <img class="team-slot-sprite" data-team-sp="${escapeHtml(sp.id)}" data-shiny="${mon.isShiny ? "1" : "0"}" alt="" />
          <div style="min-width:0;flex:1">
            <div class="team-slot-title">${escapeHtml(displayName)}${mon.isShiny ? ` <span title="Variocolor">✨</span>` : ""}</div>
            <div class="team-slot-sub team-lvl-row">
              <span class="team-lvl-stepper">
                <button type="button" class="team-lvl-btn" data-mon-action="lvl_dec" data-list="team" data-uid="${escapeHtml(mon.uid)}" title="Bajar 1 nivel" aria-label="Bajar nivel">−</button>
                <strong>Nv. ${mon.level}</strong>
                <button type="button" class="team-lvl-btn" data-mon-action="lvl_inc" data-list="team" data-uid="${escapeHtml(mon.uid)}" title="Subir 1 nivel" aria-label="Subir nivel">+</button>
              </span>
              ${isOverCap ? `<span class="meta-pill team-cap-pill">⚠ &gt;Cap ${cap}</span>` : ""}
              ${mon.route ? `<span class="team-route-txt">· ${escapeHtml(mon.route)}</span>` : ""}
            </div>
            <div class="types-row" style="margin-top:4px">
              ${effTypes.map((t) => renderTypeBadge(t, true)).join("")}
              ${hasOverride ? `<span class="meta-pill override-pill">🎲</span>` : ""}
            </div>
          </div>
        </div>
        <div class="team-slot-sub">${escapeHtml(abText)}</div>
        <div class="team-moves-row">${moveChips || `<span class="team-slot-sub">Sin movimientos asignados</span>`}</div>
        <div class="team-slot-actions">
          <button type="button" class="mini-btn" data-mon-action="edit" data-list="team" data-uid="${escapeHtml(mon.uid)}">✏️ Editar</button>
          <button type="button" class="mini-btn" data-mon-action="to_pc" data-list="team" data-uid="${escapeHtml(mon.uid)}">→ PC</button>
          <button type="button" class="mini-btn" data-mon-action="to_gy" data-list="team" data-uid="${escapeHtml(mon.uid)}">🪦 Caído</button>
          <button type="button" class="mini-btn" data-mon-action="to_speed" data-list="team" data-uid="${escapeHtml(mon.uid)}">⚡ Vel</button>
          <button type="button" class="mini-btn" data-mon-action="to_dmg" data-list="team" data-uid="${escapeHtml(mon.uid)}">💥 Daño</button>
        </div>
      </div>
    `);
  }
  teamGrid.innerHTML = slotsHtml.join("");
  teamGrid.querySelectorAll(".team-slot-sprite").forEach((img) => {
    const sp = state.byId.get(img.dataset.teamSp);
    if (sp) attachSpriteWithFallback(img, sp, img.dataset.shiny === "1", false);
  });

  // Coverage Matrix
  renderTeamCoverage();

  // PC & Graveyard lists
  renderBoxList($("pc-list"), pc, "pc");
  renderBoxList($("graveyard-list"), graveyard, "graveyard");
}

function renderBoxList(container, list, listKey) {
  if (!container) return;
  let items = Array.isArray(list) ? [...list] : [];
  if (listKey === "pc") {
    const q = ($("pc-search")?.value || "").trim().toLowerCase();
    const typeF = $("pc-type-filter")?.value || "";
    const sortKey = $("pc-sort")?.value || "added";
    if (q || typeF) {
      items = items.filter((mon) => {
        const sp = state.byId.get(mon.speciesId);
        if (!sp) return false;
        const effTypes = getMonEffectiveTypes(mon, sp);
        if (typeF && !effTypes.includes(typeF)) return false;
        if (q) {
          const hay = `${mon.nickname || ""} ${sp.name || ""} ${sp.nameEs || ""} ${mon.route || ""} ${mon.ability || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }
    if (sortKey === "level") items.sort((a, b) => (Number(b.level) || 0) - (Number(a.level) || 0));
    else if (sortKey === "bst") items.sort((a, b) => (state.byId.get(b.speciesId)?.bst || 0) - (state.byId.get(a.speciesId)?.bst || 0));
    else if (sortKey === "name") items.sort((a, b) => (a.nickname || state.byId.get(a.speciesId)?.name || "").localeCompare(b.nickname || state.byId.get(b.speciesId)?.name || ""));
    const cntEl = $("pc-count");
    if (cntEl) cntEl.textContent = items.length === list.length ? String(list.length) : `${items.length}/${list.length}`;
  } else if (listKey === "graveyard") {
    const q = ($("gy-search")?.value || "").trim().toLowerCase();
    if (q) {
      items = items.filter((mon) => {
        const sp = state.byId.get(mon.speciesId);
        const hay = `${mon.nickname || ""} ${sp?.name || ""} ${sp?.nameEs || ""} ${mon.deathCause || ""} ${mon.deathRoute || ""} ${mon.route || ""}`.toLowerCase();
        return hay.includes(q);
      });
    }
    const cntEl = $("gy-count");
    if (cntEl) cntEl.textContent = items.length === list.length ? String(list.length) : `${items.length}/${list.length}`;
  }

  if (items.length === 0) {
    container.innerHTML = `<p class="card-desc">${list.length === 0 ? "No hay Pokémon aquí todavía." : "Sin coincidencias para el filtro actual."}</p>`;
    return;
  }

  container.innerHTML = items
    .map((mon) => {
      const sp = state.byId.get(mon.speciesId);
      if (!sp) return "";
      const effTypes = getMonEffectiveTypes(mon, sp);
      const displayName = mon.nickname ? `${mon.nickname} (${sp.name})` : sp.name;
      const itemLbl = mon.item && mon.item !== "none" ? getItemShortLabel(mon.item) : "";
      const pcSub = listKey === "pc" ? [mon.ability || "", itemLbl ? `🎒 ${itemLbl}` : "", mon.route || ""].filter(Boolean).join(" · ") : "";
      const deathDetails =
        listKey === "graveyard"
          ? [mon.deathCause || "Sin causa registrada", mon.deathRoute || mon.route, mon.deathDate]
              .filter(Boolean)
              .join(" · ")
          : "";
      return `
        <div class="box-item">
          <img data-box-sp="${escapeHtml(sp.id)}" data-box-shiny="${mon.isShiny ? "1" : "0"}" alt="" />
          <div class="box-item-info">
            <div style="font-weight:700;font-size:0.88rem">${escapeHtml(displayName)}${mon.isShiny ? ` <span title="Variocolor">✨</span>` : ""} <span class="dd-sub">Nv.${mon.level}</span></div>
            <div class="types-row" style="margin-top:3px">${effTypes.map((t) => renderTypeBadge(t, true)).join("")}</div>
            ${pcSub ? `<div class="dd-sub" style="margin-top:2px">${escapeHtml(pcSub)}</div>` : ""}
            ${deathDetails ? `<div class="gy-death-note">${escapeHtml(deathDetails)}</div>` : ""}
          </div>
          <div class="box-item-actions">
            <button type="button" class="mini-btn" data-mon-action="edit" data-list="${listKey}" data-uid="${escapeHtml(mon.uid)}">✏️</button>
            <button type="button" class="mini-btn" data-mon-action="to_team" data-list="${listKey}" data-uid="${escapeHtml(mon.uid)}">→ Equipo</button>
            ${
              listKey !== "pc"
                ? `<button type="button" class="mini-btn" data-mon-action="to_pc" data-list="${listKey}" data-uid="${escapeHtml(mon.uid)}">→ PC</button>`
                : `<button type="button" class="mini-btn" data-mon-action="to_gy" data-list="${listKey}" data-uid="${escapeHtml(mon.uid)}">🪦</button>`
            }
            <button type="button" class="mini-btn" data-mon-action="delete" data-list="${listKey}" data-uid="${escapeHtml(mon.uid)}">🗑️</button>
          </div>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("img[data-box-sp]").forEach((img) => {
    const sp = state.byId.get(img.dataset.boxSp);
    if (sp) attachSpriteWithFallback(img, sp, img.dataset.boxShiny === "1", false);
  });
}

function renderTeamCoverage() {
  const panel = $("team-coverage-panel");
  const team = state.locke.team;
  if (team.length === 0) {
    panel.innerHTML = `<p class="card-desc">Añade Pokémon a tu Equipo Activo para calcular la matriz defensiva y la cobertura ofensiva.</p>`;
    return;
  }

  const cov = computeTeamCoverage(state.typeChart, team, state.byId, state.movesById);
  const criticals = cov.defensive.filter((c) => c.critical);

  const cellsHtml = cov.defensive
    .map((c) => {
      const m = TYPE_META[c.type];
      return `
        <div class="cov-cell ${c.critical ? "is-critical" : ""}">
          <div class="type-cell-head" style="background:${m.color};color:${m.text}">${m.es}</div>
          <div class="cov-nums" title="Débiles / Resistentes / Inmunes">
            <span class="cov-w">-${c.weak}</span>
            <span class="cov-r">+${c.resist}</span>
            <span class="cov-i">0:${c.immune}</span>
          </div>
        </div>
      `;
    })
    .join("");

  const critBanner =
    criticals.length > 0
      ? `<div class="item-info-banner is-warning">⚠️ <strong>Debilidades críticas sin respuesta en el equipo:</strong> ${criticals
          .map((c) => TYPE_META[c.type].es)
          .join(", ")}</div>`
      : `<div class="item-info-banner">✅ Sin vulnerabilidades críticas de 3+ débiles sin resistencia.</div>`;

  const offCoveredChips =
    cov.offensiveCovered.length > 0
      ? cov.offensiveCovered.map((t) => renderTypeBadge(t, true)).join("")
      : `<span class="card-desc">Edita los movimientos de tu equipo para ver qué tipos cubres.</span>`;

  const offMissingChips =
    cov.offensiveMissing.length > 0 && cov.moveTypes.length > 0
      ? cov.offensiveMissing.map((t) => renderTypeBadge(t, true)).join("")
      : "";

  panel.innerHTML = `
    ${critBanner}
    <div class="coverage-grid">${cellsHtml}</div>
    <div class="coverage-summary-box">
      <div>
        <span class="block-label">Leyenda defensiva:</span>
        <span class="dd-sub"> <strong class="cov-w">-N</strong> débiles · <strong class="cov-r">+N</strong> resistentes · <strong class="cov-i">0:N</strong> inmunes</span>
      </div>
      <div>
        <span class="block-label">Cobertura ofensiva supereficaz (${cov.offensiveCovered.length}/18 tipos):</span>
        <div class="def-chips" style="margin-top:5px">${offCoveredChips}</div>
      </div>
      ${
        offMissingChips
          ? `<div><span class="block-label">Faltan por cubrir con ×2:</span><div class="def-chips" style="margin-top:5px">${offMissingChips}</div></div>`
          : ""
      }
    </div>
  `;
}

function addSpeciesToLocation(species, dest, level = 15, nickname = "", route = "") {
  if (!species) return null;
  let targetDest = dest;
  if (targetDest === "team" && state.locke.team.length >= 6) {
    targetDest = "pc";
  }
  const mon = applySavedRandomizerOverride(
    createEmptyMon(species, level, { nickname, route }),
    state.locke.randomizerOverrides
  );
  state.locke[targetDest].push(mon);
  persistAndRefreshMeta();
  return mon;
}

const TB_STAT_ROWS = [
  { key: "hp", label: "PS" },
  { key: "atk", label: "Ataque" },
  { key: "def", label: "Defensa" },
  { key: "spa", label: "At. Esp." },
  { key: "spd", label: "Def. Esp." },
  { key: "spe", label: "Velocidad" },
];

function calcTbExactStat(statKey, base, iv, ev, level, natureObj) {
  const lvl = Math.max(1, Math.min(100, Number(level) || 50));
  const cleanIv = Math.max(0, Math.min(31, Number(iv) || 0));
  const cleanEv = Math.max(0, Math.min(252, Number(ev) || 0));
  if (statKey === "hp") {
    if (base === 1) return 1; // Shedinja
    return Math.floor(((2 * base + cleanIv + Math.floor(cleanEv / 4)) * lvl) / 100) + lvl + 10;
  }
  const raw = Math.floor(((2 * base + cleanIv + Math.floor(cleanEv / 4)) * lvl) / 100) + 5;
  let mult = 1;
  if (natureObj?.up === statKey) mult = 1.1;
  else if (natureObj?.down === statKey) mult = 0.9;
  return Math.floor(raw * mult);
}

function renderEditTbStatsTable(forceRebuild = false) {
  const ref = state.editingMonRef;
  if (!ref) return;
  const mon = state.locke[ref.listKey]?.find((m) => m.uid === ref.uid);
  const sp = mon ? state.byId.get(mon.speciesId) : null;
  if (!sp) return;

  const isSp = state.tbStatScale === "sp32";
  $("btn-modal-scale-sp")?.classList.toggle("active", isSp);
  $("btn-modal-scale-ev")?.classList.toggle("active", !isSp);

  const level = Math.max(1, Math.min(100, Number($("edit-mon-level").value) || 50));
  const natId = Number($("edit-mon-nature").value) || 0;
  const natObj = NATURES.find((n) => n.id === natId) || NATURES[0];

  const totalPts = Object.values(ref.tempEvs).reduce(
    (a, b) => a + (isSp ? evToSp(b) : Number(b) || 0),
    0
  );
  const maxTotal = isSp ? 66 : 510;
  const evBadge = $("edit-ev-counter");
  if (evBadge) {
    evBadge.textContent = isSp ? `SP: ${totalPts} / 66` : `EVs: ${totalPts} / 510`;
    evBadge.style.color = totalPts > maxTotal ? "#f87171" : "";
  }

  const container = $("edit-tb-stats-table");
  const curScaleMode = container.dataset.scaleMode || "";
  const hasRows =
    !forceRebuild &&
    curScaleMode === state.tbStatScale &&
    container.querySelectorAll(".tb-stat-row[data-tb-stat]").length === 6;

  if (!hasRows) {
    container.dataset.scaleMode = state.tbStatScale;
    const colLabel = isSp ? "SP" : "EV";
    const maxPer = isSp ? 32 : 252;
    const stepVal = isSp ? 1 : 4;
    const headRow = `
      <div class="tb-stat-row is-head">
        <span>Stat</span>
        <span style="text-align:right">Base</span>
        <span class="tb-col-bar">Barra</span>
        <span>Slider ${colLabel}</span>
        <span style="text-align:center">${colLabel}</span>
        <span style="text-align:center">IV</span>
        <span style="text-align:right">Final</span>
      </div>
    `;
    const rowsHtml = TB_STAT_ROWS.map(({ key, label }) => `
      <div class="tb-stat-row" data-tb-stat="${key}">
        <span class="tb-stat-lbl">${label}</span>
        <span class="tb-stat-base"></span>
        <div class="tb-bar-track"><div class="tb-bar-fill"></div></div>
        <input type="range" class="tb-ev-slider" min="0" max="${maxPer}" step="${stepVal}" data-tb-ev-range="${key}" />
        <input type="number" class="tb-num-input" min="0" max="${maxPer}" data-tb-ev-num="${key}" />
        <input type="number" class="tb-num-input" min="0" max="31" data-tb-iv-num="${key}" />
        <span class="tb-stat-final"></span>
      </div>
    `).join("");
    container.innerHTML = headRow + rowsHtml;
  }

  const activeEl = document.activeElement;
  TB_STAT_ROWS.forEach(({ key, label }) => {
    const row = container.querySelector(`.tb-stat-row[data-tb-stat="${key}"]`);
    if (!row) return;
    const base = sp.stats[key] ?? 50;
    const ev = ref.tempEvs[key] ?? 0;
    const displayVal = isSp ? evToSp(ev) : ev;
    const iv = ref.tempIvs[key] ?? 31;
    const finalVal = calcTbExactStat(key, base, iv, ev, level, natObj);
    const maxRef = level <= 55 ? 250 : 500;
    const pct = Math.min(100, Math.round((finalVal / maxRef) * 100));
    const barColor =
      pct >= 62 ? "#22c55e" : pct >= 42 ? "#84cc16" : pct >= 26 ? "#f59e0b" : "#ef4444";
    const isPlus = natObj.up === key;
    const isMinus = natObj.down === key;

    const lblEl = row.querySelector(".tb-stat-lbl");
    lblEl.className = `tb-stat-lbl ${isPlus ? "is-plus" : isMinus ? "is-minus" : ""}`;
    lblEl.textContent = `${label}${isPlus ? " +" : isMinus ? " -" : ""}`;

    row.querySelector(".tb-stat-base").textContent = String(base);
    const fillEl = row.querySelector(".tb-bar-fill");
    fillEl.style.width = `${pct}%`;
    fillEl.style.background = barColor;

    const rangeEl = row.querySelector(`[data-tb-ev-range="${key}"]`);
    const evNumEl = row.querySelector(`[data-tb-ev-num="${key}"]`);
    const ivNumEl = row.querySelector(`[data-tb-iv-num="${key}"]`);
    if (activeEl !== rangeEl) rangeEl.value = String(displayVal);
    if (activeEl !== evNumEl) evNumEl.value = String(displayVal);
    if (activeEl !== ivNumEl) ivNumEl.value = String(iv);

    row.querySelector(".tb-stat-final").textContent = String(finalVal);
  });
}

function openMonEditModal(listKey, uid) {
  const mon = state.locke[listKey]?.find((m) => m.uid === uid);
  if (!mon) return;
  const sp = state.byId.get(mon.speciesId);
  if (!sp) return;

  const defEvs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  const defIvs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

  state.editingMonRef = {
    listKey,
    uid,
    tempMoves: [...(mon.moves || [])],
    tempEvs: { ...defEvs, ...(mon.evs || {}) },
    tempIvs: { ...defIvs, ...(mon.ivs || {}) },
    tempItem: mon.item || "none",
  };
  $("mon-edit-title").textContent = `✏️ Editar (Teambuilder): ${mon.nickname || sp.name}`;
  $("edit-mon-nick").value = mon.nickname || "";
  $("edit-mon-level").value = mon.level || 5;
  $("edit-mon-nature").value = String(mon.nature ?? 0);
  $("edit-mon-route").value = mon.route || mon.metLocation || "";
  if ($("edit-mon-death-cause")) {
    $("edit-mon-death-cause").value = mon.deathCause || "";
  }
  $("edit-mon-item-search").value = getItemDisplayLabel(mon.item);
  $("edit-mon-battle-ability").value = mon.ability || mon.customAbility || sp.abilities[0]?.name || "";
  $("edit-mon-tera").value = mon.teraType || "";

  const curTypes = mon.customTypes && mon.customTypes.length > 0 ? mon.customTypes : sp.types;
  $("edit-mon-type1").value = curTypes[0] || sp.types[0];
  $("edit-mon-type2").value = curTypes[1] || "";
  $("edit-mon-ability").value = mon.customAbility || "";
  $("edit-move-search").value = "";
  $("edit-mon-item-dd").classList.add("hidden");
  $("edit-mon-ab-dd").classList.add("hidden");

  renderEditTbStatsTable(true);
  renderEditMovesChips();
  openModal("mon-edit-modal");
}

function renderEditMovesChips() {
  const container = $("edit-mon-moves-list");
  const ids = state.editingMonRef?.tempMoves || [];
  if (ids.length === 0) {
    container.innerHTML = `<span class="card-desc">Sin movimientos seleccionados.</span>`;
    return;
  }
  container.innerHTML = ids
    .map((mid, idx) => {
      const mv = state.movesById.get(mid);
      if (!mv) return "";
      const c = TYPE_META[mv.type]?.color || "#64748b";
      const accTxt = formatMoveAcc(mv);
      return `
        <span class="move-chip">
          <span class="move-dot" style="background:${c}"></span>
          ${escapeHtml(mv.nameEs)} (Pot ${mv.power || "—"} · Prec ${escapeHtml(accTxt)})
          <button type="button" class="link-btn" data-rm-move="${idx}">✕</button>
        </span>
      `;
    })
    .join("");
}

/* =========================================================
 * TAB 0: DASHBOARD / MI RUN & TAB 3B: GUÍA DE EDICIÓN
 * ========================================================= */

function renderDashboardTab() {
  const root = $("dashboard-root");
  if (!root) return;
  const eco = state.locke.economy;
  let ecoSummary = null;
  if (eco) {
    const day = ensureDailyReset(eco);
    const mRows = evaluateAutoMissions(state.locke, state.byId);
    const claimableMissions = mRows.filter((r) => r.claimable).length;
    const unusedInv = Array.isArray(eco.inventory) ? eco.inventory.filter((x) => !x.used).length : 0;
    ecoSummary = {
      coins: Number(eco.coins) || 0,
      claimableMissions,
      unusedInv,
      hasFreeSpin: eco.daily?.lastFreeSpinDay !== day,
      bonusSpins: Number(eco.bonusSpins) || 0,
    };
  }
  let teamCoverage = null;
  if (state.locke.team.length > 0 && state.typeChart) {
    const cov = computeTeamCoverage(state.typeChart, state.locke.team, state.byId, state.movesById);
    teamCoverage = {
      criticalTypes: cov.defensive.filter((c) => c.critical),
    };
  }
  renderDashboardView(root, {
    locke: state.locke,
    byId: state.byId,
    templates: GAME_TEMPLATES,
    escapeHtml,
    renderTypeBadge,
    attachSprite: attachSpriteWithFallback,
    getItemLabel: getItemDisplayLabel,
    ecoSummary,
    teamCoverage,
    onNavigate: (tab) => {
      if (tab === "guide") state.guideGameId = state.locke.tracker.gameId;
      switchTab(tab);
    },
    onNavigateEco: (nav) => {
      navigateEconomyAction(nav);
    },
    onAdjustLives: (delta) => {
      const tr = state.locke.tracker;
      tr.lives = Math.max(0, (Number(tr.lives) || 0) + Number(delta || 0));
      const curTotal = Math.max(1, Number(tr.totalLives) || 10);
      if (tr.lives > curTotal) tr.totalLives = tr.lives;
      persistAndRefreshMeta();
      renderDashboardTab();
    },
    onToggleBadge: (idx) => {
      if (!Number.isInteger(idx) || idx < 0 || idx >= 8) return;
      state.locke.tracker.badges[idx] = !state.locke.tracker.badges[idx];
      const tpl = getGameTemplateById(state.locke.tracker.gameId);
      if (state.locke.tracker.badges[idx] && tpl.badges[idx]) {
        const b = tpl.badges[idx];
        recordLockeEvent("badge", `Medalla ${b.name} (${b.leader}) conseguida`, tpl.name);
        grantBadgeEconomyReward(`${tpl.id}_${idx}`, b.name);
      }
      const nextUnbeaten = state.locke.tracker.badges.findIndex((b) => !b);
      if (nextUnbeaten !== -1 && tpl.badges[nextUnbeaten]) {
        state.locke.tracker.levelCap = tpl.badges[nextUnbeaten].cap;
      }
      persistAndRefreshMeta();
      renderDashboardTab();
    },
    onToggleClause: (key) => {
      if (!state.locke.tracker.clauses) {
        state.locke.tracker.clauses = { dupes: true, shiny: true, setMode: true, strictCap: false };
      }
      state.locke.tracker.clauses[key] = !state.locke.tracker.clauses[key];
      persistAndRefreshMeta();
      renderDashboardTab();
    },
    onSeedNotesChange: (val) => {
      state.locke.tracker.seedNotes = val;
      if ($("tracker-seed-notes")) $("tracker-seed-notes").value = val;
      saveLockeState(state.locke);
    },
    onEditMon: (uid) => {
      openMonEditModal("team", uid);
    },
    onOpenSpecies: (spId) => {
      if (state.byId.has(spId)) {
        selectPokemon(spId, true);
        switchTab("pokedex");
      }
    },
  });
}

async function renderGuideTab(focusId = null) {
  const root = $("guide-root");
  if (!root) return;
  let caret = null;
  if (focusId) {
    const prev = document.getElementById(focusId);
    if (prev && typeof prev.selectionStart === "number") caret = [prev.selectionStart, prev.selectionEnd];
  }
  const viewedId = state.guideGameId || state.locke.tracker.gameId;
  state.guideGameId = viewedId;
  const guide = await loadEditionGuide(viewedId, GAME_TEMPLATES);
  if (state.guideGameId !== viewedId) return;

  renderEditionGuideView(root, guide, {
    templates: GAME_TEMPLATES,
    activeGameId: state.locke.tracker.gameId,
    viewedGameId: viewedId,
    badges: state.locke.tracker.badges,
    team: state.locke.team,
    byId: state.byId,
    movesById: state.movesById,
    typeChart: state.typeChart,
    guideFilter: state.guideFilter || "all",
    guideQuery: state.guideQuery || "",
    escapeHtml,
    renderTypeBadge,
    onSelectEdition: (gid) => {
      state.guideGameId = gid;
      renderGuideTab();
    },
    onGuideFilter: (f) => {
      state.guideFilter = f || "all";
      renderGuideTab();
    },
    onGuideQuery: (q) => {
      state.guideQuery = q;
      renderGuideTab("guide-search");
    },
    onApplyEdition: async (gid) => {
      const tpl = getGameTemplateById(gid);
      const ok = await openUiConfirm({
        title: "Aplicar edición a Mi Run",
        message: `¿Cambiar tu Tracker a "${tpl.name}"? Se cargarán sus rutas y medallas por defecto.`,
        confirmText: "Aplicar edición",
        cancelText: "Cancelar",
      });
      if (!ok) return;
      state.locke.tracker.gameId = tpl.id;
      state.locke.tracker.routes = buildRoutesFromTemplate(tpl.id);
      state.locke.tracker.badges = new Array(8).fill(false);
      state.locke.tracker.levelCap = tpl.badges[0]?.cap || 15;
      persistAndRefreshMeta();
      renderTrackerTab();
      renderGuideTab();
      showUiToast(`Edición cambiada a ${tpl.name}`, "success");
    },
    onToggleBadge: (idx) => {
      if (state.locke.tracker.gameId !== viewedId) {
        showUiToast("Aplica esta edición a Mi Run para marcar sus medallas.", "warn");
        return;
      }
      if (!Number.isInteger(idx) || idx < 0 || idx >= 8) return;
      state.locke.tracker.badges[idx] = !state.locke.tracker.badges[idx];
      const tpl = getGameTemplateById(state.locke.tracker.gameId);
      if (state.locke.tracker.badges[idx] && tpl.badges[idx]) {
        const b = tpl.badges[idx];
        recordLockeEvent("badge", `Medalla ${b.name} (${b.leader}) conseguida`, tpl.name);
        grantBadgeEconomyReward(`${tpl.id}_${idx}`, b.name);
      }
      const nextUnbeaten = state.locke.tracker.badges.findIndex((b) => !b);
      if (nextUnbeaten !== -1 && tpl.badges[nextUnbeaten]) {
        state.locke.tracker.levelCap = tpl.badges[nextUnbeaten].cap;
      }
      persistAndRefreshMeta();
      renderTrackerTab();
      renderGuideTab();
    },
  });

  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus();
      if (caret && typeof el.setSelectionRange === "function") {
        try { el.setSelectionRange(caret[0], caret[1]); } catch {}
      }
    }
  }
}

/* =========================================================
 * TAB 3: TRACKER LOCKE
 * ========================================================= */

function renderTrackerTab() {
  const tr = state.locke.tracker;
  const tpl = getGameTemplateById(tr.gameId);
  const totalLives = Math.max(1, Number(tr.totalLives) || Math.max(10, Number(tr.lives) || 10));
  const livesPct = Math.min(100, Math.round((Math.max(0, Number(tr.lives) || 0) / totalLives) * 100));
  const clauses = tr.clauses || {};

  $("tracker-game-select").value = tpl.id;
  $("tracker-lives-val").textContent = tr.lives;
  if ($("tracker-lives-total")) $("tracker-lives-total").value = totalLives;
  const livesBar = $("tracker-lives-bar");
  if (livesBar) {
    livesBar.style.width = `${livesPct}%`;
    livesBar.classList.remove("is-ok", "is-warn", "is-danger");
    livesBar.classList.add(livesPct <= 25 ? "is-danger" : livesPct <= 55 ? "is-warn" : "is-ok");
  }
  if ($("clause-dupes")) $("clause-dupes").checked = Boolean(clauses.dupes);
  if ($("clause-shiny")) $("clause-shiny").checked = Boolean(clauses.shiny);
  if ($("clause-setmode")) $("clause-setmode").checked = Boolean(clauses.setMode);
  if ($("clause-strictcap")) $("clause-strictcap").checked = Boolean(clauses.strictCap);
  $("tracker-levelcap").value = tr.levelCap;
  $("tracker-seed-notes").value = tr.seedNotes || "";

  $("tracker-badges-grid").innerHTML = tpl.badges
    .map((b, idx) => {
      const earned = tr.badges[idx] ? "earned" : "";
      return `
        <button type="button" class="badge-btn ${earned}" data-badge-idx="${idx}">
          <strong>${tr.badges[idx] ? "🏅" : "○"} ${escapeHtml(b.name)}</strong>
          <small>${escapeHtml(b.leader)} · Cap ${b.cap}</small>
        </button>
      `;
    })
    .join("");

  renderRoutesTable();
}

function renderRoutesTable() {
  const allRoutes = state.locke.tracker.routes || [];
  const filter = ($("route-filter").value || "").toLowerCase().trim();
  const statusFilter = $("route-status-filter")?.value || "all";

  const counts = { all: allRoutes.length, pending: 0, captured: 0, gift: 0, failed: 0, dead: 0, dupe: 0 };
  for (const r of allRoutes) {
    if (counts[r.status] !== undefined) counts[r.status] += 1;
  }
  const resolved = allRoutes.length - counts.pending;
  const pct = allRoutes.length ? Math.round((resolved / allRoutes.length) * 100) : 0;

  const summaryEl = $("tracker-routes-summary");
  if (summaryEl) {
    const quickDefs = [
      ["all", `Todas (${counts.all})`],
      ["pending", `Pendientes (${counts.pending})`],
      ["captured", `Capt. (${counts.captured})`],
      ["gift", `Regalo (${counts.gift})`],
      ["failed", `Fall. (${counts.failed})`],
      ["dead", `Baja (${counts.dead})`],
      ["dupe", `Dupe (${counts.dupe})`],
    ];
    summaryEl.innerHTML = `
      <div class="routes-prog-block">
        <div class="routes-prog-meta"><span>Progreso de rutas</span><strong>${resolved}/${allRoutes.length} (${pct}%)</strong></div>
        <div class="dash-bar-track"><div class="dash-bar-fill is-accent" style="width:${pct}%"></div></div>
      </div>
      <div class="routes-quick-pills">
        ${quickDefs.map(([st, lbl]) => `<button type="button" class="mini-btn ${statusFilter === st ? "active" : ""}" data-route-quick-status="${st}">${lbl}</button>`).join("")}
        ${filter || statusFilter !== "all" ? `<button type="button" class="mini-btn" id="btn-route-clear-filter">✕ Limpiar</button>` : ""}
      </div>
    `;
  }

  const routes = allRoutes.filter((r) => {
    const matchName = !filter || r.name.toLowerCase().includes(filter);
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    return matchName && matchStatus;
  });

  $("tracker-routes-tbody").innerHTML = routes.length
    ? routes
        .map((r) => {
          const sp = r.speciesId ? state.byId.get(r.speciesId) : null;
          const statusCls =
            r.status === "captured"
              ? "route-status-captured"
              : r.status === "gift"
              ? "route-status-gift"
              : r.status === "dead"
              ? "route-status-dead"
              : r.status === "failed"
              ? "route-status-failed"
              : "";

          return `
            <tr data-route-id="${escapeHtml(r.id)}" data-route-status="${escapeHtml(r.status)}">
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td>
                <div class="route-poke-cell">
                  ${sp ? `<img class="route-row-sprite" data-route-sp="${escapeHtml(sp.id)}" alt="" />` : ""}
                  <div class="qa-search-wrap" style="flex:1">
                    <input type="text" class="text-input route-poke-input" value="${escapeHtml(sp ? sp.name : r.speciesId || "")}" placeholder="Pokémon…" autocomplete="off" />
                    <div class="search-dropdown hidden route-poke-dd"></div>
                  </div>
                </div>
              </td>
              <td>
                <input type="text" class="text-input route-nick-input" value="${escapeHtml(r.nickname || "")}" placeholder="Mote…" />
              </td>
              <td>
                <select class="select-input route-status-select ${statusCls}">
                  <option value="pending" ${r.status === "pending" ? "selected" : ""}>Sin explorar</option>
                  <option value="captured" ${r.status === "captured" ? "selected" : ""}>Capturado</option>
                  <option value="gift" ${r.status === "gift" ? "selected" : ""}>Intercambio / Regalo</option>
                  <option value="failed" ${r.status === "failed" ? "selected" : ""}>Debilitado / Escapó</option>
                  <option value="dead" ${r.status === "dead" ? "selected" : ""}>Muerto</option>
                  <option value="dupe" ${r.status === "dupe" ? "selected" : ""}>Cláusula Duplicados</option>
                </select>
              </td>
              <td>
                <div style="display:flex;gap:4px">
                  <button type="button" class="mini-btn" data-route-send="team" title="Enviar al Equipo">+ Eq</button>
                  <button type="button" class="mini-btn" data-route-send="pc" title="Enviar al PC">+ PC</button>
                  <button type="button" class="mini-btn" data-route-send="del" title="Borrar ruta">✕</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="5" class="dd-sub" style="padding:14px">No hay rutas que coincidan con el filtro actual.</td></tr>`;

  $("tracker-routes-tbody")
    .querySelectorAll("img[data-route-sp]")
    .forEach((img) => {
      const sp = state.byId.get(img.dataset.routeSp);
      if (sp) attachSpriteWithFallback(img, sp, false, false);
    });
}

/* =========================================================
 * TAB 4: UTILIDADES DE COMBATE (VELOCIDAD & DAÑO)
 * ========================================================= */

function populateCombatTeamDropdowns() {
  const opts = state.locke.team
    .map((m) => {
      const sp = state.byId.get(m.speciesId);
      const label = m.nickname ? `${m.nickname} (${sp?.name})` : sp?.name || m.speciesId;
      return `<option value="${escapeHtml(m.uid)}">${escapeHtml(label)} · Nv.${m.level}</option>`;
    })
    .join("");

  $("spd-from-team").innerHTML = `<option value="">Cargar del Equipo Activo…</option>${opts}`;
  $("dmg-atk-team").innerHTML = `<option value="">Cargar del Equipo…</option>${opts}`;
  $("dmg-def-team").innerHTML = `<option value="">Cargar del Equipo…</option>${opts}`;
}

function renderCombatTab() {
  populateCombatTeamDropdowns();
  updateSpeedChecker();
  updateDamageCalculator();
}

function updateSpeedChecker() {
  const rival = state.combat.spdRival || state.byId.get("garchomp") || state.pokemon[0];
  if (!rival) return;
  state.combat.spdRival = rival;

  const res = calcSpeedCheck({
    mySpeed: Number($("spd-my-val").value) || 50,
    myStage: Number($("spd-my-stage").value) || 0,
    myItem: $("spd-my-item").value,
    myParalyzed: $("spd-my-para").checked,
    rivalBaseSpe: rival.stats.spe,
    rivalLevel: Number($("spd-rival-level").value) || 50,
    rivalStage: Number($("spd-rival-stage").value) || 0,
    rivalItem: $("spd-rival-item").value,
  });

  const vCls =
    res.verdict === "faster" || res.verdict === "likely_faster"
      ? "verdict-fast"
      : res.verdict === "tie_risk"
      ? "verdict-warn"
      : "verdict-slow";

  $("spd-result-box").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="verdict-pill ${vCls}">${escapeHtml(res.verdictText)}</span>
      <span class="dd-sub">Tu Vel. efectiva: <strong style="font-family:var(--font-mono)">${res.effMy}</strong></span>
    </div>
    <div class="speed-tiers-grid">
      <div class="speed-tier-cell"><small>Rival 0 IV (-)</small><strong>${res.rivalRange.min}</strong></div>
      <div class="speed-tier-cell"><small>Rival 15 IV</small><strong>${res.rivalRange.neutral}</strong></div>
      <div class="speed-tier-cell"><small>Rival 31 IV (+)</small><strong>${res.rivalRange.maxWild}</strong></div>
      <div class="speed-tier-cell"><small>31 IV + 252 EV</small><strong>${res.rivalRange.maxTrained}</strong></div>
    </div>
  `;
}

function updateDamageCalculator() {
  const atkPoke = state.combat.dmgAtk || state.byId.get("charizard") || state.pokemon[0];
  const defPoke = state.combat.dmgDef || state.byId.get("venusaur") || state.pokemon[0];
  if (!atkPoke || !defPoke) return;

  const move = {
    type: $("dmg-move-type").value || "Fire",
    cat: $("dmg-move-cat").value || "Special",
    power: Number($("dmg-move-power").value) || 0,
  };

  const t1 = $("dmg-def-type1").value || defPoke.types[0];
  const t2 = $("dmg-def-type2").value;
  const customDefTypes = t2 && t2 !== t1 ? [t1, t2] : [t1];

  const res = calcLockeDamage({
    atkPoke,
    defPoke,
    atkLevel: Number($("dmg-atk-level").value) || 50,
    defLevel: Number($("dmg-def-level").value) || 50,
    move,
    atkStatOverride: Number($("dmg-atk-stat").value) || null,
    defStatOverride: Number($("dmg-def-stat").value) || null,
    defHpOverride: Number($("dmg-def-hp").value) || null,
    atkStage: Number($("dmg-atk-stage").value) || 0,
    defStage: Number($("dmg-def-stage").value) || 0,
    atkItem: $("dmg-atk-item").value,
    isCrit: $("dmg-crit").checked,
    stabOverride: $("dmg-stab").checked,
    customDefTypes,
    customDefAbility: $("dmg-def-ability").value,
    rivalIv: Number($("dmg-def-iv").value) || 15,
    typeChart: state.typeChart,
  });

  const remPct = Math.max(0, 100 - res.maxPct);
  const barColor = remPct > 50 ? "#22c55e" : remPct > 20 ? "#f59e0b" : "#ef4444";
  const vCls =
    res.maxPct >= 100 ? "verdict-fast" : res.maxPct >= 50 ? "verdict-warn" : "verdict-slow";

  $("dmg-result-box").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="verdict-pill ${vCls}">${escapeHtml(res.koLabel)}</span>
      <span class="def-mult-pill ${getMultiplierClass(res.eff)}" style="min-width:auto;padding:3px 9px">Efec. ${formatMultiplier(res.eff)}</span>
    </div>
    <div style="font-family:var(--font-mono);font-size:1.15rem;font-weight:800">
      ${res.minDmg} – ${res.maxDmg} PS <span class="dd-sub">(${res.minPct}% – ${res.maxPct}% de ${res.defHp} PS)</span>
    </div>
    <div>
      <div class="dd-sub" style="margin-bottom:4px">PS mínimos restantes del defensor tras 1 golpe: ${Math.max(0, res.defHp - res.maxDmg)}/${res.defHp}</div>
      <div class="stat-track" style="height:13px">
        <div class="stat-fill" style="width:${remPct}%;background:${barColor}"></div>
      </div>
    </div>
  `;
}

function setDmgAttacker(poke, mon = null) {
  state.combat.dmgAtk = poke;
  $("dmg-atk-search").value = poke.name;
  if (mon) {
    $("dmg-atk-level").value = mon.level;
    const mv = (mon.moves || []).map((id) => state.movesById.get(id)).find((m) => m && m.power > 0);
    if (mv) {
      $("dmg-move-search").value = mv.nameEs;
      $("dmg-move-power").value = mv.power;
      $("dmg-move-type").value = mv.type;
      $("dmg-move-cat").value = mv.cat;
    }
    if (mon.realStats) {
      const k = $("dmg-move-cat").value === "Physical" ? "atk" : "spa";
      $("dmg-atk-stat").value = mon.realStats[k] || "";
    }
  }
  $("dmg-stab").checked = poke.types.includes($("dmg-move-type").value);
  updateDamageCalculator();
}

function setDmgDefender(poke, mon = null) {
  state.combat.dmgDef = poke;
  $("dmg-def-search").value = poke.name;
  const effTypes = mon ? getMonEffectiveTypes(mon, poke) : poke.types;
  $("dmg-def-type1").value = effTypes[0] || poke.types[0];
  $("dmg-def-type2").value = effTypes[1] || "";
  $("dmg-def-ability").value = mon?.customAbility || "";
  if (mon) {
    $("dmg-def-level").value = mon.level;
    $("dmg-def-hp").value = mon.hpMax || "";
    if (mon.realStats) {
      const k = $("dmg-move-cat").value === "Physical" ? "def" : "spd";
      $("dmg-def-stat").value = mon.realStats[k] || "";
    }
  }
  updateDamageCalculator();
}

/* =========================================================
 * TAB 5: MÓDULO SOCIAL + RULETA CANVAS + BACKUP JSON
 * ========================================================= */

const WHEEL_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#06b6d4", "#ec4899", "#84cc16"];

function drawWheel() {
  const canvas = $("wheel-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const opts = state.locke.social.wheelOptions;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const r = cx - 8;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (opts.length === 0) {
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const slice = (Math.PI * 2) / opts.length;
  for (let i = 0; i < opts.length; i++) {
    const start = state.wheelAngle + i * slice;
    const end = start + slice;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, end);
    ctx.closePath();
    ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
    ctx.fill();
    ctx.strokeStyle = "#0b0f19";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + slice / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Inter, sans-serif";
    const label = opts[i].length > 18 ? opts[i].slice(0, 17) + "…" : opts[i];
    ctx.fillText(label, r - 12, 4);
    ctx.restore();
  }
}

function spinWheel() {
  const opts = state.locke.social.wheelOptions;
  if (state.wheelSpinning || opts.length === 0) return;

  state.wheelSpinning = true;
  const startAngle = state.wheelAngle;
  const extraRot = (5 + Math.random() * 4) * Math.PI * 2;
  const targetAngle = startAngle + extraRot;
  const duration = 2600;
  const startTs = performance.now();

  const step = (now) => {
    const t = Math.min(1, (now - startTs) / duration);
    const ease = 1 - Math.pow(1 - t, 3);
    state.wheelAngle = startAngle + extraRot * ease;
    drawWheel();

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      state.wheelAngle = targetAngle % (Math.PI * 2);
      state.wheelSpinning = false;
      // Top pointer is at -PI/2
      const slice = (Math.PI * 2) / opts.length;
      const pointerRel = ((-Math.PI / 2 - state.wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const winIdx = Math.floor(pointerRel / slice) % opts.length;
      $("wheel-result").textContent = `🎉 Resultado: ${opts[winIdx]}`;
    }
  };
  requestAnimationFrame(step);
}

function syncSocialSubtabUi() {
  const cur = state.socialSubtab || "live";
  document.querySelectorAll("[data-social-subtab]").forEach((btn) => {
    const active = btn.dataset.socialSubtab === cur;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  $("social-pane-live")?.classList.toggle("hidden", cur !== "live");
  $("social-pane-pvp")?.classList.toggle("hidden", cur !== "pvp");
  $("social-pane-extras")?.classList.toggle("hidden", cur !== "extras");
  if (cur === "extras") drawWheel();
}

function renderSocialTab() {
  const { players, matches, rules, wheelOptions } = state.locke.social;
  syncSocialSubtabUi();

  $("social-players-list").innerHTML = players
    .map(
      (pl) => `
      <div class="player-row">
        <div>
          <strong>${escapeHtml(pl.name)}</strong>
          <div class="dd-sub">🏆 ${pl.wins}V · 💀 ${pl.losses}D</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="mini-btn" data-pl-act="dec_life" data-pl-id="${escapeHtml(pl.id)}">−</button>
          <span style="font-family:var(--font-mono);font-weight:700">❤️ ${pl.lives}</span>
          <button type="button" class="mini-btn" data-pl-act="inc_life" data-pl-id="${escapeHtml(pl.id)}">+</button>
          <button type="button" class="mini-btn" data-pl-act="del" data-pl-id="${escapeHtml(pl.id)}">✕</button>
        </div>
      </div>
    `
    )
    .join("");

  const playerOpts = players
    .map((pl) => `<option value="${escapeHtml(pl.id)}">${escapeHtml(pl.name)}</option>`)
    .join("");
  $("match-p1").innerHTML = playerOpts;
  $("match-p2").innerHTML = playerOpts;
  if (players.length > 1) $("match-p2").value = players[1].id;
  $("match-winner").innerHTML = playerOpts;

  $("social-matches-list").innerHTML =
    matches.length === 0
      ? `<p class="card-desc">Aún no hay combates registrados entre colegas.</p>`
      : matches
          .slice()
          .reverse()
          .map((m) => {
            const p1 = players.find((p) => p.id === m.p1)?.name || "?";
            const p2 = players.find((p) => p.id === m.p2)?.name || "?";
            const w = players.find((p) => p.id === m.winner)?.name || "?";
            return `
              <div class="match-row">
                <div>
                  <strong>${escapeHtml(m.badge || "Combate")}:</strong> ${escapeHtml(p1)} vs ${escapeHtml(p2)} → 🏆 <strong>${escapeHtml(w)}</strong>
                  ${m.note ? `<div class="dd-sub">${escapeHtml(m.note)}</div>` : ""}
                </div>
                <button type="button" class="mini-btn" data-del-match="${escapeHtml(m.id)}">✕</button>
              </div>
            `;
          })
          .join("");

  $("social-rules-list").innerHTML = rules
    .map(
      (r) => `
      <div class="rule-row">
        <label class="check-inline" style="flex:1">
          <input type="checkbox" data-rule-toggle="${escapeHtml(r.id)}" ${r.active ? "checked" : ""} />
          <span style="${r.active ? "" : "text-decoration:line-through;opacity:0.6"}">${escapeHtml(r.text)}</span>
        </label>
        <button type="button" class="mini-btn" data-rule-del="${escapeHtml(r.id)}">✕</button>
      </div>
    `
    )
    .join("");

  $("wheel-options-list").innerHTML = wheelOptions
    .map(
      (opt, idx) => `
      <span class="wheel-tag">
        ${escapeHtml(opt)}
        <button type="button" class="link-btn" data-wheel-del="${idx}">✕</button>
      </span>
    `
    )
    .join("");

  drawWheel();
  renderSocialEventsAndMissions();
}

/* =========================================================
 * TAB 6: CARGAR SAVE BINARIO + AUTO-SYNC + PKHEX
 * ========================================================= */

function getSaveParserContext() {
  return {
    pokemonList: state.pokemon,
    pokemonById: state.byId,
    pokemonByNum: state.byNum,
    movesList: state.moves,
    movesById: state.movesById,
    movesByNum: state.movesByNum,
    itemsList: state.items,
    itemsById: state.itemsById,
    itemsByG3: state.itemsByG3,
    itemsByG45: state.itemsByG45,
    itemsByClean: state.itemsByClean,
    abilitiesList: state.abilities,
    abilitiesByNum: state.abilitiesByNum,
    abilitiesByClean: state.abilitiesByClean,
    graveyardBox: Number($("save-gy-box").value) || 0,
    bb2RomMeta: state.bb2.romMeta,
  };
}

function triggerTextDownload(text, filename) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportTeamTxtAction({
  teamList = state.locke.team,
  filename = "equipo-locke-showdown.txt",
  download = true,
  copy = true,
  textareaEl = null,
  statusEl = null,
  wrapEl = null,
} = {}) {
  const list = Array.isArray(teamList) ? teamList : [];
  if (list.length === 0) {
    if (statusEl) statusEl.textContent = "⚠️ Tu Equipo Activo está vacío. Añade o carga un Pokémon primero.";
    return "";
  }
  const txt = exportTeamToShowdownText(list, getSaveParserContext());
  if (!txt) {
    if (statusEl) statusEl.textContent = "⚠️ No se pudo generar el texto del equipo.";
    return "";
  }
  if (textareaEl) textareaEl.value = txt;
  if (wrapEl) wrapEl.classList.remove("hidden");
  if (copy) {
    navigator.clipboard?.writeText(txt).catch(() => {});
    showGlobalToast("📋 Texto del equipo copiado para Showdown");
  }
  if (download) triggerTextDownload(txt, filename);
  if (statusEl) {
    statusEl.textContent = download
      ? `✅ Generado y descargado (${filename}) · también copiado para Showdown.`
      : "📋 Texto del equipo copiado al portapapeles (listo para pegar en Showdown).";
  }
  return txt;
}

function applyParsedSaveToState(parsed, syncTracker = true) {
  const ov = state.locke.randomizerOverrides;
  state.locke.team = parsed.party.slice(0, 6).map((m) => applySavedRandomizerOverride(m, ov));
  state.locke.pc = parsed.pc.map((m) => applySavedRandomizerOverride(m, ov));
  state.locke.graveyard = parsed.graveyard.map((m) => applySavedRandomizerOverride(m, ov));

  if (syncTracker && Array.isArray(parsed.badges)) {
    const eco = state.locke.economy;
    const prevDeaths = eco ? Number(eco.badgeCleanStartDeaths) || 0 : 0;
    const hadRewarded = Boolean(eco && eco.rewardedBadges.length > 0);
    let newlyAwarded = 0;
    state.locke.tracker.badges = parsed.badges.slice(0, 8);
    const tpl = getGameTemplateById(state.locke.tracker.gameId);
    state.locke.tracker.badges.forEach((hasBadge, idx) => {
      if (!hasBadge) return;
      const key = `${tpl.id}_${idx}`;
      if (eco && !eco.rewardedBadges.includes(key)) {
        grantBadgeEconomyReward(key, tpl.badges[idx]?.name || `Medalla ${idx + 1}`, {
          prevDeathsOverride: prevDeaths,
          skipDeathsUpdate: true,
        });
        newlyAwarded += 1;
      }
    });
    if (eco && (newlyAwarded > 0 || !hadRewarded)) {
      eco.badgeCleanStartDeaths = state.locke.graveyard.length;
    }
    const nextIdx = state.locke.tracker.badges.findIndex((b) => !b);
    if (nextIdx !== -1 && tpl.badges[nextIdx]) {
      state.locke.tracker.levelCap = tpl.badges[nextIdx].cap;
    }
  }
  persistAndRefreshMeta();
}

function handleSaveBuffer(arrayBuffer, fileName = "save.sav", isAutoSync = false) {
  const preview = $("save-preview-panel");
  try {
    const rawU8 = new Uint8Array(arrayBuffer);
    const isBb2 = isBoundlessBlack2Buffer(rawU8);
    const prevReadyIds = new Set(
      evaluateAutoMissions(state.locke, state.byId).filter((r) => r.claimable).map((r) => r.mission.id)
    );
    const parsed = parseSaveBinary(arrayBuffer, getSaveParserContext());
    state.lastParsedSave = parsed;
    applyParsedSaveToState(parsed, true);

    const afterMissionRows = evaluateAutoMissions(state.locke, state.byId);
    const readyMissionRows = afterMissionRows.filter((r) => r.claimable);
    const newlyUnlockedCount = readyMissionRows.filter((r) => !prevReadyIds.has(r.mission.id)).length;
    const completedMissionCount = afterMissionRows.filter((r) => r.claimed || r.claimable).length;

    if (isBb2) {
      state.bb2.save = new Bb2SaveFile(rawU8, fileName);
      state.bb2.fileName = fileName;
      state.bb2.changelog = [];
      state.bb2.changeCount = 0;
      state.bb2.rightView = "box";
      state.bb2.lastBox = 0;
      state.bb2.activeBoxView = 0;
      state.bb2.edTab = "main";
      state.bb2.selectedSlot = { box: 0, slot: 0 };
      state.bb2.pendingTragedyTarget = null;
      state.bb2.injTargetSlot = null;
      $("bb2-editor-hint")?.classList.add("hidden");
      $("bb2-editor-card")?.classList.remove("hidden");
      renderBb2Editor();
    } else {
      state.bb2.save = null;
      state.bb2.fileName = "";
      $("bb2-editor-card")?.classList.add("hidden");
      $("bb2-editor-hint")?.classList.remove("hidden");
    }

    const safeTrainerSlug = String(parsed.trainerName || "locke")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "locke";
    const saveTxtFile = `equipo-${safeTrainerSlug}-showdown.txt`;

    preview.classList.remove("hidden");
    preview.innerHTML = `
      <div><strong>✅ Save cargado:</strong> ${escapeHtml(fileName)} · <strong>${escapeHtml(parsed.gameName)}</strong> ${isBb2 ? (parsed.sealOk ? '<span class="meta-pill bb2-pill-ok">✅ Sello SHA-256</span>' : '<span class="meta-pill bb2-pill-warn">⚠️ Sello SHA-256</span>') : ""}</div>
      <div class="dd-sub">Entrenador: <strong>${escapeHtml(parsed.trainerName)}</strong> · Medallas: <strong>${parsed.badgeCount}/8</strong>${isBb2 ? ` · Dinero: <strong>${Number(parsed.money || 0).toLocaleString("es-ES")} ₽</strong> · PB: <strong>${parsed.bp || 0}</strong>` : ""}</div>
      <div class="dd-sub">Importados: <strong>${parsed.party.length}</strong> en Equipo · <strong>${parsed.pc.length}</strong> en PC · <strong>${parsed.graveyard.length}</strong> en Cementerio (overrides de Randomizer conservados).</div>
      <div class="save-missions-banner">
        <span>🎯 <strong>Misiones actualizadas automáticamente:</strong> ${readyMissionRows.length} lista(s) para canjear · ${completedMissionCount}/${afterMissionRows.length} completadas</span>
        <button type="button" class="btn btn-primary btn-sm" id="btn-save-goto-missions">🎯 ${readyMissionRows.length > 0 ? `Canjear (${readyMissionRows.length})` : "Ver Misiones"}</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
        ${isBb2 ? '<button type="button" class="btn btn-primary btn-sm" id="btn-save-goto-bb2">🛠️ Abrir Editor Boundless Black 2</button>' : ""}
        <button type="button" class="btn btn-primary btn-sm" id="btn-save-export-txt">📄 Generar .txt (Showdown)</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-save-copy-txt">📋 Ver / Copiar .txt</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-save-goto-team">🎒 Ver Equipo &amp; Cobertura</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-save-goto-combat">⚡ Ir a Combate</button>
      </div>
      <div id="save-txt-preview-wrap" class="hidden" style="margin-top:10px">
        <div id="save-txt-status" class="card-desc" style="margin-bottom:4px"></div>
        <textarea id="save-txt-preview" class="pkhex-textarea" readonly style="min-height:130px"></textarea>
      </div>
    `;

    $("btn-save-goto-bb2")?.addEventListener("click", () => {
      $("bb2-editor-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("btn-save-goto-missions")?.addEventListener("click", () => {
      navigateEconomyAction({
        subtab: "missions",
        missionsView: "missions",
        missionsFilter: readyMissionRows.length > 0 ? "ready" : "pending",
      });
    });
    if (newlyUnlockedCount > 0) {
      showUiToast(`🎯 ¡${newlyUnlockedCount} misión(es) nueva(s) lista(s) para canjear!`, "success", 3800);
    }

    $("btn-save-export-txt").addEventListener("click", () => {
      exportTeamTxtAction({
        teamList: state.locke.team,
        filename: saveTxtFile,
        download: true,
        copy: true,
        textareaEl: $("save-txt-preview"),
        statusEl: $("save-txt-status"),
        wrapEl: $("save-txt-preview-wrap"),
      });
    });
    $("btn-save-copy-txt").addEventListener("click", () => {
      exportTeamTxtAction({
        teamList: state.locke.team,
        filename: saveTxtFile,
        download: false,
        copy: true,
        textareaEl: $("save-txt-preview"),
        statusEl: $("save-txt-status"),
        wrapEl: $("save-txt-preview-wrap"),
      });
    });
    $("btn-save-goto-team").addEventListener("click", () => switchTab("team"));
    $("btn-save-goto-combat").addEventListener("click", () => switchTab("combat"));

    if (isAutoSync) {
      $("autosync-status").textContent = `🔄 Auto-sync activo (${fileName}) · Última lectura: ${new Date().toLocaleTimeString("es-ES")}`;
    }
  } catch (err) {
    preview.classList.remove("hidden");
    preview.innerHTML = `<div style="color:#f87171"><strong>⚠️ Error al leer ${escapeHtml(fileName)}:</strong> ${escapeHtml(err.message)}</div>`;
  }
}

function updateWatcherCommandPreview() {
  const el = $("watcher-cli-preview");
  if (!el) return;
  const dbVal = ($("fb-db-url")?.value || CLOUD_CONFIG.firebaseDatabaseUrl || "").trim() || "TU_URL_FIREBASE";
  const roomVal = ($("fb-room-code")?.value || CLOUD_CONFIG.defaultRoomCode || "").trim() || "LOCKE-XXXX";
  const playerVal = ($("fb-player-name")?.value || state.locke.social.players[0]?.name || "Ale").trim() || "Ale";
  const avatarVal = state.fbSelectedAvatar || "darkrai";
  const gyBox = Number(state.locke.saveConfig?.graveyardBox) || 0;
  const gameId = state.locke.tracker?.gameId || "boundless_b2";

  const parts = [
    "python tools/sync_watcher.py",
    `--save "TU_SAVE.dsv"`,
    `--db "${dbVal}"`,
    `--room "${roomVal}"`,
    `--player "${playerVal}"`,
    `--avatar "${avatarVal}"`,
    `--game-id "${gameId}"`,
  ];
  if (gyBox > 0) parts.push(`--gy-box ${gyBox}`);
  el.textContent = parts.join(" ");
}

function renderAutoSyncStatusUi(info) {
  if (!info) return;
  const pill = $("autosync-state-pill");
  const tabPill = $("tab-autosync-pill");
  const statusEl = $("autosync-status");
  const metaEl = $("autosync-meta");
  const stopBtn = $("btn-autosync-stop");
  const nowBtn = $("btn-autosync-now");

  const isActive =
    info.status === "watching" || info.status === "synced" || info.status === "error";

  if (stopBtn) stopBtn.classList.toggle("hidden", !isActive);
  if (nowBtn) nowBtn.classList.toggle("hidden", !isActive);

  if (pill) {
    pill.classList.remove("is-disconnected", "is-watching", "is-synced", "is-unsupported", "is-error");
    if (info.status === "synced") {
      pill.textContent = "🟢 Sincronizado";
      pill.classList.add("is-synced");
    } else if (info.status === "watching") {
      pill.textContent = "🟡 Vigilando archivo";
      pill.classList.add("is-watching");
    } else if (info.status === "unsupported") {
      pill.textContent = "⚠️ No compatible";
      pill.classList.add("is-unsupported");
    } else if (info.status === "error") {
      pill.textContent = "🔴 Error lectura";
      pill.classList.add("is-error");
    } else {
      pill.textContent = "⚪ Desconectado";
      pill.classList.add("is-disconnected");
    }
  }

  if (tabPill) {
    tabPill.classList.remove("is-watching", "is-error");
    if (info.status === "synced") {
      tabPill.title = "Auto-Sync activo (sincronizado)";
      tabPill.classList.remove("hidden");
    } else if (info.status === "watching") {
      tabPill.title = "Auto-Sync vigilando archivo";
      tabPill.classList.add("is-watching");
      tabPill.classList.remove("hidden");
    } else if (info.status === "error") {
      tabPill.title = "Error en Auto-Sync";
      tabPill.classList.add("is-error");
      tabPill.classList.remove("hidden");
    } else {
      tabPill.classList.add("hidden");
    }
  }

  if (statusEl && info.message) {
    statusEl.textContent = info.message;
  }

  if (metaEl) {
    if (info.fileName || info.lastHash) {
      const chips = [];
      if (info.fileName) chips.push(`<span class="meta-pill">📄 ${escapeHtml(info.fileName)}</span>`);
      if (info.lastHash) chips.push(`<span class="meta-pill">🔑 SHA ${escapeHtml(info.lastHash.slice(0, 8))}</span>`);
      if (info.syncCount > 0) chips.push(`<span class="meta-pill">↻ ${info.syncCount} lectura(s)</span>`);
      chips.push(
        state.fbClient
          ? `<span class="meta-pill guide-active-pill">☁️ Sala ${escapeHtml(state.fbClient.roomCode)}</span>`
          : `<span class="meta-pill">💾 Solo local</span>`
      );
      metaEl.innerHTML = chips.join("");
      metaEl.classList.remove("hidden");
    } else {
      metaEl.innerHTML = "";
      metaEl.classList.add("hidden");
    }
  }
}

function bindSaveAutoSyncControls() {
  if (!state.autoSync) {
    state.autoSync = createAutoSyncController({
      intervalMs: Number($("autosync-interval")?.value) || 2000,
      onFileChanged: async ({ buffer, fileName, isInitial }) => {
        handleSaveBuffer(buffer, fileName, true);
        if (state.fbClient) {
          state.fbClient.pushPlayerState(state.locke).catch(() => {});
          if (!isInitial && state.lastParsedSave) {
            recordLockeEvent(
              "save",
              `Auto-sync actualizado (${state.lastParsedSave.party.length} eq · ${state.lastParsedSave.badgeCount}/8 med.)`,
              fileName
            );
          }
        }
        if (state.activeTab === "dashboard") renderDashboardTab();
        else if (state.activeTab === "team") renderTeamTab();
        else if (state.activeTab === "tracker") renderTrackerTab();
        else if (state.activeTab === "economy" && !state.ecoRouletteSpinning) renderEconomyTab();
        showUiToast(`🔄 Save sincronizado (${fileName})`, "success");
      },
      onStateChange: (info) => {
        renderAutoSyncStatusUi(info);
      },
    });
  }

  renderAutoSyncStatusUi(state.autoSync.getStatus());
  updateWatcherCommandPreview();

  if (!isFileSystemAccessSupported() && $("autosync-status")) {
    $("autosync-status").textContent =
      "⚠️ Tu navegador no soporta File System Access API. Usa Chrome/Edge/Brave o el script puente tools/sync_watcher.py de abajo.";
  }

  $("btn-autosync-pick")?.addEventListener("click", async () => {
    if (!isFileSystemAccessSupported()) {
      showUiToast(
        "File System Access API no disponible en este navegador. Usa Chrome/Edge/Brave o tools/sync_watcher.py.",
        "warn",
        3800
      );
      return;
    }
    await state.autoSync.pickAndStart();
  });

  $("btn-autosync-now")?.addEventListener("click", async () => {
    await state.autoSync.checkNow(true);
  });

  $("btn-autosync-stop")?.addEventListener("click", () => {
    state.autoSync.stop();
    showUiToast("Auto-sync detenido.", "info");
  });

  $("autosync-interval")?.addEventListener("change", (e) => {
    state.autoSync.setIntervalMs(Number(e.target.value) || 2000);
  });

  $("btn-refresh-watcher-cmd")?.addEventListener("click", () => {
    updateWatcherCommandPreview();
    showUiToast("Comando actualizado.", "info");
  });

  $("btn-copy-watcher-cmd")?.addEventListener("click", async () => {
    updateWatcherCommandPreview();
    const cmd = $("watcher-cli-preview")?.textContent || "";
    if (!cmd) return;
    try {
      await navigator.clipboard.writeText(cmd);
      showUiToast("📋 Comando de sync_watcher.py copiado", "success");
    } catch {
      showUiToast("No se pudo copiar automáticamente; selecciónalo arriba.", "warn");
    }
  });
}

/* =========================================================
 * TAB 5B: ECONOMÍA DE SALA, TIENDA, MINIJUEGOS,
 * MISIONES AUTOVERIFICADAS, RETO DIARIO E INTERCAMBIOS
 * ========================================================= */

function pushEcoInvHistory(text) {
  const eco = state.locke.economy;
  if (!eco) return;
  eco.inventoryHistory.unshift({ text: String(text || ""), at: Date.now() });
  if (eco.inventoryHistory.length > 80) eco.inventoryHistory = eco.inventoryHistory.slice(0, 80);
}

function pushEcoTradeHistory(text, tradeId = "") {
  const eco = state.locke.economy;
  if (!eco) return;
  eco.tradeHistory.unshift({ id: tradeId || makeLockeUid("trh"), text: String(text || ""), at: Date.now() });
  if (eco.tradeHistory.length > 80) eco.tradeHistory = eco.tradeHistory.slice(0, 80);
}

function removeLivingMonByUid(uid) {
  for (const key of ["team", "pc"]) {
    const arr = state.locke[key];
    const idx = arr.findIndex((m) => m.uid === uid);
    if (idx !== -1) {
      return arr.splice(idx, 1)[0];
    }
  }
  return null;
}

function addLivingMon(mon) {
  if (!mon) return;
  if (state.locke.team.length < 6) state.locke.team.push(mon);
  else state.locke.pc.push(mon);
}

function grantBadgeEconomyReward(badgeKey, badgeName, opts = {}) {
  const eco = state.locke.economy;
  if (!eco) return;
  if (eco.rewardedBadges.includes(badgeKey)) return;
  eco.rewardedBadges.push(badgeKey);
  const c = Number(eco.config.coinsPerBadge) || 0;
  const t = Number(eco.config.tokensPerBadge) || 0;
  if (c > 0) eco.coins += c;
  if (t > 0) eco.tokens.general += t;

  const prevDeaths = opts.prevDeathsOverride !== undefined ? Number(opts.prevDeathsOverride) || 0 : Number(eco.badgeCleanStartDeaths) || 0;
  if (state.locke.graveyard.length <= prevDeaths) {
    eco.cleanStreakCount += 1;
  }
  if (!opts.skipDeathsUpdate) {
    eco.badgeCleanStartDeaths = state.locke.graveyard.length;
  }
  showUiToast(`🏅 ${badgeName}: +${c} ₽ · +${t} token(s)`, "success", 3400);
}

function syncEconomySharedToRoom() {
  if (!state.fbClient?.pushEconomyShared) return;
  const eco = state.locke.economy;
  const payload = {
    updatedAt: Date.now(),
    updatedBy: state.fbClient.playerName,
    config: eco.config,
    gachaPool: eco.gachaPool,
    purchaseHistory: eco.purchaseHistory.slice(0, 100),
  };
  state.ecoLastSharedAt = payload.updatedAt;
  state.fbClient.pushEconomyShared(payload).catch(() => {});
}

function handleFirebaseEconomyAndTrades(roomData, mySlug) {
  if (!roomData || !state.fbClient) return;
  const eco = state.locke.economy;
  const sh = roomData.economyShared;
  if (
    sh &&
    typeof sh === "object" &&
    Number(sh.updatedAt) > state.ecoLastSharedAt &&
    sh.updatedBy !== state.fbClient.playerName
  ) {
    state.ecoLastSharedAt = Number(sh.updatedAt);
    if (sh.config && typeof sh.config === "object") {
      eco.config = { ...eco.config, ...sh.config };
    }
    if (sh.gachaPool && typeof sh.gachaPool === "object") {
      eco.gachaPool = { ...eco.gachaPool, ...sh.gachaPool };
    }
    if (Array.isArray(sh.purchaseHistory)) {
      eco.purchaseHistory = sh.purchaseHistory.slice(0, 100);
    }
    saveLockeState(state.locke, { bumpTimestamp: false });
  }

  // Auto-aplicar donaciones recibidas o intercambios directos confirmados mutuamente
  const now = Date.now();
  const trades = roomData.trades && typeof roomData.trades === "object" ? Object.values(roomData.trades) : [];
  for (const t of trades) {
    if (!t || !t.id) continue;
    if (
      t.kind === "direct" &&
      t.status === "open" &&
      t.expiresAt &&
      Number(t.expiresAt) < now &&
      !(t.fromConfirmed && t.toConfirmed)
    ) {
      if (t.fromSlug === mySlug) {
        state.fbClient.deleteTrade?.(t.id).catch(() => {});
      }
      continue;
    }

    const alreadyDone = eco.tradeHistory.some((h) => h.id === t.id);
    if (alreadyDone) continue;

    if (t.kind === "donation" && t.toSlug === mySlug && t.mon) {
      const gifted = { ...t.mon, uid: makeLockeUid("mon"), route: `Donado por ${t.fromName}` };
      addLivingMon(gifted);
      eco.tradeStats.donationsReceived += 1;
      const sp = state.byId.get(gifted.speciesId);
      pushEcoTradeHistory(`Recibiste donación de ${t.fromName}: ${sp?.name || gifted.speciesId} Nv.${gifted.level || 5}`, t.id);
      persistAndRefreshMeta();
      showUiToast(`🎁 ${t.fromName} te ha donado ${sp?.name || gifted.speciesId}!`, "success", 4000);
      state.fbClient.deleteTrade?.(t.id).catch(() => {});
    } else if (t.kind === "direct" && t.fromConfirmed && t.toConfirmed) {
      const isFromMe = t.fromSlug === mySlug;
      if (!isFromMe && t.toSlug !== mySlug) continue;
      const myApplied = isFromMe ? Boolean(t.fromApplied) : Boolean(t.toApplied);
      if (myApplied) continue;
      const giveMon = isFromMe ? t.fromMon : t.toMon;
      const recvMon = isFromMe ? t.toMon : t.fromMon;
      if (giveMon) removeLivingMonByUid(giveMon.uid);
      if (recvMon) {
        addLivingMon({ ...recvMon, uid: makeLockeUid("mon"), route: `Intercambio con ${isFromMe ? t.toName : t.fromName}` });
      }
      consumeTradeToken(eco, "direct", false);
      eco.tradeStats.directCompleted += 1;
      const gaveNm = giveMon ? (state.byId.get(giveMon.speciesId)?.name || giveMon.speciesId) : "(nada)";
      const recvNm = recvMon ? (state.byId.get(recvMon.speciesId)?.name || recvMon.speciesId) : "(nada)";
      pushEcoTradeHistory(`Intercambio directo con ${isFromMe ? t.toName : t.fromName}: ${gaveNm} ↔ ${recvNm}`, t.id);
      persistAndRefreshMeta();
      showUiToast(`🤝 ¡Intercambio directo completado! (${gaveNm} ↔ ${recvNm})`, "success", 4000);
      const patch = isFromMe
        ? { fromApplied: true, ...(t.toApplied ? { status: "done" } : {}) }
        : { toApplied: true, ...(t.fromApplied ? { status: "done" } : {}) };
      state.fbClient.patchTradeFields?.(t.id, patch).catch(() => {});
    }
  }

  refreshMetaBadgesUi();
  if (state.activeTab === "economy" && !state.ecoRouletteSpinning) renderEconomyTab();
}

function attachEcoSpeciesAutocomplete(inputEl, ddEl, excludeIds, onPick) {
  let activeHits = [];
  inputEl.addEventListener("input", () => {
    const q = inputEl.value.trim();
    if (!q) {
      ddEl.classList.add("hidden");
      activeHits = [];
      return;
    }
    const hits = searchPokemon(state.pokemon, q, 10).filter((p) => !excludeIds.has(p.id));
    activeHits = hits;
    renderDropdown(ddEl, hits, -1, (picked) => {
      ddEl.classList.add("hidden");
      onPick(picked);
    });
  });
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && activeHits.length > 0) {
      e.preventDefault();
      ddEl.classList.add("hidden");
      onPick(activeHits[0]);
    } else if (e.key === "Escape") {
      ddEl.classList.add("hidden");
    }
  });
}

function awardShopItemToInventory(shopItem, sourceLabel = "Tienda") {
  const eco = state.locke.economy;
  if (shopItem.instant === "bonus_spin") {
    eco.bonusSpins += 1;
    pushEcoInvHistory(`+1 Tirada bonus de Ruleta (${sourceLabel}).`);
    return;
  }
  if (shopItem.instant === "token_general") {
    eco.tokens.general += 1;
    pushEcoInvHistory(`+1 Token general de intercambio (${sourceLabel}).`);
    return;
  }
  if (shopItem.instant === "token_direct") {
    eco.tokens.direct += 1;
    pushEcoInvHistory(`+1 Token de intercambio directo (${sourceLabel}).`);
    return;
  }
  if (shopItem.instant === "token_mystery") {
    eco.tokens.mystery += 1;
    pushEcoInvHistory(`+1 Token de Intercambio Misterioso (${sourceLabel}).`);
    return;
  }
  eco.inventory.push(createInventoryEntryFromShopItem(shopItem));
}

function navigateEconomyAction(nav) {
  if (!nav) return;
  if (nav.tab === "save") {
    switchTab("save");
    return;
  }
  if (nav.subtab) {
    state.ecoSubtab = nav.subtab;
  }
  if (nav.missionsView) {
    state.ecoMissionsView = nav.missionsView;
  }
  if (nav.missionsFilter) {
    state.ecoMissionsFilter = nav.missionsFilter;
    state.ecoShowCompletedMissions = nav.missionsFilter === "all";
  }
  if (nav.tradeMode) {
    state.ecoTradeMode = nav.tradeMode;
  }
  if (nav.subtab === "shop") {
    state.ecoShopPocket = nav.pocket || "all";
    if (nav.query !== undefined) state.ecoShopQuery = nav.query;
    state.ecoShopHighlightId = nav.highlightId || "";
    if (state.ecoShopHighlightTimer) clearTimeout(state.ecoShopHighlightTimer);
    if (state.ecoShopHighlightId) {
      state.ecoShopHighlightTimer = setTimeout(() => {
        state.ecoShopHighlightId = "";
        document.querySelectorAll(".shop-card.is-shop-highlight").forEach((el) => {
          el.classList.remove("is-shop-highlight");
        });
      }, 3600);
    }
  }
  state.ecoActiveInvPicker = null;
  if (state.activeTab !== "economy") {
    switchTab("economy");
  } else {
    syncSubnavActiveState();
    renderEconomyTab();
  }
  if (nav.subtab === "shop" && nav.highlightId) {
    requestAnimationFrame(() => {
      const targetEl = document.querySelector(`[data-shop-card="${nav.highlightId}"]`);
      if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }
}

function renderEconomyTab() {
  const root = $("economy-root");
  if (!root) return;
  const eco = state.locke.economy;
  const day = ensureDailyReset(eco);
  const salt = state.fbClient?.roomCode || state.locke.tracker.gameId || "local";
  const dailyTargets = getDailyChallengeTargets(day, salt, state.pokemon);
  const curTarget = dailyTargets[state.ecoDailyMode];

  if (
    state.ecoSubtab === "missions" &&
    state.ecoMissionsView === "daily" &&
    state.ecoDailyMode === "pokedex" &&
    curTarget &&
    state.ecoDailyClueForId !== curTarget.id
  ) {
    state.ecoDailyClueForId = curTarget.id;
    state.ecoDailyPokedexClue = "Cargando pista de la Pokédex…";
    fetchDailyPokedexClue(curTarget).then((txt) => {
      if (state.ecoDailyClueForId === curTarget.id) {
        state.ecoDailyPokedexClue = txt;
        if (state.activeTab === "economy" && state.ecoSubtab === "missions" && state.ecoMissionsView === "daily") {
          renderEconomyTab();
        }
      }
    });
  }

  const myActor =
    state.fbClient?.playerName ||
    $("fb-player-name")?.value.trim() ||
    state.locke.social.players[0]?.name ||
    "Jugador";

  renderEconomyHub(root, {
    locke: state.locke,
    byId: state.byId,
    moves: state.moves,
    attachSprite: attachSpriteWithFallback,
    isOnline: Boolean(state.fbClient),
    mySlug: state.fbClient?.playerSlug || "",
    roomPlayers: state.fbRoomData?.players || {},
    roomTrades: state.fbRoomData?.trades || {},
    hasBb2Save: Boolean(state.bb2?.save),
    subtab: state.ecoSubtab,
    shopPocket: state.ecoShopPocket,
    shopQuery: state.ecoShopQuery,
    shopAffordableOnly: state.ecoShopAffordableOnly,
    invQuery: state.ecoInvQuery,
    missionsQuery: state.ecoMissionsQuery,
    shopHighlightId: state.ecoShopHighlightId,
    redeemGuide: state.ecoRedeemGuide,
    showHistory: state.ecoShowHistory,
    showConfig: state.ecoShowConfig,
    showUsedInv: state.ecoShowUsedInv,
    showCompletedMissions: state.ecoShowCompletedMissions,
    missionsView: state.ecoMissionsView,
    missionsFilter: state.ecoMissionsFilter,
    dailyMode: state.ecoDailyMode,
    dailyTargets,
    dailyPokedexClue: state.ecoDailyPokedexClue,
    pixelColor: state.ecoPixelColor,
    tradeMode: state.ecoTradeMode,
    rouletteSpinning: state.ecoRouletteSpinning,
    rouletteReel: state.ecoRouletteReel,
    rouletteOffsetPx: state.ecoRouletteOffsetPx,
    lastRouletteResult: state.ecoLastRouletteResult,
    scratchActive: state.ecoScratchActive,
    lastGacha: state.ecoLastGacha,
    lastMysteryResult: state.ecoLastMysteryResult,
    eggCrackState: state.ecoEggCrackState,
    activeInvPicker: state.ecoActiveInvPicker,
    hasRomMeta: Boolean(state.bb2.romMeta?.personal),
    abilities: state.abilities,
    getMonAbilityOptions: (mon) =>
      resolveMonAbilityOptions(mon, state.byId.get(mon?.speciesId), {
        romMeta: state.bb2.romMeta,
        natDexToRom: bb2NatDexToRom,
        abilitiesByNum: state.abilitiesByNum,
        abilitiesByClean: state.abilitiesByClean,
      }),
    attachSpeciesPicker: attachEcoSpeciesAutocomplete,

    onCloseRedeemGuide: () => {
      state.ecoRedeemGuide = null;
      renderEconomyTab();
    },
    onGuideNavigate: (nav) => {
      navigateEconomyAction(nav);
    },
    onJumpToShopItem: (shopId) => {
      const it = getShopItemById(shopId);
      if (!it || it.hiddenInShop) {
        navigateEconomyAction({ subtab: "shop", pocket: "all" });
        return;
      }
      navigateEconomyAction({ subtab: "shop", pocket: it.pocket || "all", query: "", highlightId: it.id });
    },
    onSubtab: (st) => {
      state.ecoSubtab = st;
      state.ecoActiveInvPicker = null;
      syncSubnavActiveState();
      renderEconomyTab();
    },
    onShopPocket: (pk) => {
      state.ecoShopPocket = pk;
      renderEconomyTab();
    },
    onShopQuery: (q) => {
      state.ecoShopQuery = q;
      const pos = $("eco-shop-search")?.selectionStart ?? q.length;
      renderEconomyTab();
      const inp = $("eco-shop-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    },
    onShopAffordableToggle: (checked) => {
      state.ecoShopAffordableOnly = Boolean(checked);
      renderEconomyTab();
    },
    onInvQuery: (q) => {
      state.ecoInvQuery = q;
      const pos = $("eco-inv-search")?.selectionStart ?? q.length;
      renderEconomyTab();
      const inp = $("eco-inv-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    },
    onInjectAllBb2: () => {
      if (!state.bb2?.save) {
        showUiToast("Carga primero tu save de Boundless Black 2 en 'Cargar Save'.", "warn");
        return;
      }
      const candidates = eco.inventory.filter((x) => {
        if (x.used) return false;
        if (x.action === "open_egg" || x.action === "revive" || x.action === "extra_capture") return false;
        if ((x.action === "open_random" || x.action === "open_tm" || x.action === "choose") && !x.opened) return false;
        return Number(x.revealed?.bb2ItemId || x.bb2ItemId || 0) > 0;
      });
      if (!candidates.length) {
        showUiToast("No hay objetos BB2 listos para enviar.", "info");
        return;
      }
      let injectedCount = 0;
      for (const entry of candidates) {
        const itemId = Number(entry.revealed?.bb2ItemId || entry.bb2ItemId || 0);
        try {
          const pocket = Number.isInteger(state.bb2.romMeta?.itemPocket?.[itemId])
            ? state.bb2.romMeta.itemPocket[itemId]
            : Number.isInteger(entry.revealed?.bb2Pocket)
            ? entry.revealed.bb2Pocket
            : Number.isInteger(entry.bb2Pocket)
            ? entry.bb2Pocket
            : (itemId >= 749 && itemId <= 771) || itemId === 811 || itemId === 812 || itemId === 823
            ? 3
            : bb2GuessVanillaPocket(itemId);
          const dispName = entry.opened && entry.revealed?.name ? entry.revealed.name : entry.name;
          state.bb2.save.addItemToPocket(pocket, itemId, entry.qty || 1);
          entry.used = true;
          entry.usedNote = "Inyectado en BB2";
          pushEcoInvHistory(`Canjeado en Save BB2: ${dispName} (×${entry.qty || 1}).`);
          bb2PushChange?.(`Lote → +${entry.qty || 1} ${dispName}`);
          injectedCount += 1;
        } catch (err) {
          showUiToast(`Error inyectando ${entry.name}: ${err.message}`, "error");
        }
      }
      if (injectedCount > 0) {
        persistAndRefreshMeta();
        syncEconomySharedToRoom();
        renderEconomyTab();
        showUiToast(`💾 ${injectedCount} objeto(s) enviados a tu Save BB2 (recuerda descargar el save re-sellado).`, "success", 4200);
      }
    },
    onToggleHistory: () => {
      state.ecoShowHistory = !state.ecoShowHistory;
      renderEconomyTab();
    },
    onToggleConfig: () => {
      state.ecoShowConfig = !state.ecoShowConfig;
      renderEconomyTab();
    },
    onResetConfig: () => {
      eco.config = createDefaultEconomyConfig();
      persistAndRefreshMeta();
      syncEconomySharedToRoom();
      renderEconomyTab();
      showUiToast("Configuración económica restablecida.", "info");
    },
    onConfigChange: (key, val) => {
      eco.config[key] = val;
      if (key === "gachaTotalCapsules") {
        eco.gachaPool.total = Math.max(10, Number(val) || 200);
        eco.gachaPool.remaining = Math.min(eco.gachaPool.remaining, eco.gachaPool.total);
      }
      persistAndRefreshMeta();
      syncEconomySharedToRoom();
      renderEconomyTab();
    },
    onPreviewItem: async (shopId) => {
      const it = getShopItemById(shopId);
      if (!it || !it.previewPool) return;
      const items = getPreviewPoolItems(it.previewPool, state.moves);
      await openUiConfirm({
        title: `👁 Posibles objetos: ${it.name}`,
        message: items.map((x) => x.name).join(" · "),
        confirmText: "Cerrar",
        cancelText: "Volver",
      });
    },
    onBuyItem: (shopId) => {
      const it = getShopItemById(shopId);
      if (!it || it.hiddenInShop) return;
      if (it.pocket === "key" && eco.inventory.some((x) => !x.used && x.itemId === it.id)) {
        showUiToast(`Ya tienes ${it.name} en tu inventario.`, "warn");
        return;
      }
      if (eco.coins < it.price) {
        showUiToast("No tienes suficientes ₽.", "warn");
        return;
      }
      eco.coins -= it.price;
      eco.purchaseHistory.unshift({
        player: myActor,
        itemId: it.id,
        pocket: it.pocket,
        itemName: it.name,
        price: it.price,
        at: Date.now(),
      });
      if (eco.purchaseHistory.length > 100) eco.purchaseHistory = eco.purchaseHistory.slice(0, 100);
      awardShopItemToInventory(it, "Tienda");
      state.ecoRedeemGuide = buildRedemptionGuide(it.instant ? "instant_item" : "shop_item", {
        item: it,
        source: "Tienda",
      });
      persistAndRefreshMeta();
      syncEconomySharedToRoom();
      renderEconomyTab();
      showUiToast(`Comprado: ${it.name} (−₽ ${it.price})`, "success");
    },

    // Inventario
    onToggleShowUsed: (checked) => {
      state.ecoShowUsedInv = checked;
      renderEconomyTab();
    },
    onCancelInvModal: () => {
      state.ecoEggCrackState = null;
      state.ecoActiveInvPicker = null;
      renderEconomyTab();
    },
    onInventoryAction: async (act, uid) => {
      const entry = eco.inventory.find((x) => x.uid === uid);
      if (!entry || entry.used) return;
      if (act === "egg") {
        state.ecoEggCrackState = { invUid: uid, taps: 0, species: pickRandomEggSpecies(state.byId) };
        renderEconomyTab();
      } else if (act === "open") {
        const pool = getPreviewPoolItems(entry.previewPool, state.moves);
        if (pool.length === 0) return;
        const picked = pool[Math.floor(Math.random() * pool.length)];
        entry.opened = true;
        entry.revealed = picked;
        if (entry.previewPool === "mints21") {
          entry.action = "bag";
          entry.directEffect = false;
          entry.pocket = "medicine";
          entry.bb2ItemId = picked.bb2ItemId || null;
          entry.bb2Pocket = 3;
          entry.natureId = Number.isInteger(picked.natureId) ? picked.natureId : null;
        } else if (picked.bb2ItemId) {
          entry.bb2ItemId = picked.bb2ItemId;
          entry.bb2Pocket = Number.isInteger(picked.bb2Pocket) ? picked.bb2Pocket : null;
        }
        pushEcoInvHistory(`Abriste ${entry.name}: salió ${picked.name}.`);
        state.ecoRedeemGuide = buildRedemptionGuide("inv_opened", {
          itemName: picked.name,
          bb2ItemId: picked.bb2ItemId || null,
        });
        persistAndRefreshMeta();
        syncEconomySharedToRoom();
        renderEconomyTab();
        showUiToast(`🎉 ¡Salió ${picked.name}!`, "success");
      } else if (act === "choose") {
        state.ecoActiveInvPicker = { kind: "choose_pool", invUid: uid };
        renderEconomyTab();
      } else if (act === "revive") {
        showUiToast("🚫 Revivir Pokémon está desactivado en este Locke.", "warn");
        return;
      } else if (act === "goto_save") {
        switchTab("save");
        showUiToast("Carga tu .sav de Boundless Black 2 aquí (o usa PokéData Launcher → Inventario) para inyectarlo al instante.", "info", 4200);
        return;
      } else if (act === "apply_mon") {
        state.ecoActiveInvPicker = { kind: "pick_mon", invUid: uid, monQuery: "" };
        renderEconomyTab();
      } else if (act === "inject_bb2") {
        const itemId = Number(entry.revealed?.bb2ItemId || entry.bb2ItemId || 0);
        if (!state.bb2?.save || !itemId) {
          showUiToast("Carga primero tu save de Boundless Black 2 en 'Cargar Save'.", "warn");
          return;
        }
        try {
          const pocket = Number.isInteger(state.bb2.romMeta?.itemPocket?.[itemId])
            ? state.bb2.romMeta.itemPocket[itemId]
            : Number.isInteger(entry.revealed?.bb2Pocket)
            ? entry.revealed.bb2Pocket
            : Number.isInteger(entry.bb2Pocket)
            ? entry.bb2Pocket
            : (itemId >= 749 && itemId <= 771) || itemId === 811 || itemId === 812 || itemId === 823
            ? 3
            : bb2GuessVanillaPocket(itemId);
          const dispName = entry.opened && entry.revealed?.name ? entry.revealed.name : entry.name;
          state.bb2.save.addItemToPocket(pocket, itemId, entry.qty || 1);
          entry.used = true;
          entry.usedNote = "Inyectado en BB2";
          pushEcoInvHistory(`Canjeado en Save BB2: ${dispName} (×${entry.qty || 1}).`);
          bb2PushChange?.(`Tienda → +${entry.qty || 1} ${dispName}`);
          state.ecoRedeemGuide = buildRedemptionGuide("inv_injected_bb2", { itemName: dispName });
          persistAndRefreshMeta();
          syncEconomySharedToRoom();
          renderEconomyTab();
          showUiToast(`💾 ${dispName} añadido a la mochila BB2 (recuerda descargar el save re-sellado).`, "success", 3800);
        } catch (err) {
          showUiToast(`Error inyectando en BB2: ${err.message}`, "error");
        }
      } else if (act === "mark_used") {
        let note = "Canjeado en web";
        if (entry.action === "extra_capture") {
          const res = await openUiPrompt({
            title: "Usar Captura extra",
            message: "Opcionalmente indica qué Pokémon o ruta usaste para tu captura extra.",
            placeholder: "Ej. Ruta 4 — Sandile",
            confirmText: "Marcar como usada",
          });
          if (res === null) return;
          note = res.trim() || "Captura extra usada";
        }
        entry.used = true;
        entry.usedNote = note;
        pushEcoInvHistory(`Usaste ${entry.name}: ${note}.`);
        persistAndRefreshMeta();
        renderEconomyTab();
        showUiToast(`${entry.name} marcado como usado.`, "info");
      }
    },
    onEggTap: () => {
      if (!state.ecoEggCrackState) return;
      state.ecoEggCrackState.taps = Math.min(3, state.ecoEggCrackState.taps + 1);
      renderEconomyTab();
    },
    onEggClaim: () => {
      const st = state.ecoEggCrackState;
      if (!st || !st.species) return;
      const entry = eco.inventory.find((x) => x.uid === st.invUid);
      const mon = createEmptyMon(st.species, 15, { route: "Huevo aleatorio" });
      addLivingMon(mon);
      if (entry) {
        entry.opened = true;
        entry.revealed = { id: st.species.id, name: st.species.name };
        entry.used = true;
        entry.usedNote = `Eclosionó ${st.species.name}`;
      }
      pushEcoInvHistory(`Huevo aleatorio eclosionó en ${st.species.name}.`);
      state.ecoRedeemGuide = buildRedemptionGuide("inv_egg", {
        title: `🐣 ¡Eclosionó ${st.species.name}!`,
        subtitle: "Añadido a tu Equipo / PC (Nv. 15).",
      });
      state.ecoEggCrackState = null;
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🐣 ¡${st.species.name} añadido a tu equipo/PC!`, "success");
    },
    onPickPoolChoice: (valId, valLabel) => {
      const pk = state.ecoActiveInvPicker;
      if (!pk) return;
      const entry = eco.inventory.find((x) => x.uid === pk.invUid);
      if (entry) {
        const pool = getPreviewPoolItems(entry.previewPool, state.moves);
        const found = pool.find((x) => x.id === valId);
        entry.opened = true;
        entry.revealed = found || { id: valId, name: valLabel };
        if (entry.previewPool === "mints21") {
          entry.action = "bag";
          entry.directEffect = false;
          entry.pocket = "medicine";
          entry.bb2ItemId = found?.bb2ItemId || null;
          entry.bb2Pocket = 3;
          entry.natureId = Number.isInteger(found?.natureId) ? found.natureId : null;
        } else if (found?.bb2ItemId) {
          entry.bb2ItemId = found.bb2ItemId;
          entry.bb2Pocket = Number.isInteger(found.bb2Pocket) ? found.bb2Pocket : null;
        }
        pushEcoInvHistory(`Elegiste ${valLabel} en ${entry.name}.`);
        state.ecoRedeemGuide = buildRedemptionGuide("inv_chosen", {
          itemName: valLabel,
          bb2ItemId: found?.bb2ItemId || null,
        });
      }
      state.ecoActiveInvPicker = null;
      persistAndRefreshMeta();
      syncEconomySharedToRoom();
      renderEconomyTab();
      showUiToast(`Elegiste ${valLabel}.`, "success");
    },
    onPickMonFilter: (q) => {
      if (!state.ecoActiveInvPicker || state.ecoActiveInvPicker.kind !== "pick_mon") return;
      state.ecoActiveInvPicker.monQuery = q;
      const pos = $("eco-pick-mon-search")?.selectionStart ?? q.length;
      renderEconomyTab();
      const inp = $("eco-pick-mon-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    },
    onSelectInvMon: (monUid) => {
      const pk = state.ecoActiveInvPicker;
      if (!pk) return;
      const entry = eco.inventory.find((x) => x.uid === pk.invUid);
      const mon = [...state.locke.team, ...state.locke.pc].find((m) => m.uid === monUid);
      if (!entry || entry.used || !mon) return;
      if (entry.action === "mint" && Number.isInteger(entry.natureId) && Number(mon.nature) === Number(entry.natureId)) {
        showUiToast("Este Pokémon ya tiene esa naturaleza.", "warn");
        return;
      }
      const sp = state.byId.get(mon.speciesId);
      const abInfo = resolveMonAbilityOptions(mon, sp, {
        romMeta: state.bb2.romMeta,
        natDexToRom: bb2NatDexToRom,
        abilitiesByNum: state.abilitiesByNum,
        abilitiesByClean: state.abilitiesByClean,
      });
      let defaultAbility = "";
      if (entry.action === "ability_capsule" && abInfo.source === "rom" && abInfo.otherNormals[0]?.name) {
        defaultAbility = abInfo.otherNormals[0].name;
      } else if (entry.action === "ability_patch" && abInfo.source === "rom" && abInfo.hiddenSlot?.name) {
        if (cleanLookupKey(abInfo.hiddenSlot.name) !== cleanLookupKey(abInfo.current.name)) {
          defaultAbility = abInfo.hiddenSlot.name;
        }
      }
      state.ecoActiveInvPicker = {
        kind: "confirm_mon",
        invUid: pk.invUid,
        monUid,
        selectedAbility: defaultAbility,
        abQuery: "",
      };
      renderEconomyTab();
    },
    onSearchInvAbility: (q) => {
      if (!state.ecoActiveInvPicker || state.ecoActiveInvPicker.kind !== "confirm_mon") return;
      state.ecoActiveInvPicker.abQuery = q;
      const pos = $("eco-pick-ab-search")?.selectionStart ?? q.length;
      renderEconomyTab();
      const inp = $("eco-pick-ab-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    },
    onSelectInvAbility: (abName) => {
      if (!state.ecoActiveInvPicker || state.ecoActiveInvPicker.kind !== "confirm_mon") return;
      state.ecoActiveInvPicker.selectedAbility = String(abName || "").trim();
      renderEconomyTab();
    },
    onRollInvAbility: () => {
      const pk = state.ecoActiveInvPicker;
      if (!pk || pk.kind !== "confirm_mon") return;
      const mon = [...state.locke.team, ...state.locke.pc].find((m) => m.uid === pk.monUid);
      if (!mon) return;
      const sp = state.byId.get(mon.speciesId);
      const abInfo = resolveMonAbilityOptions(mon, sp, {
        romMeta: state.bb2.romMeta,
        natDexToRom: bb2NatDexToRom,
        abilitiesByNum: state.abilitiesByNum,
        abilitiesByClean: state.abilitiesByClean,
      });
      const rolled = pickRandomValidAbility(state.abilities, [abInfo.current.name, pk.selectedAbility]);
      if (!rolled.name) return;
      pk.selectedAbility = rolled.name;
      renderEconomyTab();
    },
    onBackToPickMon: () => {
      const pk = state.ecoActiveInvPicker;
      if (!pk) return;
      state.ecoActiveInvPicker = { kind: "pick_mon", invUid: pk.invUid, monQuery: "" };
      renderEconomyTab();
    },
    onConfirmInvApply: () => {
      const pk = state.ecoActiveInvPicker;
      if (!pk || pk.kind !== "confirm_mon") return;
      const entry = eco.inventory.find((x) => x.uid === pk.invUid);
      const mon = [...state.locke.team, ...state.locke.pc].find((m) => m.uid === pk.monUid);
      if (!entry || entry.used || !mon) return;
      const sp = state.byId.get(mon.speciesId);
      const abInfo = resolveMonAbilityOptions(mon, sp, {
        romMeta: state.bb2.romMeta,
        natDexToRom: bb2NatDexToRom,
        abilitiesByNum: state.abilitiesByNum,
        abilitiesByClean: state.abilitiesByClean,
      });
      const curClean = cleanLookupKey(abInfo.current.name);
      const itemLabel = entry.opened && entry.revealed?.name ? entry.revealed.name : entry.name;
      let editPayload = null;

      if (entry.action === "mint" && Number.isInteger(entry.natureId)) {
        if (Number(mon.nature) === Number(entry.natureId)) {
          showUiToast("Este Pokémon ya tiene esa naturaleza.", "warn");
          return;
        }
        mon.nature = entry.natureId;
        editPayload = { natureId: entry.natureId };
        entry.usedNote = `Naturaleza → ${NATURES[entry.natureId]?.es || ""}`;
      } else if (entry.action === "ability_capsule" || entry.action === "ability_patch") {
        const chosenRaw = String(pk.selectedAbility || "").trim();
        if (!chosenRaw || cleanLookupKey(chosenRaw) === curClean) {
          showUiToast("Elige una habilidad distinta a la actual.", "warn");
          return;
        }
        const chosenObj = state.abilitiesByClean.get(cleanLookupKey(chosenRaw));
        const chosenName = chosenObj?.name || chosenRaw;
        const chosenEs = chosenObj?.nameEs || chosenName;
        mon.ability = chosenName;
        mon.customAbility = "";
        editPayload = { abilityName: chosenName };
        entry.usedNote =
          entry.action === "ability_patch" ? `Oculta → ${chosenEs}` : `Habilidad → ${chosenEs}`;
      } else if (entry.action === "ability_capsule_blind") {
        let picked = null;
        if (abInfo.source === "rom" && abInfo.otherNormals.length > 0) {
          picked = abInfo.otherNormals[Math.floor(Math.random() * abInfo.otherNormals.length)];
        } else {
          picked = pickRandomValidAbility(state.abilities, [abInfo.current.name]);
        }
        if (!picked?.name) {
          showUiToast("No se encontró ninguna habilidad alternativa disponible.", "warn");
          return;
        }
        mon.ability = picked.name;
        mon.customAbility = "";
        editPayload = { abilityName: picked.name };
        entry.usedNote = `Habilidad → ${picked.nameEs || picked.name}`;
      } else if (entry.action === "ability_patch_blind") {
        let picked = null;
        if (abInfo.hiddenSlot && cleanLookupKey(abInfo.hiddenSlot.name) !== curClean) {
          picked = abInfo.hiddenSlot;
        } else {
          picked = pickRandomValidAbility(state.abilities, [abInfo.current.name]);
        }
        if (!picked?.name) {
          showUiToast("No se encontró ninguna habilidad alternativa disponible.", "warn");
          return;
        }
        mon.ability = picked.name;
        mon.customAbility = "";
        editPayload = { abilityName: picked.name };
        entry.usedNote = `Oculta → ${picked.nameEs || picked.name}`;
      } else {
        return;
      }

      // Persistir primero antes de sincronizar con Save BB2 para evitar desincronización
      entry.used = true;
      const monDisplayName = mon.nickname || sp?.name || mon.speciesId;
      pushEcoInvHistory(`Aplicaste ${itemLabel} a ${monDisplayName} (${entry.usedNote}).`);
      state.ecoActiveInvPicker = null;
      state.ecoRedeemGuide = buildRedemptionGuide("inv_applied_mon", {
        title: `✨ ${itemLabel} aplicado a ${monDisplayName}`,
        subtitle: entry.usedNote,
      });
      persistAndRefreshMeta();

      const appliedBb2 = editPayload ? bb2ApplyMonEditToSave(mon, editPayload) : false;
      if (!appliedBb2 && editPayload) {
        if (!Array.isArray(eco.pendingBb2Edits)) eco.pendingBb2Edits = [];
        eco.pendingBb2Edits.push({
          uid: makeLockeUid("ped"),
          speciesId: mon.speciesId,
          level: mon.level,
          nickname: mon.nickname || "",
          name: monDisplayName,
          ...editPayload,
          label: entry.usedNote,
        });
        if (eco.pendingBb2Edits.length > 25) eco.pendingBb2Edits = eco.pendingBb2Edits.slice(-25);
        persistAndRefreshMeta();
      }
      renderEconomyTab();
      if (state.activeTab === "team") renderTeamTab();
      showUiToast(
        appliedBb2
          ? `✨ ${entry.usedNote} (aplicado también en Save BB2)`
          : `✨ ${entry.usedNote}`,
        "success",
        3400
      );
    },

    // Minijuegos
    onSpinRoulette: () => {
      if (state.ecoRouletteSpinning) return;
      const curDay = ensureDailyReset(eco);
      if (eco.bonusSpins > 0) {
        eco.bonusSpins -= 1;
      } else if (eco.daily.lastFreeSpinDay !== curDay) {
        eco.daily.lastFreeSpinDay = curDay;
      } else {
        showUiToast("Sin tiradas hoy. Se resetea 1 gratis a las 00:00 o gana más en Misiones.", "warn", 3400);
        return;
      }
      const winner = rollRoulettePrize();
      const reel = [];
      for (let i = 0; i < 34; i++) {
        reel.push(ROULETTE_PRIZES[Math.floor(Math.random() * ROULETTE_PRIZES.length)]);
      }
      const winIndex = 24;
      reel[winIndex] = winner;
      state.ecoRouletteReel = reel;
      state.ecoRouletteOffsetPx = 0;
      state.ecoRouletteSpinning = true;
      state.ecoLastRouletteResult = "";
      state.ecoPendingRouletteWinner = winner;
      renderEconomyTab();

      requestAnimationFrame(() => {
        const track = $("eco-roulette-track");
        const stageW = track?.parentElement?.clientWidth || 700;
        const cardStride = 156;
        const targetOffset = -(winIndex * cardStride + 74 - stageW / 2 + 12);
        state.ecoRouletteOffsetPx = targetOffset;
        if (track) track.style.transform = `translateX(${targetOffset}px)`;
      });

      if (state.ecoRouletteTimer) clearTimeout(state.ecoRouletteTimer);
      state.ecoRouletteTimer = setTimeout(() => {
        settlePendingRoulette();
      }, 3300);
    },
    onBuyScratch: (qty) => {
      const cost = qty * (Number(eco.config.scratchCost) || 20);
      if (eco.coins < cost) {
        showUiToast(`Necesitas ₽ ${cost} para comprar ${qty} ticket(s).`, "warn");
        return;
      }
      eco.coins -= cost;
      eco.scratchTickets += qty;
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`Compraste ${qty} ticket(s) de Rasca y Gana.`, "success");
    },
    onUseScratch: () => {
      if (eco.scratchTickets <= 0) return;
      eco.scratchTickets -= 1;
      const rolled = rollScratchTicket();
      state.ecoScratchActive = {
        ...rolled,
        revealed: [false, false, false],
        allDone: false,
        resultText: "",
      };
      persistAndRefreshMeta();
      renderEconomyTab();
    },
    onScratchReveal: (idx) => {
      const sc = state.ecoScratchActive;
      if (!sc || sc.revealed[idx]) return;
      sc.revealed[idx] = true;
      if (sc.revealed.every(Boolean) && !sc.allDone) {
        sc.allDone = true;
        if (sc.won && sc.prize) {
          if (sc.prize.kind === "coins") {
            eco.coins += sc.prize.amount;
            sc.resultText = `🎉 ¡3× ${sc.prize.label}! Ganaste ₽ ${sc.prize.amount}`;
          } else {
            for (let i = 0; i < sc.prize.amount; i++) {
              const it = getShopItemById("random_comp");
              if (it) awardShopItemToInventory(it, "Rasca y Gana");
            }
            sc.resultText = `🎉 ¡3× ${sc.prize.label}! Ganaste ${sc.prize.amount} objeto(s) sorpresa`;
          }
          showUiToast(sc.resultText, "success");
        } else {
          sc.resultText = "Sin premio esta vez. ¡Suerte en el próximo ticket!";
        }
        persistAndRefreshMeta();
      }
      renderEconomyTab();
    },
    onScratchRevealAll: () => {
      const sc = state.ecoScratchActive;
      if (!sc) return;
      sc.revealed = [true, true, true];
      if (!sc.allDone) {
        sc.allDone = true;
        if (sc.won && sc.prize) {
          if (sc.prize.kind === "coins") {
            eco.coins += sc.prize.amount;
            sc.resultText = `🎉 ¡3× ${sc.prize.label}! Ganaste ₽ ${sc.prize.amount}`;
          } else {
            for (let i = 0; i < sc.prize.amount; i++) {
              const it = getShopItemById("random_comp");
              if (it) awardShopItemToInventory(it, "Rasca y Gana");
            }
            sc.resultText = `🎉 ¡3× ${sc.prize.label}! Ganaste ${sc.prize.amount} objeto(s) sorpresa`;
          }
          showUiToast(sc.resultText, "success");
        } else {
          sc.resultText = "Sin premio esta vez. ¡Suerte en el próximo ticket!";
        }
        persistAndRefreshMeta();
      }
      renderEconomyTab();
    },
    onSpinGacha: () => {
      const cost = Number(eco.config.gachaCost) || 20;
      if (eco.gachaPool.remaining <= 0) {
        showUiToast("El Gachapón está vacío. Pulsa 'Reponer cápsulas'.", "warn");
        return;
      }
      if (eco.coins < cost) {
        showUiToast(`Necesitas ₽ ${cost} para girar el Gachapón.`, "warn");
        return;
      }
      eco.coins -= cost;
      eco.gachaPool.remaining = Math.max(0, eco.gachaPool.remaining - 1);
      const drop = rollGachaCapsule();
      eco.gachaLetters[drop.letter] = (Number(eco.gachaLetters[drop.letter]) || 0) + 1;
      state.ecoLastGacha = drop;
      persistAndRefreshMeta();
      syncEconomySharedToRoom();
      renderEconomyTab();
      showUiToast(drop.isMasterBall ? "💜 ¡Master Ball S!" : `🔮 Cápsula letra ${drop.letter}`, "success");
    },
    onRefillGacha: () => {
      eco.gachaPool.remaining = eco.gachaPool.total;
      persistAndRefreshMeta();
      syncEconomySharedToRoom();
      renderEconomyTab();
      showUiToast("Gachapón repuesto al completo.", "info");
    },
    onGachaExchange: (letter) => {
      const meta = GACHAPON_LETTERS.find((x) => x.letter === letter);
      if (!meta || (eco.gachaLetters[letter] || 0) <= 0) return;
      eco.gachaLetters[letter] -= 1;
      eco.coins += meta.coins;
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`Cambiada letra ${letter} → +₽ ${meta.coins}`, "success");
    },
    onGachaFuse: (letter) => {
      const idx = GACHAPON_LETTERS.findIndex((x) => x.letter === letter);
      const ratio = Math.max(2, Number(eco.config.gachaFusionRatio) || 3);
      if (idx === -1 || idx >= GACHAPON_LETTERS.length - 1) return;
      if ((eco.gachaLetters[letter] || 0) < ratio) return;
      const next = GACHAPON_LETTERS[idx + 1].letter;
      eco.gachaLetters[letter] -= ratio;
      eco.gachaLetters[next] = (Number(eco.gachaLetters[next]) || 0) + 1;
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`Fusionadas ${ratio}× ${letter} → 1× ${next}`, "success");
    },

    // Misiones & Reto Diario
    onMissionsView: (v) => {
      state.ecoMissionsView = v === "daily" ? "daily" : "missions";
      renderEconomyTab();
    },
    onMissionsFilter: (f) => {
      state.ecoMissionsFilter = f;
      state.ecoShowCompletedMissions = f === "all";
      renderEconomyTab();
    },
    onMissionsQuery: (q) => {
      state.ecoMissionsQuery = q;
      const pos = $("eco-missions-search")?.selectionStart ?? q.length;
      renderEconomyTab();
      const inp = $("eco-missions-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    },
    onClaimAllMissions: () => {
      let totalClaimed = 0;
      let totalCoins = 0;
      let totalSpins = 0;
      let totalItems = 0;
      let guard = 0;
      while (guard < 60) {
        guard += 1;
        const ready = evaluateAutoMissions(state.locke, state.byId).filter((r) => r.claimable);
        if (ready.length === 0) break;
        for (const row of ready) {
          const rw = row.mission.reward;
          if (rw.kind === "coins") {
            eco.coins += rw.amount;
            totalCoins += rw.amount;
          } else if (rw.kind === "spins") {
            eco.bonusSpins += rw.amount;
            totalSpins += rw.amount;
          } else if (rw.kind === "shop") {
            const it = getShopItemById(rw.shopId);
            if (it) {
              for (let i = 0; i < (rw.amount || 1); i++) {
                awardShopItemToInventory(it, `Misión: ${row.mission.title}`);
                totalItems += 1;
              }
            }
          }
          if (row.mission.id === "am_clean_streak") {
            eco.cleanStreakClaimedCount += 1;
          } else if (row.mission.repeatable && Number(row.mission.repeatStep) > 0) {
            if (!eco.repeatableClaims || typeof eco.repeatableClaims !== "object") eco.repeatableClaims = {};
            eco.repeatableClaims[row.mission.id] = (Number(eco.repeatableClaims[row.mission.id]) || 0) + 1;
          } else {
            eco.autoMissionsClaimed[row.mission.id] = true;
          }
          totalClaimed += 1;
        }
      }
      const badgeCnt = Array.isArray(state.locke.tracker?.badges) ? state.locke.tracker.badges.filter(Boolean).length : 0;
      const leagueReward = Number(eco.config.coinsPerLeague) || 0;
      if (badgeCnt >= 8 && !eco.leagueRewarded && leagueReward > 0) {
        eco.leagueRewarded = true;
        eco.coins += leagueReward;
        totalCoins += leagueReward;
        totalClaimed += 1;
      }
      if (totalClaimed === 0) return;
      const parts = [];
      if (totalCoins > 0) parts.push(`+₽ ${totalCoins}`);
      if (totalSpins > 0) parts.push(`+${totalSpins} tirada(s)`);
      if (totalItems > 0) parts.push(`+${totalItems} objeto(s)`);
      recordLockeEvent("mission", `Canjeó ${totalClaimed} misión(es) en lote`, parts.join(" · "));
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🎁 ¡${totalClaimed} misión(es) canjeadas! ${parts.join(" · ")}`, "success", 4200);
    },
    onToggleCompletedMissions: (checked) => {
      state.ecoShowCompletedMissions = checked;
      state.ecoMissionsFilter = checked ? "all" : "pending";
      renderEconomyTab();
    },
    onClaimMission: (missionId) => {
      const row = evaluateAutoMissions(state.locke, state.byId).find((r) => r.mission.id === missionId);
      if (!row || !row.claimable) return;
      const rw = row.mission.reward;
      if (rw.kind === "coins") {
        eco.coins += rw.amount;
        state.ecoRedeemGuide = buildRedemptionGuide("mission_coins", {
          amount: rw.amount,
          title: `Misión completada: ${row.mission.title}`,
          shopTarget: row.mission.shopTarget || null,
        });
      } else if (rw.kind === "spins") {
        eco.bonusSpins += rw.amount;
        state.ecoRedeemGuide = buildRedemptionGuide("mission_spins", {
          amount: rw.amount,
        });
      } else if (rw.kind === "shop") {
        const it = getShopItemById(rw.shopId);
        if (it) {
          for (let i = 0; i < (rw.amount || 1); i++) awardShopItemToInventory(it, `Misión: ${row.mission.title}`);
          state.ecoRedeemGuide = buildRedemptionGuide(it.instant ? "instant_item" : "shop_item", {
            item: it,
            source: `Misión: ${row.mission.title}`,
          });
        }
      }
      if (missionId === "am_clean_streak") {
        eco.cleanStreakClaimedCount += 1;
      } else if (row.mission.repeatable && Number(row.mission.repeatStep) > 0) {
        if (!eco.repeatableClaims || typeof eco.repeatableClaims !== "object") {
          eco.repeatableClaims = {};
        }
        eco.repeatableClaims[missionId] = (Number(eco.repeatableClaims[missionId]) || 0) + 1;
      } else {
        eco.autoMissionsClaimed[missionId] = true;
      }
      recordLockeEvent("mission", `Canjeó misión: ${row.mission.title}`, rw.label);
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🎁 ¡Recompensa recibida: ${rw.label}!`, "success", 3400);
    },
    onDailyMode: (md) => {
      state.ecoDailyMode = md;
      renderEconomyTab();
    },
    onPixelColorToggle: (checked) => {
      state.ecoPixelColor = checked;
      renderEconomyTab();
    },
    onDailyGuess: (sp) => {
      if (!sp) return;
      const modeState = eco.dailyChallenge.modes[state.ecoDailyMode];
      if (!modeState || modeState.solved || modeState.guesses.includes(sp.id)) return;
      modeState.guesses.push(sp.id);
      if (curTarget && sp.id === curTarget.id) {
        modeState.solved = true;
        showUiToast(`🎉 ¡Acertaste ${sp.name}!`, "success");
      }
      persistAndRefreshMeta();
      renderEconomyTab();
    },
    onClaimDaily: () => {
      const dc = eco.dailyChallenge;
      const allSolved = ["classic", "pixel", "pokedex", "silhouette"].every((k) => dc.modes[k]?.solved);
      if (!allSolved || dc.claimed) return;
      dc.claimed = true;
      eco.dailyCompletedCount = (Number(eco.dailyCompletedCount) || 0) + 1;
      const reward = Number(eco.config.coinsPerDaily) || 10;
      eco.coins += reward;
      state.ecoRedeemGuide = buildRedemptionGuide("daily_coins", {
        amount: reward,
        title: "Reto Diario 4/4 completado",
      });
      recordLockeEvent("mission", "Completó el Reto Diario (4/4)", `+₽ ${reward}`);
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🎁 ¡Reto Diario 4/4 completado! +₽ ${reward}`, "success", 3500);
    },
    onClaimLeague: () => {
      const badgeCnt = Array.isArray(state.locke.tracker?.badges) ? state.locke.tracker.badges.filter(Boolean).length : 0;
      const reward = Number(eco.config.coinsPerLeague) || 0;
      if (badgeCnt < 8 || eco.leagueRewarded || reward <= 0) return;
      eco.leagueRewarded = true;
      eco.coins += reward;
      state.ecoRedeemGuide = buildRedemptionGuide("league_coins", {
        amount: reward,
        title: "¡Liga Pokémon completada (8/8 medallas)!",
      });
      recordLockeEvent("badge", "¡Completó las 8 medallas de la Liga Pokémon!", `+₽ ${reward}`);
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🏆 ¡Liga Pokémon reclamada! +₽ ${reward}`, "success", 3800);
    },

    // Intercambios
    onTradeMode: (tm) => {
      state.ecoTradeMode = tm;
      renderEconomyTab();
    },
    onProposeDirectOnline: async (peerSlug) => {
      if (!state.fbClient) return;
      const peer = state.fbRoomData?.players?.[peerSlug];
      if (!peer) return;
      const tid = makeLockeUid("tr");
      const tradeObj = {
        id: tid,
        kind: "direct",
        status: "open",
        fromSlug: state.fbClient.playerSlug,
        fromName: state.fbClient.playerName,
        toSlug: peerSlug,
        toName: peer.name || peerSlug,
        fromMon: null,
        toMon: null,
        fromConfirmed: false,
        toConfirmed: false,
        fromApplied: false,
        toApplied: false,
        createdAt: Date.now(),
        expiresAt: Date.now() + 15 * 60 * 1000,
      };
      await state.fbClient.putTrade?.(tid, tradeObj);
      renderEconomyTab();
      showUiToast(`Propuesta enviada a ${peer.name || peerSlug}.`, "success");
    },
    onUpdateTradeOffer: async (tradeId, monUid) => {
      if (!state.fbClient) return;
      const t = state.fbRoomData?.trades?.[tradeId];
      if (!t) return;
      const isFromMe = t.fromSlug === state.fbClient.playerSlug;
      const mon = monUid ? [...state.locke.team, ...state.locke.pc].find((m) => m.uid === monUid) || null : null;
      const fields = isFromMe
        ? { fromMon: mon, fromConfirmed: false, toConfirmed: false }
        : { toMon: mon, fromConfirmed: false, toConfirmed: false };
      await state.fbClient.patchTradeFields?.(tradeId, fields);
      renderEconomyTab();
    },
    onConfirmTrade: async (tradeId) => {
      if (!state.fbClient) return;
      const t = state.fbRoomData?.trades?.[tradeId];
      if (!t) return;
      if (getAvailableTradeTokens(eco, "direct") <= 0) {
        showUiToast("No tienes tokens de intercambio directo ni generales.", "warn");
        return;
      }
      const isFromMe = t.fromSlug === state.fbClient.playerSlug;
      const myOffer = isFromMe ? t.fromMon : t.toMon;
      if (myOffer && ![...state.locke.team, ...state.locke.pc].some((m) => m.uid === myOffer.uid)) {
        showUiToast("Tu Pokémon ofrecido ya no está en Equipo ni PC.", "warn");
        return;
      }
      const fields = isFromMe ? { fromConfirmed: true } : { toConfirmed: true };
      await state.fbClient.patchTradeFields?.(tradeId, fields);
      renderEconomyTab();
    },
    onCancelTrade: async (tradeId) => {
      if (!state.fbClient) return;
      await state.fbClient.deleteTrade?.(tradeId);
      renderEconomyTab();
      showUiToast("Intercambio cancelado.", "info");
    },
    onPickLocalTradeReceive: (sp) => {
      state.ecoLocalTradeReceiveSp = sp;
    },
    onCompleteLocalDirectTrade: (giveUid, recvText, recvLv) => {
      const giveMon = [...state.locke.team, ...state.locke.pc].find((m) => m.uid === giveUid);
      const recvSp = state.ecoLocalTradeReceiveSp || searchPokemon(state.pokemon, recvText, 1)[0];
      if (!giveMon || !recvSp) {
        showUiToast("Elige tu Pokémon y el Pokémon que recibes.", "warn");
        return;
      }
      if (!consumeTradeToken(eco, "direct", false)) {
        showUiToast("No tienes tokens de intercambio directo ni generales.", "warn");
        return;
      }
      removeLivingMonByUid(giveMon.uid);
      const newMon = createEmptyMon(recvSp, recvLv, { route: "Intercambio Directo" });
      addLivingMon(newMon);
      eco.tradeStats.directCompleted += 1;
      const gaveSp = state.byId.get(giveMon.speciesId);
      pushEcoTradeHistory(`Intercambio directo local: ${gaveSp?.name || giveMon.speciesId} ↔ ${recvSp.name} Nv.${recvLv}`);
      state.ecoLocalTradeReceiveSp = null;
      recordLockeEvent("info", `Intercambio directo: ${gaveSp?.name || giveMon.speciesId} ↔ ${recvSp.name}`);
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🤝 Intercambio completado: recibiste ${recvSp.name} Nv.${recvLv}`, "success");
    },
    onMysteryTrade: (monUid) => {
      const mon = [...state.locke.team, ...state.locke.pc].find((m) => m.uid === monUid);
      if (!mon) return;
      if (!consumeTradeToken(eco, "mystery", false)) {
        showUiToast("No tienes tokens de Intercambio Misterioso ni generales.", "warn");
        return;
      }
      const gaveSp = state.byId.get(mon.speciesId);
      const gaveInfo = {
        speciesId: mon.speciesId,
        level: mon.level,
        nickname: mon.nickname || "",
        name: mon.nickname || gaveSp?.name || mon.speciesId,
      };
      const maxGen = getMaxGenForGameId(state.locke.tracker.gameId);
      const received = rollMysteryTradeMon(mon, state.pokemon, state.byId, state.moves, eco.config.mysteryPoolMode, maxGen);
      removeLivingMonByUid(mon.uid);
      addLivingMon(received);
      const gotSp = state.byId.get(received.speciesId);
      eco.tradeStats.mysteryCompleted += 1;
      state.ecoLastMysteryResult = {
        gaveName: gaveInfo.name,
        gotName: gotSp?.name || received.speciesId,
        got: received,
      };
      pushEcoTradeHistory(`Intercambio Misterioso: ${state.ecoLastMysteryResult.gaveName} → ${state.ecoLastMysteryResult.gotName} Nv.${received.level}`);
      recordLockeEvent("info", `Intercambio Misterioso: ${state.ecoLastMysteryResult.gaveName} → ${state.ecoLastMysteryResult.gotName} Nv.${received.level}`);
      const appliedBb2 = bb2ApplyMysterySwapToSave(gaveInfo, received);
      if (!appliedBb2) {
        state.bb2.pendingMysterySwap = { gaveInfo, receivedMon: received };
      }
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(
        appliedBb2
          ? `🎲 ¡${state.ecoLastMysteryResult.gotName} Nv.${received.level} aplicado en tu Save BB2! Descárgalo en Locke → Save.`
          : `🎲 ¡Recibiste ${state.ecoLastMysteryResult.gotName} Nv.${received.level}! Carga tu .sav en Locke → Save para aplicarlo al juego.`,
        "success",
        4200
      );
    },
    onDonateMon: async (monUid, targetSlug, isCardFree) => {
      const mon = [...state.locke.team, ...state.locke.pc].find((m) => m.uid === monUid);
      if (!mon) return;
      if (state.locke.team.length + state.locke.pc.length <= 1) {
        showUiToast("No puedes donar tu último Pokémon.", "warn");
        return;
      }
      if (!consumeTradeToken(eco, "direct", isCardFree)) {
        showUiToast("No tienes tokens para donar (marca la casilla si cumple carta Generoso/Altruista).", "warn");
        return;
      }
      const sp = state.byId.get(mon.speciesId);
      removeLivingMonByUid(mon.uid);
      eco.tradeStats.donationsSent += 1;
      const targetName =
        state.fbRoomData?.players?.[targetSlug]?.name || (targetSlug === "local_peer" ? "Colega" : targetSlug);
      if (state.fbClient && targetSlug && targetSlug !== "local_peer") {
        const tid = makeLockeUid("don");
        await state.fbClient.putTrade?.(tid, {
          id: tid,
          kind: "donation",
          status: "open",
          fromSlug: state.fbClient.playerSlug,
          fromName: state.fbClient.playerName,
          toSlug: targetSlug,
          toName: targetName,
          mon,
          freeCard: isCardFree,
          createdAt: Date.now(),
        });
      }
      pushEcoTradeHistory(`Donaste ${sp?.name || mon.speciesId} Nv.${mon.level} a ${targetName}${isCardFree ? " (carta gratis)" : ""}`);
      recordLockeEvent("info", `Donó ${sp?.name || mon.speciesId} a ${targetName}${isCardFree ? " (carta)" : ""}`);
      persistAndRefreshMeta();
      renderEconomyTab();
      showUiToast(`🎁 Donado ${sp?.name || mon.speciesId} a ${targetName}.`, "success");
    },
  });
}

function settlePendingRoulette() {
  const winner = state.ecoPendingRouletteWinner;
  if (!winner) return;
  state.ecoPendingRouletteWinner = null;
  if (state.ecoRouletteTimer) {
    clearTimeout(state.ecoRouletteTimer);
    state.ecoRouletteTimer = null;
  }
  state.ecoRouletteSpinning = false;
  state.ecoLastRouletteResult = winner.name;
  const shopItem = getShopItemById(winner.shopId);
  if (shopItem) {
    awardShopItemToInventory(shopItem, "Ruleta Diaria");
    state.ecoRedeemGuide = buildRedemptionGuide(shopItem.instant ? "instant_item" : "shop_item", {
      item: shopItem,
      source: "Ruleta Diaria",
    });
  }
  persistAndRefreshMeta();
  if (state.activeTab === "economy") renderEconomyTab();
  showUiToast(`🎰 ¡Ganaste ${winner.name}!`, "success", 3400);
}

function initEconomyTimers() {
  $("btn-team-goto-trades")?.addEventListener("click", () => {
    state.ecoSubtab = "trades";
    switchTab("economy");
  });
  if (!state.ecoUnloadBound) {
    state.ecoUnloadBound = true;
    window.addEventListener("beforeunload", settlePendingRoulette);
  }
  if (state.ecoUtcTimer) clearInterval(state.ecoUtcTimer);
  state.ecoUtcTimer = setInterval(() => {
    if (state.activeTab === "economy") {
      const cd = $("eco-utc-countdown");
      if (cd) cd.textContent = getUtcResetCountdown();
    }
  }, 1000);
}

/* =========================================================
 * MODALS & INITIALIZATION
 * ========================================================= */

function initTypeChartModal() {
  const t1Sel = $("tester-type1");
  const t2Sel = $("tester-type2");
  const opts = TYPES_ORDER.map(
    (t) => `<option value="${t}">${TYPE_META[t].es} (${t})</option>`
  ).join("");
  t1Sel.innerHTML = opts;
  t2Sel.innerHTML = `<option value="">Ninguno (Monotipo)</option>${opts}`;
  t1Sel.value = "Steel";
  t2Sel.value = "Fairy";

  const updateTester = () => {
    const types =
      t2Sel.value && t2Sel.value !== t1Sel.value ? [t1Sel.value, t2Sel.value] : [t1Sel.value];
    const map = computeTypeDefenses(state.typeChart, types);
    $("tester-output").innerHTML = renderDefenseBucketsHtml(map);
  };

  t1Sel.addEventListener("change", updateTester);
  t2Sel.addEventListener("change", updateTester);
  updateTester();

  const headerCells = TYPES_ORDER.map((t) => {
    const m = TYPE_META[t];
    return `<th style="background:${m.color};color:${m.text}" title="${m.es}">${m.short}</th>`;
  }).join("");

  const bodyRows = TYPES_ORDER.map((atk) => {
    const am = TYPE_META[atk];
    const cells = TYPES_ORDER.map((def) => {
      const mult = state.typeChart[atk]?.[def] ?? 1;
      const label = mult === 1 ? "·" : formatMultiplier(mult).replace("×", "");
      const cls =
        mult === 2 ? "mult-2" : mult === 0.5 ? "mult-half" : mult === 0 ? "mult-0" : "mult-1";
      return `<td class="${cls}" title="${am.es} → ${TYPE_META[def].es}: ${formatMultiplier(mult)}">${label}</td>`;
    }).join("");
    return `<tr><th class="row-head" style="background:${am.color};color:${am.text}">${am.es}</th>${cells}</tr>`;
  }).join("");

  $("full-type-chart").innerHTML = `
    <table class="matrix-18">
      <thead><tr><th class="row-head">Atq \\ Def</th>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;
}

function populateAllSelects() {
  const typeOpts = TYPES_ORDER.map(
    (t) => `<option value="${t}">${TYPE_META[t].es}</option>`
  ).join("");
  $("filter-type1").insertAdjacentHTML("beforeend", typeOpts);
  $("filter-type2").insertAdjacentHTML("beforeend", typeOpts);
  $("pc-type-filter")?.insertAdjacentHTML("beforeend", typeOpts);

  $("override-type1").innerHTML = typeOpts;
  $("override-type2").innerHTML = `<option value="">2º Tipo: Ninguno</option>${typeOpts}`;
  $("dmg-def-type1").innerHTML = typeOpts;
  $("dmg-def-type2").innerHTML = `<option value="">2º Tipo: Ninguno</option>${typeOpts}`;
  $("dmg-move-type").innerHTML = typeOpts;
  $("edit-mon-type1").innerHTML = typeOpts;
  $("edit-mon-type2").innerHTML = `<option value="">2º Tipo: Ninguno</option>${typeOpts}`;
  $("edit-mon-tera").innerHTML = `<option value="">Automático (1er Tipo)</option>${typeOpts}`;
  if ($("pstb-tera")) {
    $("pstb-tera").innerHTML = `<option value="">Auto</option>${typeOpts}`;
  }

  const abOpts = Object.entries(DEFENSIVE_ABILITIES)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.es)} (${escapeHtml(k)})</option>`)
    .join("");
  $("override-ability").innerHTML = `<option value="">Habilidad: Normal (sin override)</option>${abOpts}`;
  $("dmg-def-ability").innerHTML = `<option value="">Habilidad def.: Estándar</option>${abOpts}`;
  $("edit-mon-ability").innerHTML = `<option value="">Sin override defensivo</option>${abOpts}`;

  const itemOpts = COMPETITIVE_ITEMS.map(
    (it) => `<option value="${it.id}">${escapeHtml(it.name)}</option>`
  ).join("");
  $("item-select").innerHTML = itemOpts;

  const natOpts = NATURES.map((n) => {
    const mod = n.up ? ` (+${n.up.toUpperCase()} / -${n.down.toUpperCase()})` : " (Neutra)";
    return `<option value="${n.id}">${escapeHtml(n.es)} / ${escapeHtml(n.en)}${mod}</option>`;
  }).join("");
  $("edit-mon-nature").innerHTML = natOpts;

  const stageOpts = STAT_STAGES.map(
    (st) => `<option value="${st.stage}">${escapeHtml(st.label)}</option>`
  ).join("");
  $("stage-select").innerHTML = stageOpts;
  $("spd-my-stage").innerHTML = stageOpts;
  $("spd-rival-stage").innerHTML = stageOpts;
  $("dmg-atk-stage").innerHTML = stageOpts;
  $("dmg-def-stage").innerHTML = stageOpts;

  $("tracker-game-select").innerHTML = GAME_TEMPLATES.map(
    (g) => `<option value="${g.id}">${escapeHtml(g.name)}</option>`
  ).join("");

  const gyBoxSel = $("save-gy-box");
  for (let b = 1; b <= 40; b++) {
    gyBoxSel.insertAdjacentHTML("beforeend", `<option value="${b}">Caja ${b}</option>`);
  }
  gyBoxSel.value = String(state.locke.saveConfig.graveyardBox || 0);
}

function openModal(id) {
  $(id).classList.remove("hidden");
}

function closeModal(id) {
  $(id).classList.add("hidden");
}

function bindEvents() {
  // Two-level minimalist navigation
  $("primary-nav")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-section]");
    if (!btn) return;
    const sec = btn.dataset.section;
    if (sec === "home") switchTab("home");
    else if (sec === "changelog") switchTab("changelog");
    else if (sec === "champions") switchTab("champions", { champView: state.champions.subview });
    else if (sec === "locke") switchTab(state.lastLockeTab || "dashboard");
    else if (sec === "wiki") switchTab(state.lastWikiTab || "pokedex");
  });

  $("subnav-bar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    const ecoSubtab = btn.dataset.ecoSubtab || undefined;
    const champView = btn.dataset.champView || undefined;
    const opts = ecoSubtab ? { ecoSubtab } : champView ? { champView } : undefined;
    switchTab(btn.dataset.tab, opts);
  });

  $("topbar-room-btn")?.addEventListener("click", () => switchTab("social"));
  $("topbar-profile-btn")?.addEventListener("click", () => switchTab("economy", { ecoSubtab: "shop" }));

  // Global Search
  const searchInput = $("global-search");
  const searchDd = $("search-dropdown");
  const searchClear = $("search-clear");

  const closeDd = () => {
    searchDd.classList.add("hidden");
    state.ddActiveIndex = -1;
  };

  const pickFromDd = (poke) => {
    if (!poke) return;
    searchInput.value = "";
    searchClear.classList.add("hidden");
    closeDd();
    switchTab("pokedex");
    selectPokemon(poke.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim();
    searchClear.classList.toggle("hidden", q.length === 0);
    if (!q) {
      closeDd();
      return;
    }
    state.ddResults = searchPokemon(state.pokemon, q, 14);
    state.ddActiveIndex = state.ddResults.length > 0 ? 0 : -1;
    renderDropdown(searchDd, state.ddResults, state.ddActiveIndex, pickFromDd);
  });

  searchInput.addEventListener("keydown", (e) => {
    if (searchDd.classList.contains("hidden")) return;
    if (e.key === "ArrowDown" && state.ddResults.length > 0) {
      e.preventDefault();
      state.ddActiveIndex = (state.ddActiveIndex + 1) % state.ddResults.length;
      renderDropdown(searchDd, state.ddResults, state.ddActiveIndex, pickFromDd);
    } else if (e.key === "ArrowUp" && state.ddResults.length > 0) {
      e.preventDefault();
      state.ddActiveIndex = (state.ddActiveIndex - 1 + state.ddResults.length) % state.ddResults.length;
      renderDropdown(searchDd, state.ddResults, state.ddActiveIndex, pickFromDd);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pickFromDd(state.ddResults[state.ddActiveIndex >= 0 ? state.ddActiveIndex : 0]);
    } else if (e.key === "Escape") {
      closeDd();
    }
  });

  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    searchClear.classList.add("hidden");
    closeDd();
    searchInput.focus();
  });

  document.addEventListener("click", (e) => {
    if (!$("search-wrap").contains(e.target)) closeDd();
  });

  document.addEventListener("keydown", (e) => {
    const inField = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if ((e.key === "/" && !inField) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault();
      if (state.activeTab !== "pokedex") switchTab("pokedex");
      searchInput.focus();
      searchInput.select();
    } else if (e.key === "Escape") {
      if (isUiDialogOpen()) return;
      closeModal("compare-modal");
      closeModal("typechart-modal");
      closeModal("mon-edit-modal");
      closeDd();
      document.querySelectorAll(".pkx-menu.open").forEach((m) => m.classList.remove("open"));
    } else if (!inField && state.activeTab === "save" && state.bb2.save && state.bb2.rightView === "box") {
      if (e.key === "ArrowLeft") $("pkx-box-prev")?.click();
      else if (e.key === "ArrowRight") $("pkx-box-next")?.click();
    }
  });

  const scrollTopBtn = $("btn-scroll-top");
  if (scrollTopBtn) {
    const syncScrollBtn = () => scrollTopBtn.classList.toggle("is-visible", window.scrollY > 340);
    window.addEventListener("scroll", syncScrollBtn, { passive: true });
    scrollTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    syncScrollBtn();
  }

  // Pokédex tab bindings
  $("form-switcher").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-form-id]");
    if (btn) selectPokemon(btn.dataset.formId);
  });

  $("det-evo").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-select-id]");
    if (btn) selectPokemon(btn.dataset.selectId);
  });

  $("catalog-grid").addEventListener("click", (e) => {
    const card = e.target.closest("[data-select-id]");
    if (card) {
      selectPokemon(card.dataset.selectId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  $("btn-animated").addEventListener("click", () => {
    state.animated = !state.animated;
    renderDetail();
  });

  $("btn-shiny").addEventListener("click", () => {
    state.shiny = !state.shiny;
    renderDetail();
  });

  $("btn-dynamax").addEventListener("click", () => {
    if (!canDynamax(state.current)) return;
    state.dynamax = !state.dynamax;
    renderDetail();
  });

  $("btn-add-to-team").addEventListener("click", () => {
    if (!state.current) return;
    addSpeciesToLocation(state.current, "team");
    switchTab("team");
  });

  $("btn-add-to-pc").addEventListener("click", () => {
    if (!state.current) return;
    addSpeciesToLocation(state.current, "pc");
    switchTab("team");
  });

  // Override Randomizer controls
  const onOverrideChange = () => {
    state.overrideType1 = $("override-type1").value;
    state.overrideType2 = $("override-type2").value;
    state.overrideAbility = $("override-ability").value;
    renderDetail();
  };
  $("override-type1").addEventListener("change", onOverrideChange);
  $("override-type2").addEventListener("change", onOverrideChange);
  $("override-ability").addEventListener("change", onOverrideChange);

  $("btn-override-reset").addEventListener("click", () => {
    if (!state.current) return;
    delete state.locke.randomizerOverrides[`sp:${state.current.id}`];
    persistAndRefreshMeta();
    loadOverridesForSpecies(state.current);
    renderDetail();
  });

  $("btn-override-save").addEventListener("click", () => {
    if (!state.current) return;
    const eff = getEffectiveDetailTypes(state.current);
    state.locke.randomizerOverrides[`sp:${state.current.id}`] = {
      types: eff,
      ability: state.overrideAbility,
    };
    persistAndRefreshMeta();
    renderDetail();
  });

  // Stats controls
  document.querySelectorAll(".seg-btn[data-level]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.calcLevel = Number(btn.dataset.level);
      document
        .querySelectorAll(".seg-btn[data-level]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      if (state.current) renderStatsTable(state.current);
    });
  });

  $("item-select").addEventListener("change", (e) => {
    state.selectedItem = e.target.value;
    if (state.current) renderStatsTable(state.current);
  });

  $("stage-select").addEventListener("change", (e) => {
    state.statStage = Number(e.target.value);
    if (state.current) renderStatsTable(state.current);
  });

  // Catalog Filters
  $("category-tabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".cat-tab");
    if (!tab) return;
    state.catalogCategory = tab.dataset.cat;
    state.catalogLimit = state.catalogPageSize;
    document
      .querySelectorAll(".cat-tab")
      .forEach((t) => t.classList.toggle("active", t === tab));
    renderCatalog();
  });

  $("filter-type1").addEventListener("change", (e) => {
    state.catalogType1 = e.target.value;
    state.catalogLimit = state.catalogPageSize;
    renderCatalog();
  });

  $("filter-type2").addEventListener("change", (e) => {
    state.catalogType2 = e.target.value;
    state.catalogLimit = state.catalogPageSize;
    renderCatalog();
  });

  $("filter-sort").addEventListener("change", (e) => {
    state.catalogSort = e.target.value;
    state.catalogLimit = state.catalogPageSize;
    renderCatalog();
  });

  $("btn-load-more").addEventListener("click", () => {
    state.catalogLimit += state.catalogPageSize;
    renderCatalog();
  });

  $("btn-clear-catalog-filters")?.addEventListener("click", () => {
    state.catalogCategory = "all";
    state.catalogType1 = "";
    state.catalogType2 = "";
    state.catalogSort = "num";
    state.catalogLimit = state.catalogPageSize;
    $("filter-type1").value = "";
    $("filter-type2").value = "";
    $("filter-sort").value = "num";
    document.querySelectorAll("#category-tabs .cat-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.cat === "all");
    });
    renderCatalog();
  });

  $("btn-random").addEventListener("click", () => {
    const rand = state.pokemon[Math.floor(Math.random() * state.pokemon.length)];
    if (rand) {
      switchTab("pokedex");
      selectPokemon(rand.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  $("brand-home").addEventListener("click", (e) => {
    e.preventDefault();
    switchTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("btn-theme").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    $("btn-theme").innerHTML = next === "dark" ? rfIcon("moon") : rfIcon("sun");
  });

  // Modals: Type Chart & Compare (2/3 Pokémon)
  $("btn-typechart").addEventListener("click", () => openModal("typechart-modal"));
  $("btn-combat-typechart").addEventListener("click", () => openModal("typechart-modal"));

  const openCompareWithCurrent = () => {
    state.compareA = state.current || state.byId.get("bulbasaur");
    if (!state.compareB || state.compareB.id === state.compareA.id) {
      state.compareB = state.byId.get("garchomp") || state.byId.get("charizard");
    }
    if (!state.compareC) {
      state.compareC = state.byId.get("gyarados") || state.byId.get("gardevoir");
    }
    $("compare-search-a").value = state.compareA?.name || "";
    $("compare-search-b").value = state.compareB?.name || "";
    $("compare-search-c").value = state.compareC?.name || "";
    renderCompare();
    openModal("compare-modal");
  };

  $("btn-open-compare").addEventListener("click", openCompareWithCurrent);
  $("btn-compare-this").addEventListener("click", openCompareWithCurrent);

  $("btn-toggle-c").addEventListener("click", () => {
    state.compareUseC = !state.compareUseC;
    $("compare-pick-c").classList.toggle("hidden", !state.compareUseC);
    $("compare-selectors-grid").classList.toggle("cols-3", state.compareUseC);
    $("btn-toggle-c").textContent = state.compareUseC ? "− Quitar 3º Pokémon" : "+ Añadir 3º Pokémon";
    renderCompare();
  });

  $("btn-cmp-swap").addEventListener("click", () => {
    const tmp = state.compareA;
    state.compareA = state.compareB;
    state.compareB = tmp;
    $("compare-search-a").value = state.compareA?.name || "";
    $("compare-search-b").value = state.compareB?.name || "";
    renderCompare();
  });

  document.querySelectorAll(".seg-btn[data-cmp-level]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.compareLevel = Number(btn.dataset.cmpLevel);
      document
        .querySelectorAll(".seg-btn[data-cmp-level]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      renderCompare();
    });
  });

  $("compare-result").addEventListener("click", (e) => {
    const pill = e.target.closest("[data-cmp-form]");
    if (!pill) return;
    const fp = state.byId.get(pill.dataset.cmpForm);
    if (!fp) return;
    const side = pill.dataset.cmpSide;
    if (side === "A") {
      state.compareA = fp;
      $("compare-search-a").value = fp.name;
    } else if (side === "B") {
      state.compareB = fp;
      $("compare-search-b").value = fp.name;
    } else {
      state.compareC = fp;
      $("compare-search-c").value = fp.name;
    }
    renderCompare();
  });

  setupCompareSearch("compare-search-a", "compare-dd-a", "cmp-clear-a", "A");
  setupCompareSearch("compare-search-b", "compare-dd-b", "cmp-clear-b", "B");
  setupCompareSearch("compare-search-c", "compare-dd-c", "cmp-clear-c", "C");

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    if (backdrop.id === "ui-dialog-modal") return;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.add("hidden");
    });
  });

  /* TAB 2: TEAM / PC / GRAVEYARD EVENTS */
  attachAutocomplete($("team-add-search"), $("team-add-dd"), (sp) => {
    state.teamAddSpecies = sp;
    $("team-add-search").value = sp.name;
  });

  $("btn-team-add").addEventListener("click", () => {
    let sp = state.teamAddSpecies;
    if (!sp) {
      const res = searchPokemon(state.pokemon, $("team-add-search").value.trim(), 1);
      sp = res[0];
    }
    if (!sp) return;
    addSpeciesToLocation(
      sp,
      $("team-add-dest").value,
      Number($("team-add-level").value) || 15,
      $("team-add-nick").value.trim(),
      $("team-add-route").value.trim()
    );
    state.teamAddSpecies = null;
    $("team-add-search").value = "";
    $("team-add-nick").value = "";
    $("team-add-route").value = "";
    renderTeamTab();
  });

  $("btn-team-export-txt")?.addEventListener("click", () => {
    exportTeamTxtAction({
      teamList: state.locke.team,
      filename: "equipo-locke-showdown.txt",
      download: true,
      copy: true,
      textareaEl: $("team-txt-preview"),
      statusEl: $("team-txt-status"),
      wrapEl: $("team-txt-preview-wrap"),
    });
  });

  $("btn-team-copy-txt")?.addEventListener("click", () => {
    exportTeamTxtAction({
      teamList: state.locke.team,
      filename: "equipo-locke-showdown.txt",
      download: false,
      copy: true,
      textareaEl: $("team-txt-preview"),
      statusEl: $("team-txt-status"),
      wrapEl: $("team-txt-preview-wrap"),
    });
  });

  $("btn-team-close-txt")?.addEventListener("click", () => {
    $("team-txt-preview-wrap")?.classList.add("hidden");
  });

  $("btn-team-level-all")?.addEventListener("click", () => {
    if (!state.locke.team.length) {
      showUiToast("Añade al menos 1 Pokémon al equipo activo.", "info");
      return;
    }
    const cap = Number(state.locke.tracker?.levelCap) || 100;
    let overCount = 0;
    for (const m of state.locke.team) {
      m.level = Math.min(100, (Number(m.level) || 1) + 1);
      if (m.level > cap) overCount += 1;
    }
    persistAndRefreshMeta();
    renderTeamTab();
    showUiToast(
      overCount > 0
        ? `Equipo subido +1 Nv. (⚠ ${overCount} supera(n) el Cap ${cap}).`
        : "Todo el equipo subido +1 nivel.",
      overCount > 0 ? "warn" : "success"
    );
  });

  $("pc-search")?.addEventListener("input", () => renderBoxList($("pc-list"), state.locke.pc, "pc"));
  $("pc-type-filter")?.addEventListener("change", () => renderBoxList($("pc-list"), state.locke.pc, "pc"));
  $("pc-sort")?.addEventListener("change", () => renderBoxList($("pc-list"), state.locke.pc, "pc"));
  $("gy-search")?.addEventListener("input", () => renderBoxList($("graveyard-list"), state.locke.graveyard, "graveyard"));

  $("btn-clear-team-pc").addEventListener("click", async () => {
    const ok = await openUiConfirm({
      title: "Vaciar Equipo, PC y Cementerio",
      message: "¿Vaciar por completo tu Equipo Activo, Caja (PC) y Cementerio?",
      confirmText: "Sí, vaciar todo",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!ok) return;
    state.locke.team = [];
    state.locke.pc = [];
    state.locke.graveyard = [];
    $("team-txt-preview-wrap")?.classList.add("hidden");
    persistAndRefreshMeta();
    renderTeamTab();
    showUiToast("Equipo, PC y Cementerio vaciados.", "info");
  });

  $("tab-team").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-mon-action]");
    if (!btn) return;
    const { monAction, list, uid } = btn.dataset;
    const arr = state.locke[list];
    const idx = arr.findIndex((m) => m.uid === uid);
    if (idx === -1) return;
    const mon = arr[idx];

    if (monAction === "edit") {
      openMonEditModal(list, uid);
      return;
    }
    if (monAction === "lvl_dec" || monAction === "lvl_inc") {
      const delta = monAction === "lvl_inc" ? 1 : -1;
      mon.level = Math.max(1, Math.min(100, (Number(mon.level) || 1) + delta));
      persistAndRefreshMeta();
      renderTeamTab();
      return;
    }
    if (monAction === "to_speed") {
      const sp = state.byId.get(mon.speciesId);
      const val =
        mon.realStats?.spe ||
        calcExactStat("spe", sp.stats.spe, mon.level, 15, 0, getNatureModForStat(mon.nature, "spe"));
      $("spd-my-val").value = val;
      switchTab("combat");
      $("spd-from-team").value = mon.uid;
      updateSpeedChecker();
      return;
    }
    if (monAction === "to_dmg") {
      const sp = state.byId.get(mon.speciesId);
      setDmgAttacker(sp, mon);
      switchTab("combat");
      $("dmg-atk-team").value = mon.uid;
      return;
    }

    if (monAction === "to_gy") {
      const sp = state.byId.get(mon.speciesId);
      const disp = mon.nickname ? `${mon.nickname} (${sp?.name || mon.speciesId})` : sp?.name || mon.speciesId;
      const today = new Date().toISOString().slice(0, 10);
      const res = await openUiPrompt({
        title: `🪦 Enviar a ${disp} al Cementerio`,
        message: "Puedes registrar la causa y la fecha de la baja (opcionales).",
        confirmText: "Enviar al Cementerio",
        cancelText: "Cancelar",
        fields: [
          {
            name: "deathCause",
            label: "Causa de la muerte",
            type: "text",
            placeholder: "Ej. Crítico de Norman, trampa, explosión…",
            value: mon.deathCause || "",
          },
          {
            name: "deathDate",
            label: "Fecha",
            type: "date",
            value: mon.deathDate || today,
          },
        ],
      });
      if (res === null) return;
      const curIdx = arr.findIndex((m) => m.uid === uid);
      if (curIdx === -1) return;
      arr.splice(curIdx, 1);
      mon.deathCause = (res.deathCause || "").trim();
      mon.deathDate = (res.deathDate || today).trim();
      mon.deathRoute = mon.route || mon.metLocation || "";
      state.locke.graveyard.push(mon);
      const linkedRoute = state.locke.tracker.routes.find((r) => r.monUid === mon.uid);
      if (linkedRoute) linkedRoute.status = "dead";
      recordLockeEvent(
        "death",
        `${disp} cayó en combate`,
        [mon.deathCause, mon.deathRoute].filter(Boolean).join(" · ")
      );
      persistAndRefreshMeta();
      renderTeamTab();
      showUiToast(`${disp} enviado al Cementerio.`, "warn");
      return;
    }

    arr.splice(idx, 1);
    if (monAction === "to_team") {
      if (state.locke.team.length >= 6) {
        state.locke.pc.push(state.locke.team.pop());
      }
      state.locke.team.push(mon);
    } else if (monAction === "to_pc") {
      state.locke.pc.push(mon);
    }
    persistAndRefreshMeta();
    renderTeamTab();
  });

  // Edit Mon Modal moves autocomplete & save
  const editMoveInput = $("edit-move-search");
  const editMoveDd = $("edit-move-dd");
  editMoveInput.addEventListener("input", () => {
    const q = editMoveInput.value.trim();
    if (!q) {
      editMoveDd.classList.add("hidden");
      return;
    }
    const res = searchMoves(state.moves, q, 10);
    editMoveDd.innerHTML =
      res.length === 0
        ? `<div class="dd-empty">Sin movimientos coincidentes.</div>`
        : res
            .map(
              (m) => `
              <button type="button" class="dd-item" data-pick-move="${escapeHtml(m.id)}">
                <div class="dd-info">
                  <div class="dd-name-row">${escapeHtml(m.nameEs)} <span class="dd-sub">(${escapeHtml(m.name)})</span></div>
                  <div class="dd-sub">${escapeHtml(TYPE_META[m.type]?.es || m.type)} · ${m.cat === "Physical" ? "Físico" : m.cat === "Special" ? "Especial" : "Estado"} · Pot. ${m.power || "—"} · Prec. ${escapeHtml(formatMoveAcc(m))}</div>
                </div>
              </button>
            `
            )
            .join("");
    editMoveDd.classList.remove("hidden");
  });

  editMoveDd.addEventListener("mousedown", (e) => {
    const btn = e.target.closest("[data-pick-move]");
    if (!btn || !state.editingMonRef) return;
    e.preventDefault();
    const mid = btn.dataset.pickMove;
    if (!state.editingMonRef.tempMoves.includes(mid) && state.editingMonRef.tempMoves.length < 4) {
      state.editingMonRef.tempMoves.push(mid);
      renderEditMovesChips();
    }
    editMoveInput.value = "";
    editMoveDd.classList.add("hidden");
  });

  $("edit-mon-moves-list").addEventListener("click", (e) => {
    const rm = e.target.closest("[data-rm-move]");
    if (!rm || !state.editingMonRef) return;
    state.editingMonRef.tempMoves.splice(Number(rm.dataset.rmMove), 1);
    renderEditMovesChips();
  });

  // Item autocomplete in Teambuilder modal
  const editItemInput = $("edit-mon-item-search");
  const editItemDd = $("edit-mon-item-dd");
  editItemInput.addEventListener("input", () => {
    const q = editItemInput.value.trim();
    if (!q) {
      if (state.editingMonRef) state.editingMonRef.tempItem = "none";
      editItemDd.classList.add("hidden");
      return;
    }
    const resolved = resolveItemTextToId(q);
    if (resolved && state.editingMonRef) {
      state.editingMonRef.tempItem = resolved;
    }
    const res = searchItems(state.items, q, 12);
    editItemDd.innerHTML =
      res.length === 0
        ? `<div class="dd-empty">Sin objetos coincidentes.</div>`
        : res
            .map(
              (it) => `
              <button type="button" class="dd-item" data-pick-item="${escapeHtml(it.id)}">
                <div class="dd-info">
                  <div class="dd-name-row">${escapeHtml(it.nameEs)} <span class="dd-sub">(${escapeHtml(it.name)})</span></div>
                </div>
              </button>
            `
            )
            .join("");
    editItemDd.classList.remove("hidden");
  });

  editItemInput.addEventListener("blur", () => {
    const resolved = resolveItemTextToId(editItemInput.value);
    if (resolved && state.editingMonRef) {
      state.editingMonRef.tempItem = resolved;
      if (resolved !== "none") {
        editItemInput.value = getItemDisplayLabel(resolved);
      }
    }
  });

  editItemDd.addEventListener("mousedown", (e) => {
    const btn = e.target.closest("[data-pick-item]");
    if (!btn || !state.editingMonRef) return;
    e.preventDefault();
    const id = btn.dataset.pickItem;
    state.editingMonRef.tempItem = id;
    editItemInput.value = getItemDisplayLabel(id);
    editItemDd.classList.add("hidden");
  });

  $("edit-mon-item-clear").addEventListener("click", () => {
    if (state.editingMonRef) state.editingMonRef.tempItem = "none";
    editItemInput.value = "";
    editItemDd.classList.add("hidden");
  });

  // Ability autocomplete in Teambuilder modal (species abilities first + full search)
  const editAbInput = $("edit-mon-battle-ability");
  const editAbDd = $("edit-mon-ab-dd");
  const renderEditAbDropdown = (q) => {
    const ref = state.editingMonRef;
    const mon = ref ? state.locke[ref.listKey]?.find((m) => m.uid === ref.uid) : null;
    const sp = mon ? state.byId.get(mon.speciesId) : null;
    const spAbilities = (sp?.abilities || []).map((a) => ({
      name: a.name,
      nameEs: a.nameEs,
      tag: a.isHidden ? "Oculta" : "Propia",
    }));
    const matches = q ? searchAbilities(state.abilities, q, 10) : [];
    const seen = new Set(spAbilities.map((a) => a.name));
    const merged = [
      ...spAbilities.filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q.toLowerCase()) ||
          (a.nameEs || "").toLowerCase().includes(q.toLowerCase())
      ),
      ...matches.filter((m) => !seen.has(m.name)).map((m) => ({ name: m.name, nameEs: m.nameEs, tag: "Otra" })),
    ].slice(0, 12);

    editAbDd.innerHTML =
      merged.length === 0
        ? `<div class="dd-empty">Sin habilidades coincidentes.</div>`
        : merged
            .map(
              (ab) => `
              <button type="button" class="dd-item" data-pick-ab="${escapeHtml(ab.name)}">
                <div class="dd-info">
                  <div class="dd-name-row">${escapeHtml(ab.nameEs || ab.name)} <span class="dd-sub">(${escapeHtml(ab.name)}) · ${escapeHtml(ab.tag)}</span></div>
                </div>
              </button>
            `
            )
            .join("");
    editAbDd.classList.remove("hidden");
  };

  editAbInput.addEventListener("focus", () => renderEditAbDropdown(editAbInput.value.trim()));
  editAbInput.addEventListener("input", () => renderEditAbDropdown(editAbInput.value.trim()));
  editAbDd.addEventListener("mousedown", (e) => {
    const btn = e.target.closest("[data-pick-ab]");
    if (!btn) return;
    e.preventDefault();
    editAbInput.value = btn.dataset.pickAb;
    editAbDd.classList.add("hidden");
  });

  document.addEventListener("click", (e) => {
    if (!editItemInput.contains(e.target) && !editItemDd.contains(e.target)) {
      editItemDd.classList.add("hidden");
    }
    if (!editAbInput.contains(e.target) && !editAbDd.contains(e.target)) {
      editAbDd.classList.add("hidden");
    }
    if (!editMoveInput.contains(e.target) && !editMoveDd.contains(e.target)) {
      editMoveDd.classList.add("hidden");
    }
  });

  // Teambuilder EV/SP / IV / Level / Nature live editor events
  $("btn-modal-scale-sp")?.addEventListener("click", () => {
    state.tbStatScale = "sp32";
    renderEditTbStatsTable(true);
    renderArenaTeambuilder();
  });
  $("btn-modal-scale-ev")?.addEventListener("click", () => {
    state.tbStatScale = "ev252";
    renderEditTbStatsTable(true);
    renderArenaTeambuilder();
  });

  const tbTable = $("edit-tb-stats-table");
  tbTable.addEventListener("input", (e) => {
    const ref = state.editingMonRef;
    if (!ref) return;
    const evRangeKey = e.target.dataset.tbEvRange;
    const evNumKey = e.target.dataset.tbEvNum;
    const ivNumKey = e.target.dataset.tbIvNum;
    const isSp = state.tbStatScale === "sp32";

    if (evRangeKey || evNumKey) {
      const k = evRangeKey || evNumKey;
      const maxPer = isSp ? 32 : 252;
      const maxTot = isSp ? 66 : 510;
      let val = Math.max(0, Math.min(maxPer, parseInt(e.target.value, 10) || 0));
      const othersSum = Object.entries(ref.tempEvs)
        .filter(([sk]) => sk !== k)
        .reduce((acc, [, v]) => acc + (isSp ? evToSp(v) : Number(v) || 0), 0);
      if (othersSum + val > maxTot) {
        val = Math.max(0, maxTot - othersSum);
      }
      ref.tempEvs[k] = isSp ? spToEv(val) : val;
      renderEditTbStatsTable();
    } else if (ivNumKey) {
      ref.tempIvs[ivNumKey] = Math.max(0, Math.min(31, parseInt(e.target.value, 10) || 0));
      renderEditTbStatsTable();
    }
  });

  $("edit-mon-level").addEventListener("input", renderEditTbStatsTable);
  $("edit-mon-nature").addEventListener("change", renderEditTbStatsTable);

  $("btn-tb-evs-zero").addEventListener("click", () => {
    if (!state.editingMonRef) return;
    state.editingMonRef.tempEvs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    renderEditTbStatsTable();
  });
  $("btn-tb-ivs-31").addEventListener("click", () => {
    if (!state.editingMonRef) return;
    state.editingMonRef.tempIvs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    renderEditTbStatsTable();
  });
  $("btn-tb-0atk").addEventListener("click", () => {
    if (!state.editingMonRef) return;
    state.editingMonRef.tempIvs.atk = 0;
    renderEditTbStatsTable();
  });
  $("btn-tb-0spe").addEventListener("click", () => {
    if (!state.editingMonRef) return;
    state.editingMonRef.tempIvs.spe = 0;
    renderEditTbStatsTable();
  });
  $("btn-tb-lvl50").addEventListener("click", () => {
    $("edit-mon-level").value = 50;
    renderEditTbStatsTable();
  });
  $("btn-tb-lvl100").addEventListener("click", () => {
    $("edit-mon-level").value = 100;
    renderEditTbStatsTable();
  });

  $("btn-save-mon-edit").addEventListener("click", () => {
    if (!state.editingMonRef) return;
    const { listKey, uid, tempMoves, tempEvs, tempIvs, tempItem } = state.editingMonRef;
    const mon = state.locke[listKey]?.find((m) => m.uid === uid);
    if (!mon) return;
    const sp = state.byId.get(mon.speciesId);

    mon.nickname = $("edit-mon-nick").value.trim();
    mon.level = Math.max(1, Math.min(100, Number($("edit-mon-level").value) || 5));
    mon.nature = Number($("edit-mon-nature").value) || 0;
    mon.evs = { ...tempEvs };
    mon.ivs = { ...tempIvs };
    mon.route = $("edit-mon-route").value.trim();
    if ($("edit-mon-death-cause")) {
      mon.deathCause = $("edit-mon-death-cause").value.trim();
    }
    const resolvedFromText = resolveItemTextToId($("edit-mon-item-search").value);
    mon.item = resolvedFromText || tempItem || "none";
    const typedAb = $("edit-mon-battle-ability").value.trim();
    if (typedAb) {
      mon.ability = state.abilitiesByClean?.get(cleanLookupKey(typedAb))?.name || typedAb;
    }
    mon.teraType = $("edit-mon-tera").value;
    mon.moves = tempMoves.slice(0, 4);

    const t1 = $("edit-mon-type1").value;
    const t2 = $("edit-mon-type2").value;
    const chosenTypes = t2 && t2 !== t1 ? [t1, t2] : [t1];
    const sameAsOrig =
      sp && chosenTypes.length === sp.types.length && chosenTypes.every((t, i) => t === sp.types[i]);
    mon.customTypes = sameAsOrig ? null : chosenTypes;
    mon.customAbility = $("edit-mon-ability").value;

    const ovKey = mon.pid ? `pid:${mon.pid}` : `sp:${mon.speciesId}`;
    if (mon.customTypes || mon.customAbility) {
      state.locke.randomizerOverrides[ovKey] = {
        types: mon.customTypes,
        ability: mon.customAbility,
      };
    } else {
      delete state.locke.randomizerOverrides[ovKey];
    }

    persistAndRefreshMeta();
    closeModal("mon-edit-modal");
    renderTeamTab();
    renderArenaTeambuilder();
  });

  /* TAB 3: TRACKER EVENTS */
  $("tracker-game-select").addEventListener("change", (e) => {
    const gid = e.target.value;
    const tpl = getGameTemplateById(gid);
    state.locke.tracker.gameId = tpl.id;
    state.locke.tracker.routes = buildRoutesFromTemplate(tpl.id);
    state.locke.tracker.badges = new Array(8).fill(false);
    state.locke.tracker.levelCap = tpl.badges[0]?.cap || 15;
    state.guideGameId = tpl.id;
    persistAndRefreshMeta();
    renderTrackerTab();
  });

  $("tracker-lives-dec").addEventListener("click", () => {
    state.locke.tracker.lives = Math.max(0, state.locke.tracker.lives - 1);
    persistAndRefreshMeta();
    renderTrackerTab();
  });

  $("tracker-lives-inc").addEventListener("click", () => {
    state.locke.tracker.lives += 1;
    if (state.locke.tracker.lives > (Number(state.locke.tracker.totalLives) || 10)) {
      state.locke.tracker.totalLives = state.locke.tracker.lives;
    }
    persistAndRefreshMeta();
    renderTrackerTab();
  });

  $("tracker-lives-total")?.addEventListener("change", (e) => {
    const total = Math.max(1, Math.min(99, Number(e.target.value) || 10));
    state.locke.tracker.totalLives = total;
    if (state.locke.tracker.lives > total) state.locke.tracker.lives = total;
    persistAndRefreshMeta();
    renderTrackerTab();
  });

  [
    ["clause-dupes", "dupes"],
    ["clause-shiny", "shiny"],
    ["clause-setmode", "setMode"],
    ["clause-strictcap", "strictCap"],
  ].forEach(([elId, key]) => {
    $(elId)?.addEventListener("change", (e) => {
      if (!state.locke.tracker.clauses) {
        state.locke.tracker.clauses = { dupes: true, shiny: true, setMode: true, strictCap: false };
      }
      state.locke.tracker.clauses[key] = Boolean(e.target.checked);
      persistAndRefreshMeta();
    });
  });

  $("btn-tracker-goto-guide")?.addEventListener("click", () => {
    state.guideGameId = state.locke.tracker.gameId;
    switchTab("guide");
  });

  $("tracker-levelcap").addEventListener("change", (e) => {
    state.locke.tracker.levelCap = Math.max(1, Math.min(100, Number(e.target.value) || 15));
    persistAndRefreshMeta();
  });

  $("tracker-seed-notes").addEventListener("input", (e) => {
    state.locke.tracker.seedNotes = e.target.value;
    persistAndRefreshMeta();
  });

  $("tracker-badges-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-badge-idx]");
    if (!btn) return;
    const idx = Number(btn.dataset.badgeIdx);
    state.locke.tracker.badges[idx] = !state.locke.tracker.badges[idx];

    const tpl = getGameTemplateById(state.locke.tracker.gameId);
    if (state.locke.tracker.badges[idx] && tpl.badges[idx]) {
      const b = tpl.badges[idx];
      recordLockeEvent("badge", `Medalla ${b.name} (${b.leader}) conseguida`, tpl.name);
      grantBadgeEconomyReward(`${tpl.id}_${idx}`, b.name);
    }
    const nextUnbeaten = state.locke.tracker.badges.findIndex((b) => !b);
    if (nextUnbeaten !== -1 && tpl.badges[nextUnbeaten]) {
      state.locke.tracker.levelCap = tpl.badges[nextUnbeaten].cap;
    }
    persistAndRefreshMeta();
    renderTrackerTab();
  });

  $("route-filter").addEventListener("input", renderRoutesTable);
  $("route-status-filter")?.addEventListener("change", renderRoutesTable);

  $("tracker-routes-summary")?.addEventListener("click", (e) => {
    const qBtn = e.target.closest("[data-route-quick-status]");
    if (qBtn && $("route-status-filter")) {
      $("route-status-filter").value = qBtn.dataset.routeQuickStatus;
      renderRoutesTable();
      return;
    }
    if (e.target.closest("#btn-route-clear-filter")) {
      $("route-filter").value = "";
      if ($("route-status-filter")) $("route-status-filter").value = "all";
      renderRoutesTable();
    }
  });

  $("btn-tracker-next-pending")?.addEventListener("click", () => {
    const hasPending = state.locke.tracker.routes.some((r) => r.status === "pending");
    if (!hasPending) {
      showUiToast("🎉 ¡No quedan rutas sin explorar!", "success");
      return;
    }
    $("route-filter").value = "";
    if ($("route-status-filter")) $("route-status-filter").value = "all";
    renderRoutesTable();
    const row = $("tracker-routes-tbody")?.querySelector('tr[data-route-status="pending"]');
    if (row) {
      row.scrollIntoView({ behavior: "smooth", block: "center" });
      row.classList.remove("is-route-highlight");
      void row.offsetWidth;
      row.classList.add("is-route-highlight");
      setTimeout(() => row.classList.remove("is-route-highlight"), 1900);
      row.querySelector(".route-poke-input")?.focus();
    }
  });

  $("btn-add-route").addEventListener("click", () => {
    const name = $("new-route-name").value.trim();
    if (!name) return;
    state.locke.tracker.routes.push({
      id: makeLockeUid("rt"),
      name,
      speciesId: "",
      nickname: "",
      status: "pending",
      monUid: "",
    });
    $("new-route-name").value = "";
    persistAndRefreshMeta();
    renderRoutesTable();
  });

  // Route table inline autocomplete + edits
  const routesBody = $("tracker-routes-tbody");
  routesBody.addEventListener("input", (e) => {
    const tr = e.target.closest("tr[data-route-id]");
    if (!tr) return;
    const route = state.locke.tracker.routes.find((r) => r.id === tr.dataset.routeId);
    if (!route) return;

    if (e.target.classList.contains("route-nick-input")) {
      route.nickname = e.target.value;
      persistAndRefreshMeta();
    } else if (e.target.classList.contains("route-poke-input")) {
      const q = e.target.value.trim();
      const dd = tr.querySelector(".route-poke-dd");
      if (!q) {
        route.speciesId = "";
        dd.classList.add("hidden");
        persistAndRefreshMeta();
        return;
      }
      const res = searchPokemon(state.pokemon, q, 8);
      renderDropdown(dd, res, -1, (picked) => {
        route.speciesId = picked.id;
        if (route.status === "pending") route.status = "captured";
        e.target.value = picked.name;
        dd.classList.add("hidden");
        persistAndRefreshMeta();
        renderRoutesTable();
      });
    }
  });

  routesBody.addEventListener("change", (e) => {
    const tr = e.target.closest("tr[data-route-id]");
    if (!tr) return;
    const route = state.locke.tracker.routes.find((r) => r.id === tr.dataset.routeId);
    if (!route) return;
    if (e.target.classList.contains("route-status-select")) {
      route.status = e.target.value;
      e.target.classList.remove("route-status-captured", "route-status-gift", "route-status-dead", "route-status-failed");
      if (route.status === "captured") e.target.classList.add("route-status-captured");
      else if (route.status === "gift") e.target.classList.add("route-status-gift");
      else if (route.status === "dead") e.target.classList.add("route-status-dead");
      else if (route.status === "failed") e.target.classList.add("route-status-failed");
      persistAndRefreshMeta();
    } else if (e.target.classList.contains("route-poke-input")) {
      const q = e.target.value.trim();
      const dd = tr.querySelector(".route-poke-dd");
      if (q) {
        const picked = searchPokemon(state.pokemon, q, 1)[0];
        if (picked) {
          route.speciesId = picked.id;
          e.target.value = picked.name;
          if (route.status === "pending") {
            route.status = "captured";
            const sel = tr.querySelector(".route-status-select");
            if (sel) {
              sel.value = "captured";
              sel.classList.remove("route-status-dead", "route-status-failed", "route-status-gift");
              sel.classList.add("route-status-captured");
            }
          }
          persistAndRefreshMeta();
        }
      }
      if (dd) dd.classList.add("hidden");
    }
  });

  routesBody.addEventListener("focusout", (e) => {
    if (!e.target.classList.contains("route-poke-input")) return;
    const tr = e.target.closest("tr[data-route-id]");
    const dd = tr?.querySelector(".route-poke-dd");
    setTimeout(() => {
      if (dd) dd.classList.add("hidden");
    }, 150);
  });

  routesBody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-route-send]");
    if (!btn) return;
    const tr = btn.closest("tr[data-route-id]");
    const routeIdx = state.locke.tracker.routes.findIndex((r) => r.id === tr.dataset.routeId);
    if (routeIdx === -1) return;
    const route = state.locke.tracker.routes[routeIdx];
    const act = btn.dataset.routeSend;

    if (act === "del") {
      state.locke.tracker.routes.splice(routeIdx, 1);
      persistAndRefreshMeta();
      renderRoutesTable();
      return;
    }
    const sp = state.byId.get(route.speciesId) || searchPokemon(state.pokemon, tr.querySelector(".route-poke-input").value, 1)[0];
    if (!sp) return;
    const created = addSpeciesToLocation(sp, act, state.locke.tracker.levelCap, route.nickname, route.name);
    if (created) {
      route.speciesId = sp.id;
      route.monUid = created.uid;
      if (route.status === "pending") route.status = "captured";
      persistAndRefreshMeta();
    }
    switchTab("team");
  });

  /* TAB 4: COMBAT EVENTS */
  $("spd-from-team").addEventListener("change", (e) => {
    const mon = state.locke.team.find((m) => m.uid === e.target.value);
    if (!mon) return;
    const sp = state.byId.get(mon.speciesId);
    const val =
      mon.realStats?.spe ||
      calcExactStat("spe", sp.stats.spe, mon.level, 15, 0, getNatureModForStat(mon.nature, "spe"));
    $("spd-my-val").value = val;
    if (mon.item && ["choicescarf", "ironball"].includes(mon.item)) {
      $("spd-my-item").value = mon.item;
    }
    updateSpeedChecker();
  });

  attachAutocomplete($("spd-rival-search"), $("spd-rival-dd"), (sp) => {
    state.combat.spdRival = sp;
    $("spd-rival-search").value = sp.name;
    updateSpeedChecker();
  });

  ["spd-my-val", "spd-my-stage", "spd-my-item", "spd-my-para", "spd-rival-level", "spd-rival-stage", "spd-rival-item"].forEach((id) => {
    $(id).addEventListener("input", updateSpeedChecker);
    $(id).addEventListener("change", updateSpeedChecker);
  });

  $("dmg-atk-team").addEventListener("change", (e) => {
    const mon = state.locke.team.find((m) => m.uid === e.target.value);
    if (mon) setDmgAttacker(state.byId.get(mon.speciesId), mon);
  });

  $("dmg-def-team").addEventListener("change", (e) => {
    const mon = state.locke.team.find((m) => m.uid === e.target.value);
    if (mon) setDmgDefender(state.byId.get(mon.speciesId), mon);
  });

  attachAutocomplete($("dmg-atk-search"), $("dmg-atk-dd"), (sp) => {
    $("dmg-atk-stat").value = "";
    setDmgAttacker(sp, null);
  });

  attachAutocomplete($("dmg-def-search"), $("dmg-def-dd"), (sp) => {
    $("dmg-def-hp").value = "";
    $("dmg-def-stat").value = "";
    setDmgDefender(sp, null);
  });

  // Damage move search
  const dmgMoveInput = $("dmg-move-search");
  const dmgMoveDd = $("dmg-move-dd");
  dmgMoveInput.addEventListener("input", () => {
    const q = dmgMoveInput.value.trim();
    if (!q) {
      dmgMoveDd.classList.add("hidden");
      return;
    }
    const res = searchMoves(state.moves, q, 10);
    dmgMoveDd.innerHTML = res
      .map(
        (m) => `
        <button type="button" class="dd-item" data-dmg-move="${escapeHtml(m.id)}">
          <div class="dd-info">
            <div class="dd-name-row">${escapeHtml(m.nameEs)} <span class="dd-sub">(${escapeHtml(m.name)})</span></div>
            <div class="dd-sub">${escapeHtml(TYPE_META[m.type]?.es || m.type)} · ${m.cat === "Physical" ? "Físico" : m.cat === "Special" ? "Especial" : "Estado"} · Pot. ${m.power || "—"} · Prec. ${escapeHtml(formatMoveAcc(m))}</div>
          </div>
        </button>
      `
      )
      .join("");
    dmgMoveDd.classList.remove("hidden");
  });

  dmgMoveDd.addEventListener("mousedown", (e) => {
    const btn = e.target.closest("[data-dmg-move]");
    if (!btn) return;
    e.preventDefault();
    const mv = state.movesById.get(btn.dataset.dmgMove);
    if (!mv) return;
    dmgMoveInput.value = mv.nameEs;
    $("dmg-move-power").value = mv.power;
    $("dmg-move-type").value = mv.type;
    $("dmg-move-cat").value = mv.cat;
    if (state.combat.dmgAtk) {
      $("dmg-stab").checked = state.combat.dmgAtk.types.includes(mv.type);
    }
    dmgMoveDd.classList.add("hidden");
    updateDamageCalculator();
  });

  document.addEventListener("click", (e) => {
    if (!dmgMoveInput.contains(e.target) && !dmgMoveDd.contains(e.target)) {
      dmgMoveDd.classList.add("hidden");
    }
  });

  [
    "dmg-atk-level", "dmg-atk-stat", "dmg-atk-stage", "dmg-atk-item",
    "dmg-move-power", "dmg-move-type", "dmg-move-cat", "dmg-stab", "dmg-crit",
    "dmg-def-level", "dmg-def-hp", "dmg-def-stat", "dmg-def-stage", "dmg-def-iv",
    "dmg-def-type1", "dmg-def-type2", "dmg-def-ability",
  ].forEach((id) => {
    $(id).addEventListener("input", updateDamageCalculator);
    $(id).addEventListener("change", updateDamageCalculator);
  });

  /* TAB 5: SOCIAL & WHEEL EVENTS */
  document.querySelectorAll("[data-social-subtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.socialSubtab = btn.dataset.socialSubtab || "live";
      syncSocialSubtabUi();
    });
  });

  $("btn-add-player").addEventListener("click", () => {
    const name = $("social-new-player").value.trim();
    if (!name) return;
    state.locke.social.players.push({
      id: makeLockeUid("pl"),
      name,
      lives: state.locke.tracker.lives,
      wins: 0,
      losses: 0,
    });
    $("social-new-player").value = "";
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("social-players-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pl-act]");
    if (!btn) return;
    const idx = state.locke.social.players.findIndex((p) => p.id === btn.dataset.plId);
    if (idx === -1) return;
    const act = btn.dataset.plAct;
    if (act === "dec_life") state.locke.social.players[idx].lives = Math.max(0, state.locke.social.players[idx].lives - 1);
    else if (act === "inc_life") state.locke.social.players[idx].lives += 1;
    else if (act === "del") state.locke.social.players.splice(idx, 1);
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("btn-add-match").addEventListener("click", () => {
    const p1 = $("match-p1").value;
    const p2 = $("match-p2").value;
    const winner = $("match-winner").value;
    if (!p1 || !p2 || !winner) return;
    const loser = winner === p1 ? p2 : p1;
    const p1Obj = state.locke.social.players.find((p) => p.id === p1);
    const p2Obj = state.locke.social.players.find((p) => p.id === p2);
    const wObj = state.locke.social.players.find((p) => p.id === winner);
    const lObj = state.locke.social.players.find((p) => p.id === loser);
    if (wObj) wObj.wins += 1;
    if (lObj && loser !== winner) lObj.losses += 1;

    const matchBadge = $("match-badge").value.trim() || "Combate";
    const matchNote = $("match-note").value.trim();
    state.locke.social.matches.push({
      id: makeLockeUid("m"),
      badge: matchBadge,
      p1,
      p2,
      winner,
      note: matchNote,
    });
    $("match-note").value = "";
    recordLockeEvent(
      "match",
      `${p1Obj?.name || "?"} vs ${p2Obj?.name || "?"} → Ganó ${wObj?.name || "?"}`,
      [matchBadge, matchNote].filter(Boolean).join(" · ")
    );
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("social-matches-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-match]");
    if (!btn) return;
    state.locke.social.matches = state.locke.social.matches.filter((m) => m.id !== btn.dataset.delMatch);
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("btn-add-rule").addEventListener("click", () => {
    const text = $("social-new-rule").value.trim();
    if (!text) return;
    state.locke.social.rules.push({ id: makeLockeUid("r"), text, active: true });
    $("social-new-rule").value = "";
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("social-rules-list").addEventListener("click", (e) => {
    const del = e.target.closest("[data-rule-del]");
    if (del) {
      state.locke.social.rules = state.locke.social.rules.filter((r) => r.id !== del.dataset.ruleDel);
      persistAndRefreshMeta(true);
      renderSocialTab();
    }
  });

  $("social-rules-list").addEventListener("change", (e) => {
    const tog = e.target.closest("[data-rule-toggle]");
    if (!tog) return;
    const r = state.locke.social.rules.find((x) => x.id === tog.dataset.ruleToggle);
    if (r) {
      r.active = tog.checked;
      persistAndRefreshMeta(true);
      renderSocialTab();
    }
  });

  $("btn-spin-wheel").addEventListener("click", spinWheel);

  $("btn-add-wheel-opt").addEventListener("click", () => {
    const val = $("wheel-new-opt").value.trim();
    if (!val) return;
    state.locke.social.wheelOptions.push(val);
    $("wheel-new-opt").value = "";
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("wheel-options-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wheel-del]");
    if (!btn) return;
    state.locke.social.wheelOptions.splice(Number(btn.dataset.wheelDel), 1);
    persistAndRefreshMeta(true);
    renderSocialTab();
  });

  $("btn-export-json").addEventListener("click", () => exportStateToJsonFile(state.locke));

  $("input-import-json").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      state.locke = importStateFromJsonText(txt);
      persistAndRefreshMeta();
      renderSocialTab();
    } catch (err) {
      showUiToast(`Error al importar JSON: ${err.message}`, "error", 4000);
    }
    e.target.value = "";
  });

  $("btn-reset-all").addEventListener("click", async () => {
    const ok = await openUiConfirm({
      title: "Reiniciar datos locales",
      message: "¿Seguro que quieres borrar todos los datos locales de tu Locke?",
      confirmText: "Sí, reiniciar",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!ok) return;
    state.locke = createDefaultLockeState();
    state.guideGameId = state.locke.tracker.gameId;
    persistAndRefreshMeta();
    renderSocialTab();
    showUiToast("Datos locales reiniciados.", "info");
  });

  /* TAB 6: SAVE READER & PKHEX EVENTS */
  $("save-gy-box").addEventListener("change", (e) => {
    state.locke.saveConfig.graveyardBox = Number(e.target.value) || 0;
    persistAndRefreshMeta();
    updateWatcherCommandPreview();
  });

  const dropzone = $("save-dropzone");
  const saveFileInput = $("save-file-input");

  dropzone.addEventListener("click", () => saveFileInput.click());
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", async (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) handleSaveBuffer(await file.arrayBuffer(), file.name, false);
  });
  saveFileInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (file) handleSaveBuffer(await file.arrayBuffer(), file.name, false);
    e.target.value = "";
  });

  bindSaveAutoSyncControls();

  $("pkhex-file-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("pkhex-text-input").value = await file.text();
    e.target.value = "";
    $("btn-import-pkhex").click();
  });

  $("btn-import-pkhex").addEventListener("click", () => {
    const txt = $("pkhex-text-input").value;
    const imported = parseShowdownText(txt, getSaveParserContext()).map((m) =>
      applySavedRandomizerOverride(m, state.locke.randomizerOverrides)
    );
    if (imported.length === 0) {
      $("pkhex-status").textContent = "⚠️ No se reconocieron Pokémon en el texto pegado.";
      return;
    }
    const dest = $("pkhex-dest").value;
    if (dest === "replace_team") {
      state.locke.team = imported.slice(0, 6);
      if (imported.length > 6) state.locke.pc.push(...imported.slice(6));
    } else if (dest === "append_team") {
      for (const m of imported) {
        if (state.locke.team.length < 6) state.locke.team.push(m);
        else state.locke.pc.push(m);
      }
    } else if (dest === "pc") {
      state.locke.pc.push(...imported);
    } else if (dest === "graveyard") {
      state.locke.graveyard.push(...imported);
    }

    persistAndRefreshMeta();
    $("pkhex-status").textContent = `✅ Importados ${imported.length} Pokémon correctamente. Ve a Equipo & PC para revisarlos.`;
  });

  $("btn-pkhex-export-team")?.addEventListener("click", () => {
    exportTeamTxtAction({
      teamList: state.locke.team,
      filename: "equipo-locke-showdown.txt",
      download: true,
      copy: true,
      textareaEl: $("pkhex-text-input"),
      statusEl: $("pkhex-status"),
    });
  });

  window.addEventListener("hashchange", () => {
    const h = location.hash.replace(/^#/, "");
    if (h && state.byId.has(h)) {
      selectPokemon(h, false);
    }
  });
}

/* =========================================================
 * FIREBASE REALTIME ROOM UI & PARTNER LIVE VIEWER
 * ========================================================= */

function setFirebaseStatusUi(kind, message) {
  const pill = $("fb-status-pill");
  const msg = $("fb-status-msg");
  const tabPill = $("tab-room-pill");
  const topBtn = $("topbar-room-btn");
  const topLbl = $("topbar-room-label");
  pill.classList.remove("is-online", "is-error");
  topBtn?.classList.remove("is-online", "is-error");

  if (kind === "connected") {
    pill.textContent = `🟢 Conectado (${state.fbClient?.roomCode || ""})`;
    pill.classList.add("is-online");
    tabPill?.classList.remove("hidden");
    topBtn?.classList.add("is-online");
    if (topLbl) topLbl.textContent = state.fbClient?.roomCode || "Online";
  } else if (kind === "connecting") {
    pill.textContent = "🟡 Conectando…";
    tabPill?.classList.add("hidden");
    if (topLbl) topLbl.textContent = "Conectando…";
  } else if (kind === "error") {
    pill.textContent = "🔴 Error de conexión";
    pill.classList.add("is-error");
    tabPill?.classList.add("hidden");
    topBtn?.classList.add("is-error");
    if (topLbl) topLbl.textContent = "Error";
  } else {
    pill.textContent = "⚪ Sin conectar";
    tabPill?.classList.add("hidden");
    if (topLbl) topLbl.textContent = "Local";
  }
  msg.textContent = message || "";
}

function getMergedRoomEvents() {
  const localEvents = Array.isArray(state.locke.social.events) ? state.locke.social.events : [];
  const remoteMap = state.fbRoomData?.events && typeof state.fbRoomData.events === "object"
    ? state.fbRoomData.events
    : {};
  const byId = new Map();
  for (const ev of localEvents) {
    if (ev && ev.id) byId.set(ev.id, ev);
  }
  for (const ev of Object.values(remoteMap)) {
    if (ev && ev.id) byId.set(ev.id, ev);
  }
  return [...byId.values()].sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0)).slice(0, 40);
}

function recordLockeEvent(type, text, detail = "") {
  const actor =
    state.fbClient?.playerName ||
    $("fb-player-name")?.value.trim() ||
    state.locke.social.players[0]?.name ||
    "Entrenador";
  const ev = {
    id: makeLockeUid("ev"),
    type: String(type || "info"),
    actor,
    actorSlug: makePlayerSlug(actor),
    avatar: state.fbSelectedAvatar || "darkrai",
    text: String(text || ""),
    detail: String(detail || ""),
    at: Date.now(),
  };
  if (!Array.isArray(state.locke.social.events)) state.locke.social.events = [];
  state.locke.social.events.unshift(ev);
  if (state.locke.social.events.length > 40) {
    state.locke.social.events = state.locke.social.events.slice(0, 40);
  }
  saveLockeState(state.locke);
  if (state.fbClient) {
    state.fbClient.pushRoomEvent(ev).catch(() => {});
  }
  if (state.activeTab === "social") {
    renderSocialEventsAndMissions();
  }
}

function renderSocialEventsAndMissions() {
  const eventsRoot = $("room-events-root");
  if (eventsRoot) {
    renderRoomEventsFeed(eventsRoot, getMergedRoomEvents(), {
      filter: state.fbEventsFilter || "all",
      isOnline: Boolean(state.fbClient),
      byId: state.byId,
      escapeHtml,
      attachSprite: attachSpriteWithFallback,
      onFilterChange: (nextFilter) => {
        state.fbEventsFilter = nextFilter;
        renderSocialEventsAndMissions();
      },
      onClearLocal: () => {
        state.locke.social.events = [];
        saveLockeState(state.locke);
        renderSocialEventsAndMissions();
        showUiToast("Feed local limpiado.", "info");
      },
    });
  }

  const missionsRoot = $("social-missions-root");
  if (missionsRoot) {
    if (!Array.isArray(state.locke.social.missions)) state.locke.social.missions = [];
    renderMissionsBoard(missionsRoot, state.locke.social.missions, {
      filter: state.missionsFilter || "all",
      isOnline: Boolean(state.fbClient),
      players: state.locke.social.players || [],
      escapeHtml,
      onFilterChange: (nextFilter) => {
        state.missionsFilter = nextFilter;
        renderSocialEventsAndMissions();
      },
      onAddMission: ({ title, scope, assignee, points }) => {
        state.locke.social.missions.unshift({
          id: makeLockeUid("ms"),
          title,
          scope,
          assignee,
          points,
          done: false,
          completedBy: "",
          updatedAt: Date.now(),
        });
        persistAndRefreshMeta(true);
        renderSocialEventsAndMissions();
        showUiToast("Misión añadida al tablero.", "success");
      },
      onToggleMission: (msId) => {
        const ms = state.locke.social.missions.find((x) => x.id === msId);
        if (!ms) return;
        ms.done = !ms.done;
        const actor =
          state.fbClient?.playerName ||
          $("fb-player-name")?.value.trim() ||
          state.locke.social.players[0]?.name ||
          "Jugador";
        ms.completedBy = ms.done ? actor : "";
        ms.updatedAt = Date.now();
        if (ms.done) {
          recordLockeEvent(
            "mission",
            `Completó: ${ms.title}`,
            ms.points ? `+${ms.points} pts` : ""
          );
        }
        persistAndRefreshMeta(true);
        renderSocialEventsAndMissions();
      },
      onDeleteMission: (msId) => {
        state.locke.social.missions = state.locke.social.missions.filter((x) => x.id !== msId);
        persistAndRefreshMeta(true);
        renderSocialEventsAndMissions();
      },
    });
  }
}

function renderPartnerViewer(player) {
  const viewer = $("fb-partner-viewer");
  if (!player) {
    viewer.classList.add("hidden");
    viewer.innerHTML = "";
    return;
  }

  const team = Array.isArray(player.team) ? player.team : [];
  const pc = Array.isArray(player.pc) ? player.pc : [];
  const gy = Array.isArray(player.graveyard) ? player.graveyard : [];
  const tr = player.tracker || {};
  const badgeCount = Array.isArray(tr.badges) ? tr.badges.filter(Boolean).length : 0;
  const routes = Array.isArray(tr.routes)
    ? tr.routes.filter((r) => r.speciesId || (r.status && r.status !== "pending"))
    : [];
  const updatedStr = player.updatedAt
    ? new Date(player.updatedAt).toLocaleTimeString("es-ES")
    : "—";
  const avId = player.avatar || "darkrai";

  const teamCards =
    team.length === 0
      ? `<p class="card-desc">Sin Pokémon en el equipo activo.</p>`
      : team
          .map((mon) => {
            const sp = state.byId.get(mon.speciesId);
            if (!sp) return "";
            const effTypes = getMonEffectiveTypes(mon, sp);
            const title = mon.nickname ? `${mon.nickname} (${sp.name})` : sp.name;
            const moveChips = (mon.moves || [])
              .map((mid) => {
                const mv = state.movesById.get(mid);
                if (!mv) return "";
                const c = TYPE_META[mv.type]?.color || "#64748b";
                return `<span class="move-chip"><span class="move-dot" style="background:${c}"></span>${escapeHtml(mv.nameEs)}</span>`;
              })
              .join("");
            return `
              <div class="team-slot-card">
                <div class="team-slot-head">
                  <img class="team-slot-sprite" data-fb-sp="${escapeHtml(sp.id)}" alt="" />
                  <div style="min-width:0;flex:1">
                    <div class="team-slot-title">${escapeHtml(title)}</div>
                    <div class="team-slot-sub">Nv. ${mon.level || 5}${mon.route ? ` · ${escapeHtml(mon.route)}` : ""}</div>
                    <div class="types-row" style="margin-top:4px">${effTypes.map((t) => renderTypeBadge(t, true)).join("")}</div>
                  </div>
                </div>
                <div class="team-moves-row">${moveChips || `<span class="team-slot-sub">Sin movimientos</span>`}</div>
              </div>
            `;
          })
          .join("");

  const formatMiniList = (arr, isGy = false) =>
    arr.length === 0
      ? `<span class="card-desc">Ninguno</span>`
      : arr
          .map((m) => {
            const sp = state.byId.get(m.speciesId);
            const nm = m.nickname ? `${m.nickname} (${sp?.name || m.speciesId})` : sp?.name || m.speciesId;
            const extra = isGy && m.deathCause ? ` · ${m.deathCause}` : "";
            return `<span class="wheel-tag">${escapeHtml(nm)} Nv.${m.level || 5}${escapeHtml(extra)}</span>`;
          })
          .join("");

  const routeTags =
    routes.length === 0
      ? `<span class="card-desc">Sin rutas registradas todavía.</span>`
      : routes
          .slice(0, 24)
          .map((r) => {
            const sp = state.byId.get(r.speciesId);
            const icon =
              r.status === "captured"
                ? "✅"
                : r.status === "gift"
                ? "🎁"
                : r.status === "dead"
                ? "🪦"
                : r.status === "failed"
                ? "❌"
                : "🔁";
            return `<span class="wheel-tag">${icon} <strong>${escapeHtml(r.name)}:</strong> ${escapeHtml(
              sp ? sp.name : r.speciesId || "—"
            )}</span>`;
          })
          .join("");

  viewer.innerHTML = `
    <div class="fb-partner-head">
      <div style="display:flex;align-items:center;gap:10px">
        <img class="fb-live-avatar" data-fb-sp="${escapeHtml(avId)}" alt="" />
        <div>
          <strong style="font-size:1.05rem">👁️ Partida en directo de ${escapeHtml(player.name || player.slug)}</strong>
          <div class="dd-sub">Última sincronización: ${updatedStr} (solo lectura)</div>
        </div>
      </div>
      <div class="fb-partner-stats">
        <span class="meta-pill">🏅 ${badgeCount}/8 Medallas</span>
        <span class="meta-pill">❤️ ${tr.lives ?? "—"} Vidas</span>
        <span class="meta-pill">🔒 Cap ${tr.levelCap ?? "—"}</span>
        <button type="button" class="mini-btn" id="btn-fb-close-viewer">✕ Cerrar</button>
      </div>
    </div>
    <div>
      <span class="block-label">Equipo Activo (${team.length}/6)</span>
      <div class="team-grid" style="margin-top:8px">${teamCards}</div>
    </div>
    <div class="two-col-grid">
      <div>
        <span class="block-label">💻 Caja PC (${pc.length})</span>
        <div class="wheel-tags">${formatMiniList(pc, false)}</div>
      </div>
      <div>
        <span class="block-label">🪦 Cementerio (${gy.length})</span>
        <div class="wheel-tags">${formatMiniList(gy, true)}</div>
      </div>
    </div>
    <div>
      <span class="block-label">🗺️ Rutas registradas (${routes.length})</span>
      <div class="wheel-tags">${routeTags}</div>
    </div>
  `;

  viewer.querySelectorAll("img[data-fb-sp]").forEach((img) => {
    const sp = state.byId.get(img.dataset.fbSp);
    if (sp) attachSpriteWithFallback(img, sp, false, false);
  });

  $("btn-fb-close-viewer").addEventListener("click", () => {
    state.fbViewingSlug = null;
    renderFirebaseRoom();
  });

  viewer.classList.remove("hidden");
}

function renderFirebaseRoom() {
  const wrap = $("fb-room-players-wrap");
  const listEl = $("fb-room-players");
  const modeBanner = $("fb-mode-banner");
  const offlineHint = $("fb-offline-empty-hint");
  const cfgDetails = $("fb-config-details");
  const syncPlayersBtn = $("btn-sync-room-players");
  const isConnected = Boolean(state.fbClient);
  const inputRoom = normalizeRoomCode($("fb-room-code")?.value || "");
  const inputName = ($("fb-player-name")?.value || "").trim() || "Jugador";
  const inputDb = normalizeFirebaseUrl($("fb-db-url")?.value || "");
  const roomMismatch = Boolean(
    isConnected && inputRoom && inputRoom !== state.fbClient.roomCode
  );
  const connDirty = Boolean(
    isConnected &&
      (roomMismatch ||
        (inputName && inputName !== (state.fbClient.playerName || "Jugador")) ||
        (inputDb && inputDb !== state.fbClient.dbUrl))
  );

  const connectBtn = $("btn-fb-connect");
  if (connectBtn) {
    connectBtn.classList.toggle("hidden", isConnected && !connDirty);
    connectBtn.textContent = roomMismatch
      ? `🔄 Cambiar a sala ${inputRoom}`
      : connDirty
      ? "🔄 Reconectar con estos datos"
      : "🔗 Conectar a la Sala";
  }
  $("btn-fb-sync-now").classList.toggle("hidden", !isConnected);
  $("btn-fb-copy-invite").classList.toggle("hidden", !isConnected);
  $("btn-fb-disconnect").classList.toggle("hidden", !isConnected);
  if (syncPlayersBtn) syncPlayersBtn.classList.toggle("hidden", !isConnected);
  if (offlineHint) offlineHint.classList.toggle("hidden", isConnected);

  if (cfgDetails) {
    if (isConnected && !state.fbWasConnected) {
      cfgDetails.open = connDirty;
    } else if (!isConnected && state.fbWasConnected) {
      cfgDetails.open = true;
    }
  }
  state.fbWasConnected = isConnected;

  if (modeBanner) {
    if (isConnected && roomMismatch) {
      modeBanner.className = "fb-mode-banner is-offline";
      modeBanner.innerHTML = `<span>⚠️ <strong>Sala diferente:</strong> estás conectado a <code>${escapeHtml(state.fbClient.roomCode)}</code>, pero arriba pone <code>${escapeHtml(inputRoom)}</code>. Pulsa <strong>Cambiar a sala ${escapeHtml(inputRoom)}</strong>.</span>`;
    } else if (isConnected) {
      modeBanner.className = "fb-mode-banner is-online hidden";
      modeBanner.innerHTML = "";
    } else if (isCloudConfigured($("fb-db-url")?.value || "")) {
      modeBanner.className = "fb-mode-banner is-offline";
      modeBanner.innerHTML = `<span>☁️ <strong>Nube lista:</strong> escribe tu nombre y pulsa <strong>Conectar a la Sala</strong>.</span>`;
    } else {
      modeBanner.className = "fb-mode-banner is-offline";
      modeBanner.innerHTML = `<span>💾 <strong>Modo local:</strong> pega tu URL de Firebase o configúrala en <code>config/cloud-config.js</code> para jugar en vivo.</span>`;
    }
  }

  if (!isConnected || !state.fbRoomData) {
    wrap.classList.add("hidden");
    renderPartnerViewer(null);
    renderSocialEventsAndMissions();
    return;
  }

  wrap.classList.remove("hidden");
  renderLivePlayersGrid(listEl, state.fbRoomData, {
    mySlug: state.fbClient.playerSlug,
    viewingSlug: state.fbViewingSlug,
    byId: state.byId,
    templates: GAME_TEMPLATES,
    escapeHtml,
    attachSprite: attachSpriteWithFallback,
    onViewPlayer: (slug) => {
      state.fbViewingSlug = slug;
      renderFirebaseRoom();
    },
    onOpenSpecies: (spId) => {
      if (state.byId.has(spId)) {
        selectPokemon(spId, true);
        switchTab("pokedex");
      }
    },
  });

  const playersObj = state.fbRoomData.players || {};
  const viewed = state.fbViewingSlug ? playersObj[state.fbViewingSlug] : null;
  renderPartnerViewer(viewed);
  renderSocialEventsAndMissions();
}

function applyRemoteSelfPlayerState(remotePl) {
  if (!remotePl || typeof remotePl !== "object") return false;
  const remoteTs = Number(remotePl.updatedAt) || 0;
  const localTs = Number(state.locke.localUpdatedAt) || 0;
  if (remoteTs <= localTs) return false;

  const base = createDefaultLockeState();
  state.locke.localUpdatedAt = remoteTs;
  if (remotePl.team !== undefined) state.locke.team = toArraySafe(remotePl.team).slice(0, 6);
  if (remotePl.pc !== undefined) state.locke.pc = toArraySafe(remotePl.pc);
  if (remotePl.graveyard !== undefined) state.locke.graveyard = toArraySafe(remotePl.graveyard);
  if (remotePl.tracker && typeof remotePl.tracker === "object") {
    const rt = remotePl.tracker;
    state.locke.tracker = {
      ...base.tracker,
      ...state.locke.tracker,
      ...rt,
      totalLives: Math.max(
        1,
        Number(rt.totalLives) || Number(state.locke.tracker.totalLives) || Number(rt.lives) || 10
      ),
      clauses: {
        ...base.tracker.clauses,
        ...(state.locke.tracker.clauses || {}),
        ...(rt.clauses && typeof rt.clauses === "object" ? rt.clauses : {}),
      },
      badges: Array.isArray(rt.badges)
        ? rt.badges.slice(0, 8)
        : state.locke.tracker.badges,
      routes: Array.isArray(rt.routes)
        ? rt.routes
        : state.locke.tracker.routes,
    };
    const tpl = getGameTemplateById(state.locke.tracker.gameId);
    const nextIdx = state.locke.tracker.badges.findIndex((b) => !b);
    if (nextIdx !== -1 && tpl.badges[nextIdx]) {
      state.locke.tracker.levelCap = tpl.badges[nextIdx].cap;
    }
  }
  if (remotePl.economy && typeof remotePl.economy === "object") {
    state.locke.economy = normalizeEconomyState(remotePl.economy);
  }
  const newReadyMissions = evaluateAutoMissions(state.locke, state.byId).filter((r) => r.claimable).length;
  saveLockeState(state.locke, { bumpTimestamp: false });
  refreshMetaBadgesUi();

  if (state.activeTab === "home") renderHomeTab();
  else if (state.activeTab === "dashboard") renderDashboardTab();
  else if (state.activeTab === "team") renderTeamTab();
  else if (state.activeTab === "tracker") renderTrackerTab();
  else if (state.activeTab === "guide") renderGuideTab();
  else if (state.activeTab === "economy" && !state.ecoRouletteSpinning) renderEconomyTab();
  else if (state.activeTab === "social") renderSocialTab();
  else if (state.activeTab === "arena") renderArenaTeambuilder();

  const baseMsg =
    remotePl.syncSource === "launcher"
      ? "☁️ Sincronizado desde PokeData Launcher"
      : "☁️ Progreso más reciente cargado desde la nube";
  const msg = newReadyMissions > 0 ? `${baseMsg} · 🎯 ${newReadyMissions} misión(es) lista(s)` : baseMsg;
  showUiToast(msg, "success", 3600);
  return true;
}

function initFirebaseRoomControls() {
  const saved = loadFirebaseConfig();
  const params = new URLSearchParams(location.search);
  const urlDb = getResolvedCloudDbUrl(saved.dbUrl, params.get("db") || "");
  const urlRoom = params.get("room") || saved.roomCode || CLOUD_CONFIG.defaultRoomCode || "";

  $("fb-db-url").value = urlDb;
  $("fb-room-code").value = urlRoom;
  $("fb-player-name").value = saved.playerName || "";
  state.fbSelectedAvatar = saved.avatar || "darkrai";

  const drawAvatarPicker = () => {
    const curLabel = $("fb-avatar-current-label");
    if (curLabel) {
      const avMeta = TRAINER_AVATARS.find((a) => a.id === state.fbSelectedAvatar);
      curLabel.textContent = avMeta ? avMeta.label : state.fbSelectedAvatar;
    }
    const picker = $("fb-avatar-picker");
    if (!picker) return;
    renderAvatarPicker(picker, state.fbSelectedAvatar, {
      avatars: TRAINER_AVATARS,
      byId: state.byId,
      attachSprite: attachSpriteWithFallback,
      onSelect: (avId) => {
        state.fbSelectedAvatar = avId;
        const curCfg = loadFirebaseConfig();
        saveFirebaseConfig({
          dbUrl: $("fb-db-url").value.trim(),
          roomCode: $("fb-room-code").value.trim(),
          playerName: $("fb-player-name").value.trim(),
          avatar: avId,
          autoReconnect: Boolean(curCfg.autoReconnect),
        });
        drawAvatarPicker();
        refreshMetaBadgesUi();
        updateWatcherCommandPreview();
      },
    });
  };
  drawAvatarPicker();
  $("fb-player-name")?.addEventListener("input", () => {
    refreshMetaBadgesUi();
    if (state.fbClient) renderFirebaseRoom();
  });
  $("fb-room-code")?.addEventListener("input", () => {
    if (state.fbClient) renderFirebaseRoom();
  });
  $("fb-db-url")?.addEventListener("input", () => {
    if (state.fbClient) renderFirebaseRoom();
  });
  renderFirebaseRoom();

  $("btn-fb-gen-code").addEventListener("click", () => {
    $("fb-room-code").value = generateRoomCode();
    if (state.fbClient) renderFirebaseRoom();
  });

  $("btn-sync-room-players")?.addEventListener("click", () => {
    if (!state.fbRoomData?.players) return;
    const existingNames = new Set(
      state.locke.social.players.map((p) => String(p.name || "").trim().toLowerCase())
    );
    let added = 0;
    for (const pl of Object.values(state.fbRoomData.players)) {
      const nm = String(pl.name || pl.slug || "").trim();
      if (!nm || existingNames.has(nm.toLowerCase())) continue;
      state.locke.social.players.push({
        id: makeLockeUid("pl"),
        name: nm,
        lives: Number(pl.tracker?.lives) || 10,
        wins: 0,
        losses: 0,
      });
      existingNames.add(nm.toLowerCase());
      added += 1;
    }
    if (added > 0) {
      persistAndRefreshMeta(true);
      renderSocialTab();
      showUiToast(`Importado(s) ${added} jugador(es) al marcador.`, "success");
    } else {
      showUiToast("Todos los jugadores de la sala ya están en el marcador.", "info");
    }
  });

  $("btn-fb-connect").addEventListener("click", async () => {
    const dbUrl = $("fb-db-url").value.trim();
    const roomCode = $("fb-room-code").value.trim();
    const playerName = $("fb-player-name").value.trim() || "Jugador";
    const avatar = state.fbSelectedAvatar || "darkrai";

    if (state.fbClient) {
      state.fbClient.disconnect();
      state.fbClient = null;
    }

    try {
      const client = createFirebaseRoomClient({
        dbUrl,
        roomCode,
        playerName,
        avatar,
        onRoomUpdate: (roomData, mySlug) => {
          state.fbRoomData = roomData;
          // Auto-select partner to view if one joins and nobody is selected yet
          if (!state.fbViewingSlug && roomData.players) {
            const other = Object.keys(roomData.players).find((s) => s !== mySlug);
            if (other) state.fbViewingSlug = other;
          }
          // Adopt newer remote state for our own player (e.g. saved by PokeData Launcher while web was closed)
          if (roomData.players && roomData.players[mySlug]) {
            applyRemoteSelfPlayerState(roomData.players[mySlug]);
          }
          // Merge incoming shared social changes from peers without echo loops
          const sh = roomData.shared;
          if (
            sh &&
            typeof sh === "object" &&
            Number(sh.updatedAt) > state.lastSharedSyncedAt &&
            sh.updatedBy !== client.playerName
          ) {
            state.lastSharedSyncedAt = Number(sh.updatedAt);
            if (Array.isArray(sh.players) && sh.players.length > 0) state.locke.social.players = sh.players;
            if (Array.isArray(sh.matches)) state.locke.social.matches = sh.matches;
            if (Array.isArray(sh.rules)) state.locke.social.rules = sh.rules;
            if (Array.isArray(sh.wheelOptions) && sh.wheelOptions.length > 0) state.locke.social.wheelOptions = sh.wheelOptions;
            if (Array.isArray(sh.missions)) state.locke.social.missions = sh.missions;
            saveLockeState(state.locke, { bumpTimestamp: false });
            if (state.activeTab === "social") renderSocialTab();
          }
          renderFirebaseRoom();
          handleFirebaseEconomyAndTrades(roomData, mySlug);
          handleFirebaseBattleSync(roomData, mySlug);
          renderCardsRoomBanner();
        },
        onStatusChange: (kind, text) => {
          setFirebaseStatusUi(kind, text);
        },
      });
      saveFirebaseConfig({ dbUrl, roomCode, playerName, avatar, autoReconnect: true });
      state.fbClient = client;
      const connRes = await client.connect(state.locke);
      renderFirebaseRoom();
      if (!state.fbAutoConnecting) {
        recordLockeEvent(
          "join",
          `Se conectó a la sala ${client.roomCode}`,
          getGameTemplateById(state.locke.tracker.gameId).name
        );
        if (!connRes?.adoptedRemote) {
          showUiToast(`Conectado a la sala ${client.roomCode}`, "success");
        }
      }
      state.fbAutoConnecting = false;
    } catch (err) {
      state.fbAutoConnecting = false;
      state.fbClient = null;
      setFirebaseStatusUi("error", err.message);
      renderFirebaseRoom();
    }
  });

  $("btn-fb-disconnect").addEventListener("click", () => {
    const curCfg = loadFirebaseConfig();
    saveFirebaseConfig({ ...curCfg, autoReconnect: false });
    if (state.fbClient) {
      state.fbClient.disconnect();
      state.fbClient = null;
      state.fbRoomData = null;
      state.fbViewingSlug = null;
      renderFirebaseRoom();
      showUiToast("Desconectado de la sala. Modo local activo.", "info");
    }
  });

  if (saved.autoReconnect && urlDb && urlRoom && saved.playerName) {
    setTimeout(() => {
      if (!state.fbClient) {
        state.fbAutoConnecting = true;
        $("btn-fb-connect")?.click();
      }
    }, 150);
  } else if (params.get("room")) {
    switchTab("social");
    showUiToast("Invitación de sala detectada: escribe tu nombre, elige avatar y pulsa Conectar.", "info", 4200);
  }

  $("btn-fb-sync-now").addEventListener("click", async () => {
    if (!state.fbClient) return;
    try {
      await state.fbClient.pushPlayerState(state.locke);
      await state.fbClient.pushSharedSocial(state.locke.social);
      setFirebaseStatusUi("connected", `Sincronización manual completada · ${new Date().toLocaleTimeString("es-ES")}`);
    } catch (err) {
      setFirebaseStatusUi("error", err.message);
    }
  });

  $("btn-fb-copy-invite").addEventListener("click", async () => {
    if (!state.fbClient) return;
    const base = `${location.origin}${location.pathname}`;
    const invite = `${base}?room=${encodeURIComponent(state.fbClient.roomCode)}&db=${encodeURIComponent(
      state.fbClient.dbUrl
    )}`;
    try {
      await navigator.clipboard.writeText(invite);
      $("fb-status-msg").textContent = "✅ Enlace de invitación copiado al portapapeles. Pásalo a tu compañero.";
      showUiToast("Enlace de invitación copiado", "success");
    } catch {
      $("fb-status-msg").textContent = `Copia este enlace: ${invite}`;
    }
  });
}

/* =========================================================
 * TAB 7: ARENA SHOWDOWN (@pkmn/sim + @pkmn/randoms)
 * ========================================================= */

function psHpColor(pct) {
  if (pct > 50) return "#19c019";
  if (pct > 20) return "#f5d027";
  return "#ee3925";
}

function psBoostLabel(statKey, stage) {
  const pos = { 1: "1.5×", 2: "2×", 3: "2.5×", 4: "3×", 5: "3.5×", 6: "4×" };
  const neg = { "-1": "0.67×", "-2": "0.5×", "-3": "0.4×", "-4": "0.33×", "-5": "0.29×", "-6": "0.25×" };
  const names = { atk: "Atk", def: "Def", spa: "SpA", spd: "SpD", spe: "Spe", accuracy: "Acc", evasion: "Eva" };
  const mult = stage > 0 ? pos[stage] || `+${stage}` : neg[String(stage)] || String(stage);
  return `${mult} ${names[statKey] || statKey.toUpperCase()}`;
}

function psParseCondition(condStr) {
  const raw = String(condStr || "0 fnt").trim();
  if (raw === "0 fnt" || raw.endsWith(" fnt")) {
    return { cur: 0, max: 100, pct: 0, status: "", fainted: true };
  }
  const [hpPart, stPart] = raw.split(" ");
  const [curS, maxS] = (hpPart || "100/100").split("/");
  const cur = Number(curS) || 0;
  const max = Number(maxS) || 100;
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((cur / max) * 100))) : 0;
  return { cur, max, pct, status: (stPart || "").toUpperCase(), fainted: cur <= 0 };
}

function psLookupSpecies(speciesName) {
  if (!speciesName) return null;
  const cleaned = String(speciesName).replace(/-\*$/, "").trim();
  const norm = cleaned.toLowerCase().replace(/[^a-z0-9]/g, "");
  return state.byId.get(norm) || null;
}

function psMoveTintStyle(typeEn) {
  const hex = TYPE_META[typeEn]?.color || "#64748b";
  // Classic Showdown subtle pastel gradient tint based on move type
  return `background: linear-gradient(180deg, #ffffff 0%, ${hex}26 100%); border-color: ${hex}aa;`;
}

function setArenaSprite(imgEl, spriteId, isBack = false) {
  const urls = isBack
    ? [
        `https://play.pokemonshowdown.com/sprites/ani-back/${spriteId}.gif`,
        `https://play.pokemonshowdown.com/sprites/gen5ani-back/${spriteId}.gif`,
        `https://play.pokemonshowdown.com/sprites/ani/${spriteId}.gif`,
        `https://play.pokemonshowdown.com/sprites/home/${spriteId}.png`,
        `https://play.pokemonshowdown.com/sprites/gen5/${spriteId}.png`,
      ]
    : [
        `https://play.pokemonshowdown.com/sprites/ani/${spriteId}.gif`,
        `https://play.pokemonshowdown.com/sprites/gen5ani/${spriteId}.gif`,
        `https://play.pokemonshowdown.com/sprites/home/${spriteId}.png`,
        `https://play.pokemonshowdown.com/sprites/gen5/${spriteId}.png`,
      ];
  let idx = 0;
  imgEl.onerror = () => {
    idx += 1;
    if (idx < urls.length) imgEl.src = urls[idx];
    else imgEl.onerror = null;
  };
  imgEl.src = urls[0];
}

function setArenaMiniIcon(imgEl, spriteId) {
  const urls = [
    `https://play.pokemonshowdown.com/sprites/home/${spriteId}.png`,
    `https://play.pokemonshowdown.com/sprites/gen5/${spriteId}.png`,
  ];
  if (String(spriteId).includes("-")) {
    const base = String(spriteId).split("-")[0];
    if (base) {
      urls.push(
        `https://play.pokemonshowdown.com/sprites/home/${base}.png`,
        `https://play.pokemonshowdown.com/sprites/gen5/${base}.png`
      );
    }
  }
  let idx = 0;
  imgEl.onerror = () => {
    idx += 1;
    if (idx < urls.length) imgEl.src = urls[idx];
    else imgEl.onerror = null;
  };
  imgEl.src = urls[0];
}

function renderPsSidebarHtml(sideObj, isMe, myReq) {
  const avatarUrl = isMe
    ? "https://play.pokemonshowdown.com/sprites/trainers/hilbert.png"
    : "https://play.pokemonshowdown.com/sprites/trainers/hilda.png";

  let slotsHtml = "";
  if (isMe && myReq?.side?.pokemon?.length) {
    const pokes = myReq.side.pokemon;
    slotsHtml = pokes
      .map((pk, idx) => {
        const species = (pk.details || "").split(",")[0].trim();
        const cond = psParseCondition(pk.condition);
        const spObj = psLookupSpecies(species);
        const sid = spObj ? spObj.spriteId : toShowdownSpriteId(species);
        const cls = `ps-team-icon-slot ${pk.active ? "is-active" : ""} ${cond.fainted ? "is-fainted" : ""}`;
        return `
          <div class="${cls}" data-ps-tip="my-mon" data-mon-idx="${idx}">
            <img data-mini-sid="${escapeHtml(sid)}" alt="${escapeHtml(species)}" />
            <div class="ps-mini-hp"><div class="ps-mini-hp-fill" style="width:${cond.pct}%;background:${psHpColor(cond.pct)}"></div></div>
          </div>
        `;
      })
      .join("");
  } else {
    const previewList = Array.isArray(sideObj?.previewTeam) && sideObj.previewTeam.length > 0
      ? sideObj.previewTeam
      : null;
    const rosterArr = previewList
      ? previewList.map((pt) => {
          const live = sideObj?.roster?.[pt.species];
          return live ? { ...pt, ...live } : pt;
        })
      : Object.values(sideObj?.roster || {});
    const activeSpecies = sideObj?.active?.species || "";
    slotsHtml = Array.from({ length: Math.max(rosterArr.length, 6) }, (_, idx) => {
      const r = rosterArr[idx];
      if (!r) {
        return `<div class="ps-team-icon-slot" title="Pokémon sin revelar"><span class="ps-pokeball-dot"></span></div>`;
      }
      const spObj = psLookupSpecies(r.species);
      const sid = r.spriteId || spObj?.spriteId || toShowdownSpriteId(r.species);
      const isAct = r.species === activeSpecies && !r.fainted;
      const cls = `ps-team-icon-slot ${isAct ? "is-active" : ""} ${r.fainted ? "is-fainted" : ""}`;
      const hpPct = r.fainted ? 0 : r.hpPct ?? 100;
      return `
        <div class="${cls}" data-ps-tip="opp-mon" data-opp-species="${escapeHtml(r.species)}">
          <img data-mini-sid="${escapeHtml(sid)}" alt="${escapeHtml(r.species)}" />
          <div class="ps-mini-hp"><div class="ps-mini-hp-fill" style="width:${hpPct}%;background:${psHpColor(hpPct)}"></div></div>
        </div>
      `;
    }).join("");
  }

  return `
    <div class="ps-trainer-avatar"><img src="${avatarUrl}" alt="${escapeHtml(sideObj?.name || "")}" /></div>
    <div class="ps-trainer-name" title="${escapeHtml(sideObj?.name || "")}">${escapeHtml(sideObj?.name || (isMe ? "Tú" : "Rival"))}</div>
    <div class="ps-team-icons">${slotsHtml}</div>
  `;
}

function renderArenaActiveSlot(zoneEl, sideObj, isMe) {
  const active = sideObj?.active;
  if (!active) {
    zoneEl.innerHTML = "";
    zoneEl.dataset.renderedSid = "";
    return;
  }

  const hpPct = active.hpPct ?? 100;
  const hpColor = psHpColor(hpPct);
  const genderHtml =
    active.gender === "♂"
      ? `<span class="ps-gender-m">♂</span>`
      : active.gender === "♀"
      ? `<span class="ps-gender-f">♀</span>`
      : "";

  const statusTag = active.status
    ? `<span class="ps-status-tag ps-status-${escapeHtml(active.status)}">${escapeHtml(active.status)}</span>`
    : "";
  const isMegaForm = /-mega\b|-megax\b|-megay\b/i.test(String(active.spriteId || ""));
  const isPrimalForm = /-primal\b/i.test(String(active.spriteId || ""));
  const megaTag = isMegaForm
    ? `<span class="ps-mega-tag">🧬 MEGA</span>`
    : isPrimalForm
    ? `<span class="ps-mega-tag is-primal">🌋 PRIMAL</span>`
    : "";
  const teraTag = active.teraType
    ? `<span class="ps-tera-tag">💎 ${escapeHtml(TYPE_META[active.teraType]?.es || active.teraType)}</span>`
    : "";
  const boostTags = Object.entries(active.boosts || {})
    .filter(([, v]) => v !== 0)
    .map(([k, v]) => {
      const cls = v > 0 ? "ps-boost-tag ps-boost-up" : "ps-boost-tag ps-boost-down";
      return `<span class="${cls}">${escapeHtml(psBoostLabel(k, v))}</span>`;
    })
    .join("");
  const volatileTags = (active.volatiles || [])
    .map((v) => `<span class="ps-volatile-tag">${escapeHtml(v)}</span>`)
    .join("");

  const tagsHtml = `${statusTag}${megaTag}${teraTag}${boostTags}${volatileTags}`;
  const nameHtml = `<span>${escapeHtml(active.name || active.species)}</span>${genderHtml}<span class="ps-statbar-lvl">L${active.level || 100}</span>`;

  // Patch IN-PLACE if the same Pokémon/form is already rendered (keeps smooth HP bar transitions & sprite animations!)
  if (zoneEl.dataset.renderedSid === active.spriteId && zoneEl.querySelector(".ps-hpbar-fill")) {
    const nameEl = zoneEl.querySelector(".ps-statbar-name");
    const fillEl = zoneEl.querySelector(".ps-hpbar-fill");
    const pctEl = zoneEl.querySelector(".ps-hpbar-pct");
    const stRow = zoneEl.querySelector(".ps-status-row");
    if (nameEl) nameEl.innerHTML = nameHtml;
    if (fillEl) {
      fillEl.style.width = `${hpPct}%`;
      fillEl.style.background = hpColor;
    }
    if (pctEl) pctEl.textContent = `${hpPct}%`;
    if (stRow) stRow.innerHTML = tagsHtml;
    return;
  }

  zoneEl.dataset.renderedSid = active.spriteId;
  zoneEl.innerHTML = `
    <div class="ps-statbar" data-ps-tip="${isMe ? "active-me" : "active-opp"}">
      <div class="ps-statbar-name">${nameHtml}</div>
      <div class="ps-hpbar-row">
        <div class="ps-hpbar-track">
          <div class="ps-hpbar-fill" style="width:${hpPct}%;background:${hpColor}"></div>
        </div>
        <span class="ps-hpbar-pct">${hpPct}%</span>
      </div>
      <div class="ps-status-row">${tagsHtml}</div>
    </div>
    <div class="ps-sprite-stage" data-ps-tip="${isMe ? "active-me" : "active-opp"}">
      <div class="ps-shadow"></div>
      <img class="ps-sprite" alt="${escapeHtml(active.species)}" />
    </div>
  `;
  const img = zoneEl.querySelector(".ps-sprite");
  if (img) setArenaSprite(img, active.spriteId, isMe);
}

function showPsTooltip(html, alignRight = false) {
  const tt = $("ps-tooltip");
  if (!tt) return;
  tt.innerHTML = html;
  tt.classList.toggle("align-right", alignRight);
  tt.classList.remove("hidden");
}

function hidePsTooltip() {
  const tt = $("ps-tooltip");
  if (tt) tt.classList.add("hidden");
}

function buildMyMonTooltipHtml(pk) {
  if (!pk) return "";
  const detailsParts = (pk.details || "").split(",").map((s) => s.trim());
  const species = detailsParts[0] || "Pokémon";
  const lvlMatch = (pk.details || "").match(/L(\d+)/);
  const level = lvlMatch ? Number(lvlMatch[1]) : 100;
  const cond = psParseCondition(pk.condition);
  const spObj = psLookupSpecies(species);
  const typesHtml = (spObj?.types || []).map((t) => renderTypeBadge(t, true)).join("");
  const st = pk.stats || {};
  const statsLine = st.atk
    ? `Atk ${st.atk} · Def ${st.def} · SpA ${st.spa} · SpD ${st.spd} · Spe ${st.spe}`
    : spObj
    ? `Base: ${spObj.stats.hp}/${spObj.stats.atk}/${spObj.stats.def}/${spObj.stats.spa}/${spObj.stats.spd}/${spObj.stats.spe}`
    : "";
  const movesList = (pk.moves || [])
    .map((id) => state.movesById.get(id)?.nameEs || id)
    .join(" · ");

  const rawAb = pk.baseAbility || pk.ability || "";
  const abDisplay = getAbilityDisplayLabel(rawAb);
  const rawItem = pk.item || "";
  const resolvedItemId = resolveItemTextToId(rawItem) || cleanLookupKey(rawItem);
  const itemDisplay = rawItem ? getItemDisplayLabel(resolvedItemId) || rawItem : "Ninguno";

  return `
    <div class="ps-tt-head">
      <span class="ps-tt-title">${escapeHtml(species)} <small>L${level}</small></span>
      <span class="ps-tt-types">${typesHtml}</span>
    </div>
    <div class="ps-tt-row"><strong>HP:</strong> ${cond.fainted ? "Debilitado (0%)" : `${cond.cur}/${cond.max} (${cond.pct}%)`}${cond.status ? ` · <strong>${escapeHtml(cond.status)}</strong>` : ""}</div>
    <div class="ps-tt-row"><strong>Habilidad:</strong> ${escapeHtml(abDisplay)} · <strong>Objeto:</strong> ${escapeHtml(itemDisplay)}</div>
    ${statsLine ? `<div class="ps-tt-stats">${escapeHtml(statsLine)}</div>` : ""}
    ${movesList ? `<div class="ps-tt-moves"><strong>Movimientos:</strong> ${escapeHtml(movesList)}</div>` : ""}
  `;
}

function buildOppMonTooltipHtml(speciesName, activeObj, rosterEntry) {
  const species = activeObj?.species || rosterEntry?.species || speciesName;
  if (!species) return "";
  const spObj = psLookupSpecies(species);
  const level = activeObj?.level || rosterEntry?.level || 100;
  const hpPct = activeObj ? activeObj.hpPct : rosterEntry?.fainted ? 0 : rosterEntry?.hpPct ?? 100;
  const status = activeObj?.status || "";
  const types = activeObj?.teraType ? [activeObj.teraType] : spObj?.types || [];
  const typesHtml = types.map((t) => renderTypeBadge(t, true)).join("");
  const baseLine = spObj
    ? `Base: HP ${spObj.stats.hp} · Atk ${spObj.stats.atk} · Def ${spObj.stats.def} · SpA ${spObj.stats.spa} · SpD ${spObj.stats.spd} · Spe ${spObj.stats.spe}`
    : "";
  let speRange = "";
  if (spObj) {
    const minSpe = Math.floor(((2 * spObj.stats.spe + 31) * level) / 100) + 5;
    const maxSpe = Math.floor((Math.floor(((2 * spObj.stats.spe + 31 + 63) * level) / 100) + 5) * 1.1);
    speRange = `${minSpe} – ${maxSpe}`;
  }
  const revealedAb = rosterEntry?.revealedAbility;
  const abRow = revealedAb
    ? `<div class="ps-tt-row"><strong>Habilidad revelada:</strong> ${escapeHtml(getAbilityDisplayLabel(revealedAb))}</div>`
    : `<div class="ps-tt-row"><strong>Posibles habilidades:</strong> ${escapeHtml(spObj?.abilities ? Object.values(spObj.abilities).map((a) => a.nameEs || a.name).join(" / ") : "—")}</div>`;

  const revealedItem = rosterEntry?.revealedItem;
  const itemRow = revealedItem
    ? `<div class="ps-tt-row"><strong>Objeto revelado:</strong> ${escapeHtml(getItemDisplayLabel(resolveItemTextToId(revealedItem) || cleanLookupKey(revealedItem)) || revealedItem)}${rosterEntry.consumedItem ? " (usado)" : ""}</div>`
    : "";

  const revealed = (rosterEntry?.moves || []).map((mv) => {
    const id = mv.toLowerCase().replace(/[^a-z0-9]/g, "");
    return state.movesById.get(id)?.nameEs || mv;
  });

  return `
    <div class="ps-tt-head">
      <span class="ps-tt-title">${escapeHtml(species)} <small>L${level}</small></span>
      <span class="ps-tt-types">${typesHtml}</span>
    </div>
    <div class="ps-tt-row"><strong>HP:</strong> ${hpPct}%${status ? ` · <strong>${escapeHtml(status)}</strong>` : ""}${activeObj?.teraType ? ` · <strong>💎 Tera ${escapeHtml(TYPE_META[activeObj.teraType]?.es || activeObj.teraType)}</strong>` : ""}</div>
    ${speRange ? `<div class="ps-tt-row"><strong>Velocidad estimada (L${level}):</strong> ${escapeHtml(speRange)}</div>` : ""}
    ${abRow}
    ${itemRow}
    ${baseLine ? `<div class="ps-tt-stats">${escapeHtml(baseLine)}</div>` : ""}
    <div class="ps-tt-moves"><strong>Movimientos revelados:</strong> ${revealed.length ? escapeHtml(revealed.join(" · ")) : "Ninguno todavía"}</div>
  `;
}

function buildMoveTooltipHtml(moveObj) {
  if (!moveObj) return "";
  const mvData = state.movesById.get(moveObj.id);
  const nameEs = mvData?.nameEs || moveObj.move;
  const typeEn = mvData?.type || "Normal";
  const cat = mvData?.cat || "Physical";
  const catEs = cat === "Physical" ? "Físico" : cat === "Special" ? "Especial" : "Estado";
  const power = mvData?.power > 0 ? mvData.power : "—";
  const acc = formatMoveAcc(mvData);
  const prioTxt = mvData?.prio ? ` · <strong>Prioridad:</strong> ${mvData.prio > 0 ? `+${mvData.prio}` : mvData.prio}` : "";

  // Compute effectiveness against current active opponent
  let effHtml = "";
  const view = state.arena.view;
  if (view && cat !== "Status") {
    const oppSide = state.arena.role === "guest" ? view.p1 : view.p2;
    const oppAct = oppSide?.active;
    if (oppAct) {
      const spObj = psLookupSpecies(oppAct.species);
      const defTypes = oppAct.teraType ? [oppAct.teraType] : spObj?.types || [];
      if (defTypes.length && state.typeChart) {
        const defMap = computeTypeDefenses(state.typeChart, defTypes);
        const mult = defMap[typeEn] ?? 1;
        if (mult === 0) effHtml = `<div class="ps-tt-eff eff-immune">Inmune (×0) vs ${escapeHtml(oppAct.species)}</div>`;
        else if (mult >= 2) effHtml = `<div class="ps-tt-eff eff-super">¡Súper efectivo (×${mult}) vs ${escapeHtml(oppAct.species)}!</div>`;
        else if (mult < 1) effHtml = `<div class="ps-tt-eff eff-resist">Poco efectivo (${mult === 0.5 ? "1/2" : "1/4"}) vs ${escapeHtml(oppAct.species)}</div>`;
        else effHtml = `<div class="ps-tt-eff eff-neutral">Daño neutro (×1) vs ${escapeHtml(oppAct.species)}</div>`;
      }
    }
  }

  return `
    <div class="ps-tt-head">
      <span class="ps-tt-title">${escapeHtml(nameEs)}</span>
      <span class="ps-tt-types">${renderTypeBadge(typeEn, true)}</span>
    </div>
    <div class="ps-tt-row"><strong>Categoría:</strong> ${escapeHtml(catEs)} · <strong>Potencia:</strong> ${escapeHtml(String(power))} · <strong>Precisión:</strong> ${escapeHtml(String(acc))}${prioTxt}</div>
    <div class="ps-tt-row"><strong>PP:</strong> ${moveObj.pp !== undefined ? `${moveObj.pp}/${moveObj.maxpp}` : "—"}</div>
    ${effHtml}
  `;
}

function spawnFxNode(cls, styleObj, text = "", ttlMs = 850) {
  const layer = $("ps-fx-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = cls;
  Object.entries(styleObj || {}).forEach(([k, v]) => {
    if (k.startsWith("--")) el.style.setProperty(k, v);
    else el.style[k] = v;
  });
  if (text) el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), ttlMs);
}

function triggerSpriteAnim(zoneId, animClass, durationMs = 480) {
  const img = document.querySelector(`#${zoneId} .ps-sprite`);
  if (!img) return;
  img.classList.remove(
    "ps-anim-lunge-me",
    "ps-anim-lunge-opp",
    "ps-anim-hit",
    "ps-anim-faint",
    "ps-anim-mega",
    "ps-anim-mega-charge",
    "ps-anim-mega-reveal",
    "ps-anim-tera"
  );
  void img.offsetWidth;
  img.classList.add(animClass);
  if (animClass !== "ps-anim-faint") {
    setTimeout(() => img.classList.remove(animClass), durationMs);
  }
}

function playArenaFx(ev, rawLine = "") {
  if (!ev) return;
  const amGuest = state.arena.role === "guest";
  const isMe = (amGuest && ev.side === "p2") || (!amGuest && ev.side === "p1");
  const mePos = { left: "26%", top: "68%" };
  const oppPos = { left: "74%", top: "36%" };
  const selfPos = isMe ? mePos : oppPos;
  const selfZone = isMe ? "arena-me-zone" : "arena-opp-zone";
  const parts = rawLine ? String(rawLine).split("|") : [];

  if (ev.type === "move") {
    const color = TYPE_META[ev.moveType]?.color || "#3b82f6";
    const rawMoveName = parts[1] === "move" ? (parts[3] || "") : "";
    let moveId = rawMoveName.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!moveId && ev.moveName && Array.isArray(state.moves)) {
      const lowerEs = String(ev.moveName).toLowerCase();
      const found = state.moves.find(
        (m) => String(m.nameEs || "").toLowerCase() === lowerEs || String(m.name || "").toLowerCase() === lowerEs
      );
      if (found) moveId = found.id;
    }
    spawnFxNode(
      "ps-fx-float is-move",
      { left: selfPos.left, top: isMe ? "52%" : "22%", "--fx-color": color },
      ev.moveName || "",
      900
    );
    const profile = playArenaMoveAnimation({
      moveId,
      moveName: ev.moveName || rawMoveName,
      moveType: ev.moveType || "Normal",
      moveCat: ev.moveCat || "Physical",
      isMe,
      color,
    });
    if (ev.moveCat === "Physical" && !profile?.noLunge) {
      triggerSpriteAnim(selfZone, isMe ? "ps-anim-lunge-me" : "ps-anim-lunge-opp", 440);
    }
  } else if (ev.type === "switch") {
    playArenaEventAnimation({ type: "switch", isMe });
  } else if (ev.type === "hazard") {
    const hazardName = parts[1] === "-sidestart" ? String(parts[3] || "").replace(/^move:\s*/i, "").trim() : "";
    playArenaEventAnimation({ type: "hazard", isMe, hazardName });
  } else if (ev.type === "damage") {
    triggerSpriteAnim(selfZone, "ps-anim-hit", 460);
    playArenaEventAnimation({ type: "damage", isMe });
    const reasonTag = ev.reason ? ` (${ev.reason})` : "";
    spawnFxNode(
      "ps-fx-float is-dmg",
      { left: selfPos.left, top: isMe ? "56%" : "28%" },
      `-${ev.delta}%${reasonTag}`,
      980
    );
  } else if (ev.type === "heal") {
    playArenaEventAnimation({ type: "heal", isMe });
    const reasonTag = ev.reason ? ` (${ev.reason})` : "";
    spawnFxNode(
      "ps-fx-float is-heal",
      { left: selfPos.left, top: isMe ? "56%" : "28%" },
      `+${ev.delta}%${reasonTag}`,
      980
    );
  } else if (ev.type === "boost") {
    const up = ev.dir === "up";
    playArenaEventAnimation({ type: "boost", isMe, color: up ? "#3b82f6" : "#ef4444" });
    spawnFxNode(
      `ps-fx-float ${up ? "is-up" : "is-down"}`,
      { left: selfPos.left, top: isMe ? "54%" : "24%" },
      ev.label || (up ? "▲" : "▼"),
      950
    );
  } else if (ev.type === "mega") {
    if (ev.species) {
      triggerSpriteAnim(selfZone, "ps-anim-mega-reveal", 960);
      playArenaEventAnimation({ type: "mega_burst", isMe });
      spawnFxNode(
        "ps-fx-banner is-mega",
        { left: isMe ? "28%" : "72%", top: isMe ? "46%" : "18%" },
        `🧬 ¡${ev.species}!`,
        1300
      );
    } else {
      triggerSpriteAnim(selfZone, "ps-anim-mega-charge", 680);
      playArenaEventAnimation({ type: "mega_charge", isMe });
      spawnFxNode(
        "ps-fx-banner is-mega",
        { left: isMe ? "28%" : "72%", top: isMe ? "46%" : "18%" },
        "🧬 ¡Piedra Activadora en resonancia!",
        820
      );
    }
  } else if (ev.type === "forme") {
    triggerSpriteAnim(selfZone, "ps-anim-mega-reveal", 700);
    playArenaEventAnimation({ type: "forme_burst", isMe });
    spawnFxNode(
      "ps-fx-banner is-mega",
      { left: isMe ? "28%" : "72%", top: isMe ? "46%" : "18%" },
      `✨ ¡${ev.species || "Cambio de forma"}!`,
      1100
    );
  } else if (ev.type === "tera") {
    const color = TYPE_META[ev.teraType]?.color || "#a855f7";
    const typeEs = TYPE_META[ev.teraType]?.es || ev.teraType || "";
    triggerSpriteAnim(selfZone, "ps-anim-tera", 760);
    playArenaEventAnimation({ type: "tera", isMe, color });
    spawnFxNode(
      "ps-fx-banner is-mega",
      { left: isMe ? "28%" : "72%", top: isMe ? "46%" : "18%" },
      `💎 ¡Tera ${typeEs}!`,
      1100
    );
  } else if (ev.type === "ability") {
    spawnFxNode("ps-fx-ring", { left: selfPos.left, top: selfPos.top, "--fx-color": "#3b82f6" }, "", 640);
    spawnFxNode(
      "ps-fx-banner is-ability",
      { left: isMe ? "28%" : "72%", top: isMe ? "46%" : "18%" },
      ev.label || "⚡ Habilidad",
      1250
    );
  } else if (ev.type === "item") {
    spawnFxNode("ps-fx-ring", { left: selfPos.left, top: selfPos.top, "--fx-color": "#f59e0b" }, "", 640);
    spawnFxNode(
      "ps-fx-banner is-item",
      { left: isMe ? "28%" : "72%", top: isMe ? "46%" : "18%" },
      ev.label || "🎒 Objeto",
      1250
    );
  } else if (ev.type === "faint") {
    triggerSpriteAnim(selfZone, "ps-anim-faint", 540);
  } else if (ev.type === "crit" || ev.type === "supereffective") {
    playArenaEventAnimation({ type: ev.type, isMe });
  }
}

function renderSideHazardsHtml(condMap) {
  const entries = Object.entries(condMap || {}).filter(([, count]) => count > 0);
  return entries
    .map(([k, count]) => {
      const lbl = SIDE_COND_ES[k] || k;
      const suffix = count > 1 ? ` ×${count}` : "";
      return `<span class="ps-hazard-pill">${escapeHtml(lbl + suffix)}</span>`;
    })
    .join("");
}

function renderArenaPreviewStage(view, mySide, oppSide, myReq) {
  const pvEl = $("ps-preview-stage");
  const centerEl = pvEl?.closest(".ps-center-arena");
  if (!pvEl || !centerEl) return;

  const hasPreviewEntries =
    (mySide?.previewTeam?.length || 0) > 0 ||
    (oppSide?.previewTeam?.length || 0) > 0 ||
    Boolean(myReq?.teamPreview);

  const isPreview = Boolean(
    view &&
      !view.ended &&
      (view.inTeamPreview ||
        (view.turn === 0 && !view.p1?.active && !view.p2?.active && hasPreviewEntries))
  );

  centerEl.classList.toggle("is-team-preview", isPreview);
  if (!isPreview) {
    pvEl.classList.add("hidden");
    pvEl.dataset.previewSig = "";
    if (pvEl.innerHTML) pvEl.innerHTML = "";
    return;
  }

  pvEl.classList.remove("hidden");

  const oppMons = (
    oppSide?.previewTeam?.length ? oppSide.previewTeam : Object.values(oppSide?.roster || {})
  ).slice(0, 6);

  const myReqPokes = myReq?.side?.pokemon || [];
  const meMonsRaw = mySide?.previewTeam?.length
    ? mySide.previewTeam
    : myReqPokes.map((pk, idx) => {
        const sp = (pk.details || "").split(",")[0].trim();
        const spObj = psLookupSpecies(sp);
        return {
          slot: idx + 1,
          species: sp,
          spriteId: spObj?.spriteId || toShowdownSpriteId(sp),
          hasItem: Boolean(pk.item),
        };
      });
  const meMons = meMonsRaw.slice(0, 6).map((m, idx) => ({
    ...m,
    hasItem: Boolean(m.hasItem || myReqPokes[idx]?.item),
  }));

  const sig = `${oppMons.map((m) => `${m.spriteId}:${m.hasItem ? 1 : 0}`).join(",")}|${meMons.map((m) => `${m.spriteId}:${m.hasItem ? 1 : 0}`).join(",")}`;
  if (pvEl.dataset.previewSig === sig && pvEl.children.length === 2) {
    return;
  }
  pvEl.dataset.previewSig = sig;

  const oppHtml = oppMons
    .map(
      (m) => `
      <div class="ps-preview-mon" data-ps-tip="opp-mon" data-opp-species="${escapeHtml(m.species)}">
        <img class="ps-preview-sprite" data-pv-stage-sid="${escapeHtml(m.spriteId)}" data-pv-back="0" alt="${escapeHtml(m.species)}" />
        ${m.hasItem ? `<span class="ps-preview-item-bag" title="Lleva objeto"></span>` : ""}
      </div>
    `
    )
    .join("");

  const meHtml = meMons
    .map(
      (m, idx) => `
      <div class="ps-preview-mon" data-ps-tip="my-mon" data-mon-idx="${idx}" data-preview-slot="${idx + 1}" title="Clic para sacar primero a ${escapeHtml(m.species)}">
        <img class="ps-preview-sprite" data-pv-stage-sid="${escapeHtml(m.spriteId)}" data-pv-back="1" alt="${escapeHtml(m.species)}" />
        ${m.hasItem ? `<span class="ps-preview-item-bag" title="Lleva objeto"></span>` : ""}
      </div>
    `
    )
    .join("");

  pvEl.innerHTML = `
    <div class="ps-preview-row ps-preview-row-opp">${oppHtml}</div>
    <div class="ps-preview-row ps-preview-row-me">${meHtml}</div>
  `;

  pvEl.querySelectorAll("img[data-pv-stage-sid]").forEach((img) => {
    setArenaSprite(img, img.dataset.pvStageSid, img.dataset.pvBack === "1");
  });
}

function rollOrApplyArenaBackground(forcedBgId = null) {
  let chosen;
  if (state.arena.bgMode !== "random") {
    chosen = getArenaBackgroundById(state.arena.bgMode);
  } else if (forcedBgId && ARENA_BACKGROUNDS.some((b) => b.id === forcedBgId)) {
    chosen = getArenaBackgroundById(forcedBgId);
  } else {
    chosen = pickRandomArenaBackground(state.arena.activeBgId);
  }
  state.arena.activeBgId = chosen.id;
  const centerEl = $("ps-center-arena") || document.querySelector(".ps-center-arena");
  if (centerEl) {
    applyArenaBackground(centerEl, chosen.id, { dynamic: state.arena.bgDynamic });
  }
  return chosen.id;
}

function renderArenaSeriesBar() {
  const barEl = $("arena-series-bar");
  if (!barEl) return;
  const series = state.arena.series;
  if (!series || series.bestOf !== 3 || !state.arena.battleId) {
    barEl.classList.add("hidden");
    barEl.innerHTML = "";
    return;
  }
  const amGuest = state.arena.role === "guest";
  const gameEnded = Boolean(state.arena.view?.ended);
  const canConcedeGame = amGuest
    ? Boolean(state.fbClient && state.arena.battleId)
    : Boolean(state.arena.session);
  barEl.innerHTML = renderArenaSeriesBarHtml(series, {
    amGuest,
    gameEnded,
    canConcedeGame,
  });
  barEl.classList.remove("hidden");
}

function renderArenaSeriesEndPanel() {
  const panelEl = $("arena-series-end-panel");
  if (!panelEl) return;
  const series = state.arena.series;
  const view = state.arena.view;
  if (!view?.ended || state.arena.isPlaying || !series || series.bestOf !== 3) {
    panelEl.classList.add("hidden");
    panelEl.innerHTML = "";
    return;
  }
  const amGuest = state.arena.role === "guest";
  const isOnline = state.arena.role === "host" || state.arena.role === "guest";
  const nextNum = series.gameNum + 1;
  const nextReady = state.fbRoomData?.battle?.nextReady || {};
  const myReady = isOnline && Number(nextReady[amGuest ? "p2" : "p1"]?.gameNum) === nextNum;
  const oppReady = isOnline && Number(nextReady[amGuest ? "p1" : "p2"]?.gameNum) === nextNum;
  panelEl.innerHTML = renderArenaSeriesEndPanelHtml(series, {
    amGuest,
    isOnline,
    myReady,
    oppReady,
    lastWinner: view.winner || "",
  });
  panelEl.classList.remove("hidden");
}

const _ARENA_WEATHER_DISPLAY_MAP = {
  Snowscape: "❄️ Nieve",
  Snow: "❄️ Nieve",
  ChillyReception: "❄️ Nieve",
};

function formatArenaWeatherText(weather) {
  const raw = String(weather || "").trim();
  return _ARENA_WEATHER_DISPLAY_MAP[raw] || raw;
}

const _ARENA_NORMAL_CONVERTER_ABILITIES = {
  dragonize: "Dragon",
  aerilate: "Flying",
  pixilate: "Fairy",
  refrigerate: "Ice",
  galvanize: "Electric",
};

function getArenaMoveEffectiveType(mvData, rawTypeEn, abilityRaw) {
  const cat = mvData?.category || "";
  if (cat === "Status") return rawTypeEn;
  const abId = String(abilityRaw || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (abId === "normalize") return "Normal";
  if (rawTypeEn === "Normal" && _ARENA_NORMAL_CONVERTER_ABILITIES[abId]) {
    return _ARENA_NORMAL_CONVERTER_ABILITIES[abId];
  }
  return rawTypeEn;
}

function renderArenaDisplayView(view) {
  $("arena-setup-card")?.classList.toggle("in-battle", Boolean(view));
  if (!view) {
    renderArenaPreviewStage(null, null, null, null);
    applyArenaWeatherOverlay($("ps-bg-weather"), "", false);
    $("arena-battle-shell").classList.add("hidden");
    $("btn-arena-forfeit").classList.add("hidden");
    renderArenaSeriesBar();
    renderArenaSeriesEndPanel();
    return;
  }

  $("arena-battle-shell").classList.remove("hidden");
  $("btn-arena-forfeit").classList.remove("hidden");
  renderArenaSeriesBar();

  if (!state.arena.activeBgId) {
    rollOrApplyArenaBackground();
  }
  const weatherLabel = formatArenaWeatherText(view.weather);
  applyArenaWeatherOverlay($("ps-bg-weather"), weatherLabel, state.arena.bgDynamic);

  $("arena-turn-pill").textContent = view.ended
    ? `🏆 Fin · ${view.winner}`
    : view.turn > 0
    ? `Turn ${view.turn}`
    : "Team Preview";
  $("arena-format-pill").textContent = view.formatLabel || "";

  const wPill = $("arena-weather-pill");
  if (weatherLabel) {
    wPill.textContent = weatherLabel;
    wPill.classList.remove("hidden");
  } else {
    wPill.classList.add("hidden");
  }

  const fPill = $("arena-field-pill");
  if (view.fieldEffects && view.fieldEffects.length > 0) {
    fPill.textContent = view.fieldEffects.join(" · ");
    fPill.classList.remove("hidden");
  } else {
    fPill.classList.add("hidden");
  }

  const amGuest = state.arena.role === "guest";
  const mySide = amGuest ? view.p2 : view.p1;
  const oppSide = amGuest ? view.p1 : view.p2;

  $("ps-leftbar").innerHTML = renderPsSidebarHtml(mySide, true, state.arena.myRequest);
  $("ps-rightbar").innerHTML = renderPsSidebarHtml(oppSide, false, null);

  $("ps-hazards-opp").innerHTML = renderSideHazardsHtml(oppSide?.sideConditions);
  $("ps-hazards-me").innerHTML = renderSideHazardsHtml(mySide?.sideConditions);

  renderArenaPreviewStage(view, mySide, oppSide, state.arena.myRequest);
  renderArenaActiveSlot($("arena-opp-zone"), oppSide, false);
  renderArenaActiveSlot($("arena-me-zone"), mySide, true);

  document.querySelectorAll("img[data-mini-sid]").forEach((img) => {
    setArenaMiniIcon(img, img.dataset.miniSid);
  });

  // Render classic Showdown log incrementally
  const logBody = $("arena-log-body");
  logBody.innerHTML = (view.log || [])
    .map((entry) => {
      const cls =
        entry.kind === "turn"
          ? "log-line log-turn"
          : entry.kind === "eff"
          ? "log-line log-eff"
          : entry.kind === "faint"
          ? "log-line log-faint"
          : entry.kind === "win"
          ? "log-line log-win"
          : "log-line";
      return `<div class="${cls}">${escapeHtml(entry.text)}</div>`;
    })
    .join("");
  logBody.scrollTop = logBody.scrollHeight;
}

function pumpArenaPlayback() {
  const srcView = state.arena.view;
  if (!srcView) {
    state.arena.isPlaying = false;
    $("btn-arena-skip-anim")?.classList.add("hidden");
    renderArenaDisplayView(null);
    renderArenaControls();
    return;
  }

  if (!state.arena.displayView) {
    state.arena.displayView = createBattleViewState(
      srcView.p1.name,
      srcView.p2.name,
      srcView.formatLabel
    );
    state.arena.playbackIdx = 0;
  }

  const lines = toArraySafe(srcView.protocolLines);
  let idx = state.arena.playbackIdx || 0;

  // Fast-forward zero-delay metadata lines (poke, gametype, gen, upkeep, etc.)
  let stepRes = { fx: null, delayMs: 0 };
  let appliedAny = false;
  let lastLine = "";
  while (idx < lines.length) {
    const line = lines[idx];
    lastLine = line;
    idx += 1;
    stepRes = applyBattleProtocolLine(
      state.arena.displayView,
      line,
      state.movesById,
      state.itemsByClean,
      state.abilitiesByClean
    );
    appliedAny = true;
    if (stepRes.delayMs > 0) break;
  }

  state.arena.playbackIdx = idx;

  if (appliedAny) {
    renderArenaDisplayView(state.arena.displayView);
    if (stepRes.fx) {
      playArenaFx(stepRes.fx, lastLine);
    } else if (lastLine && /^\|-(crit|supereffective)\|/.test(lastLine)) {
      const lParts = lastLine.split("|");
      const cmd = lParts[1] === "-crit" ? "crit" : "supereffective";
      const side = String(lParts[2] || "").startsWith("p2") ? "p2" : "p1";
      playArenaFx({ type: cmd, side }, lastLine);
    }
  } else {
    renderArenaDisplayView(state.arena.displayView);
  }

  if (idx < lines.length || stepRes.delayMs > 0) {
    state.arena.isPlaying = true;
    $("btn-arena-skip-anim")?.classList.remove("hidden");
    renderArenaControls();
    if (state.arena.playbackTimer) clearTimeout(state.arena.playbackTimer);
    let waitMs = Math.max(120, stepRes.delayMs);
    if (stepRes.fx?.type === "mega") {
      waitMs = stepRes.fx.species ? Math.max(waitMs, 1150) : Math.max(waitMs, 660);
    } else if (stepRes.fx?.type === "tera") {
      waitMs = Math.max(waitMs, 820);
    }
    state.arena.playbackTimer = setTimeout(() => {
      state.arena.playbackTimer = null;
      if (state.arena.playbackIdx < toArraySafe(state.arena.view?.protocolLines).length) {
        pumpArenaPlayback();
      } else {
        state.arena.isPlaying = false;
        $("btn-arena-skip-anim")?.classList.add("hidden");
        renderArenaControls();
      }
    }, waitMs);
  } else {
    state.arena.isPlaying = false;
    $("btn-arena-skip-anim")?.classList.add("hidden");
    renderArenaControls();
  }
}

function skipArenaPlayback() {
  if (state.arena.playbackTimer) {
    clearTimeout(state.arena.playbackTimer);
    state.arena.playbackTimer = null;
  }
  const srcView = state.arena.view;
  if (!srcView) return;
  if (!state.arena.displayView) {
    state.arena.displayView = createBattleViewState(srcView.p1.name, srcView.p2.name, srcView.formatLabel);
    state.arena.playbackIdx = 0;
  }
  const lines = toArraySafe(srcView.protocolLines);
  while (state.arena.playbackIdx < lines.length) {
    applyBattleProtocolLine(
      state.arena.displayView,
      lines[state.arena.playbackIdx],
      state.movesById,
      state.itemsByClean,
      state.abilitiesByClean
    );
    state.arena.playbackIdx += 1;
  }
  state.arena.isPlaying = false;
  clearArenaAnimations();
  $("btn-arena-skip-anim")?.classList.add("hidden");
  renderArenaDisplayView(state.arena.displayView);
  renderArenaControls();
}

function renderArenaBattlefield() {
  const view = state.arena.view;
  if (!view) {
    if (state.arena.playbackTimer) {
      clearTimeout(state.arena.playbackTimer);
      state.arena.playbackTimer = null;
    }
    clearArenaAnimations();
    state.arena.displayView = null;
    state.arena.playbackIdx = 0;
    state.arena.isPlaying = false;
    $("btn-arena-skip-anim")?.classList.add("hidden");
    renderArenaDisplayView(null);
    renderArenaControls();
    return;
  }

  // If playback is not currently waiting on a timer, start pumping new protocol lines step-by-step
  if (!state.arena.playbackTimer) {
    pumpArenaPlayback();
  }
}

function renderArenaControls() {
  const view = state.arena.view;
  const req = state.arena.myRequest;
  const statusEl = $("arena-controls-status");
  const previewSec = $("arena-preview-section");
  const previewGrid = $("arena-preview-grid");
  const movesSec = $("arena-moves-section");
  const switchSec = $("arena-switch-section");
  const gimmicksEl = $("arena-gimmicks");
  const movesGrid = $("arena-moves-grid");
  const switchGrid = $("arena-switch-grid");

  // Keep Team Preview battlefield stage & leftbar synced whenever myRequest updates
  if (view) {
    const curView = state.arena.displayView || view;
    const amGuest = state.arena.role === "guest";
    const mySide = amGuest ? curView.p2 : curView.p1;
    const oppSide = amGuest ? curView.p1 : curView.p2;
    if (req?.side?.pokemon) {
      $("ps-leftbar").innerHTML = renderPsSidebarHtml(mySide, true, req);
      $("ps-leftbar").querySelectorAll("img[data-mini-sid]").forEach((img) => {
        setArenaMiniIcon(img, img.dataset.miniSid);
      });
    }
    renderArenaPreviewStage(curView, mySide, oppSide, req);
  }

  if (!view || view.ended) {
    statusEl.textContent = view?.ended
      ? `🏆 Combate terminado — Ganador: ${view.winner}`
      : "Inicia un combate arriba.";
    previewSec.classList.add("hidden");
    movesSec.classList.remove("hidden");
    switchSec.classList.remove("hidden");
    gimmicksEl.classList.add("hidden");
    movesGrid.innerHTML = "";
    switchGrid.innerHTML = "";
    renderArenaSeriesBar();
    renderArenaSeriesEndPanel();
    return;
  }

  renderArenaSeriesEndPanel();

  if (state.arena.isPlaying) {
    statusEl.textContent = "🎬 Reproduciendo turno…";
    previewGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
    movesGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
    switchGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
    return;
  }

  const errPrefix = req?.choiceError ? `⚠️ ${req.choiceError} — ` : "";

  if (!req || req.wait || state.arena.waitingChoice) {
    statusEl.textContent = `${errPrefix}⏳ Esperando al rival…`;
    previewGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
    movesGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
    switchGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
    return;
  }

  // Interactive Showdown Team Preview: pick your Lead!
  if (req.teamPreview) {
    statusEl.textContent = `${errPrefix}🎯 Team Preview — Elige qué Pokémon quieres sacar primero:`;
    previewSec.classList.remove("hidden");
    movesSec.classList.add("hidden");
    switchSec.classList.add("hidden");
    gimmicksEl.classList.add("hidden");

    const sidePokes = toArraySafe(req.side?.pokemon);
    previewGrid.innerHTML = sidePokes
      .map((pk, idx) => {
        const slot = idx + 1;
        const species = (pk.details || "").split(",")[0].trim();
        const lvlMatch = (pk.details || "").match(/L(\d+)/);
        const level = lvlMatch ? Number(lvlMatch[1]) : 100;
        const spObj = psLookupSpecies(species);
        const sid = spObj ? spObj.spriteId : toShowdownSpriteId(species);
        return `
          <button type="button" class="ps-preview-card" data-preview-slot="${slot}" data-mon-idx="${idx}">
            <img data-pv-sid="${escapeHtml(sid)}" alt="${escapeHtml(species)}" />
            <span class="ps-preview-name" title="${escapeHtml(species)}">${escapeHtml(species)}</span>
            <span class="ps-preview-lvl">L${level}</span>
          </button>
        `;
      })
      .join("");

    previewGrid.querySelectorAll("img[data-pv-sid]").forEach((img) => {
      setArenaMiniIcon(img, img.dataset.pvSid);
    });
    return;
  }

  previewSec.classList.add("hidden");
  movesSec.classList.remove("hidden");
  switchSec.classList.remove("hidden");

  const forceSwArr = toArraySafe(req.forceSwitch);
  const isForceSwitch = Boolean(forceSwArr[0]);
  const sidePokesList = toArraySafe(req.side?.pokemon);
  const myActiveName = (sidePokesList.find((p) => p.active)?.details || "").split(",")[0].trim() || "tu Pokémon";
  statusEl.textContent = isForceSwitch
    ? `${errPrefix}⚠️ Tu Pokémon se debilitó — elige a quién sacar:`
    : `${errPrefix}¿Qué hará ${myActiveName}?`;

  // Gimmicks (Tera, Mega, Dynamax) - classic Showdown centered checkbox
  const activeArr = toArraySafe(req.active);
  const act = activeArr[0];
  const gimmickBtns = [];
  if (!isForceSwitch && act) {
    if (act.canTerastallize) {
      const on = state.arena.gimmick === "terastallize";
      gimmickBtns.push(
        `<button type="button" class="ps-gimmick-check ${on ? "active" : ""}" data-arena-gimmick="terastallize">${on ? "☑" : "☐"} 💎 Terastallize (${escapeHtml(TYPE_META[act.canTerastallize]?.es || act.canTerastallize)})</button>`
      );
    }
    if (act.canMegaEvo) {
      const on = state.arena.gimmick === "mega";
      gimmickBtns.push(
        `<button type="button" class="ps-gimmick-check ${on ? "active" : ""}" data-arena-gimmick="mega">${on ? "☑" : "☐"} 🧬 Mega Evolution</button>`
      );
    }
    if (act.canDynamax) {
      const on = state.arena.gimmick === "dynamax";
      gimmickBtns.push(
        `<button type="button" class="ps-gimmick-check ${on ? "active" : ""}" data-arena-gimmick="dynamax">${on ? "☑" : "☐"} 💥 Dynamax</button>`
      );
    }
  }
  if (gimmickBtns.length > 0) {
    gimmicksEl.innerHTML = gimmickBtns.join("");
    gimmicksEl.classList.remove("hidden");
  } else {
    gimmicksEl.classList.add("hidden");
    state.arena.gimmick = "";
  }

  // 4-column Classic Showdown Move Buttons
  const actMoves = act ? toArraySafe(act.moves) : [];
  if (!isForceSwitch && act && actMoves.length > 0) {
    const curView = state.arena.displayView || view;
    const myViewSide = curView ? (state.arena.role === "guest" ? curView.p2 : curView.p1) : null;
    const myActiveReqPoke = sidePokesList.find((p) => p.active);
    const activeAbility =
      myActiveReqPoke?.ability ||
      myActiveReqPoke?.baseAbility ||
      myViewSide?.active?.[0]?.ability ||
      "";
    movesGrid.innerHTML = actMoves
      .map((m, idx) => {
        const mvData = state.movesById.get(m.id);
        const nameEs = mvData?.nameEs || m.move;
        const baseTypeEn = mvData?.type || "Normal";
        const effTypeEn = getArenaMoveEffectiveType(mvData, baseTypeEn, activeAbility);
        const baseTypeEs = TYPE_META[effTypeEn]?.es || effTypeEn;
        const typeEs = effTypeEn !== baseTypeEn ? `${baseTypeEs} ✦` : baseTypeEs;
        const ppTxt = m.pp !== undefined ? `${m.pp}/${m.maxpp}` : "";
        const powPart = mvData?.power > 0 ? `Pot. ${mvData.power}` : "Estado";
        const accTxt = formatMoveAcc(mvData);
        const disabled = m.disabled ? "disabled" : "";
        return `
          <button type="button" class="ps-move-btn" style="${psMoveTintStyle(effTypeEn)}" data-arena-move="${idx + 1}" data-move-idx="${idx}" ${disabled}>
            <span class="ps-move-name">${escapeHtml(nameEs)}</span>
            <span class="ps-move-sub">${escapeHtml(powPart)} · Prec. ${escapeHtml(accTxt)}</span>
            <span class="ps-move-bottom">
              <span>${escapeHtml(typeEs)}</span>
              <span class="ps-move-pp">${escapeHtml(ppTxt)}</span>
            </span>
          </button>
        `;
      })
      .join("");
  } else {
    movesGrid.innerHTML = "";
  }

  // 6-column Classic Showdown Switch Roster
  const sidePokes = sidePokesList;
  const trapped = Boolean(!isForceSwitch && act?.trapped);
  switchGrid.innerHTML = sidePokes
    .map((pk, idx) => {
      const slot = idx + 1;
      const species = (pk.details || "").split(",")[0].trim();
      const cond = psParseCondition(pk.condition);
      const disabled = pk.active || cond.fainted || trapped ? "disabled" : "";
      const spObj = psLookupSpecies(species);
      const sid = spObj ? spObj.spriteId : toShowdownSpriteId(species);
      const cls = `ps-switch-btn ${pk.active ? "is-active" : ""}`;
      return `
        <button type="button" class="${cls}" data-arena-switch="${slot}" data-mon-idx="${idx}" ${disabled}>
          <img data-sw-sid="${escapeHtml(sid)}" alt="" />
          <span class="ps-switch-name" title="${escapeHtml(species)}">${escapeHtml(species)}</span>
          <div class="ps-switch-hp"><div class="ps-switch-hp-fill" style="width:${cond.pct}%;background:${psHpColor(cond.pct)}"></div></div>
        </button>
      `;
    })
    .join("");

  switchGrid.querySelectorAll("img[data-sw-sid]").forEach((img) => {
    setArenaMiniIcon(img, img.dataset.swSid);
  });
}

function normalizeBattleRequest(rawReq) {
  if (!rawReq || typeof rawReq !== "object") return null;
  const req = { ...rawReq };
  if (req.side && typeof req.side === "object") {
    req.side = {
      ...req.side,
      pokemon: toArraySafe(req.side.pokemon),
    };
  }
  if (req.active) {
    req.active = toArraySafe(req.active).map((a) =>
      a && typeof a === "object" ? { ...a, moves: toArraySafe(a.moves) } : a
    );
  }
  if (req.forceSwitch) {
    req.forceSwitch = toArraySafe(req.forceSwitch);
  }
  return req;
}

function sendMyArenaChoice(rawChoice) {
  const gimmick = state.arena.gimmick;
  const finalChoice =
    rawChoice.startsWith("move ") && gimmick ? `${rawChoice} ${gimmick}` : rawChoice;
  state.arena.gimmick = "";
  state.arena.waitingChoice = true;
  renderArenaControls();

  if (state.arena.role === "local" || state.arena.role === "host") {
    state.arena.session?.submitP1Choice(finalChoice);
  } else if (state.arena.role === "guest" && state.fbClient) {
    const rqid = state.arena.myRequest?.rqid || Date.now();
    state.fbClient
      .putBattleSubnode("p2Choice", {
        battleId: state.arena.battleId,
        rqid,
        choice: finalChoice,
        at: Date.now(),
      })
      .catch((err) => {
        console.error("Error enviando jugada a Firebase:", err);
        state.arena.waitingChoice = false;
        renderArenaControls();
        $("arena-controls-status").textContent = `🔴 Error enviando jugada: ${err.message}`;
      });
  }
}

let hostBattleSyncTimer = null;
function scheduleHostBattlePush() {
  if (state.arena.role !== "host" || !state.fbClient || !state.arena.view) return;
  if (hostBattleSyncTimer) clearTimeout(hostBattleSyncTimer);
  hostBattleSyncTimer = setTimeout(() => {
    const baseMeta = {
      ...(state.fbRoomData?.battle?.meta || {}),
      ...(state.arena.onlineMeta || {}),
    };
    const v = state.arena.view;
    const compactView = {
      formatLabel: v.formatLabel || "",
      turn: v.turn || 0,
      inTeamPreview: Boolean(v.inTeamPreview),
      ended: Boolean(v.ended),
      winner: v.winner || "",
      protocolLines: Array.isArray(v.protocolLines) ? v.protocolLines : [],
      p1: { name: v.p1?.name || "Host" },
      p2: { name: v.p2?.name || "Rival" },
    };
    const curSeries = state.arena.series || null;
    const isBo3Between = Boolean(
      compactView.ended && curSeries && curSeries.bestOf === 3 && !curSeries.seriesWinnerSide
    );
    const nextMeta = {
      ...baseMeta,
      battleId: state.arena.battleId,
      bgId: state.arena.activeBgId || baseMeta.bgId || "",
      bestOf: curSeries?.bestOf === 3 ? 3 : 1,
      series: curSeries,
      status: compactView.ended ? (isBo3Between ? "between_games" : "ended") : "active",
      winner: compactView.winner,
    };
    state.arena.onlineMeta = nextMeta;
    const payload = sanitizeForFirebase({
      battleId: state.arena.battleId,
      meta: nextMeta,
      view: compactView,
      p2Request: state.arena.p2Request || null,
      updatedAt: Date.now(),
    });
    state.fbClient
      .putBattleSubnode("state", payload)
      .catch((err) => {
        console.warn("Error sincronizando estado de batalla en Firebase:", err);
        if ($("arena-engine-status")) {
          $("arena-engine-status").textContent = `🔴 Sync error: ${err.message}`;
        }
      });
  }, 120);
}

function cleanupArenaCurrentGameOnly() {
  if (state.arena.session) {
    state.arena.session.destroy();
  }
  if (state.arena.playbackTimer) {
    clearTimeout(state.arena.playbackTimer);
    state.arena.playbackTimer = null;
  }
  if (hostBattleSyncTimer) {
    clearTimeout(hostBattleSyncTimer);
    hostBattleSyncTimer = null;
  }
  clearArenaAnimations();
  state.arena.session = null;
  state.arena.view = null;
  state.arena.displayView = null;
  state.arena.playbackIdx = 0;
  state.arena.isPlaying = false;
  state.arena.myRequest = null;
  state.arena.p2Request = null;
  state.arena.waitingChoice = false;
  state.arena.gimmick = "";
  state.arena.lastHandledP2Rqid = null;
  state.arena.lastGuestReqKey = null;
  state.arena.concededBattleId = null;
  if ($("arena-me-zone")) $("arena-me-zone").dataset.renderedSid = "";
  if ($("arena-opp-zone")) $("arena-opp-zone").dataset.renderedSid = "";
}

function resetArenaSession(clearRemote = false) {
  cleanupArenaCurrentGameOnly();
  state.arena.battleId = null;
  state.arena.startingBattleId = null;
  state.arena.series = null;
  state.arena.seriesNextGameLaunching = 0;
  state.arena.localFormat = null;
  state.arena.onlineMeta = null;
  state.arena.onlineP1Packed = null;
  state.arena.onlineP2Packed = null;

  if (clearRemote && state.fbClient) {
    state.fbClient.clearBattle().catch(() => {});
  }
  renderArenaBattlefield();
}

function handleArenaGameConcluded(view) {
  if (!view || !view.ended) return;
  const series = state.arena.series;
  if (series && series.bestOf === 3) {
    const res = recordArenaSeriesGame(series, {
      battleId: state.arena.battleId,
      winnerName: view.winner || "",
    });
    if (res.changed) {
      state.arena.series = res.series;
      if (state.arena.role === "host" && state.fbClient && state.arena.onlineMeta) {
        const updatedMeta = {
          ...state.arena.onlineMeta,
          battleId: state.arena.battleId,
          bestOf: 3,
          series: res.series,
          status: res.seriesEnded ? "ended" : "between_games",
          winner: view.winner || "",
        };
        state.arena.onlineMeta = updatedMeta;
        state.fbClient.putBattleSubnode("meta", sanitizeForFirebase(updatedMeta)).catch(() => {});
        scheduleHostBattlePush();
      }
      if (res.seriesEnded) {
        recordLockeEvent(
          "match",
          `Serie Bo3: ${res.series.p1Name} vs ${res.series.p2Name} → Ganó ${res.series.seriesWinnerName} (${res.series.p1Wins}-${res.series.p2Wins})`,
          view.formatLabel || ""
        );
        showUiToast(
          `🏆 ¡${res.series.seriesWinnerName} gana la serie (${res.series.p1Wins}–${res.series.p2Wins})!`,
          "success",
          4200
        );
      } else if (res.series.p1Wins === 1 && res.series.p2Wins === 1) {
        showUiToast("🔥 ¡Empate 1–1! Toca Combate 3 de desempate.", "warn", 3600);
      }
    }
  }
  if (state.arena.concededBattleId && state.arena.concededBattleId === state.arena.battleId) {
    state.arena.concededBattleId = null;
    skipArenaPlayback();
    return;
  }
  renderArenaSeriesBar();
  if (!state.arena.isPlaying) {
    renderArenaSeriesEndPanel();
  }
}

function concedeCurrentArenaGame() {
  const series = state.arena.series;
  if (!series || series.bestOf !== 3 || series.seriesWinnerSide || state.arena.view?.ended) return;
  if (!state.arena.battleId) return;

  state.arena.concededBattleId = state.arena.battleId;
  if (state.arena.role === "local" || state.arena.role === "host") {
    if (state.arena.session) {
      state.arena.session.forfeit("p1");
    }
  } else if (state.arena.role === "guest" && state.fbClient) {
    state.arena.waitingChoice = true;
    renderArenaControls();
    state.fbClient
      .putBattleSubnode("p2Choice", {
        battleId: state.arena.battleId,
        rqid: `forfeit_${Date.now()}`,
        type: "forfeit",
        at: Date.now(),
      })
      .then(() => {
        showUiToast(`🏳️ Concediste el Combate ${series.gameNum}.`, "info", 2800);
      })
      .catch((err) => {
        state.arena.concededBattleId = null;
        state.arena.waitingChoice = false;
        renderArenaControls();
        showUiToast(`Error al conceder combate: ${err.message}`, "error", 3600);
      });
  }
}

async function launchLocalArenaGame(fmt, existingSeries = null) {
  state.arena.localFormat = fmt;
  cleanupArenaCurrentGameOnly();
  const battleId = makeLockeUid("loc");
  state.arena.role = "local";
  state.arena.battleId = battleId;
  state.arena.series = existingSeries ? normalizeArenaSeries(existingSeries) : null;
  state.arena.seriesNextGameLaunching = 0;
  rollOrApplyArenaBackground(null);
  renderArenaSeriesBar();
  renderArenaSeriesEndPanel();

  $("arena-engine-status").textContent = "⏳ Cargando motor @pkmn/sim…";
  try {
    const { sim } = await loadShowdownEngine();
    const wantPreview = Boolean($("arena-team-preview")?.checked);
    const needSkipTpRule =
      !wantPreview && !String(fmt.id || "").includes("@@@") && !String(fmt.id || "").includes("random");
    const effectiveFmtId = needSkipTpRule ? `${fmt.id}@@@!Team Preview` : fmt.id;
    let p1Packed =
      fmt.id === "gen9customgame"
        ? packLockeTeamForSim(sim, state.locke.team, state.byId, state.movesById, state.itemsById, state.abilitiesByClean, state.itemsByClean)
        : null;
    let p2Packed = null;
    if (needSkipTpRule) {
      if (!p1Packed) p1Packed = sim.Teams.pack(sim.Teams.generate("gen9randombattle"));
      p2Packed = sim.Teams.pack(sim.Teams.generate("gen9randombattle"));
    }
    const myName =
      state.arena.series?.p1Name ||
      $("fb-player-name")?.value.trim() ||
      "Tú";
    const oppName = state.arena.series?.p2Name || "IA Showdown";

    state.arena.session = await createShowdownBattleSession({
      formatId: effectiveFmtId,
      formatLabel: fmt.label,
      p1Name: myName,
      p2Name: oppName,
      p1PackedTeam: p1Packed,
      p2PackedTeam: p2Packed,
      vsAi: true,
      teamPreview: wantPreview,
      movesById: state.movesById,
      itemsByClean: state.itemsByClean,
      abilitiesByClean: state.abilitiesByClean,
      onViewUpdate: (view) => {
        state.arena.view = view;
        renderArenaBattlefield();
        if (view.ended) handleArenaGameConcluded(view);
      },
      onP1Request: (req) => {
        state.arena.myRequest = req;
        state.arena.waitingChoice = Boolean(req.wait);
        renderArenaControls();
      },
      onP1Error: (errMsg) => {
        state.arena.waitingChoice = false;
        renderArenaControls();
        if ($("arena-controls-status")) {
          $("arena-controls-status").textContent = `⚠️ ${errMsg}`;
        }
      },
    });
    $("arena-engine-status").textContent =
      state.arena.series?.bestOf === 3
        ? `🟢 Bo3 · Combate ${state.arena.series.gameNum}`
        : "🟢 Motor @pkmn/sim activo";
  } catch (err) {
    $("arena-engine-status").textContent = `🔴 Error: ${err.message}`;
    console.error(err);
  }
}

async function launchHostOnlineGame(meta, p1Packed, p2Packed) {
  cleanupArenaCurrentGameOnly();
  const chosenBgId = rollOrApplyArenaBackground(meta.bgId || null);
  const normSeries = meta.series ? normalizeArenaSeries(meta.series) : null;
  const fullMeta = {
    ...meta,
    bgId: chosenBgId,
    bestOf: normSeries?.bestOf === 3 ? 3 : 1,
    series: normSeries,
    status: "active",
    winner: "",
  };
  state.arena.role = "host";
  state.arena.battleId = fullMeta.battleId;
  state.arena.startingBattleId = fullMeta.battleId;
  state.arena.onlineMeta = fullMeta;
  state.arena.onlineP1Packed = p1Packed || null;
  state.arena.onlineP2Packed = p2Packed || null;
  state.arena.series = normSeries;

  $("arena-engine-status").textContent =
    normSeries?.bestOf === 3
      ? `⏳ Preparando Bo3 · Combate ${normSeries.gameNum}…`
      : "Iniciando @pkmn/sim PvP…";

  await state.fbClient.putBattleSubnode("p2Choice", null).catch(() => {});
  await state.fbClient.putBattleSubnode("nextReady", null).catch(() => {});
  await state.fbClient.putBattleSubnode("meta", sanitizeForFirebase(fullMeta));
  state.arena.seriesNextGameLaunching = 0;
  renderArenaSeriesBar();
  renderArenaSeriesEndPanel();

  const wantPreview = fullMeta.teamPreview !== false;
  const needSkipTpRule =
    !wantPreview &&
    !String(fullMeta.formatId || "").includes("@@@") &&
    !String(fullMeta.formatId || "").includes("random");
  const effectiveFmtId = needSkipTpRule ? `${fullMeta.formatId}@@@!Team Preview` : fullMeta.formatId;
  let hostP1 = p1Packed || null;
  let hostP2 = p2Packed || null;
  if (needSkipTpRule && (!hostP1 || !hostP2)) {
    const { sim } = await loadShowdownEngine();
    if (!hostP1) hostP1 = sim.Teams.pack(sim.Teams.generate("gen9randombattle"));
    if (!hostP2) hostP2 = sim.Teams.pack(sim.Teams.generate("gen9randombattle"));
  }

  state.arena.session = await createShowdownBattleSession({
    formatId: effectiveFmtId,
    formatLabel: fullMeta.formatLabel,
    p1Name: fullMeta.hostName,
    p2Name: fullMeta.guestName,
    p1PackedTeam: hostP1,
    p2PackedTeam: hostP2,
    vsAi: false,
    teamPreview: wantPreview,
    movesById: state.movesById,
    itemsByClean: state.itemsByClean,
    abilitiesByClean: state.abilitiesByClean,
    onViewUpdate: (view) => {
      state.arena.view = view;
      renderArenaBattlefield();
      if (view.ended) handleArenaGameConcluded(view);
      scheduleHostBattlePush();
    },
    onP1Request: (req) => {
      state.arena.myRequest = req;
      state.arena.waitingChoice = Boolean(req.wait);
      renderArenaControls();
    },
    onP1Error: (errMsg) => {
      state.arena.waitingChoice = false;
      renderArenaControls();
      if ($("arena-controls-status")) {
        $("arena-controls-status").textContent = `⚠️ ${errMsg}`;
      }
    },
    onP2Request: (req) => {
      state.arena.p2Request = req;
      scheduleHostBattlePush();
    },
  });

  $("arena-invite-banner")?.classList.add("hidden");
  $("arena-engine-status").textContent =
    normSeries?.bestOf === 3
      ? `🟢 Online Bo3 · Combate ${normSeries.gameNum}`
      : "🟢 1v1 Online activo";
}

function handleFirebaseBattleSync(roomData, mySlug) {
  const battle = roomData?.battle;
  const inviteBanner = $("arena-invite-banner");
  const tabPill = $("tab-arena-pill");

  if (!battle || !battle.meta) {
    inviteBanner.classList.add("hidden");
    tabPill.classList.add("hidden");
    if (state.arena.role === "guest" && state.arena.battleId) {
      resetArenaSession(false);
    }
    return;
  }

  const meta = battle.meta;
  const myClientId = getMyClientId();
  const isHost = meta.hostClientId ? meta.hostClientId === myClientId : meta.hostSlug === mySlug;
  const isBo3Invite = Number(meta.bestOf) === 3 || Number(meta.series?.bestOf) === 3;

  // 1) Guest receives a waiting challenge from Host
  if (!isHost && meta.status === "waiting") {
    tabPill.classList.remove("hidden");
    inviteBanner.classList.remove("hidden");
    const ga = battle.guestAccept;
    const alreadyAccepted = Boolean(
      ga &&
        ga.battleId === meta.battleId &&
        (ga.guestClientId ? ga.guestClientId === myClientId : ga.guestSlug === mySlug)
    );
    if (alreadyAccepted) {
      inviteBanner.innerHTML = `<span>⏳ Reto aceptado — esperando a que ${escapeHtml(meta.hostName)} inicie el combate…</span>`;
      return;
    }

    inviteBanner.innerHTML = `
      <div>
        <strong>⚔️ ${escapeHtml(meta.hostName)} te reta a un combate 1v1</strong>
        <div class="dd-sub">Formato: ${escapeHtml(meta.formatLabel)} · ${isBo3Invite ? "🏆 Al Mejor de 3 (Bo3)" : "1 Combate (Bo1)"}</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="btn-arena-accept">🤝 Aceptar Combate</button>
    `;
    $("btn-arena-accept").addEventListener("click", async () => {
      try {
        $("arena-engine-status").textContent = "Cargando motor @pkmn/sim…";
        let packed = null;
        if (meta.formatId === "gen9customgame") {
          if (state.locke.team.length === 0) {
            showUiToast("Añade al menos 1 Pokémon a tu Equipo Activo en 'Equipo & PC' para combatir con tu equipo del Locke.", "warn", 3800);
            return;
          }
          const { sim } = await loadShowdownEngine();
          packed = packLockeTeamForSim(sim, state.locke.team, state.byId, state.movesById, state.itemsById, state.abilitiesByClean, state.itemsByClean);
        }
        resetArenaSession(false);
        state.arena.role = "guest";
        state.arena.battleId = meta.battleId;
        state.arena.series = meta.series ? normalizeArenaSeries(meta.series) : null;
        await state.fbClient.putBattleSubnode("guestAccept", {
          battleId: meta.battleId,
          guestSlug: mySlug,
          guestClientId: myClientId,
          guestName: state.fbClient.playerName,
          packedTeam: packed,
          at: Date.now(),
        });
        inviteBanner.innerHTML = `<span>⏳ Reto aceptado — esperando a que ${escapeHtml(meta.hostName)} inicie el combate…</span>`;
      } catch (err) {
        showUiToast(`Error aceptando combate: ${err.message}`, "error", 4000);
      }
    });
    return;
  }

  // 2) Host detects Guest accepted -> launch @pkmn/sim session!
  if (
    isHost &&
    meta.status === "waiting" &&
    battle.guestAccept &&
    battle.guestAccept.battleId === meta.battleId &&
    state.arena.startingBattleId !== meta.battleId &&
    !state.arena.session
  ) {
    const ga = battle.guestAccept;
    state.arena.startingBattleId = meta.battleId;
    (async () => {
      try {
        let p1Packed = null;
        if (meta.formatId === "gen9customgame") {
          const { sim } = await loadShowdownEngine();
          p1Packed = packLockeTeamForSim(sim, state.locke.team, state.byId, state.movesById, state.itemsById, state.abilitiesByClean, state.itemsByClean);
        }
        const series = isBo3Invite
          ? createArenaSeries({
              bestOf: 3,
              p1Name: meta.hostName,
              p2Name: ga.guestName,
            })
          : null;
        const fullMeta = {
          ...meta,
          guestSlug: ga.guestSlug,
          guestName: ga.guestName,
          bestOf: series ? 3 : 1,
          series,
          status: "active",
        };
        await launchHostOnlineGame(fullMeta, p1Packed, ga.packedTeam || null);
      } catch (err) {
        state.arena.startingBattleId = null;
        $("arena-engine-status").textContent = `🔴 Error: ${err.message}`;
      }
    })();
    return;
  }

  // 3) Host receives Guest's turn choice (or per-game concede) -> feed into @pkmn/sim!
  if (isHost && state.arena.session && battle.p2Choice) {
    const { rqid, choice, battleId, type } = battle.p2Choice;
    if ((!battleId || battleId === state.arena.battleId) && rqid && rqid !== state.arena.lastHandledP2Rqid) {
      state.arena.lastHandledP2Rqid = rqid;
      if (type === "forfeit") {
        state.arena.session.forfeit("p2");
      } else if (choice) {
        state.arena.session.submitP2Choice(choice);
      }
    }
  }

  // 3b) Host Bo3 handshake between games: launch Game N+1 once both are ready
  if (
    isHost &&
    state.arena.series &&
    state.arena.series.bestOf === 3 &&
    !state.arena.series.seriesWinnerSide &&
    meta.status === "between_games"
  ) {
    const nextNum = state.arena.series.gameNum + 1;
    const p1Ready = Number(battle.nextReady?.p1?.gameNum) === nextNum;
    const p2Ready = Number(battle.nextReady?.p2?.gameNum) === nextNum;
    if (p1Ready && p2Ready && state.arena.seriesNextGameLaunching !== nextNum) {
      state.arena.seriesNextGameLaunching = nextNum;
      const nextBg = pickRandomArenaBackground(state.arena.activeBgId)?.id || null;
      const nextSeries = { ...state.arena.series, gameNum: nextNum };
      const nextMeta = {
        ...state.arena.onlineMeta,
        battleId: makeLockeUid("bat"),
        bgId: nextBg,
        status: "active",
        winner: "",
        series: nextSeries,
      };
      launchHostOnlineGame(nextMeta, state.arena.onlineP1Packed, state.arena.onlineP2Packed).catch((err) => {
        state.arena.seriesNextGameLaunching = 0;
        $("arena-engine-status").textContent = `🔴 Error iniciando combate ${nextNum}: ${err.message}`;
      });
      return;
    }
    if (!state.arena.isPlaying) {
      renderArenaSeriesEndPanel();
    }
  }

  // 4) Guest receives updated view & p2Request from Host
  if (!isHost) {
    if (meta.series) {
      state.arena.series = normalizeArenaSeries(meta.series);
    } else if (Number(meta.bestOf) !== 3) {
      state.arena.series = null;
    }

    if (
      meta.battleId !== battle.state?.battleId &&
      (meta.status === "active" || meta.status === "between_games")
    ) {
      tabPill.classList.add("hidden");
      inviteBanner.classList.add("hidden");
      renderArenaSeriesBar();
      $("arena-series-end-panel")?.classList.add("hidden");
      const statusEl = $("arena-controls-status");
      if (statusEl) {
        statusEl.textContent = `⏳ Preparando Combate ${state.arena.series?.gameNum || ""}…`;
      }
      return;
    }
  }

  if (!isHost && battle.state && battle.state.view) {
    if (battle.state.battleId && battle.state.battleId !== meta.battleId) {
      return;
    }
    tabPill.classList.add("hidden");
    inviteBanner.classList.add("hidden");
    $("arena-teambuilder-panel")?.classList.add("hidden");

    const isNewGuestBattle =
      state.arena.role !== "guest" || state.arena.battleId !== meta.battleId;
    if (isNewGuestBattle) {
      if (state.arena.playbackTimer) {
        clearTimeout(state.arena.playbackTimer);
        state.arena.playbackTimer = null;
      }
      state.arena.role = "guest";
      state.arena.battleId = meta.battleId;
      state.arena.displayView = null;
      state.arena.playbackIdx = 0;
      state.arena.isPlaying = false;
      state.arena.myRequest = null;
      state.arena.waitingChoice = false;
      state.arena.lastGuestReqKey = null;
      state.arena.concededBattleId = null;
      $("arena-me-zone").dataset.renderedSid = "";
      $("arena-opp-zone").dataset.renderedSid = "";
      rollOrApplyArenaBackground(meta.bgId || null);
    }

    const incomingView = battle.state.view;
    state.arena.view = {
      ...incomingView,
      protocolLines: toArraySafe(incomingView.protocolLines),
    };

    const nextReq = battle.state.p2Request ? normalizeBattleRequest(battle.state.p2Request) : null;
    const reqKey = nextReq
      ? `${meta.battleId}:${nextReq.rqid ?? (nextReq.teamPreview ? "tp" : nextReq.wait ? "wait" : "act")}`
      : null;
    if (nextReq && reqKey !== state.arena.lastGuestReqKey) {
      state.arena.lastGuestReqKey = reqKey;
      state.arena.myRequest = nextReq;
      state.arena.waitingChoice = Boolean(nextReq.wait);
    }
    const bo3Suffix =
      state.arena.series?.bestOf === 3
        ? ` · Bo3 Combate ${state.arena.series.gameNum}`
        : "";
    $("arena-engine-status").textContent = state.arena.view.ended
      ? state.arena.series?.bestOf === 3 && !state.arena.series.seriesWinnerSide
        ? `🏁 Fin Combate ${state.arena.series.gameNum}`
        : "🏆 Combate finalizado"
      : `🟢 1v1 Online activo${bo3Suffix}`;

    if (
      state.arena.view.ended &&
      state.arena.concededBattleId &&
      state.arena.concededBattleId === state.arena.battleId
    ) {
      state.arena.concededBattleId = null;
      skipArenaPlayback();
      return;
    }

    renderArenaSeriesBar();
    renderArenaBattlefield();
    if (!state.arena.isPlaying) {
      renderArenaControls();
    }
  }
}

function getActiveTbMon() {
  if (typeof state.arenaTbTab !== "number") return null;
  return state.locke.team[state.arenaTbTab] || null;
}

function getSpeciesSpecificItems(sp) {
  if (!sp) return [];
  const results = [];
  const seen = new Set();
  const baseKey = cleanLookupKey(sp.baseSpecies || sp.name || sp.id);

  const curated = SPECIES_SPECIFIC_ITEMS_MAP[sp.id] || SPECIES_SPECIFIC_ITEMS_MAP[baseKey] || [];
  for (const entry of curated) {
    const itemObj = state.itemsById.get(entry.id);
    if (itemObj && !seen.has(itemObj.id)) {
      seen.add(itemObj.id);
      results.push({ item: itemObj, desc: entry.desc });
    }
  }

  // Auto-match Mega Stones or Z-crystals matching species name
  const speciesClean = cleanLookupKey(sp.baseSpecies || sp.name);
  if (speciesClean.length >= 4) {
    for (const it of state.items || []) {
      if (seen.has(it.id)) continue;
      if (it.id.startsWith(speciesClean.slice(0, Math.min(7, speciesClean.length))) && /(ite|itex|itey|itez|iumz)$/.test(it.id)) {
        const prefix = it.id.replace(/(ite[xyz]?|iumz)$/, "");
        if (speciesClean.startsWith(prefix) && prefix.length >= Math.min(5, speciesClean.length - 2)) {
          seen.add(it.id);
          const isZ = it.id.endsWith("iumz");
          results.push({
            item: it,
            desc: isZ
              ? `Cristal Z exclusivo para ${sp.baseSpecies || sp.name}.`
              : `Megapiedra específica de ${sp.baseSpecies || sp.name}; permite Megaevolucionar en combate.`,
          });
        }
      }
    }
  }
  return results;
}

function renderPstbTabs() {
  const tabsEl = $("pstb-tabs");
  if (!tabsEl) return;
  const team = state.locke.team || [];
  const parts = [
    `<button type="button" class="pstb-tab is-back ${state.arenaTbTab === "overview" ? "active" : ""}" data-pstb-tab="overview">‹ Equipo</button>`,
  ];

  team.forEach((mon, idx) => {
    const sp = state.byId.get(mon.speciesId);
    const label = mon.nickname || sp?.name || "Pokémon";
    const sid = sp?.spriteId || mon.speciesId;
    parts.push(`
      <button type="button" class="pstb-tab ${state.arenaTbTab === idx ? "active" : ""}" data-pstb-tab="${idx}" title="${escapeHtml(sp?.name || label)} (Nv. ${mon.level || 50})">
        <img class="pstb-tab-icon" data-pstb-tab-sid="${escapeHtml(sid)}" alt="" />
        <span class="pstb-tab-name">${escapeHtml(label)}</span>
      </button>
    `);
  });

  if (team.length < 6) {
    parts.push(
      `<button type="button" class="pstb-tab is-add ${state.arenaTbTab === "new" ? "active" : ""}" data-pstb-tab="new" title="Añadir nuevo Pokémon">+</button>`
    );
  }

  tabsEl.innerHTML = parts.join("");
  tabsEl.querySelectorAll("img[data-pstb-tab-sid]").forEach((img) => {
    setArenaMiniIcon(img, img.dataset.pstbTabSid);
  });
}

function renderPstbStatsPreview(mon) {
  const btn = $("pstb-stats-preview");
  if (!btn) return;
  if (!mon) {
    btn.innerHTML = `<div class="dd-sub" style="padding:18px 8px;text-align:center">Elige un Pokémon primero</div>`;
    return;
  }
  const sp = state.byId.get(mon.speciesId);
  if (!sp) return;

  const isSp = state.tbStatScale === "sp32";
  const lvl = Math.max(1, Math.min(100, Number(mon.level) || 50));
  const natObj = NATURES.find((n) => n.id === Number(mon.nature)) || NATURES[0];
  const evs = mon.evs || {};
  const ivs = mon.ivs || {};
  const maxRef = lvl <= 55 ? 250 : 480;

  btn.classList.toggle("is-pane-active", state.arenaTbPane === "stats");

  const rowsHtml = TB_STAT_ROWS.map(({ key }) => {
    const shortLbl = key === "hp" ? "HP" : key === "atk" ? "Atk" : key === "def" ? "Def" : key === "spa" ? "SpA" : key === "spd" ? "SpD" : "Spe";
    const ev = Number(evs[key]) || 0;
    const iv = ivs[key] !== undefined ? Number(ivs[key]) : 31;
    const val = calcTbExactStat(key, sp.stats[key] ?? 50, iv, ev, lvl, natObj);
    const pct = Math.max(4, Math.min(100, Math.round((val / maxRef) * 100)));
    const barColor = pct >= 62 ? "#22c55e" : pct >= 42 ? "#84cc16" : pct >= 26 ? "#f59e0b" : "#ef4444";
    const isPlus = natObj.up === key;
    const isMinus = natObj.down === key;
    const shownPts = isSp ? evToSp(ev) : ev;
    return `
      <div class="pstb-sp-row">
        <span class="pstb-sp-lbl ${isPlus ? "is-plus" : isMinus ? "is-minus" : ""}">${shortLbl}${isPlus ? "+" : isMinus ? "-" : ""}</span>
        <span class="pstb-sp-track"><span class="pstb-sp-fill" style="width:${pct}%;background:${barColor}"></span></span>
        <span class="pstb-sp-val">${val}</span>
        <span class="pstb-sp-ev">${shownPts > 0 ? shownPts : ""}</span>
      </div>
    `;
  }).join("");

  const totalPts = Object.values(evs).reduce((a, b) => a + (isSp ? evToSp(b) : Number(b) || 0), 0);
  const maxTotal = isSp ? 66 : 510;
  btn.innerHTML = `
    <div class="pstb-sp-head">
      <span>${escapeHtml(natObj.es)}</span>
      <span>${isSp ? `SP ${totalPts}/66` : `EV ${totalPts}/${maxTotal}`}</span>
    </div>
    ${rowsHtml}
  `;
}

function updatePstbItemIcon(itemId) {
  const iconEl = $("pstb-item-icon");
  const inpEl = $("pstb-item");
  if (!iconEl || !inpEl) return;
  const itemObj = itemId && itemId !== "none" ? state.itemsById.get(itemId) : null;
  const url = itemObj ? getItemSpriteUrl(itemObj) : "";
  if (url) {
    iconEl.src = url;
    iconEl.onerror = () => {
      iconEl.classList.add("hidden");
      inpEl.classList.remove("has-icon");
    };
    iconEl.onload = () => {
      iconEl.classList.remove("hidden");
      inpEl.classList.add("has-icon");
    };
  } else {
    iconEl.classList.add("hidden");
    inpEl.classList.remove("has-icon");
  }
}

function renderPstbUpperCard(mon) {
  const nickEl = $("pstb-nick");
  const spEl = $("pstb-species");
  const spriteEl = $("pstb-sprite");
  const lvlEl = $("pstb-level");
  const genEl = $("pstb-gender");
  const shinyEl = $("pstb-shiny");
  const teraEl = $("pstb-tera");
  const typesEl = $("pstb-type-badges");
  const itemEl = $("pstb-item");
  const abEl = $("pstb-ability");

  const pane = state.arenaTbPane;
  spEl.classList.toggle("is-pane-active", pane === "species");
  itemEl.classList.toggle("is-pane-active", pane === "item");
  abEl.classList.toggle("is-pane-active", pane === "ability");
  document.querySelectorAll(".pstb-move-input").forEach((inp) => {
    const idx = Number(inp.dataset.pstbMove);
    inp.classList.toggle("is-pane-active", pane === "move" && state.arenaTbMoveSlot === idx);
  });

  if (!mon) {
    nickEl.value = "";
    if (document.activeElement !== spEl) spEl.value = state.arenaTbFilter || "";
    spriteEl.removeAttribute("src");
    lvlEl.value = $("arena-tb-bulk-level")?.value || "50";
    genEl.value = "";
    shinyEl.value = "no";
    teraEl.value = "";
    typesEl.innerHTML = `<span class="dd-sub">Elige una especie abajo para añadirla</span>`;
    itemEl.value = "";
    updatePstbItemIcon("none");
    abEl.value = "";
    document.querySelectorAll(".pstb-move-input").forEach((inp, i) => {
      inp.value = "";
      const dot = document.querySelector(`[data-pstb-dot="${i}"]`);
      if (dot) dot.style.background = "#cbd5e1";
    });
    renderPstbStatsPreview(null);
    return;
  }

  const sp = state.byId.get(mon.speciesId);
  if (!sp) return;

  if (document.activeElement !== nickEl) nickEl.value = mon.nickname || "";
  if (document.activeElement !== spEl) spEl.value = sp.name;
  if (spriteEl.dataset.renderedSp !== `${sp.id}:${mon.isShiny ? 1 : 0}`) {
    spriteEl.dataset.renderedSp = `${sp.id}:${mon.isShiny ? 1 : 0}`;
    attachSpriteWithFallback(spriteEl, sp, Boolean(mon.isShiny), true);
  }
  if (document.activeElement !== lvlEl) lvlEl.value = String(mon.level || 50);
  genEl.value = mon.gender || "";
  shinyEl.value = mon.isShiny ? "yes" : "no";
  teraEl.value = mon.teraType || "";

  const activeTypes = mon.customTypes?.length ? mon.customTypes : sp.types;
  typesEl.innerHTML =
    activeTypes.map((t) => renderTypeBadge(t, true)).join("") +
    (mon.teraType ? `<span class="pstb-row-sub">· Tera ${escapeHtml(TYPE_META[mon.teraType]?.es || mon.teraType)}</span>` : "");

  if (document.activeElement !== itemEl) {
    const itObj = mon.item && mon.item !== "none" ? state.itemsById.get(mon.item) : null;
    itemEl.value = itObj ? itObj.name : mon.item && mon.item !== "none" ? getItemShortLabel(mon.item) : "";
  }
  updatePstbItemIcon(mon.item);

  if (document.activeElement !== abEl) {
    abEl.value = mon.customAbility || mon.ability || sp.abilities[0]?.name || "";
  }

  for (let i = 0; i < 4; i++) {
    const mid = (mon.moves || [])[i] || "";
    const mv = mid ? state.movesById.get(mid) : null;
    const inp = document.querySelector(`.pstb-move-input[data-pstb-move="${i}"]`);
    const dot = document.querySelector(`[data-pstb-dot="${i}"]`);
    if (inp && document.activeElement !== inp) {
      inp.value = mv ? mv.nameEs : mid;
    }
    if (dot) {
      dot.style.background = mv ? TYPE_META[mv.type]?.color || "#64748b" : "#cbd5e1";
    }
  }

  renderPstbStatsPreview(mon);
}

function renderPstbStatsLowerEditor(paneEl, mon, sp, forceRebuild = false) {
  const isSp = state.tbStatScale === "sp32";
  const lvl = Math.max(1, Math.min(100, Number(mon.level) || 50));
  const natObj = NATURES.find((n) => n.id === Number(mon.nature)) || NATURES[0];
  const evs = (mon.evs ||= { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  const ivs = (mon.ivs ||= { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 });

  const totalPts = TB_STAT_ROWS.reduce(
    (sum, { key }) => sum + (isSp ? evToSp(evs[key] || 0) : Number(evs[key]) || 0),
    0
  );
  const maxTotal = isSp ? 66 : 510;
  const rem = Math.max(0, maxTotal - totalPts);

  const curMode = `${mon.uid}:${state.tbStatScale}`;
  if (forceRebuild || paneEl.dataset.statsKey !== curMode || !paneEl.querySelector(".pstb-stats-panel")) {
    paneEl.dataset.statsKey = curMode;
    const colLabel = isSp ? "SP" : "EV";
    const maxPer = isSp ? 32 : 252;
    const stepVal = isSp ? 1 : 4;
    const natOpts = NATURES.map((n) => {
      const mod = n.up ? ` (+${n.up.toUpperCase()} / -${n.down.toUpperCase()})` : " (Neutra)";
      return `<option value="${n.id}" ${n.id === natObj.id ? "selected" : ""}>${escapeHtml(n.es)} / ${escapeHtml(n.en)}${mod}</option>`;
    }).join("");

    paneEl.innerHTML = `
      <div class="pstb-stats-panel">
        <div class="pstb-stats-toolbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <div class="pstb-scale-pills" role="group" aria-label="Escala Showdown">
              <button type="button" class="pstb-scale-btn ${isSp ? "active" : ""}" data-pstb-scale="sp32">SP 0–32 (Showdown Actual)</button>
              <button type="button" class="pstb-scale-btn ${!isSp ? "active" : ""}" data-pstb-scale="ev252">EVs 0–252 (Clásico)</button>
            </div>
            <span class="meta-pill" id="pstb-sp-counter"></span>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            <button type="button" class="mini-btn" data-pstb-preset="zero">Puntos → 0</button>
            <button type="button" class="mini-btn" data-pstb-preset="ivs31">IVs → 31</button>
            <button type="button" class="mini-btn" data-pstb-preset="0atk">0 Atk IV</button>
            <button type="button" class="mini-btn" data-pstb-preset="0spe">0 Spe IV</button>
            <button type="button" class="mini-btn" data-pstb-preset="atk_spe">${isSp ? "32 Atk / 32 Spe" : "252 Atk / 252 Spe"}</button>
            <button type="button" class="mini-btn" data-pstb-preset="spa_spe">${isSp ? "32 SpA / 32 Spe" : "252 SpA / 252 Spe"}</button>
            <button type="button" class="mini-btn" data-pstb-preset="hp_def">${isSp ? "32 HP / 32 Def" : "252 HP / 252 Def"}</button>
          </div>
        </div>
        <div class="tb-stats-table" id="pstb-stats-rows">
          <div class="tb-stat-row is-head">
            <span>Stat</span>
            <span style="text-align:right">Base</span>
            <span class="tb-col-bar">Barra</span>
            <span>Slider ${colLabel}</span>
            <span style="text-align:center">${colLabel}</span>
            <span style="text-align:center">IV</span>
            <span style="text-align:right">Final</span>
          </div>
          ${TB_STAT_ROWS.map(({ key, label }) => `
            <div class="tb-stat-row" data-pstb-stat="${key}">
              <span class="tb-stat-lbl">${label}</span>
              <span class="tb-stat-base"></span>
              <div class="tb-bar-track"><div class="tb-bar-fill"></div></div>
              <input type="range" class="tb-ev-slider" min="0" max="${maxPer}" step="${stepVal}" data-pstb-range="${key}" />
              <input type="number" class="tb-num-input" min="0" max="${maxPer}" data-pstb-num="${key}" />
              <input type="number" class="tb-num-input" min="0" max="31" data-pstb-iv="${key}" />
              <span class="tb-stat-final"></span>
            </div>
          `).join("")}
        </div>
        <div class="pstb-nature-row">
          <label for="pstb-nature-select" class="pstb-field-lbl" style="margin:0">Naturaleza:</label>
          <select id="pstb-nature-select" class="pstb-input" style="max-width:340px">${natOpts}</select>
        </div>
      </div>
    `;
  }

  const counterEl = $("pstb-sp-counter");
  if (counterEl) {
    counterEl.textContent = isSp
      ? `SP: ${totalPts} / 66 (quedan ${rem})`
      : `EVs: ${totalPts} / 510 (quedan ${rem})`;
    counterEl.style.color = totalPts > maxTotal ? "#dc2626" : "";
  }

  const activeEl = document.activeElement;
  const maxRef = lvl <= 55 ? 250 : 480;
  TB_STAT_ROWS.forEach(({ key, label }) => {
    const row = paneEl.querySelector(`.tb-stat-row[data-pstb-stat="${key}"]`);
    if (!row) return;
    const base = sp.stats[key] ?? 50;
    const ev = Number(evs[key]) || 0;
    const shownPts = isSp ? evToSp(ev) : ev;
    const iv = ivs[key] !== undefined ? Number(ivs[key]) : 31;
    const finalVal = calcTbExactStat(key, base, iv, ev, lvl, natObj);
    const pct = Math.max(3, Math.min(100, Math.round((finalVal / maxRef) * 100)));
    const barColor = pct >= 62 ? "#22c55e" : pct >= 42 ? "#84cc16" : pct >= 26 ? "#f59e0b" : "#ef4444";
    const isPlus = natObj.up === key;
    const isMinus = natObj.down === key;

    const lblEl = row.querySelector(".tb-stat-lbl");
    lblEl.className = `tb-stat-lbl ${isPlus ? "is-plus" : isMinus ? "is-minus" : ""}`;
    lblEl.textContent = `${label}${isPlus ? " +" : isMinus ? " -" : ""}`;
    row.querySelector(".tb-stat-base").textContent = String(base);
    const fill = row.querySelector(".tb-bar-fill");
    fill.style.width = `${pct}%`;
    fill.style.background = barColor;

    const rEl = row.querySelector(`[data-pstb-range="${key}"]`);
    const nEl = row.querySelector(`[data-pstb-num="${key}"]`);
    const ivEl = row.querySelector(`[data-pstb-iv="${key}"]`);
    if (activeEl !== rEl) rEl.value = String(shownPts);
    if (activeEl !== nEl) nEl.value = String(shownPts);
    if (activeEl !== ivEl) ivEl.value = String(iv);
    row.querySelector(".tb-stat-final").textContent = String(finalVal);
  });

  const natSel = $("pstb-nature-select");
  if (natSel && activeEl !== natSel) natSel.value = String(natObj.id);
}

function renderPstbLowerPane(mon) {
  const paneEl = $("pstb-lower-pane");
  if (!paneEl) return;

  const pane = !mon && state.arenaTbTab === "new" ? "species" : state.arenaTbPane;
  const sp = mon ? state.byId.get(mon.speciesId) : null;
  const query = (state.arenaTbFilter || "").trim();

  if (pane !== "stats") {
    paneEl.dataset.statsKey = "";
  }

  if (pane === "stats" && mon && sp) {
    renderPstbStatsLowerEditor(paneEl, mon, sp, false);
    return;
  }

  if (pane === "species") {
    const hits = query
      ? searchPokemon(state.pokemon, query, 80)
      : state.pokemon.slice(0, 60);
    const rows = hits
      .map((p) => {
        const bst = p.stats.hp + p.stats.atk + p.stats.def + p.stats.spa + p.stats.spd + p.stats.spe;
        const isSel = sp && p.id === sp.id;
        return `
          <button type="button" class="pstb-list-row pstb-row-species ${isSel ? "is-selected" : ""}" data-pstb-pick-sp="${escapeHtml(p.id)}">
            <img data-pstb-sp-icon="${escapeHtml(p.spriteId)}" alt="" />
            <span><strong>${escapeHtml(p.name)}</strong>${p.nameEs && p.nameEs !== p.name ? `<span class="pstb-row-sub">${escapeHtml(p.nameEs)}</span>` : ""}</span>
            <span style="display:flex;gap:3px;flex-wrap:wrap">${p.types.map((t) => renderTypeBadge(t, true)).join("")}</span>
            <span class="pstb-num-cell">${p.stats.hp}</span>
            <span class="pstb-num-cell">${p.stats.atk}</span>
            <span class="pstb-num-cell">${p.stats.def}</span>
            <span class="pstb-num-cell">${p.stats.spa}</span>
            <span class="pstb-num-cell">${p.stats.spd}</span>
            <span class="pstb-num-cell">${p.stats.spe}</span>
            <span class="pstb-num-cell">${bst}</span>
          </button>
        `;
      })
      .join("");

    paneEl.innerHTML = `
      <div class="pstb-section-head">${mon ? `Cambiar especie de ${escapeHtml(mon.nickname || sp?.name || "Pokémon")}` : "➕ Elegir Pokémon para añadir al equipo"} (${state.pokemon.length} formas disponibles)</div>
      <div class="pstb-list-row pstb-row-species is-head">
        <span></span><span>Pokémon</span><span>Tipos</span>
        <span class="pstb-num-cell">HP</span><span class="pstb-num-cell">Atk</span><span class="pstb-num-cell">Def</span>
        <span class="pstb-num-cell">SpA</span><span class="pstb-num-cell">SpD</span><span class="pstb-num-cell">Spe</span>
        <span class="pstb-num-cell">BST</span>
      </div>
      ${rows || `<div class="dd-sub" style="padding:14px">Sin resultados para "${escapeHtml(query)}"</div>`}
    `;
    paneEl.querySelectorAll("img[data-pstb-sp-icon]").forEach((img) => {
      setArenaMiniIcon(img, img.dataset.pstbSpIcon);
    });
    return;
  }

  if (pane === "item" && mon && sp) {
    const qClean = cleanLookupKey(query);
    const specific = getSpeciesSpecificItems(sp).filter(
      ({ item }) => !qClean || item._searchBlob?.includes(query.toLowerCase()) || cleanLookupKey(item.name).includes(qClean) || cleanLookupKey(item.nameEs).includes(qClean)
    );
    const popDescMap = new Map(SHOWDOWN_POPULAR_ITEMS.map((x) => [x.id, x.desc]));
    const popular = SHOWDOWN_POPULAR_ITEMS.map((x) => ({
      item: state.itemsById.get(x.id),
      desc: x.desc,
    })).filter(({ item }) => {
      if (!item) return false;
      if (!query) return true;
      return item._searchBlob?.includes(query.toLowerCase()) || cleanLookupKey(item.name).includes(qClean) || cleanLookupKey(item.nameEs).includes(qClean);
    });

    const usedIds = new Set([...specific.map((x) => x.item.id), ...popular.map((x) => x.item.id)]);
    const allMatching = (query ? searchItems(state.items, query, 80) : state.items.slice(0, 60)).filter(
      (it) => !usedIds.has(it.id)
    );

    const renderItemRow = (it, desc) => {
      const iconUrl = getItemSpriteUrl(it);
      const isSel = mon.item === it.id;
      return `
        <button type="button" class="pstb-list-row pstb-row-item ${isSel ? "is-selected" : ""}" data-pstb-pick-item="${escapeHtml(it.id)}">
          <img src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.visibility='hidden'" />
          <span><strong>${escapeHtml(it.name)}</strong>${it.nameEs && it.nameEs !== it.name ? `<span class="pstb-row-sub">${escapeHtml(it.nameEs)}</span>` : ""}</span>
          <span class="pstb-row-desc">${escapeHtml(desc || `Objeto equipable: ${it.nameEs || it.name}.`)}</span>
        </button>
      `;
    };

    const html = [
      `<button type="button" class="pstb-list-row pstb-row-item ${!mon.item || mon.item === "none" ? "is-selected" : ""}" data-pstb-pick-item="none">
        <span>—</span><span><strong>(Ninguno)</strong></span><span class="pstb-row-desc">Quitar objeto equipado.</span>
      </button>`,
    ];

    if (specific.length > 0) {
      html.push(`<div class="pstb-section-head">Specific to ${escapeHtml(sp.baseSpecies || sp.name)}</div>`);
      specific.forEach(({ item, desc }) => html.push(renderItemRow(item, desc)));
    }
    if (popular.length > 0) {
      html.push(`<div class="pstb-section-head">Popular items</div>`);
      popular.forEach(({ item, desc }) => html.push(renderItemRow(item, desc)));
    }
    if (allMatching.length > 0) {
      html.push(`<div class="pstb-section-head">Todos los objetos (${query ? allMatching.length : "Gen 1–9"})</div>`);
      allMatching.forEach((it) => html.push(renderItemRow(it, popDescMap.get(it.id) || `Objeto oficial: ${it.nameEs || it.name}`)));
    }

    paneEl.innerHTML = html.join("");
    return;
  }

  if (pane === "ability" && mon && sp) {
    const currentAb = cleanLookupKey(mon.customAbility || mon.ability || "");
    const nativeList = (sp.abilities || []).map((a) => {
      const abObj = state.abilitiesByClean.get(cleanLookupKey(a.name));
      return {
        name: abObj ? abObj.name : a.name,
        nameEs: abObj?.nameEs || a.nameEs || a.name,
        isHidden: Boolean(a.isHidden),
      };
    });
    const qClean = cleanLookupKey(query);
    const nativeFiltered = nativeList.filter(
      (a) => !qClean || cleanLookupKey(a.name).includes(qClean) || cleanLookupKey(a.nameEs).includes(qClean)
    );
    const nativeSet = new Set(nativeList.map((a) => cleanLookupKey(a.name)));
    const allAbs = (query ? searchAbilities(state.abilities, query, 80) : state.abilities.slice(0, 60)).filter(
      (ab) => !nativeSet.has(cleanLookupKey(ab.name))
    );

    const html = [];
    if (nativeFiltered.length > 0) {
      html.push(`<div class="pstb-section-head">Habilidades de ${escapeHtml(sp.name)}</div>`);
      nativeFiltered.forEach((a) => {
        const isSel = cleanLookupKey(a.name) === currentAb;
        html.push(`
          <button type="button" class="pstb-list-row pstb-row-ability ${isSel ? "is-selected" : ""}" data-pstb-pick-ab="${escapeHtml(a.name)}">
            <span><strong>${escapeHtml(a.name)}</strong></span>
            <span class="pstb-ab-tag ${a.isHidden ? "is-hidden" : "is-native"}">${a.isHidden ? "Oculta" : "Propia"}</span>
            <span class="pstb-row-desc">${escapeHtml(a.nameEs)}</span>
          </button>
        `);
      });
    }
    html.push(`<div class="pstb-section-head">Todas las habilidades (Randomlocke / Sin restricciones)</div>`);
    allAbs.forEach((ab) => {
      const isSel = cleanLookupKey(ab.name) === currentAb;
      html.push(`
        <button type="button" class="pstb-list-row pstb-row-ability ${isSel ? "is-selected" : ""}" data-pstb-pick-ab="${escapeHtml(ab.name)}">
          <span><strong>${escapeHtml(ab.name)}</strong></span>
          <span class="pstb-ab-tag">Randomlocke</span>
          <span class="pstb-row-desc">${escapeHtml(ab.nameEs || ab.name)}</span>
        </button>
      `);
    });
    paneEl.innerHTML = html.join("");
    return;
  }

  if (pane === "move" && mon && sp) {
    const slot = Math.max(0, Math.min(3, Number(state.arenaTbMoveSlot) || 0));
    const spTypes = new Set(sp.types || []);
    const hits = query
      ? searchMoves(state.moves, query, 90)
      : [
          ...state.moves.filter((m) => spTypes.has(m.type) && m.power >= 65),
          ...state.moves.filter((m) => !spTypes.has(m.type) && (m.power >= 80 || m.cat === "Status")),
        ].slice(0, 75);

    const curMoveId = (mon.moves || [])[slot] || "";
    const catLabel = { Physical: "Físico", Special: "Especial", Status: "Estado" };
    const rows = hits
      .map((m) => {
        const isSel = m.id === curMoveId;
        const already = (mon.moves || []).includes(m.id);
        return `
          <button type="button" class="pstb-list-row pstb-row-move ${isSel ? "is-selected" : ""}" data-pstb-pick-move="${escapeHtml(m.id)}">
            <span><strong>${escapeHtml(m.nameEs)}</strong><span class="pstb-row-sub">${escapeHtml(m.name)}${already && !isSel ? " ✓" : ""}</span></span>
            <span>${renderTypeBadge(m.type, true)}</span>
            <span class="pstb-row-desc">${escapeHtml(catLabel[m.cat] || m.cat)}</span>
            <span class="pstb-num-cell">${m.power > 0 ? m.power : "—"}</span>
            <span class="pstb-num-cell">${escapeHtml(formatMoveAcc(m))}</span>
            <span class="pstb-num-cell">${m.pp || "—"}</span>
          </button>
        `;
      })
      .join("");

    paneEl.innerHTML = `
      <div class="pstb-pane-bar">
        <span>Movimientos — Ranura ${slot + 1} de 4 ${query ? `(buscando "${escapeHtml(query)}")` : "(sugeridos por STAB / competitivos · escribe arriba para buscar cualquier movimiento)"}</span>
        <button type="button" class="mini-btn" id="btn-pstb-clear-move">✕ Quitar movimiento actual</button>
      </div>
      <div class="pstb-list-row pstb-row-move is-head">
        <span>Movimiento</span><span>Tipo</span><span>Cat.</span>
        <span class="pstb-num-cell">Pot.</span><span class="pstb-num-cell">Prec.</span><span class="pstb-num-cell">PP</span>
      </div>
      ${rows || `<div class="dd-sub" style="padding:14px">No se encontraron movimientos para "${escapeHtml(query)}"</div>`}
    `;
    return;
  }

  if (pane === "io") {
    const curTxt = mon
      ? exportTeamToShowdownText([mon], getSaveParserContext())
      : exportTeamToShowdownText(state.locke.team, getSaveParserContext());
    paneEl.innerHTML = `
      <div class="pstb-stats-panel">
        <div class="pstb-stats-toolbar">
          <span style="font-weight:800;font-size:0.84rem">📥 Importar / Exportar texto Showdown (SPs 0–32 o EVs clásicos)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary btn-sm" id="btn-pstb-io-apply-mon">📥 Aplicar a este hueco</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-pstb-io-apply-team">📋 Reemplazar equipo completo (hasta 6)</button>
          </div>
        </div>
        <textarea id="pstb-io-textarea" class="pkhex-textarea" style="min-height:175px;background:#fff;color:#0f172a;border-color:#94a3b8">${escapeHtml(curTxt)}</textarea>
      </div>
    `;
  }
}

function renderArenaTeambuilder() {
  const team = state.locke.team || [];
  if (typeof state.arenaTbTab === "number" && !team[state.arenaTbTab]) {
    state.arenaTbTab = "overview";
  }

  renderPstbTabs();

  const overView = $("pstb-overview-view");
  const editView = $("pstb-editor-view");
  if (!overView || !editView) return;

  if (state.arenaTbTab === "overview") {
    overView.classList.remove("hidden");
    editView.classList.add("hidden");

    const grid = $("arena-tb-team-grid");
    if (!grid) return;

    const isSp = state.tbStatScale === "sp32";
    const slots = [];
    for (let i = 0; i < 6; i++) {
      const mon = team[i];
      if (!mon) {
        slots.push(`
          <div class="arena-tb-card is-empty is-clickable" data-atb-open="${i === team.length ? "new" : "new"}">
            <strong>+ Hueco ${i + 1} vacío</strong>
            <span class="dd-sub">Haz clic para añadir un Pokémon o importa un .txt abajo</span>
          </div>
        `);
        continue;
      }
      const sp = state.byId.get(mon.speciesId);
      if (!sp) continue;

      const itemShort = getItemShortLabel(mon.item);
      const natObj = NATURES.find((n) => n.id === Number(mon.nature)) || NATURES[0];
      const abName = mon.customAbility || mon.ability || sp.abilities[0]?.name || "—";
      const evs = mon.evs || {};
      const ptsSummary = ["hp", "atk", "def", "spa", "spd", "spe"]
        .map((k) => {
          const val = isSp ? evToSp(evs[k] || 0) : Number(evs[k]) || 0;
          return val > 0 ? `${val} ${k.toUpperCase()}` : "";
        })
        .filter(Boolean)
        .join(" / ");
      const spreadTxt = ptsSummary ? `${isSp ? "SP" : "EV"}: ${ptsSummary}` : isSp ? "0 SP" : "0 EVs";

      const moveChips = (mon.moves || [])
        .map((mid) => {
          const mv = state.movesById.get(mid);
          if (!mv) return "";
          const c = TYPE_META[mv.type]?.color || "#64748b";
          const acc = formatMoveAcc(mv);
          return `<span class="move-chip"><span class="move-dot" style="background:${c}"></span>${escapeHtml(mv.nameEs)} <span class="dd-sub">${escapeHtml(acc)}</span></span>`;
        })
        .join("");

      slots.push(`
        <div class="arena-tb-card is-clickable" data-atb-open="${i}">
          <div class="arena-tb-head">
            <img class="arena-tb-sprite" data-atb-sp="${escapeHtml(sp.id)}" data-shiny="${mon.isShiny ? "1" : "0"}" alt="" />
            <div style="min-width:0;flex:1">
              <div style="font-weight:800;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(mon.nickname ? `${mon.nickname} (${sp.name})` : sp.name)}</div>
              <div style="display:flex;align-items:center;gap:5px;margin-top:3px">
                <span class="dd-sub">Nv.</span>
                <input type="number" class="arena-tb-lvl-input" min="1" max="100" value="${mon.level || 50}" data-atb-lvl="${escapeHtml(mon.uid)}" />
                ${mon.teraType ? renderTypeBadge(mon.teraType, true) : ""}
              </div>
            </div>
          </div>
          <div class="arena-tb-meta">
            <span class="arena-tb-item-pill">${itemShort ? `🎒 ${escapeHtml(itemShort)}` : "Sin objeto"}</span>
            <span class="meta-pill">${escapeHtml(natObj.es)}</span>
            <span class="meta-pill">${escapeHtml(abName)}</span>
          </div>
          <div class="dd-sub">${escapeHtml(spreadTxt)}</div>
          <div class="team-moves-row">${moveChips || `<span class="dd-sub">Sin movimientos</span>`}</div>
          <div class="team-slot-actions">
            <button type="button" class="mini-btn" data-atb-open="${i}">🛠️ Editar en Teambuilder</button>
            <button type="button" class="mini-btn" data-atb-edit="${escapeHtml(mon.uid)}">🎛️ Modal</button>
            <button type="button" class="mini-btn" data-atb-del="${escapeHtml(mon.uid)}">🗑️</button>
          </div>
        </div>
      `);
    }

    grid.innerHTML = slots.join("");
    grid.querySelectorAll(".arena-tb-sprite").forEach((img) => {
      const sp = state.byId.get(img.dataset.atbSp);
      if (sp) attachSpriteWithFallback(img, sp, img.dataset.shiny === "1", false);
    });
    return;
  }

  overView.classList.add("hidden");
  editView.classList.remove("hidden");

  const activeMon = getActiveTbMon();
  renderPstbUpperCard(activeMon);
  renderPstbLowerPane(activeMon);
}

function initArenaShowdown() {
  preloadBattleFxSprites();
  const bgPrefs = loadArenaBgPrefs();
  state.arena.bgMode = bgPrefs.mode;
  state.arena.bgDynamic = bgPrefs.dynamic;
  const bgSel = $("arena-bg-select");
  const bgDynChk = $("arena-bg-dynamic");
  if (bgSel) {
    populateArenaBgSelect(bgSel, state.arena.bgMode);
    bgSel.addEventListener("change", () => {
      state.arena.bgMode = bgSel.value || "random";
      saveArenaBgPrefs({ mode: state.arena.bgMode, dynamic: state.arena.bgDynamic });
      rollOrApplyArenaBackground();
    });
  }
  if (bgDynChk) {
    bgDynChk.checked = state.arena.bgDynamic;
    bgDynChk.addEventListener("change", () => {
      state.arena.bgDynamic = Boolean(bgDynChk.checked);
      saveArenaBgPrefs({ mode: state.arena.bgMode, dynamic: state.arena.bgDynamic });
      const centerEl = $("ps-center-arena") || document.querySelector(".ps-center-arena");
      if (centerEl && state.arena.activeBgId) {
        applyArenaBackground(centerEl, state.arena.activeBgId, { dynamic: state.arena.bgDynamic });
      }
      const curWeather = state.arena.displayView?.weather || state.arena.view?.weather || "";
      applyArenaWeatherOverlay($("ps-bg-weather"), curWeather, state.arena.bgDynamic);
    });
  }
  $("btn-arena-reroll-bg")?.addEventListener("click", () => {
    const nextBg = pickRandomArenaBackground(state.arena.activeBgId);
    state.arena.activeBgId = nextBg.id;
    const centerEl = $("ps-center-arena") || document.querySelector(".ps-center-arena");
    if (centerEl) {
      applyArenaBackground(centerEl, nextBg.id, { dynamic: state.arena.bgDynamic });
    }
  });

  state.arena.seriesMode = loadArenaSeriesMode();
  const seriesSel = $("arena-series-mode");
  if (seriesSel) {
    seriesSel.value = String(state.arena.seriesMode);
    seriesSel.addEventListener("change", () => {
      state.arena.seriesMode = Number(seriesSel.value) === 1 ? 1 : 3;
      saveArenaSeriesMode(state.arena.seriesMode);
    });
  }

  $("arena-series-bar")?.addEventListener("click", (e) => {
    if (e.target.closest("#btn-arena-concede-game")) {
      concedeCurrentArenaGame();
    }
  });

  $("arena-series-end-panel")?.addEventListener("click", async (e) => {
    if (e.target.closest("#btn-arena-close-series")) {
      const clearRemote = state.arena.role === "host" || state.arena.role === "guest";
      resetArenaSession(clearRemote);
      $("arena-engine-status").textContent = "Listo";
      return;
    }

    if (e.target.closest("#btn-arena-rematch-series")) {
      if (state.arena.role === "local") {
        const fmt =
          state.arena.localFormat ||
          SHOWDOWN_FORMATS.find((f) => f.id === fmtSel.value) ||
          SHOWDOWN_FORMATS[0];
        const freshSeries = createArenaSeries({
          bestOf: 3,
          p1Name: state.arena.series?.p1Name || $("fb-player-name")?.value.trim() || "Tú",
          p2Name: state.arena.series?.p2Name || "IA Showdown",
        });
        launchLocalArenaGame(fmt, freshSeries);
      } else if (state.arena.role === "host" && state.fbClient && state.arena.onlineMeta) {
        const om = state.arena.onlineMeta;
        const freshSeries = createArenaSeries({
          bestOf: 3,
          p1Name: om.hostName,
          p2Name: om.guestName || "Rival",
        });
        const nextBg = pickRandomArenaBackground(state.arena.activeBgId)?.id || null;
        const freshMeta = {
          ...om,
          battleId: makeLockeUid("bat"),
          bgId: nextBg,
          bestOf: 3,
          series: freshSeries,
          status: "active",
          winner: "",
          createdAt: Date.now(),
        };
        launchHostOnlineGame(freshMeta, state.arena.onlineP1Packed, state.arena.onlineP2Packed).catch(
          (err) => {
            showUiToast(`Error iniciando revancha: ${err.message}`, "error", 3800);
          }
        );
      }
      return;
    }

    const nextBtn = e.target.closest("#btn-arena-next-game");
    if (nextBtn) {
      const curSeries = state.arena.series;
      if (!curSeries || curSeries.bestOf !== 3 || curSeries.seriesWinnerSide) return;
      if (state.arena.role === "local") {
        const fmt =
          state.arena.localFormat ||
          SHOWDOWN_FORMATS.find((f) => f.id === fmtSel.value) ||
          SHOWDOWN_FORMATS[0];
        launchLocalArenaGame(fmt, { ...curSeries, gameNum: curSeries.gameNum + 1 });
        return;
      }
      if (!state.fbClient) return;
      const nextNum = curSeries.gameNum + 1;
      const sideKey = state.arena.role === "guest" ? "p2" : "p1";
      nextBtn.disabled = true;
      try {
        await state.fbClient.putBattleSubnode(`nextReady/${sideKey}`, {
          gameNum: nextNum,
          at: Date.now(),
        });
        renderArenaSeriesEndPanel();
      } catch (err) {
        nextBtn.disabled = false;
        showUiToast(`Error marcando listo: ${err.message}`, "error", 3600);
      }
    }
  });

  const fmtSel = $("arena-format");
  const tbPanel = $("arena-teambuilder-panel");
  fmtSel.innerHTML = SHOWDOWN_FORMATS.map(
    (f) => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.label)}</option>`
  ).join("");

  const syncTbVisibility = () => {
    if (fmtSel.value === "gen9customgame") {
      tbPanel.classList.remove("hidden");
      renderArenaTeambuilder();
    } else {
      tbPanel.classList.add("hidden");
    }
  };
  fmtSel.addEventListener("change", syncTbVisibility);
  $("btn-arena-toggle-tb").addEventListener("click", () => {
    tbPanel.classList.toggle("hidden");
    if (!tbPanel.classList.contains("hidden")) renderArenaTeambuilder();
  });
  $("btn-arena-close-tb").addEventListener("click", () => tbPanel.classList.add("hidden"));

  // Top Teambuilder Tabs (< Equipo, 0..5, +)
  $("pstb-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pstb-tab]");
    if (!btn) return;
    const target = btn.dataset.pstbTab;
    state.arenaTbFilter = "";
    if (target === "overview") {
      state.arenaTbTab = "overview";
    } else if (target === "new") {
      state.arenaTbTab = "new";
      state.arenaTbPane = "species";
    } else {
      state.arenaTbTab = Number(target);
      if (state.arenaTbPane === "species" || state.arenaTbPane === "io") {
        state.arenaTbPane = "item";
      }
    }
    renderArenaTeambuilder();
    if (target === "new") {
      setTimeout(() => $("pstb-species")?.focus(), 0);
    }
  });

  // Bulk level & IV buttons in < Equipo Overview
  const applyLevelAll = (lvl) => {
    const clean = Math.max(1, Math.min(100, Number(lvl) || 50));
    state.locke.team.forEach((m) => {
      m.level = clean;
    });
    $("arena-tb-bulk-level").value = String(clean);
    persistAndRefreshMeta();
    renderArenaTeambuilder();
    if (state.activeTab === "team") renderTeamTab();
  };

  $("btn-arena-apply-lvl").addEventListener("click", () => applyLevelAll($("arena-tb-bulk-level").value));
  $("btn-arena-lvl-50").addEventListener("click", () => applyLevelAll(50));
  $("btn-arena-lvl-100").addEventListener("click", () => applyLevelAll(100));
  $("btn-arena-lvl-cap").addEventListener("click", () => applyLevelAll(state.locke.tracker.levelCap || 50));
  $("btn-arena-ivs-31").addEventListener("click", () => {
    state.locke.team.forEach((m) => {
      m.ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    });
    persistAndRefreshMeta();
    renderArenaTeambuilder();
    $("arena-tb-status").textContent = "✅ IVs fijados a 31 en todo el equipo.";
  });
  $("btn-pstb-toggle-io")?.addEventListener("click", () => {
    $("pstb-io-box")?.classList.toggle("hidden");
  });
  $("btn-arena-clear-team").addEventListener("click", async () => {
    if (state.locke.team.length === 0) return;
    const ok = await openUiConfirm({
      title: "Vaciar Equipo Activo",
      message: "¿Vaciar los 6 huecos del Equipo Activo?",
      confirmText: "Vaciar equipo",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!ok) return;
    state.locke.team = [];
    state.arenaTbTab = "overview";
    persistAndRefreshMeta();
    renderArenaTeambuilder();
    renderTeamTab();
    showUiToast("Equipo Activo vaciado.", "info");
  });

  // Overview grid card interactions
  const atbGrid = $("arena-tb-team-grid");
  atbGrid.addEventListener("change", (e) => {
    const inp = e.target.closest("[data-atb-lvl]");
    if (!inp) return;
    const mon = state.locke.team.find((m) => m.uid === inp.dataset.atbLvl);
    if (!mon) return;
    mon.level = Math.max(1, Math.min(100, Number(inp.value) || 50));
    inp.value = String(mon.level);
    persistAndRefreshMeta();
  });
  atbGrid.addEventListener("click", (e) => {
    if (e.target.closest("[data-atb-lvl]")) return;
    const editBtn = e.target.closest("[data-atb-edit]");
    if (editBtn) {
      openMonEditModal("team", editBtn.dataset.atbEdit);
      return;
    }
    const delBtn = e.target.closest("[data-atb-del]");
    if (delBtn) {
      state.locke.team = state.locke.team.filter((m) => m.uid !== delBtn.dataset.atbDel);
      persistAndRefreshMeta();
      renderArenaTeambuilder();
      return;
    }
    const openTarget = e.target.closest("[data-atb-open]");
    if (openTarget) {
      const val = openTarget.dataset.atbOpen;
      state.arenaTbFilter = "";
      if (val === "new") {
        state.arenaTbTab = "new";
        state.arenaTbPane = "species";
      } else {
        state.arenaTbTab = Number(val);
        state.arenaTbPane = "item";
      }
      renderArenaTeambuilder();
      if (val === "new") setTimeout(() => $("pstb-species")?.focus(), 0);
    }
  });

  // Single-Pokémon Showdown Editor Toolbar
  $("btn-pstb-copy")?.addEventListener("click", () => {
    const mon = getActiveTbMon();
    if (!mon) return;
    const txt = exportTeamToShowdownText([mon], getSaveParserContext());
    navigator.clipboard?.writeText(txt).catch(() => {});
    const stEl = $("pstb-editor-status");
    if (stEl) stEl.textContent = "✅ Set copiado al portapapeles.";
  });
  $("btn-pstb-import-export")?.addEventListener("click", () => {
    state.arenaTbPane = state.arenaTbPane === "io" ? "item" : "io";
    renderPstbUpperCard(getActiveTbMon());
    renderPstbLowerPane(getActiveTbMon());
  });
  $("btn-pstb-move-pos")?.addEventListener("click", () => {
    if (typeof state.arenaTbTab !== "number" || state.arenaTbTab <= 0) return;
    const idx = state.arenaTbTab;
    const [picked] = state.locke.team.splice(idx, 1);
    if (picked) {
      state.locke.team.unshift(picked);
      state.arenaTbTab = 0;
      persistAndRefreshMeta();
      renderArenaTeambuilder();
      const stEl = $("pstb-editor-status");
      if (stEl) stEl.textContent = "✅ Movido al hueco 1 (Lead).";
    }
  });
  $("btn-pstb-delete-mon")?.addEventListener("click", () => {
    if (typeof state.arenaTbTab !== "number") return;
    state.locke.team.splice(state.arenaTbTab, 1);
    state.arenaTbTab = state.locke.team.length > 0 ? Math.min(state.arenaTbTab, state.locke.team.length - 1) : "overview";
    persistAndRefreshMeta();
    renderArenaTeambuilder();
    if (state.activeTab === "team") renderTeamTab();
  });

  // Upper Showdown Set Card field bindings
  $("pstb-nick")?.addEventListener("input", (e) => {
    const mon = getActiveTbMon();
    if (!mon) return;
    mon.nickname = e.target.value;
    persistAndRefreshMeta();
    renderPstbTabs();
  });

  $("pstb-sprite-wrap")?.addEventListener("click", () => {
    state.arenaTbPane = "species";
    state.arenaTbFilter = "";
    renderPstbUpperCard(getActiveTbMon());
    renderPstbLowerPane(getActiveTbMon());
  });

  $("pstb-species")?.addEventListener("focus", (e) => {
    state.arenaTbPane = "species";
    const mon = getActiveTbMon();
    const curSp = mon ? state.byId.get(mon.speciesId)?.name || "" : "";
    state.arenaTbFilter = e.target.value === curSp ? "" : e.target.value;
    renderPstbUpperCard(mon);
    renderPstbLowerPane(mon);
  });
  $("pstb-species")?.addEventListener("input", (e) => {
    state.arenaTbPane = "species";
    state.arenaTbFilter = e.target.value;
    renderPstbLowerPane(getActiveTbMon());
  });

  $("pstb-level")?.addEventListener("input", (e) => {
    const mon = getActiveTbMon();
    if (!mon) return;
    mon.level = Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 1));
    persistAndRefreshMeta();
    renderPstbStatsPreview(mon);
    if (state.arenaTbPane === "stats") {
      const sp = state.byId.get(mon.speciesId);
      if (sp) renderPstbStatsLowerEditor($("pstb-lower-pane"), mon, sp, false);
    }
  });
  $("pstb-gender")?.addEventListener("change", (e) => {
    const mon = getActiveTbMon();
    if (!mon) return;
    mon.gender = e.target.value;
    persistAndRefreshMeta();
  });
  $("pstb-shiny")?.addEventListener("change", (e) => {
    const mon = getActiveTbMon();
    if (!mon) return;
    mon.isShiny = e.target.value === "yes";
    persistAndRefreshMeta();
    renderPstbUpperCard(mon);
  });
  $("pstb-tera")?.addEventListener("change", (e) => {
    const mon = getActiveTbMon();
    if (!mon) return;
    mon.teraType = e.target.value;
    persistAndRefreshMeta();
    renderPstbUpperCard(mon);
  });

  $("pstb-item")?.addEventListener("focus", (e) => {
    state.arenaTbPane = "item";
    state.arenaTbFilter = "";
    renderPstbUpperCard(getActiveTbMon());
    renderPstbLowerPane(getActiveTbMon());
    e.target.select();
  });
  $("pstb-item")?.addEventListener("input", (e) => {
    state.arenaTbPane = "item";
    state.arenaTbFilter = e.target.value;
    if (!e.target.value.trim()) {
      const mon = getActiveTbMon();
      if (mon) {
        mon.item = "none";
        updatePstbItemIcon("none");
        persistAndRefreshMeta();
      }
    } else {
      const resolved = resolveItemTextToId(e.target.value);
      const mon = getActiveTbMon();
      if (resolved && resolved !== "none" && mon && mon.item !== resolved) {
        mon.item = resolved;
        updatePstbItemIcon(resolved);
        persistAndRefreshMeta();
      }
    }
    renderPstbLowerPane(getActiveTbMon());
  });
  $("pstb-item")?.addEventListener("blur", (e) => {
    const mon = getActiveTbMon();
    if (!mon) return;
    const raw = e.target.value.trim();
    if (!raw) {
      mon.item = "none";
      updatePstbItemIcon("none");
      persistAndRefreshMeta();
      return;
    }
    const resolved = resolveItemTextToId(raw);
    if (resolved && resolved !== "none") {
      mon.item = resolved;
      e.target.value = getItemDisplayLabel(resolved);
      updatePstbItemIcon(resolved);
      persistAndRefreshMeta();
    } else {
      e.target.value = getItemDisplayLabel(mon.item);
    }
  });

  $("pstb-ability")?.addEventListener("focus", (e) => {
    state.arenaTbPane = "ability";
    state.arenaTbFilter = "";
    renderPstbUpperCard(getActiveTbMon());
    renderPstbLowerPane(getActiveTbMon());
    e.target.select();
  });
  $("pstb-ability")?.addEventListener("input", (e) => {
    state.arenaTbPane = "ability";
    state.arenaTbFilter = e.target.value;
    renderPstbLowerPane(getActiveTbMon());
  });

  $("pstb-moves-stack")?.addEventListener("focusin", (e) => {
    const inp = e.target.closest("[data-pstb-move]");
    if (!inp) return;
    state.arenaTbPane = "move";
    state.arenaTbMoveSlot = Number(inp.dataset.pstbMove);
    state.arenaTbFilter = "";
    renderPstbUpperCard(getActiveTbMon());
    renderPstbLowerPane(getActiveTbMon());
    inp.select();
  });
  $("pstb-moves-stack")?.addEventListener("input", (e) => {
    const inp = e.target.closest("[data-pstb-move]");
    if (!inp) return;
    state.arenaTbPane = "move";
    state.arenaTbMoveSlot = Number(inp.dataset.pstbMove);
    state.arenaTbFilter = e.target.value;
    renderPstbLowerPane(getActiveTbMon());
  });

  $("pstb-stats-preview")?.addEventListener("click", () => {
    const mon = getActiveTbMon();
    if (!mon) return;
    state.arenaTbPane = "stats";
    state.arenaTbFilter = "";
    renderPstbUpperCard(mon);
    renderPstbLowerPane(mon);
  });

  // Lower Context-Sensitive Workspace interactions
  const lowerPane = $("pstb-lower-pane");
  lowerPane?.addEventListener("click", (e) => {
    const scaleBtn = e.target.closest("[data-pstb-scale]");
    if (scaleBtn) {
      state.tbStatScale = scaleBtn.dataset.pstbScale;
      const mon = getActiveTbMon();
      if (mon) {
        renderPstbStatsPreview(mon);
        const sp = state.byId.get(mon.speciesId);
        if (sp) renderPstbStatsLowerEditor(lowerPane, mon, sp, true);
      }
      return;
    }

    const presetBtn = e.target.closest("[data-pstb-preset]");
    if (presetBtn) {
      const mon = getActiveTbMon();
      const sp = mon ? state.byId.get(mon.speciesId) : null;
      if (!mon || !sp) return;
      mon.evs ||= { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      mon.ivs ||= { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      const isSp = state.tbStatScale === "sp32";
      const maxVal = isSp ? spToEv(32) : 252;
      const remVal = isSp ? spToEv(2) : 4;
      const kind = presetBtn.dataset.pstbPreset;
      if (kind === "zero") mon.evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      else if (kind === "ivs31") mon.ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      else if (kind === "0atk") mon.ivs.atk = 0;
      else if (kind === "0spe") mon.ivs.spe = 0;
      else if (kind === "atk_spe") mon.evs = { hp: remVal, atk: maxVal, def: 0, spa: 0, spd: 0, spe: maxVal };
      else if (kind === "spa_spe") mon.evs = { hp: remVal, atk: 0, def: 0, spa: maxVal, spd: 0, spe: maxVal };
      else if (kind === "hp_def") mon.evs = { hp: maxVal, atk: 0, def: maxVal, spa: 0, spd: remVal, spe: 0 };
      persistAndRefreshMeta();
      renderPstbStatsPreview(mon);
      renderPstbStatsLowerEditor(lowerPane, mon, sp, false);
      return;
    }

    const spBtn = e.target.closest("[data-pstb-pick-sp]");
    if (spBtn) {
      const sp = state.byId.get(spBtn.dataset.pstbPickSp);
      if (!sp) return;
      const defLvl = Math.max(1, Math.min(100, Number($("arena-tb-bulk-level")?.value) || 50));
      if (state.arenaTbTab === "new") {
        if (state.locke.team.length >= 6) return;
        const newMon = applySavedRandomizerOverride(
          createEmptyMon(sp, defLvl),
          state.locke.randomizerOverrides
        );
        state.locke.team.push(newMon);
        state.arenaTbTab = state.locke.team.length - 1;
        state.arenaTbPane = "item";
      } else {
        const mon = getActiveTbMon();
        if (!mon) return;
        mon.speciesId = sp.id;
        mon.ability = sp.abilities[0]?.name || "";
        mon.customAbility = "";
        state.arenaTbPane = "item";
      }
      state.arenaTbFilter = "";
      persistAndRefreshMeta();
      renderArenaTeambuilder();
      if (state.activeTab === "team") renderTeamTab();
      return;
    }

    const itBtn = e.target.closest("[data-pstb-pick-item]");
    if (itBtn) {
      const mon = getActiveTbMon();
      if (!mon) return;
      mon.item = itBtn.dataset.pstbPickItem;
      state.arenaTbFilter = "";
      persistAndRefreshMeta();
      renderPstbUpperCard(mon);
      renderPstbLowerPane(mon);
      return;
    }

    const abBtn = e.target.closest("[data-pstb-pick-ab]");
    if (abBtn) {
      const mon = getActiveTbMon();
      if (!mon) return;
      mon.ability = abBtn.dataset.pstbPickAb;
      mon.customAbility = "";
      state.arenaTbFilter = "";
      persistAndRefreshMeta();
      renderPstbUpperCard(mon);
      renderPstbLowerPane(mon);
      return;
    }

    const mvBtn = e.target.closest("[data-pstb-pick-move]");
    if (mvBtn) {
      const mon = getActiveTbMon();
      if (!mon) return;
      mon.moves = Array.isArray(mon.moves) ? [...mon.moves] : [];
      while (mon.moves.length < 4) mon.moves.push("");
      mon.moves[state.arenaTbMoveSlot] = mvBtn.dataset.pstbPickMove;
      mon.moves = mon.moves.filter(Boolean).slice(0, 4);
      state.arenaTbFilter = "";
      if (mon.moves.length < 4) {
        state.arenaTbMoveSlot = mon.moves.length;
      } else {
        state.arenaTbMoveSlot = (state.arenaTbMoveSlot + 1) % 4;
      }
      persistAndRefreshMeta();
      renderPstbUpperCard(mon);
      renderPstbLowerPane(mon);
      return;
    }

    if (e.target.id === "btn-pstb-clear-move") {
      const mon = getActiveTbMon();
      if (!mon) return;
      mon.moves = (mon.moves || []).filter((_, i) => i !== state.arenaTbMoveSlot);
      state.arenaTbFilter = "";
      persistAndRefreshMeta();
      renderPstbUpperCard(mon);
      renderPstbLowerPane(mon);
      return;
    }

    if (e.target.id === "btn-pstb-io-apply-mon") {
      const txt = $("pstb-io-textarea")?.value || "";
      const parsed = parseShowdownText(txt, getSaveParserContext()).map((m) =>
        applySavedRandomizerOverride(m, state.locke.randomizerOverrides)
      );
      if (parsed.length > 0 && typeof state.arenaTbTab === "number") {
        state.locke.team[state.arenaTbTab] = parsed[0];
        state.arenaTbPane = "stats";
        persistAndRefreshMeta();
        renderArenaTeambuilder();
        if (state.activeTab === "team") renderTeamTab();
        const stEl = $("pstb-editor-status");
        if (stEl) stEl.textContent = "✅ Set importado correctamente.";
      }
      return;
    }

    if (e.target.id === "btn-pstb-io-apply-team") {
      const txt = $("pstb-io-textarea")?.value || "";
      importArenaTxt(txt);
      state.arenaTbTab = state.locke.team.length > 0 ? 0 : "overview";
      state.arenaTbPane = "stats";
      renderArenaTeambuilder();
    }
  });

  // Stats slider / SP / EV / IV / Nature live input inside lower pane
  lowerPane?.addEventListener("input", (e) => {
    const mon = getActiveTbMon();
    const sp = mon ? state.byId.get(mon.speciesId) : null;
    if (!mon || !sp) return;
    mon.evs ||= { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    mon.ivs ||= { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

    const rangeKey = e.target.dataset.pstbRange;
    const numKey = e.target.dataset.pstbNum;
    const ivKey = e.target.dataset.pstbIv;
    const isSp = state.tbStatScale === "sp32";

    if (rangeKey || numKey) {
      const k = rangeKey || numKey;
      const maxPer = isSp ? 32 : 252;
      const maxTot = isSp ? 66 : 510;
      let val = Math.max(0, Math.min(maxPer, parseInt(e.target.value, 10) || 0));
      const others = TB_STAT_ROWS.filter((r) => r.key !== k).reduce(
        (acc, r) => acc + (isSp ? evToSp(mon.evs[r.key] || 0) : Number(mon.evs[r.key]) || 0),
        0
      );
      if (others + val > maxTot) {
        val = Math.max(0, maxTot - others);
      }
      mon.evs[k] = isSp ? spToEv(val) : val;
      persistAndRefreshMeta();
      renderPstbStatsPreview(mon);
      renderPstbStatsLowerEditor(lowerPane, mon, sp, false);
    } else if (ivKey) {
      mon.ivs[ivKey] = Math.max(0, Math.min(31, parseInt(e.target.value, 10) || 0));
      persistAndRefreshMeta();
      renderPstbStatsPreview(mon);
      renderPstbStatsLowerEditor(lowerPane, mon, sp, false);
    }
  });

  lowerPane?.addEventListener("change", (e) => {
    if (e.target.id !== "pstb-nature-select") return;
    const mon = getActiveTbMon();
    const sp = mon ? state.byId.get(mon.speciesId) : null;
    if (!mon || !sp) return;
    mon.nature = Number(e.target.value) || 0;
    persistAndRefreshMeta();
    renderPstbStatsPreview(mon);
    renderPstbStatsLowerEditor(lowerPane, mon, sp, false);
  });

  // Import / Export .txt inside < Equipo Overview
  const importArenaTxt = (rawTxt) => {
    const imported = parseShowdownText(rawTxt, getSaveParserContext()).map((m) =>
      applySavedRandomizerOverride(m, state.locke.randomizerOverrides)
    );
    if (imported.length === 0) {
      $("arena-tb-status").textContent = "⚠️ No se reconocieron Pokémon en ese texto/.txt.";
      return;
    }
    state.locke.team = imported.slice(0, 6);
    if (imported.length > 6) state.locke.pc.push(...imported.slice(6));
    persistAndRefreshMeta();
    renderArenaTeambuilder();
    if (state.activeTab === "team") renderTeamTab();
    $("arena-tb-status").textContent = `✅ Equipo cargado: ${state.locke.team.length} Pokémon (objetos, SP/EVs, IVs, naturaleza y nivel importados).`;
  };

  $("arena-tb-file-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const txt = await file.text();
    $("arena-tb-text").value = txt;
    e.target.value = "";
    importArenaTxt(txt);
  });

  $("btn-arena-tb-import").addEventListener("click", () => {
    importArenaTxt($("arena-tb-text").value);
  });

  $("btn-arena-tb-export").addEventListener("click", () => {
    exportTeamTxtAction({
      teamList: state.locke.team,
      filename: "equipo-locke-showdown.txt",
      download: true,
      copy: true,
      textareaEl: $("arena-tb-text"),
      statusEl: $("arena-tb-status"),
    });
  });

  $("btn-arena-vs-ai").addEventListener("click", async () => {
    const fmt = SHOWDOWN_FORMATS.find((f) => f.id === fmtSel.value) || SHOWDOWN_FORMATS[0];
    if (fmt.id === "gen9customgame" && state.locke.team.length === 0) {
      tbPanel.classList.remove("hidden");
      showUiToast("Tu Equipo del Locke está vacío. Importa un .txt o añade Pokémon en el Teambuilder justo abajo.", "warn", 3800);
      return;
    }
    if (fmt.id === "gen9customgame") {
      tbPanel.classList.add("hidden");
    }

    const bestOf = Number($("arena-series-mode")?.value) === 3 ? 3 : 1;
    const myName = $("fb-player-name")?.value.trim() || "Tú";
    const series =
      bestOf === 3
        ? createArenaSeries({ bestOf: 3, p1Name: myName, p2Name: "IA Showdown" })
        : null;
    await launchLocalArenaGame(fmt, series);
  });

  $("btn-arena-host").addEventListener("click", async () => {
    if (!state.fbClient) {
      const b = $("arena-invite-banner");
      b.classList.remove("hidden");
      b.innerHTML = `<span>⚠️ Para retar 1v1 Online, conéctate primero con tu compañero en la pestaña <strong>🎲 Colegas</strong>.</span><button type="button" class="btn btn-primary btn-sm" id="btn-go-colegas">Ir a Colegas</button>`;
      $("btn-go-colegas").addEventListener("click", () => switchTab("social"));
      return;
    }

    const fmt = SHOWDOWN_FORMATS.find((f) => f.id === fmtSel.value) || SHOWDOWN_FORMATS[0];
    if (fmt.id === "gen9customgame" && state.locke.team.length === 0) {
      tbPanel.classList.remove("hidden");
      showUiToast("Tu Equipo Activo está vacío. Importa un .txt o añade Pokémon en el Teambuilder de abajo.", "warn", 3800);
      return;
    }
    if (fmt.id === "gen9customgame") {
      tbPanel.classList.add("hidden");
    }

    resetArenaSession(false);
    const chosenBgId = rollOrApplyArenaBackground(null);
    const battleId = makeLockeUid("bat");
    const bestOf = Number($("arena-series-mode")?.value) === 3 ? 3 : 1;
    const series =
      bestOf === 3
        ? createArenaSeries({ bestOf: 3, p1Name: state.fbClient.playerName, p2Name: "Rival" })
        : null;
    state.arena.role = "host";
    state.arena.battleId = battleId;
    state.arena.series = series;
    $("arena-engine-status").textContent = "⏳ Esperando al rival…";

    try {
      await state.fbClient.putBattleSubnode("", {
        meta: sanitizeForFirebase({
          battleId,
          bgId: chosenBgId,
          formatId: fmt.id,
          formatLabel: fmt.label,
          bestOf,
          series,
          hostSlug: state.fbClient.playerSlug,
          hostClientId: getMyClientId(),
          hostName: state.fbClient.playerName,
          teamPreview: Boolean($("arena-team-preview")?.checked),
          status: "waiting",
          createdAt: Date.now(),
        }),
      });
      const b = $("arena-invite-banner");
      b.classList.remove("hidden");
      b.innerHTML = `<span>📡 Reto creado en la sala <strong>${escapeHtml(state.fbClient.roomCode)}</strong> (${escapeHtml(fmt.label)} · ${bestOf === 3 ? "🏆 Mejor de 3" : "1 Combate"}). Esperando a que tu compañero pulse <strong>Aceptar Combate</strong> en su pestaña Arena…</span>`;
    } catch (err) {
      $("arena-engine-status").textContent = `🔴 Error: ${err.message}`;
    }
  });

  $("btn-arena-forfeit").addEventListener("click", () => {
    const clearRemote = state.arena.role === "host" || state.arena.role === "guest";
    resetArenaSession(clearRemote);
    $("arena-engine-status").textContent = "Listo";
  });

  $("btn-arena-skip-anim").addEventListener("click", skipArenaPlayback);

  $("arena-gimmicks").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-arena-gimmick]");
    if (!btn) return;
    const g = btn.dataset.arenaGimmick;
    state.arena.gimmick = state.arena.gimmick === g ? "" : g;
    renderArenaControls();
  });

  const selectTeamPreviewLead = (leadSlot) => {
    if (!leadSlot || state.arena.isPlaying || state.arena.waitingChoice) return;
    if (!state.arena.myRequest?.teamPreview) return;
    const total = state.arena.myRequest?.side?.pokemon?.length || 6;
    const order = [leadSlot];
    for (let i = 1; i <= total; i++) {
      if (i !== leadSlot) order.push(i);
    }
    hidePsTooltip();
    sendMyArenaChoice(`team ${order.join("")}`);
  };

  $("arena-preview-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preview-slot]");
    if (!btn || btn.disabled) return;
    selectTeamPreviewLead(Number(btn.dataset.previewSlot));
  });

  $("ps-preview-stage")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-preview-slot]");
    if (!card) return;
    selectTeamPreviewLead(Number(card.dataset.previewSlot));
  });

  $("arena-preview-grid").addEventListener("mouseover", (e) => {
    const btn = e.target.closest("[data-mon-idx]");
    if (!btn) return;
    const idx = Number(btn.dataset.monIdx);
    const pk = state.arena.myRequest?.side?.pokemon?.[idx];
    if (pk) showPsTooltip(buildMyMonTooltipHtml(pk), false);
  });
  $("arena-preview-grid").addEventListener("mouseleave", hidePsTooltip);

  $("arena-moves-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-arena-move]");
    if (!btn || btn.disabled) return;
    hidePsTooltip();
    sendMyArenaChoice(`move ${btn.dataset.arenaMove}`);
  });

  $("arena-switch-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-arena-switch]");
    if (!btn || btn.disabled) return;
    hidePsTooltip();
    sendMyArenaChoice(`switch ${btn.dataset.arenaSwitch}`);
  });

  // Classic Showdown Hover Tooltips (Stage, Sidebars, Moves, Switch Bench)
  const stageEl = $("ps-battle-stage");
  stageEl.addEventListener("mouseover", (e) => {
    const tipEl = e.target.closest("[data-ps-tip]");
    const curView = state.arena.displayView || state.arena.view;
    if (!tipEl || !curView) {
      hidePsTooltip();
      return;
    }
    const kind = tipEl.dataset.psTip;
    const amGuest = state.arena.role === "guest";
    const oppSide = amGuest ? curView.p1 : curView.p2;

    if (kind === "active-me") {
      const pk = state.arena.myRequest?.side?.pokemon?.find((p) => p.active);
      if (pk) showPsTooltip(buildMyMonTooltipHtml(pk), true);
    } else if (kind === "active-opp") {
      const act = oppSide?.active;
      if (act) {
        const rosterEntry = oppSide?.roster?.[act.species];
        showPsTooltip(buildOppMonTooltipHtml(act.species, act, rosterEntry), false);
      }
    } else if (kind === "my-mon") {
      const idx = Number(tipEl.dataset.monIdx);
      const pk = state.arena.myRequest?.side?.pokemon?.[idx];
      if (pk) {
        showPsTooltip(buildMyMonTooltipHtml(pk), true);
      } else {
        const mySide = amGuest ? curView.p2 : curView.p1;
        const pt = mySide?.previewTeam?.[idx];
        if (pt?.species) showPsTooltip(buildOppMonTooltipHtml(pt.species, null, mySide?.roster?.[pt.species]), true);
      }
    } else if (kind === "opp-mon") {
      const sp = tipEl.dataset.oppSpecies;
      const rosterEntry = oppSide?.roster?.[sp];
      const act = oppSide?.active?.species === sp ? oppSide.active : null;
      if (sp) showPsTooltip(buildOppMonTooltipHtml(sp, act, rosterEntry), false);
    }
  });
  stageEl.addEventListener("mouseleave", hidePsTooltip);

  $("arena-moves-grid").addEventListener("mouseover", (e) => {
    const btn = e.target.closest("[data-move-idx]");
    if (!btn) return;
    const idx = Number(btn.dataset.moveIdx);
    const mv = state.arena.myRequest?.active?.[0]?.moves?.[idx];
    if (mv) showPsTooltip(buildMoveTooltipHtml(mv), false);
  });
  $("arena-moves-grid").addEventListener("mouseleave", hidePsTooltip);

  $("arena-switch-grid").addEventListener("mouseover", (e) => {
    const btn = e.target.closest("[data-mon-idx]");
    if (!btn) return;
    const idx = Number(btn.dataset.monIdx);
    const pk = state.arena.myRequest?.side?.pokemon?.[idx];
    if (pk) showPsTooltip(buildMyMonTooltipHtml(pk), false);
  });
  $("arena-switch-grid").addEventListener("mouseleave", hidePsTooltip);
}

/* =========================================================
 * TAB 8: CARTAS DE CASTIGO Y BENEFICIO
 * ========================================================= */

function ensureCardsState() {
  if (!state.locke.cards || typeof state.locke.cards !== "object") {
    state.locke.cards = { history: [], disabledIds: [] };
  }
  if (!Array.isArray(state.locke.cards.history)) state.locke.cards.history = [];
  if (!Array.isArray(state.locke.cards.disabledIds)) state.locke.cards.disabledIds = [];
  return state.locke.cards;
}

function getActiveCardsPool(poolKind = state.cardsPool) {
  const disabledSet = new Set(ensureCardsState().disabledIds);
  return LOCKE_CARDS.filter((c) => {
    if (disabledSet.has(c.id)) return false;
    if (poolKind === "benefit") return c.kind === "benefit";
    if (poolKind === "punishment") return c.kind === "punishment";
    return true;
  });
}

function pickRandomCard(pool, weighted = true) {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  if (!weighted) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const buckets = [];
  for (const rarityKey of ["common", "rare", "legendary"]) {
    const matching = pool.filter((c) => c.rarity === rarityKey);
    if (matching.length > 0) {
      buckets.push({
        weight: CARD_RARITY_META[rarityKey]?.weight || 1,
        cards: matching,
      });
    }
  }
  const totalWeight = buckets.reduce((sum, b) => sum + b.weight, 0);
  if (totalWeight <= 0) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  let roll = Math.random() * totalWeight;
  for (const b of buckets) {
    roll -= b.weight;
    if (roll <= 0) {
      return b.cards[Math.floor(Math.random() * b.cards.length)];
    }
  }
  const last = buckets[buckets.length - 1].cards;
  return last[Math.floor(Math.random() * last.length)];
}

function buildLockeCardHtml(card, { featured = false, revealing = false, disabled = false, showToggle = false } = {}) {
  const rar = CARD_RARITY_META[card.rarity] || CARD_RARITY_META.common;
  const cls = [
    "lcard",
    card.kind === "benefit" ? "is-benefit" : "is-punishment",
    `is-${card.rarity}`,
    featured ? "is-featured" : "",
    revealing ? "is-revealing" : "",
    disabled ? "is-disabled" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const toggleBtn = showToggle
    ? `<button type="button" class="lcard-toggle" data-card-toggle="${escapeHtml(card.id)}" title="${
        disabled ? "Reactivar carta en el sorteo" : "Excluir carta del sorteo"
      }">${disabled ? "+" : "✕"}</button>`
    : "";

  return `
    <article class="${cls}" data-card-id="${escapeHtml(card.id)}">
      <div class="lcard-head">
        ${toggleBtn}
        <h3 class="lcard-title">${escapeHtml(card.title)}</h3>
        <span class="lcard-diamond" style="color:${rar.diamondColor}" title="Rareza: ${escapeHtml(rar.label)}">✦</span>
      </div>
      <div class="lcard-art-wrap">
        <img class="lcard-art" data-card-sp="${escapeHtml(card.speciesId)}" alt="${escapeHtml(card.title)}" />
      </div>
      <p class="lcard-desc">${escapeHtml(card.desc)}</p>
    </article>
  `;
}

function attachCardArtworks(container) {
  if (!container) return;
  container.querySelectorAll("img[data-card-sp]").forEach((img) => {
    const sp = state.byId.get(img.dataset.cardSp);
    if (sp) attachSpriteWithFallback(img, sp, false, false);
  });
}

function renderCardsRoomBanner() {
  const banner = $("cards-room-banner");
  if (!banner) return;
  const lc = state.fbRoomData?.lastCard;
  if (!state.fbClient || !lc || !lc.cardId) {
    banner.classList.add("hidden");
    return;
  }
  const card = LOCKE_CARDS.find((c) => c.id === lc.cardId);
  const rar = CARD_RARITY_META[card?.rarity || lc.rarity] || CARD_RARITY_META.common;
  const kindEmoji = (card?.kind || lc.kind) === "benefit" ? "✨ Beneficio" : "💀 Castigo";
  const timeStr = lc.at ? new Date(lc.at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : "";
  banner.classList.remove("hidden");
  banner.innerHTML = `
    <div>
      <strong>🃏 Última carta en la sala:</strong>
      <span>${escapeHtml(lc.by || "Jugador")} sacó <strong>${escapeHtml(card?.title || lc.title)}</strong> (${kindEmoji} · ${escapeHtml(rar.label)})</span>
      ${timeStr ? `<span class="dd-sub">· ${escapeHtml(timeStr)}</span>` : ""}
    </div>
  `;
}

function renderCardsDrawStage(animateReveal = false) {
  const stage = $("cards-draw-stage");
  if (!stage) return;

  const card = state.cardsLastDrawn;
  if (!card) {
    stage.innerHTML = `
      <div class="cards-placeholder">
        <span class="cards-placeholder-mark">✦</span>
        <strong>Sin carta revelada todavía</strong>
        <span class="dd-sub">Pulsa el botón superior para generar una carta aleatoria</span>
      </div>
    `;
    return;
  }

  const rar = CARD_RARITY_META[card.rarity] || CARD_RARITY_META.common;
  const kindCls = card.kind === "benefit" ? "is-benefit" : "is-punishment";
  const kindLabel = card.kind === "benefit" ? "✨ Beneficio" : "💀 Castigo";

  stage.innerHTML = `
    <div class="cards-drawn-meta">
      <span class="cards-kind-pill ${kindCls}">${kindLabel}</span>
      <span class="meta-pill">★ ${escapeHtml(rar.label)}</span>
    </div>
    ${buildLockeCardHtml(card, { featured: true, revealing: animateReveal, showToggle: false })}
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center">
      <button type="button" class="btn btn-ghost btn-sm" id="btn-copy-drawn-card">📋 Copiar carta</button>
      <span class="card-desc" id="cards-copy-status"></span>
    </div>
  `;
  attachCardArtworks(stage);
}

function renderCardsHistory() {
  const wrap = $("cards-history-wrap");
  const listEl = $("cards-history-list");
  if (!wrap || !listEl) return;

  const hist = ensureCardsState().history;
  if (hist.length === 0) {
    wrap.classList.add("hidden");
    listEl.innerHTML = "";
    return;
  }

  wrap.classList.remove("hidden");
  listEl.innerHTML = hist
    .slice(0, 12)
    .map((h) => {
      const card = LOCKE_CARDS.find((c) => c.id === h.cardId);
      const spName = card ? state.byId.get(card.speciesId)?.name || "" : "";
      const emoji = h.kind === "benefit" ? "✨" : "💀";
      const cls = h.kind === "benefit" ? "is-benefit" : "is-punishment";
      return `<span class="cards-hist-chip ${cls}" title="${escapeHtml(card?.desc || "")}">${emoji} ${escapeHtml(h.title)}${spName ? ` · ${escapeHtml(spName)}` : ""}</span>`;
    })
    .join("");
}

function renderCardsCatalog() {
  const body = $("cards-catalog-body");
  if (!body) return;

  const disabledSet = new Set(ensureCardsState().disabledIds);
  const restoreBtn = $("btn-cards-restore-all");
  if (restoreBtn) {
    restoreBtn.classList.toggle("hidden", disabledSet.size === 0);
  }

  const groups = [
    { kind: "benefit", heading: "✨ Beneficios" },
    { kind: "punishment", heading: "💀 Castigos" },
  ].filter((g) => state.cardsFilter === "all" || state.cardsFilter === g.kind);

  const html = groups
    .map((g) => {
      const rarBlocks = ["common", "rare", "legendary"]
        .map((rk) => {
          const items = LOCKE_CARDS.filter((c) => c.kind === g.kind && c.rarity === rk);
          if (items.length === 0) return "";
          const rarLabel = CARD_RARITY_META[rk]?.label || rk;
          const cardsHtml = items
            .map((c) =>
              buildLockeCardHtml(c, {
                disabled: disabledSet.has(c.id),
                showToggle: true,
              })
            )
            .join("");
          return `
            <h4 class="cards-rarity-heading is-${rk}">★ ${escapeHtml(rarLabel)} <span style="opacity:0.65">${items.length}</span></h4>
            <div class="cards-grid">${cardsHtml}</div>
          `;
        })
        .join("");

      return `
        <div class="cards-group-block">
          <div class="cards-group-title">${g.heading}</div>
          ${rarBlocks}
        </div>
      `;
    })
    .join("");

  body.innerHTML = html;
  attachCardArtworks(body);
}

function renderCardsTab(animateReveal = false) {
  const activePool = getActiveCardsPool(state.cardsPool);
  const poolPill = $("cards-pool-pill");
  if (poolPill) {
    poolPill.textContent = `${activePool.length} ${activePool.length === 1 ? "carta activa" : "cartas activas"}`;
  }

  document.querySelectorAll("[data-cards-pool]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cardsPool === state.cardsPool);
  });
  document.querySelectorAll("[data-cards-filter]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cardsFilter === state.cardsFilter);
  });
  const weightedEl = $("cards-weighted");
  if (weightedEl) weightedEl.checked = Boolean(state.cardsWeighted);

  renderCardsRoomBanner();
  renderCardsDrawStage(animateReveal);
  renderCardsHistory();
  renderCardsCatalog();
}

function drawRandomLockeCard() {
  if (state.cardsDrawing) return;
  const pool = getActiveCardsPool(state.cardsPool);
  if (pool.length === 0) {
    showUiToast("No hay cartas activas en el filtro actual. Reactiva alguna carta del mazo abajo.", "warn", 3400);
    return;
  }

  const picked = pickRandomCard(pool, state.cardsWeighted);
  if (!picked) return;

  state.cardsDrawing = true;
  const drawBtn = $("btn-draw-card");
  if (drawBtn) drawBtn.disabled = true;

  setTimeout(() => {
    state.cardsDrawing = false;
    if (drawBtn) drawBtn.disabled = false;
    state.cardsLastDrawn = picked;

    const cs = ensureCardsState();
    const myName = $("fb-player-name")?.value.trim() || state.fbClient?.playerName || "Jugador";
    const entry = {
      cardId: picked.id,
      title: picked.title,
      kind: picked.kind,
      rarity: picked.rarity,
      by: myName,
      at: Date.now(),
    };
    cs.history.unshift(entry);
    if (cs.history.length > 20) cs.history = cs.history.slice(0, 20);

    const cardCoins = Number(state.locke.economy?.config?.coinsPerCard) || 0;
    if (cardCoins > 0) {
      state.locke.economy.coins += cardCoins;
      showUiToast(`+${cardCoins} ₽ por lanzar carta`, "success");
    }

    persistAndRefreshMeta();
    renderCardsTab(true);

    if (state.fbClient?.pushLastCard) {
      state.fbClient.pushLastCard(entry).catch(() => {});
    }
  }, 160);
}

function initCardsTab() {
  document.querySelectorAll("[data-cards-pool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cardsPool = btn.dataset.cardsPool || "all";
      renderCardsTab(false);
    });
  });

  $("cards-weighted")?.addEventListener("change", (e) => {
    state.cardsWeighted = Boolean(e.target.checked);
  });

  $("btn-draw-card")?.addEventListener("click", drawRandomLockeCard);

  $("cards-draw-stage")?.addEventListener("click", (e) => {
    const copyBtn = e.target.closest("#btn-copy-drawn-card");
    if (!copyBtn || !state.cardsLastDrawn) return;
    const c = state.cardsLastDrawn;
    const rar = CARD_RARITY_META[c.rarity]?.label || c.rarity;
    const kindTxt = c.kind === "benefit" ? "Beneficio" : "Castigo";
    const text = `[${kindTxt} · ${rar}] ${c.title}: ${c.desc}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    const st = $("cards-copy-status");
    if (st) st.textContent = "✅ Copiada al portapapeles";
  });

  $("btn-cards-clear-history")?.addEventListener("click", () => {
    ensureCardsState().history = [];
    persistAndRefreshMeta();
    renderCardsHistory();
  });

  document.querySelectorAll("[data-cards-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cardsFilter = btn.dataset.cardsFilter || "all";
      renderCardsTab(false);
    });
  });

  $("btn-cards-restore-all")?.addEventListener("click", () => {
    ensureCardsState().disabledIds = [];
    persistAndRefreshMeta();
    renderCardsTab(false);
  });

  $("cards-catalog-body")?.addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-card-toggle]");
    if (!toggle) return;
    const cid = toggle.dataset.cardToggle;
    const cs = ensureCardsState();
    const idx = cs.disabledIds.indexOf(cid);
    if (idx === -1) cs.disabledIds.push(cid);
    else cs.disabledIds.splice(idx, 1);
    persistAndRefreshMeta();
    renderCardsTab(false);
  });
}

/* =========================================================
 * BOUNDLESS BLACK 2 SAVE EDITOR (#tab-save)
 * ========================================================= */

const BB2_REWARD_PRESETS = {
  rarecandy:   { itemId: 50,  qty: 5,  label: "Caramelo Raro ×5" },
  masterball:  { itemId: 1,   qty: 1,  label: "Master Ball ×1" },
  ultraball:   { itemId: 2,   qty: 10, label: "Ultra Ball ×10" },
  fullrestore: { itemId: 23,  qty: 5,  label: "Restaurar Todo ×5" },
  maxrevive:   { itemId: 29,  qty: 3,  label: "Revivir Máx ×3" },
  leftovers:   { itemId: 234, qty: 1,  label: "Restos ×1" },
  lifeorb:     { itemId: 270, qty: 1,  label: "Vidasfera ×1" },
  choicescarf: { itemId: 287, qty: 1,  label: "Pañuelo Elección ×1" },
  choiceband:  { itemId: 220, qty: 1,  label: "Cinta Elección ×1" },
  choicespecs: { itemId: 297, qty: 1,  label: "Gafas Elección ×1" },
  focussash:   { itemId: 275, qty: 1,  label: "Banda Aguante ×1" },
  eviolite:    { itemId: 538, qty: 1,  label: "Mineral Evol ×1" },
  sitrusberry: { itemId: 158, qty: 5,  label: "Baya Zidra ×5" },
  lumberry:    { itemId: 157, qty: 5,  label: "Baya Ziuela ×5" },
  money50k:    { currency: "money", delta: 50000, label: "+50.000 ₽" },
  bp100:       { currency: "bp",    delta: 100,   label: "+100 PB" },
};

const BB2_PK5_STAT_ROWS = [
  { pkIdx: 0, key: "hp",  label: "PS (HP)" },
  { pkIdx: 1, key: "atk", label: "Ataque (Atk)" },
  { pkIdx: 2, key: "def", label: "Defensa (Def)" },
  { pkIdx: 4, key: "spa", label: "At. Esp. (SpA)" },
  { pkIdx: 5, key: "spd", label: "Def. Esp. (SpD)" },
  { pkIdx: 3, key: "spe", label: "Velocidad (Spe)" },
];

function bb2ShowToast(msg, isError = false) {
  const el = $("bb2-status-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  el.classList.toggle("is-error", Boolean(isError));
}

function bb2PushChange(text) {
  state.bb2.changeCount += 1;
  state.bb2.changelog.unshift({
    time: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    text,
  });
  if (state.bb2.changelog.length > 40) state.bb2.changelog = state.bb2.changelog.slice(0, 40);
  bb2SyncMemoryToLocke();
  bb2ShowToast(`✅ ${text}`);
  renderBb2HeaderBadges();
  renderBb2Changelog();
}

function bb2SyncMemoryToLocke() {
  const save = state.bb2.save;
  if (!save) return;
  try {
    const parsed = parseBoundlessBlack2SaveInstance(save, getSaveParserContext());
    state.lastParsedSave = parsed;
    applyParsedSaveToState(parsed, false);
  } catch (err) {
    console.warn("Error sincronizando cambios BB2 con Equipo/PC:", err);
  }
}

function bb2GetSpeciesCatalog() {
  const out = [];
  for (let nat = 1; nat <= BB2_NATIONAL.length; nat++) {
    const p = state.byNum.get(nat);
    const romId = bb2NatDexToRom(nat);
    const romName = state.bb2.romMeta?.species?.[romId];
    const nameEs = p ? p.nameEs : romName || `Pokémon #${nat}`;
    const nameEn = p ? p.name : romName || `Pokemon #${nat}`;
    out.push({
      natNum: nat,
      romId,
      poke: p || null,
      nameEs,
      nameEn,
      label: `#${String(nat).padStart(4, "0")} ${nameEs}${nameEs !== nameEn ? ` (${nameEn})` : ""}`,
    });
  }
  return out;
}

const BB2_EXTRA_ITEM_ES = {
  abilitycapsule: "Cápsula Habilidad",
  abilitypatch: "Parche Habilidad",
  assaultvest: "Chaleco Asalto",
  heavydutyboots: "Botas Gruesas",
  weaknesspolicy: "Seguro Debilidad",
  safetygoggles: "Gafas Protectoras",
  protectivepads: "Paracontacto",
  terrainextender: "Cubresuelos",
  throatspray: "Spray Bucal",
  blunderpolicy: "Seguro Fallo",
  roomservice: "Servicio Raro",
  ejectpack: "Mochila Escape",
  utilityumbrella: "Parasol Multiuso",
  mirrorherb: "Hierba Copiativa",
  loadeddice: "Dado Trucado",
  covertcloak: "Capa Furtiva",
  clearamulet: "Amuleto Puro",
  punchingglove: "Guante de Boxeo",
  boosterenergy: "Energía Potenciadora",
};

function bb2GetItemsCatalog() {
  const romMeta = state.bb2.romMeta;
  const out = [];
  if (romMeta?.items?.length) {
    for (let id = 1; id < romMeta.items.length; id++) {
      const romName = String(romMeta.items[id] || "").trim();
      if (!romName || romName === "???") continue;
      const cleanRom = cleanLookupKey(romName);
      const local = state.itemsByClean.get(cleanRom);
      const esName = local?.nameEs || BB2_EXTRA_ITEM_ES[cleanRom] || "";
      const label = esName && esName !== romName
        ? `${esName} (${romName})`
        : romName;
      const pocket = id < (romMeta.itemPocket?.length || 0)
        ? romMeta.itemPocket[id]
        : bb2GuessVanillaPocket(id);
      out.push({ id, label, name: romName, pocket });
    }
    return out;
  }

  const seen = new Set();
  for (const it of state.items) {
    const gid = Number(it.g45) || 0;
    if (!gid || gid > 638 || seen.has(gid)) continue;
    seen.add(gid);
    const label = it.nameEs && it.nameEs !== it.name ? `${it.nameEs} (${it.name})` : it.name;
    out.push({ id: gid, label, name: it.name, pocket: bb2GuessVanillaPocket(gid) });
  }
  out.sort((a, b) => a.label.localeCompare(b.label, "es"));
  return out;
}

function bb2GetMovesCatalog() {
  const romMeta = state.bb2.romMeta;
  const out = [];
  if (romMeta?.moves?.length) {
    for (let id = 1; id < romMeta.moves.length; id++) {
      const romName = String(romMeta.moves[id] || "").trim();
      if (!romName || romName.startsWith("---")) continue;
      const local = state.moves.find((m) => cleanLookupKey(m.name) === cleanLookupKey(romName));
      const label = local && local.nameEs && local.nameEs !== local.name
        ? `${local.nameEs} (${romName})`
        : romName;
      out.push({ id, label, name: romName, pp: romMeta.movePP?.[id] || local?.pp || 15 });
    }
    return out;
  }

  for (const m of state.moves) {
    const id = Number(m.num) || 0;
    if (!id || id > 559) continue;
    const label = m.nameEs && m.nameEs !== m.name ? `${m.nameEs} (${m.name})` : m.name;
    out.push({ id, label, name: m.name, pp: m.pp || 15 });
  }
  out.sort((a, b) => a.label.localeCompare(b.label, "es"));
  return out;
}

function bb2GetAbilitiesCatalog() {
  const romMeta = state.bb2.romMeta;
  const out = [];
  if (romMeta?.abilities?.length) {
    for (let id = 1; id < romMeta.abilities.length; id++) {
      const romName = String(romMeta.abilities[id] || "").trim();
      if (!romName || romName === "--") continue;
      const local = state.abilitiesByClean.get(cleanLookupKey(romName));
      const label = local && local.nameEs && local.nameEs !== local.name
        ? `${local.nameEs} (${romName})`
        : romName;
      out.push({ id, label, name: romName });
    }
    return out;
  }

  for (const ab of state.abilities) {
    const id = Number(ab.num) || 0;
    if (!id) continue;
    const label = ab.nameEs && ab.nameEs !== ab.name ? `${ab.nameEs} (${ab.name})` : ab.name;
    out.push({ id, label, name: ab.name });
  }
  out.sort((a, b) => a.label.localeCompare(b.label, "es"));
  return out;
}

function bb2ResolvePokeFromRomId(romSp) {
  const nat = bb2RomToNatDex(romSp);
  return state.byNum.get(nat) || null;
}

function bb2SpeciesDisplayName(romSp, poke) {
  if (poke?.nameEs) return poke.nameEs;
  if (state.bb2.romMeta?.species?.[romSp]) return state.bb2.romMeta.species[romSp];
  return `#${bb2RomToNatDex(romSp)}`;
}

function bb2ItemDisplayName(itemId) {
  if (!itemId) return "Sin objeto";
  const romName = state.bb2.romMeta?.items?.[itemId];
  if (romName) {
    const cleanRom = cleanLookupKey(romName);
    const local = state.itemsByClean.get(cleanRom);
    return local?.nameEs || BB2_EXTRA_ITEM_ES[cleanRom] || romName;
  }
  const it = state.itemsByG45.get(itemId);
  return it ? (it.nameEs || it.name) : `Objeto #${itemId}`;
}

function bb2MoveMaxPP(moveId) {
  if (!moveId) return 0;
  if (state.bb2.romMeta?.movePP?.[moveId]) return state.bb2.romMeta.movePP[moveId];
  return state.movesByNum.get(moveId)?.pp || 15;
}

function bb2GetPersonalInfo(romSp, form = 0, poke = null) {
  const rm = state.bb2.romMeta?.personal;
  if (rm && romSp < rm.length) {
    let p = rm[romSp];
    if (form && p.formIndex && form < p.formCount && p.formIndex + form - 1 < rm.length) {
      p = rm[p.formIndex + form - 1];
    }
    if (p) return { base6: p.base, growth: p.growth, genderRatio: p.gender, abilities: p.abilities || [] };
  }
  const targetPoke = poke || bb2ResolvePokeFromRomId(romSp);
  const abs = (targetPoke?.abilities || []).map((a) => {
    const hit = state.abilitiesByClean.get(cleanLookupKey(a.name));
    return hit ? hit.num : 0;
  }).filter(Boolean);
  return {
    base6: bb2StatsObjToGen5Arr(targetPoke?.stats),
    growth: 0,
    genderRatio: 127,
    abilities: abs,
  };
}

function bb2GetMonLevel(pk) {
  if (!pk || pk.isEmpty) return 1;
  if (pk.party && pk.partyLevel >= 1 && pk.partyLevel <= 100) return pk.partyLevel;
  const info = bb2GetPersonalInfo(pk.species, pk.form);
  return bb2LevelForExp(info.growth, pk.exp);
}

function renderBb2HeaderBadges() {
  const save = state.bb2.save;
  if (!save) return;
  const sealEl = $("bb2-seal-badge");
  if (sealEl) {
    const ok = save.sealOk();
    sealEl.textContent = ok || state.bb2.changeCount > 0
      ? "✅ Sello SHA-256 listo para re-sellar"
      : "⚠️ Sello SHA-256 original inválido";
    sealEl.className = `meta-pill ${ok || state.bb2.changeCount > 0 ? "bb2-pill-ok" : "bb2-pill-warn"}`;
  }
  const dirtyEl = $("bb2-dirty-badge");
  if (dirtyEl) {
    const c = state.bb2.changeCount;
    dirtyEl.textContent = c === 0 ? "Sin cambios pendientes" : `${c} cambio${c === 1 ? "" : "s"} pendiente${c === 1 ? "" : "s"} de descargar`;
    dirtyEl.className = `meta-pill ${c > 0 ? "bb2-pill-warn" : ""}`;
  }
  const romEl = $("bb2-rom-badge");
  const clearBtn = $("bb2-rom-clear");
  if (romEl) {
    if (state.bb2.romMeta) {
      romEl.textContent = `🎮 ROM cargada: ${state.bb2.romMeta.items?.length || 0} ítems · ${state.bb2.romMeta.moves?.length || 0} movs`;
      romEl.className = "meta-pill bb2-pill-ok";
      clearBtn?.classList.remove("hidden");
    } else {
      romEl.textContent = "Modo Base (Gen 1–9 especies + Gen 5 ítems)";
      romEl.className = "meta-pill";
      clearBtn?.classList.add("hidden");
    }
  }
}

function renderBb2Changelog() {
  const list = state.bb2.changelog;
  const countEl = $("bb2-changelog-count");
  if (countEl) countEl.textContent = `${state.bb2.changeCount} cambios`;
  const box = $("bb2-changelog");
  if (!box) return;
  if (!list.length) {
    box.innerHTML = `<span class="card-desc">Todavía no has aplicado cambios al save.</span>`;
    return;
  }
  box.innerHTML = list
    .map(
      (c) => `
      <div class="bb2-changelog-item">
        <span>${escapeHtml(c.text)}</span>
        <span class="card-desc">${escapeHtml(c.time)}</span>
      </div>
    `
    )
    .join("");
}

function renderBb2RewardsPane() {
  const save = state.bb2.save;
  if (!save) return;
  if ($("bb2-money-input")) $("bb2-money-input").value = String(save.money);
  if ($("bb2-bp-input")) $("bb2-bp-input").value = String(save.bp);

  const party = save.getParty();
  const sel = $("bb2-punish-item-select");
  if (sel) {
    const opts = [];
    party.forEach((pk, idx) => {
      if (pk.isEmpty || !pk.heldItem) return;
      const poke = bb2ResolvePokeFromRomId(pk.species);
      const spName = bb2SpeciesDisplayName(pk.species, poke);
      const nick = pk.isNicknamed && pk.nickname ? `${pk.nickname} (${spName})` : spName;
      opts.push(`<option value="${idx}">Slot ${idx + 1}: ${escapeHtml(nick)} @ ${escapeHtml(bb2ItemDisplayName(pk.heldItem))}</option>`);
    });
    sel.innerHTML = opts.length
      ? opts.join("")
      : `<option value="">Ningún Pokémon del equipo lleva objeto</option>`;
  }

  const prevEl = $("bb2-tragedy-preview");
  const confirmBtn = $("btn-bb2-tragedy-confirm");
  const target = state.bb2.pendingTragedyTarget;
  if (prevEl && confirmBtn) {
    if (!target) {
      prevEl.classList.add("hidden");
      prevEl.innerHTML = "";
      confirmBtn.disabled = true;
    } else {
      prevEl.classList.remove("hidden");
      prevEl.innerHTML = `
        ${target.spriteUrl ? `<img src="${escapeHtml(target.spriteUrl)}" alt="" />` : ""}
        <div>
          <strong>Objetivo sorteado: ${escapeHtml(target.speciesName)}</strong> (Nv. ${target.level})<br />
          <span class="card-desc">Ubicación: ${escapeHtml(target.boxLabel)} · Hueco ${target.slot + 1}</span>
        </div>
      `;
      confirmBtn.disabled = false;
    }
  }
  renderBb2Changelog();
}

function renderBb2BagPane() {
  const save = state.bb2.save;
  if (!save) return;

  const tabsEl = $("bb2-pocket-tabs");
  if (tabsEl) {
    tabsEl.innerHTML = BB2_POCKETS.map((p) => {
      const count = save.getPocket(p.id).length;
      const act = state.bb2.activePocket === p.id ? "active" : "";
      return `<button type="button" class="btn btn-ghost btn-sm ${act}" data-bb2-pocket="${p.id}">${escapeHtml(p.nameEs)} (${count})</button>`;
    }).join("");
  }

  const rawSearch = ($("bb2-bag-search")?.value || "").trim();
  const normSearch = rawSearch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const cleanSearch = cleanLookupKey(rawSearch);
  const catalog = bb2GetItemsCatalog().filter((it) => {
    if (!normSearch) return true;
    const normLbl = it.label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return normLbl.includes(normSearch) || cleanLookupKey(it.label).includes(cleanSearch) || String(it.id) === rawSearch.replace(/^#/, "");
  });
  const itemSel = $("bb2-bag-item-select");
  if (itemSel) {
    const prev = itemSel.value;
    let htmlOpts = catalog.slice(0, 300).map(
      (it) => `<option value="${it.id}" data-pocket="${it.pocket}">#${it.id} · ${escapeHtml(it.label)} (${escapeHtml(BB2_POCKETS[it.pocket]?.nameEs || "Objetos")})</option>`
    ).join("");
    const numMatch = rawSearch.match(/^#?(\d+)$/);
    if (numMatch) {
      const customId = parseInt(numMatch[1], 10);
      if (customId > 0 && customId < 65535 && !catalog.some((c) => c.id === customId)) {
        const curP = state.bb2.activePocket || 0;
        htmlOpts = `<option value="${customId}" data-pocket="${curP}">#${customId} · Objeto ROM personalizado (en ${escapeHtml(BB2_POCKETS[curP].nameEs)})</option>` + htmlOpts;
      }
    }
    if (!htmlOpts) {
      htmlOpts = `<option value="">${state.bb2.romMeta ? "Sin coincidencias en la ROM" : "No encontrado (carga .nds arriba para ítems > #638)"}</option>`;
    }
    itemSel.innerHTML = htmlOpts;
    if (prev && catalog.some((c) => String(c.id) === prev)) itemSel.value = prev;
  }

  const pIdx = state.bb2.activePocket;
  const meta = BB2_POCKETS[pIdx];
  const entries = save.getPocket(pIdx);
  const listEl = $("bb2-bag-list");
  if (!listEl) return;
  if (!entries.length) {
    listEl.innerHTML = `<p class="card-desc">Este bolsillo está vacío.</p>`;
    return;
  }
  listEl.innerHTML = entries
    .map(
      ([id, qty], rowIdx) => `
      <div class="bb2-bag-row" data-bag-row="${rowIdx}">
        <span class="bb2-bag-row-name" title="#${id}">${escapeHtml(bb2ItemDisplayName(id))}</span>
        <input type="number" class="text-input bb2-bag-qty-input" data-bag-qty="${rowIdx}" min="1" max="${meta.maxQty}" value="${qty}" />
        <button type="button" class="mini-btn" data-bag-del="${rowIdx}" title="Eliminar">✕</button>
      </div>
    `
    )
    .join("");
}

function bb2GetMonAt(view, slot) {
  const save = state.bb2.save;
  if (!save) return null;
  if (view === "party") {
    const party = save.getParty();
    return party[slot] || null;
  }
  return save.getBoxMon(Number(view), slot);
}

const PKX_ED_TABS = [
  { id: "main", label: "Inicio" },
  { id: "stats", label: "Estad." },
  { id: "moves", label: "Movimiento" },
  { id: "ot", label: "EO/Misc" },
];

const PKX_BALL_ITEMS = [0, ...Array.from({ length: 16 }, (_, i) => i + 1), ...Array.from({ length: 8 }, (_, i) => 492 + i), 576];

function pkxSpriteUrl(poke, shiny) {
  if (!poke) return "";
  const urls = getSpriteUrls(poke, shiny, false);
  return urls[1] || urls[0] || "";
}

function pkxEditorShell(leftSpriteHtml, formHtml, footerHtml = "") {
  const active = state.bb2.edTab || "main";
  const tabs = PKX_ED_TABS.map(
    (t) => `<button type="button" class="pkx-vtab ${t.id === active ? "active" : ""}" data-pkx-edtab="${t.id}">${t.label}</button>`
  ).join("");
  return `
    <div class="pkx-left">
      <div class="pkx-preview">${leftSpriteHtml}</div>
      <div class="pkx-preview-bar"></div>
      <div class="pkx-vtabs">${tabs}</div>
    </div>
    <div class="pkx-form">
      ${formHtml}
      ${footerHtml}
    </div>
  `;
}

function pkxBindEditorTabs(container) {
  container.querySelectorAll("[data-pkx-edtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.bb2.edTab = btn.dataset.pkxEdtab;
      container.querySelectorAll("[data-pkx-edtab]").forEach((b) => b.classList.toggle("active", b === btn));
      container.querySelectorAll("[data-pkx-pane]").forEach((p) => {
        p.classList.toggle("hidden", p.dataset.pkxPane !== state.bb2.edTab);
      });
    });
  });
}

function bb2RenderSelectedMonEditor() {
  const container = $("bb2-mon-editor");
  const save = state.bb2.save;
  if (!container || !save) return;
  const sel = state.bb2.selectedSlot;
  const activeTab = state.bb2.edTab || "main";
  const paneCls = (id) => (id === activeTab ? "" : "hidden");

  if (!sel) {
    container.innerHTML = pkxEditorShell("", `<p class="pkx-empty">Selecciona un hueco de la Caja o del Equipo.</p>`);
    pkxBindEditorTabs(container);
    return;
  }

  const pk = bb2GetMonAt(sel.box, sel.slot);
  const isParty = sel.box === "party";
  const boxLabel = isParty ? `Equipo · Slot ${sel.slot + 1}` : `${save.boxName(Number(sel.box))} · Hueco ${sel.slot + 1}`;

  if (!pk || pk.isEmpty) {
    container.innerHTML = pkxEditorShell(
      "",
      `<div class="pkx-empty">
        <strong>${escapeHtml(boxLabel)}</strong><br />Hueco vacío.
        ${!isParty ? `<div style="margin-top:10px"><button type="button" class="pkx-btn pkx-btn-primary" id="btn-bb2-slot-inject">✨ Inyectar Pokémon aquí</button></div>` : ""}
      </div>`
    );
    pkxBindEditorTabs(container);
    $("btn-bb2-slot-inject")?.addEventListener("click", () => {
      $("bb2-inject-dest").value = "box_specific";
      $("bb2-inject-box-num").value = String(Number(sel.box));
      $("bb2-inject-slot-num").value = String(sel.slot);
      bb2ToggleInjectDestFields();
      bb2SwitchSubtab("inject");
      $("bb2-pane-inject")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return;
  }

  const poke = bb2ResolvePokeFromRomId(pk.species);
  const info = bb2GetPersonalInfo(pk.species, pk.form, poke);
  const spCatalog = bb2GetSpeciesCatalog();
  const itCatalog = bb2GetItemsCatalog();
  const mvCatalog = bb2GetMovesCatalog();
  const abCatalog = bb2GetAbilitiesCatalog();
  const lv = bb2GetMonLevel(pk);
  const curNatDex = bb2RomToNatDex(pk.species);
  const curAb = pk.ability;
  const curItem = pk.heldItem;
  const curMoves = [0, 1, 2, 3].map((i) => pk.getMove(i));
  const spName = bb2SpeciesDisplayName(pk.species, poke);

  const spOpts =
    (spCatalog.some((s) => s.romId === pk.species)
      ? ""
      : `<option value="${pk.species}" selected>ROM #${pk.species} (Nat #${curNatDex})</option>`) +
    spCatalog
      .map((s) => `<option value="${s.romId}" ${s.romId === pk.species ? "selected" : ""}>${escapeHtml(s.nameEs)}</option>`)
      .join("");

  const itOpts = [
    `<option value="0" ${curItem === 0 ? "selected" : ""}>(Ningún objeto)</option>`,
    ...(!curItem || itCatalog.some((i) => i.id === curItem) ? [] : [`<option value="${curItem}" selected>Objeto ROM #${curItem}</option>`]),
    ...itCatalog.map((i) => `<option value="${i.id}" ${i.id === curItem ? "selected" : ""}>${escapeHtml(i.label)}</option>`),
  ].join("");

  const abOpts = [
    ...(!curAb || abCatalog.some((a) => a.id === curAb) ? [] : [`<option value="${curAb}" selected>Habilidad ROM #${curAb}</option>`]),
    ...abCatalog.map((a) => `<option value="${a.id}" ${a.id === curAb ? "selected" : ""}>${escapeHtml(a.label)}</option>`),
  ].join("");

  const natOpts = NATURES.map(
    (n) => `<option value="${n.id}" ${n.id === pk.nature % 25 ? "selected" : ""}>${escapeHtml(n.es)}${n.up ? ` (+${n.up.toUpperCase()} / -${n.down.toUpperCase()})` : ""}</option>`
  ).join("");

  const buildMoveOpts = (selectedMv) =>
    [
      `<option value="0" ${selectedMv === 0 ? "selected" : ""}>(Ninguno)</option>`,
      ...(!selectedMv || mvCatalog.some((m) => m.id === selectedMv) ? [] : [`<option value="${selectedMv}" selected>Movimiento ROM #${selectedMv}</option>`]),
      ...mvCatalog.map((m) => `<option value="${m.id}" ${m.id === selectedMv ? "selected" : ""}>${escapeHtml(m.label)}</option>`),
    ].join("");

  const ballOpts = PKX_BALL_ITEMS.map((itemId, idx) => {
    if (!idx) return "";
    return `<option value="${idx}" ${idx === pk.ball ? "selected" : ""}>${escapeHtml(bb2ItemDisplayName(itemId))}</option>`;
  }).join("");

  const statRows = BB2_PK5_STAT_ROWS.map(
    (row) => `
      <tr>
        <td class="pkx-stat-lbl">${row.label.split(" (")[0]}</td>
        <td class="pkx-stat-base">${info.base6[row.pkIdx] ?? "-"}</td>
        <td><input type="number" class="pkx-input pkx-num" id="bb2-ed-iv-${row.pkIdx}" min="0" max="31" value="${pk.getIV(row.pkIdx)}" /></td>
        <td><input type="number" class="pkx-input pkx-num bb2-ed-ev-in" id="bb2-ed-ev-${row.pkIdx}" min="0" max="252" value="${pk.getEV(row.pkIdx)}" /></td>
        <td class="pkx-stat-total" id="pkx-stat-${row.pkIdx}">-</td>
      </tr>`
  ).join("");

  const moveRows = [0, 1, 2, 3]
    .map(
      (m) => `
      <div class="pkx-row">
        <label for="bb2-ed-m${m}">Mov. ${m + 1}:</label>
        <select id="bb2-ed-m${m}" class="pkx-select">${buildMoveOpts(curMoves[m])}</select>
        <span class="pkx-pp" title="PP actuales">PP ${pk.getPP(m)}</span>
      </div>`
    )
    .join("");

  const canDelete = !isParty || save.partyCount > 1;
  const pidHex = pk.pid.toString(16).toUpperCase().padStart(8, "0");
  const sprite = pkxSpriteUrl(poke, pk.isShiny);

  const formHtml = `
    <div class="pkx-form-head">${escapeHtml(boxLabel)}</div>

    <div data-pkx-pane="main" class="${paneCls("main")}">
      <div class="pkx-row">
        <label class="pkx-star ${pk.isShiny ? "on" : ""}" title="Shiny">
          <input type="checkbox" id="bb2-ed-shiny" ${pk.isShiny ? "checked" : ""} />☆
        </label>
        <label style="min-width:auto">PID:</label>
        <input type="text" class="pkx-input pkx-mono" value="${pidHex}" readonly style="width:92px" />
        <span class="pkx-gender">${pk.genderSymbol}</span>
      </div>
      <div class="pkx-row"><label for="bb2-ed-species">Especie:</label><select id="bb2-ed-species" class="pkx-select">${spOpts}</select></div>
      <div class="pkx-row">
        <label class="pkx-chk-lbl"><input type="checkbox" id="bb2-ed-nick-on" ${pk.isNicknamed ? "checked" : ""} /> Mote:</label>
        <input type="text" id="bb2-ed-nick" class="pkx-input" maxlength="10" value="${escapeHtml(pk.nickname || spName)}" />
      </div>
      <div class="pkx-row">
        <label>EXP:</label>
        <input type="text" class="pkx-input pkx-mono" value="${pk.exp}" readonly style="width:84px" />
        <label style="min-width:auto;margin-left:auto">Nivel:</label>
        <input type="number" id="bb2-ed-level" class="pkx-input pkx-num" min="1" max="100" value="${lv}" />
      </div>
      <div class="pkx-row"><label for="bb2-ed-nature">Naturaleza:</label><select id="bb2-ed-nature" class="pkx-select">${natOpts}</select></div>
      <div class="pkx-row">
        <label for="bb2-ed-item">Objeto Equipado:</label>
        <select id="bb2-ed-item" class="pkx-select">${itOpts}</select>
        <button type="button" class="pkx-btn pkx-btn-sq" id="btn-bb2-ed-clear-item" title="Quitar objeto">✕</button>
      </div>
      <div class="pkx-row">
        <label for="bb2-ed-ability">Habilidad:</label>
        <select id="bb2-ed-ability" class="pkx-select">${abOpts}</select>
        <span class="pkx-box-num">${curAb}</span>
      </div>
      <div class="pkx-row"><label for="bb2-ed-friendship">Felicidad:</label><input type="number" id="bb2-ed-friendship" class="pkx-input pkx-num" min="0" max="255" value="${pk.friendship}" /></div>
      <div class="pkx-row pkx-checks">
        <label><input type="checkbox" disabled ${pk.isEgg ? "checked" : ""} /> Huevo</label>
        <label><input type="checkbox" disabled ${pk.hiddenAbility ? "checked" : ""} /> Hab. Oculta</label>
      </div>
    </div>

    <div data-pkx-pane="stats" class="${paneCls("stats")}">
      <table class="pkx-stats">
        <thead><tr><th></th><th>Base</th><th>IV</th><th>EV</th><th>Total</th></tr></thead>
        <tbody>${statRows}</tbody>
      </table>
      <div class="pkx-row" style="margin-top:6px">
        <span id="bb2-ed-ev-total" class="pkx-muted"></span>
        <span style="margin-left:auto;display:flex;gap:4px">
          <button type="button" class="pkx-btn" id="btn-bb2-ed-iv31">IVs 31</button>
          <button type="button" class="pkx-btn" id="btn-bb2-ed-ev0">EVs 0</button>
        </span>
      </div>
    </div>

    <div data-pkx-pane="moves" class="${paneCls("moves")}">
      ${moveRows}
      <p class="pkx-muted" style="margin-top:6px">Al aplicar, los PP se restauran al máximo del movimiento.</p>
    </div>

    <div data-pkx-pane="ot" class="${paneCls("ot")}">
      <div class="pkx-row"><label>EO:</label><input type="text" class="pkx-input" value="${escapeHtml(pk.otName)}" readonly /></div>
      <div class="pkx-row">
        <label>ID / SID:</label>
        <input type="text" class="pkx-input pkx-mono" value="${pk.tid}" readonly style="width:70px" />
        <input type="text" class="pkx-input pkx-mono" value="${pk.sid}" readonly style="width:70px" />
      </div>
      <div class="pkx-row"><label for="bb2-ed-ball">Poké Ball:</label><select id="bb2-ed-ball" class="pkx-select">${ballOpts}</select></div>
      <div class="pkx-row"><label>Lugar captura:</label><input type="text" class="pkx-input pkx-mono" value="Zona #${pk.metLocation}" readonly /></div>
      <div class="pkx-row"><label>Nº Nacional:</label><input type="text" class="pkx-input pkx-mono" value="#${curNatDex} (ROM ${pk.species})" readonly /></div>
    </div>
  `;

  const footerHtml = `
    <div class="pkx-form-foot">
      <button type="button" class="pkx-btn pkx-btn-danger" id="btn-bb2-ed-delete" ${canDelete ? "" : "disabled"} title="${canDelete ? "Vaciar este hueco (Liberar)" : "No puedes liberar tu último Pokémon del equipo"}">🗑️ Liberar</button>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="pkx-btn" id="btn-bb2-ed-copy-set" title="Copiar este Pokémon en formato Showdown">📋 Copiar Set</button>
        <button type="button" class="pkx-btn pkx-btn-primary" id="btn-bb2-ed-apply">✅ Aplicar cambios</button>
      </div>
    </div>
  `;

  container.innerHTML = pkxEditorShell(
    sprite ? `<img src="${escapeHtml(sprite)}" alt="${escapeHtml(spName)}" />` : "",
    formHtml,
    footerHtml
  );
  pkxBindEditorTabs(container);

  const readNum = (id, fallback = 0) => parseInt($(id)?.value || "", 10) || fallback;
  const refreshStats = () => {
    const ivs = [0, 1, 2, 3, 4, 5].map((i) => readNum(`bb2-ed-iv-${i}`));
    const evs = [0, 1, 2, 3, 4, 5].map((i) => readNum(`bb2-ed-ev-${i}`));
    const level = Math.max(1, Math.min(100, readNum("bb2-ed-level", lv)));
    const nature = readNum("bb2-ed-nature");
    const st = bb2CalcStats(info.base6, ivs, evs, level, nature);
    for (let i = 0; i < 6; i++) {
      const cell = $(`pkx-stat-${i}`);
      if (cell) cell.textContent = String(st[i]);
    }
    const sum = evs.reduce((a, b) => a + b, 0);
    const lbl = $("bb2-ed-ev-total");
    if (lbl) {
      lbl.textContent = `EVs totales: ${sum}/510`;
      lbl.classList.toggle("pkx-warn", sum > 510);
    }
  };
  refreshStats();
  container.querySelectorAll("[id^='bb2-ed-iv-'],[id^='bb2-ed-ev-'],#bb2-ed-level,#bb2-ed-nature").forEach((inp) => {
    inp.addEventListener("input", refreshStats);
    inp.addEventListener("change", refreshStats);
  });

  $("bb2-ed-shiny")?.addEventListener("change", (e) => {
    e.target.closest(".pkx-star")?.classList.toggle("on", e.target.checked);
  });
  $("btn-bb2-ed-copy-set")?.addEventListener("click", () => {
    const natObj = NATURES.find((n) => n.id === pk.nature % 25) || NATURES[0];
    const headName = poke?.name || spName;
    const head = pk.isNicknamed && pk.nickname && pk.nickname.toUpperCase() !== headName.toUpperCase()
      ? `${pk.nickname} (${headName})`
      : headName;
    const itemEn = pk.heldItem ? (state.itemsByG45.get(pk.heldItem)?.name || state.bb2.romMeta?.items?.[pk.heldItem] || "") : "";
    const abEn = state.abilitiesByNum.get(curAb)?.name || state.bb2.romMeta?.abilities?.[curAb] || "";
    const lines = [itemEn ? `${head} @ ${itemEn}` : head];
    if (abEn) lines.push(`Ability: ${abEn}`);
    lines.push(`Level: ${lv}`);
    if (pk.isShiny) lines.push("Shiny: Yes");
    const lbls = [[0, "HP"], [1, "Atk"], [2, "Def"], [4, "SpA"], [5, "SpD"], [3, "Spe"]];
    const evP = lbls.filter(([i]) => pk.getEV(i) > 0).map(([i, l]) => `${pk.getEV(i)} ${l}`);
    if (evP.length) lines.push(`EVs: ${evP.join(" / ")}`);
    lines.push(`${natObj.en} Nature`);
    const ivP = lbls.filter(([i]) => pk.getIV(i) < 31).map(([i, l]) => `${pk.getIV(i)} ${l}`);
    if (ivP.length) lines.push(`IVs: ${ivP.join(" / ")}`);
    for (const mvId of curMoves) {
      if (!mvId) continue;
      const mvEn = state.movesByNum.get(mvId)?.name || state.bb2.romMeta?.moves?.[mvId] || "";
      if (mvEn) lines.push(`- ${mvEn}`);
    }
    navigator.clipboard?.writeText(lines.join("\n")).catch(() => {});
    bb2ShowToast(`📋 Set de ${spName} copiado en formato Showdown.`);
    showGlobalToast(`📋 Set de ${spName} copiado`);
  });
  $("btn-bb2-ed-clear-item")?.addEventListener("click", () => {
    if ($("bb2-ed-item")) $("bb2-ed-item").value = "0";
  });
  $("btn-bb2-ed-iv31")?.addEventListener("click", () => {
    for (let i = 0; i < 6; i++) if ($(`bb2-ed-iv-${i}`)) $(`bb2-ed-iv-${i}`).value = "31";
    refreshStats();
  });
  $("btn-bb2-ed-ev0")?.addEventListener("click", () => {
    for (let i = 0; i < 6; i++) if ($(`bb2-ed-ev-${i}`)) $(`bb2-ed-ev-${i}`).value = "0";
    refreshStats();
  });

  $("btn-bb2-ed-apply")?.addEventListener("click", () => {
    const updated = pk.copy();
    const newSp = parseInt($("bb2-ed-species").value, 10) || pk.species;
    const prevLv = bb2GetMonLevel(pk);
    const newLv = Math.max(1, Math.min(100, parseInt($("bb2-ed-level").value, 10) || prevLv));
    updated.species = newSp;
    if (newSp !== pk.species) updated.form = 0;

    const newPoke = bb2ResolvePokeFromRomId(newSp);
    const newInfo = bb2GetPersonalInfo(newSp, updated.form, newPoke);

    const nickOn = Boolean($("bb2-ed-nick-on")?.checked);
    const nickVal = ($("bb2-ed-nick").value || "").trim();
    const defaultName = bb2SpeciesDisplayName(newSp, newPoke);
    if (nickOn && nickVal && nickVal.toUpperCase() !== defaultName.toUpperCase()) {
      updated.nickname = nickVal.slice(0, 10);
      updated.isNicknamed = true;
    } else {
      updated.nickname = defaultName.slice(0, 10);
      updated.isNicknamed = false;
    }

    updated.heldItem = parseInt($("bb2-ed-item").value, 10) || 0;
    const abVal = parseInt($("bb2-ed-ability").value, 10) || 1;
    updated.ability = abVal;
    updated.hiddenAbility =
      newInfo.abilities?.[2] === abVal && newInfo.abilities?.[0] !== abVal && newInfo.abilities?.[1] !== abVal;
    updated.nature = parseInt($("bb2-ed-nature").value, 10) || 0;
    updated.friendship = Math.max(0, Math.min(255, parseInt($("bb2-ed-friendship")?.value || "0", 10) || 0));
    const ballVal = parseInt($("bb2-ed-ball")?.value || "", 10);
    if (ballVal >= 1 && ballVal <= 25) updated.ball = ballVal;

    for (let m = 0; m < 4; m++) {
      const mvId = parseInt($(`bb2-ed-m${m}`).value, 10) || 0;
      updated.setMove(m, mvId);
      updated.setPP(m, bb2MoveMaxPP(mvId));
    }

    for (const r of BB2_PK5_STAT_ROWS) {
      updated.setIV(r.pkIdx, parseInt($(`bb2-ed-iv-${r.pkIdx}`).value, 10) || 0);
      updated.setEV(r.pkIdx, parseInt($(`bb2-ed-ev-${r.pkIdx}`).value, 10) || 0);
    }

    if ($("bb2-ed-shiny").checked) {
      if (!updated.isShiny) updated.makeShiny();
    } else if (updated.isShiny) {
      updated.clearShiny();
    }

    if (newLv !== prevLv || newSp !== pk.species) {
      updated.exp = bb2ExpForLevel(newInfo.growth, newLv);
    }

    if (isParty) {
      const stats6 = bb2CalcStats(newInfo.base6, updated.getIVs(), updated.getEVs(), newLv, updated.nature);
      updated.setPartyStats(newLv, stats6);
      const party = save.getParty();
      party[sel.slot] = updated;
      save.setParty(party);
    } else {
      save.setBoxMon(Number(sel.box), sel.slot, updated);
    }

    bb2PushChange(`Editado ${bb2SpeciesDisplayName(newSp, newPoke)} Nv.${newLv} (${boxLabel})`);
    renderBb2BoxesPane();
  });

  $("btn-bb2-ed-delete")?.addEventListener("click", async () => {
    if (!canDelete) return;
    const ok = await openUiConfirm({
      title: "Liberar Pokémon del Save",
      message: `¿Liberar a ${spName} (${boxLabel})?`,
      confirmText: "Liberar",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!ok) return;
    if (isParty) {
      const party = save.getParty();
      party.splice(sel.slot, 1);
      save.setParty(party);
      state.bb2.selectedSlot = { box: "party", slot: Math.max(0, sel.slot - 1) };
    } else {
      save.setBoxMon(Number(sel.box), sel.slot, null);
    }
    bb2PushChange(`Liberado ${spName} de ${boxLabel}`);
    renderBb2BoxesPane();
  });
}

function pkxRenderSavPane() {
  const save = state.bb2.save;
  const pane = $("pkx-sav-pane");
  if (!pane || !save) return;
  const pockets = BB2_POCKETS.map((p) => `<tr><td>${escapeHtml(p.nameEs)}</td><td>${save.getPocket(p.id).length}/${p.slots}</td></tr>`).join("");
  pane.innerHTML = `
    <table class="pkx-sav-table">
      <tr><td>Entrenador</td><td><strong>${escapeHtml(save.trainerName)}</strong> (${save.tid}/${save.sid})</td></tr>
      <tr><td>Medallas</td><td>${save.badgeCount}/8</td></tr>
      <tr><td>Dinero</td><td>${save.money.toLocaleString("es-ES")} ₽</td></tr>
      <tr><td>Puntos de Batalla</td><td>${save.bp} PB</td></tr>
      <tr><td>Equipo</td><td>${save.partyCount}/6</td></tr>
      ${pockets}
    </table>
    <div class="pkx-sav-actions">
      <button type="button" class="pkx-btn" data-pkx-tool="rewards">🎁 Recompensas y Castigos</button>
      <button type="button" class="pkx-btn" data-pkx-tool="bag">🎒 Mochila</button>
      <button type="button" class="pkx-btn" data-pkx-tool="inject">✨ Inyectar Pokémon</button>
      <button type="button" class="pkx-btn pkx-btn-primary" data-pkx-export="1">💾 Exportar SAV re-sellado</button>
    </div>
  `;
}

function renderBb2BoxesPane() {
  const save = state.bb2.save;
  if (!save) return;

  const view = state.bb2.rightView || (state.bb2.activeBoxView === "party" ? "party" : "box");
  document.querySelectorAll("[data-pkx-view]").forEach((b) => b.classList.toggle("active", b.dataset.pkxView === view));

  const titleEl = $("pkx-title");
  if (titleEl) titleEl.textContent = `PKHeX (BB2) - ${state.bb2.fileName || "save"} [Boundless Black 2 · ${save.trainerName}]`;

  const nav = $("pkx-box-nav");
  const grid = $("bb2-slot-grid");
  const savPane = $("pkx-sav-pane");
  const counter = $("bb2-box-counter");

  if (view === "sav") {
    nav?.classList.add("hidden");
    grid?.classList.add("hidden");
    savPane?.classList.remove("hidden");
    if (counter) counter.textContent = "";
    pkxRenderSavPane();
    bb2RenderSelectedMonEditor();
    return;
  }
  savPane?.classList.add("hidden");
  grid?.classList.remove("hidden");

  const isParty = view === "party";
  nav?.classList.toggle("hidden", isParty);

  if (!isParty) {
    if (typeof state.bb2.lastBox !== "number") state.bb2.lastBox = 0;
    if (state.bb2.activeBoxView === "party") state.bb2.activeBoxView = state.bb2.lastBox;
    const boxSel = $("bb2-box-select");
    if (boxSel) {
      const opts = [];
      for (let b = 0; b < BB2_BOX_COUNT; b++) {
        opts.push(`<option value="${b}">${escapeHtml(save.boxName(b))}</option>`);
      }
      boxSel.innerHTML = opts.join("");
      boxSel.value = String(state.bb2.activeBoxView);
    }
  } else {
    state.bb2.activeBoxView = "party";
  }

  const count = isParty ? 6 : BB2_BOX_SLOTS;
  const party = isParty ? save.getParty() : null;
  let occupied = 0;

  if (grid) {
    grid.classList.toggle("is-party", isParty);
    const cells = [];
    for (let s = 0; s < count; s++) {
      const pk = isParty ? party[s] : save.getBoxMon(Number(state.bb2.activeBoxView), s);
      const isSelected =
        state.bb2.selectedSlot &&
        String(state.bb2.selectedSlot.box) === String(state.bb2.activeBoxView) &&
        state.bb2.selectedSlot.slot === s;
      if (!pk || pk.isEmpty) {
        cells.push(`<button type="button" class="pkx-cell is-empty ${isSelected ? "is-selected" : ""}" data-bb2-slot="${s}" title="Hueco ${s + 1}"></button>`);
        continue;
      }
      occupied++;
      const poke = bb2ResolvePokeFromRomId(pk.species);
      const spName = bb2SpeciesDisplayName(pk.species, poke);
      const lv = bb2GetMonLevel(pk);
      const spriteUrl = pkxSpriteUrl(poke, pk.isShiny);
      cells.push(`
        <button type="button" class="pkx-cell ${isSelected ? "is-selected" : ""}" data-bb2-slot="${s}" title="${escapeHtml(spName)} · Nv. ${lv}${pk.heldItem ? ` @ ${escapeHtml(bb2ItemDisplayName(pk.heldItem))}` : ""}">
          ${spriteUrl ? `<img src="${escapeHtml(spriteUrl)}" alt="${escapeHtml(spName)}" loading="lazy" />` : `<span class="pkx-cell-name">${escapeHtml(spName)}</span>`}
          ${pk.heldItem ? `<span class="pkx-cell-item">●</span>` : ""}
          ${pk.isShiny ? `<span class="pkx-cell-shiny">★</span>` : ""}
          ${isParty ? `<span class="pkx-cell-lv">${escapeHtml(spName)} · Nv.${lv}</span>` : ""}
        </button>
      `);
    }
    grid.innerHTML = cells.join("");
  }

  if (counter) counter.textContent = `${occupied}/${count}`;
  bb2RenderSelectedMonEditor();
}

function bb2ToggleInjectDestFields() {
  const mode = $("bb2-inject-dest")?.value || "first_box";
  const showBox = mode === "box_specific";
  $("bb2-inject-box-wrap")?.classList.toggle("hidden", !showBox);
  $("bb2-inject-slot-wrap")?.classList.toggle("hidden", !showBox);
}

function bb2PopulateInjectQuickDropdowns() {
  const spCatalog = bb2GetSpeciesCatalog();
  const q = ($("bb2-inj-search")?.value || "").trim().toLowerCase();
  const filtered = spCatalog.filter(
    (s) =>
      !q ||
      s.label.toLowerCase().includes(q) ||
      String(s.natNum) === q.replace(/^#/, "")
  );
  const spSel = $("bb2-inj-species");
  if (spSel) {
    const prev = spSel.value;
    spSel.innerHTML = filtered.slice(0, 300).map(
      (s) => `<option value="${s.romId}">${escapeHtml(s.label)}</option>`
    ).join("");
    if (prev && filtered.some((s) => String(s.romId) === prev)) spSel.value = prev;
    else if (filtered[0]) spSel.value = String(filtered[0].romId);
  }

  const itSel = $("bb2-inj-item");
  if (itSel) {
    const prevIt = itSel.value;
    const itCatalog = bb2GetItemsCatalog();
    itSel.innerHTML = `<option value="0">Sin objeto</option>` +
      itCatalog.map((i) => `<option value="${i.id}">${escapeHtml(i.label)}</option>`).join("");
    if (prevIt) itSel.value = prevIt;
  }

  const natSel = $("bb2-inj-nature");
  if (natSel && !natSel.options.length) {
    natSel.innerHTML = NATURES.map(
      (n) => `<option value="${n.id}">${escapeHtml(n.es)} / ${escapeHtml(n.en)}${n.up ? ` (+${n.up.toUpperCase()}/-${n.down.toUpperCase()})` : ""}</option>`
    ).join("");
  }

  const abSel = $("bb2-inj-ability");
  if (abSel) {
    const prevAb = abSel.value;
    const abCatalog = bb2GetAbilitiesCatalog();
    abSel.innerHTML = abCatalog.map((a) => `<option value="${a.id}">${escapeHtml(a.label)}</option>`).join("");
    if (prevAb) abSel.value = prevAb;
  }

  const mvCatalog = bb2GetMovesCatalog();
  const mvHtml = `<option value="0">(Vacío)</option>` +
    mvCatalog.map((m) => `<option value="${m.id}">${escapeHtml(m.label)}</option>`).join("");
  for (let m = 1; m <= 4; m++) {
    const el = $(`bb2-inj-m${m}`);
    if (el) {
      const prevM = el.value;
      el.innerHTML = mvHtml;
      if (prevM) el.value = prevM;
    }
  }

  // Sincronizar habilidad y primer movimiento sugerido según la especie elegida
  bb2SyncInjectSpeciesDefaults();
}

function bb2SyncInjectSpeciesDefaults() {
  const romSp = parseInt($("bb2-inj-species")?.value || "25", 10) || 25;
  const poke = bb2ResolvePokeFromRomId(romSp);
  const info = bb2GetPersonalInfo(romSp, 0, poke);
  const firstAb = info.abilities?.find((a) => a > 0);
  if (firstAb && $("bb2-inj-ability")) {
    const abSel = $("bb2-inj-ability");
    if ([...abSel.options].some((o) => Number(o.value) === firstAb)) {
      abSel.value = String(firstAb);
    }
  }
  if ($("bb2-inj-m1") && ($("bb2-inj-m1").value === "0" || !$("bb2-inj-m1").value)) {
    $("bb2-inj-m1").value = "33"; // Placaje por defecto si está vacío
  }
}

function renderBb2InjectPane() {
  const save = state.bb2.save;
  if (!save) return;
  const boxSel = $("bb2-inject-box-num");
  if (boxSel) {
    const prev = boxSel.value || "0";
    boxSel.innerHTML = Array.from({ length: BB2_BOX_COUNT }, (_, b) =>
      `<option value="${b}">Caja ${b + 1} (${save.boxName(b)})</option>`
    ).join("");
    boxSel.value = prev;
  }
  const slotSel = $("bb2-inject-slot-num");
  if (slotSel && !slotSel.options.length) {
    slotSel.innerHTML = Array.from({ length: BB2_BOX_SLOTS }, (_, s) =>
      `<option value="${s}">Hueco ${s + 1}</option>`
    ).join("");
  }
  bb2ToggleInjectDestFields();
  bb2PopulateInjectQuickDropdowns();
}

function bb2PlaceMonIntoSave(pk, level, poke) {
  const save = state.bb2.save;
  if (!save) throw new Error("No hay ningún save de Boundless Black 2 cargado.");
  const dest = $("bb2-inject-dest")?.value || "first_box";
  const info = bb2GetPersonalInfo(pk.species, pk.form, poke);
  pk.exp = bb2ExpForLevel(info.growth, level);
  pk.setGenderFromRatio(info.genderRatio);

  let placedDesc = "";
  if (dest === "party") {
    const party = save.getParty();
    if (party.length >= 6) throw new Error("El equipo ya tiene 6 Pokémon; elige Caja como destino.");
    const stats6 = bb2CalcStats(info.base6, pk.getIVs(), pk.getEVs(), level, pk.nature);
    pk.setPartyStats(level, stats6);
    party.push(pk);
    save.setParty(party);
    placedDesc = `Equipo · Slot ${party.length}`;
  } else if (dest === "box_specific") {
    const b = parseInt($("bb2-inject-box-num")?.value || "0", 10) || 0;
    const s = parseInt($("bb2-inject-slot-num")?.value || "0", 10) || 0;
    pk.asStored();
    save.setBoxMon(b, s, pk);
    placedDesc = `${save.boxName(b)} (Caja ${b + 1} · Hueco ${s + 1})`;
  } else {
    const free = save.findFirstEmptyBoxSlot();
    if (!free) throw new Error("Todas las 40 cajas están llenas.");
    pk.asStored();
    save.setBoxMon(free.box, free.slot, pk);
    placedDesc = `${save.boxName(free.box)} (Caja ${free.box + 1} · Hueco ${free.slot + 1})`;
  }

  let dexNote = "";
  if ($("bb2-inject-dex")?.checked) {
    if (save.dexProblem() === null) {
      save.setDexCaught(pk.species, info.genderRatio === 254);
      dexNote = " + Pokédex";
    } else {
      dexNote = " (Pokédex omitida)";
    }
  }
  const spName = bb2SpeciesDisplayName(pk.species, poke);
  bb2PushChange(`Inyectado ${spName} Nv.${level} en ${placedDesc}${dexNote}`);
  renderBb2BoxesPane();
}

function bb2ResolveAbilityIdForSave(abName, info) {
  const cleanAb = cleanLookupKey(abName);
  if (!cleanAb) return info?.abilities?.[0] || 1;
  const abCatalog = state.bb2.romMeta?.abilities;
  if (Array.isArray(abCatalog)) {
    const idx = abCatalog.findIndex((n) => cleanLookupKey(n) === cleanAb);
    if (idx > 0) return idx;
  }
  const abObj = state.abilitiesByClean.get(cleanAb);
  if (abObj?.num) return abObj.num;
  return info?.abilities?.[0] || 1;
}

function bb2BuildPk5FromMon(save, mon) {
  const sp = state.byId.get(mon.speciesId);
  if (!sp?.num) throw new Error("Especie no compatible con BB2.");
  const romSp = bb2NatDexToRom(sp.num);
  const info = bb2GetPersonalInfo(romSp, 0, sp);
  const pk = save.createTemplateMon();
  pk.species = romSp;
  pk.form = 0;

  const defaultName = bb2SpeciesDisplayName(romSp, sp);
  const nick = String(mon.nickname || "").trim();
  if (nick && nick.toUpperCase() !== defaultName.toUpperCase()) {
    pk.nickname = nick.slice(0, 10);
    pk.isNicknamed = true;
  } else {
    pk.nickname = defaultName.slice(0, 10);
    pk.isNicknamed = false;
  }

  pk.heldItem = 0;
  const abId = bb2ResolveAbilityIdForSave(mon.ability, info);
  pk.ability = abId;
  pk.hiddenAbility =
    info.abilities?.[2] === abId &&
    info.abilities?.[0] !== abId &&
    info.abilities?.[1] !== abId;
  pk.nature = Number(mon.nature) || 0;

  const mvCatalog = state.bb2.romMeta?.moves;
  for (let m = 0; m < 4; m++) {
    const mid = mon.moves?.[m];
    let romMv = 0;
    if (mid) {
      const mvObj = state.movesById.get(mid);
      if (mvCatalog && mvObj) {
        const idx = mvCatalog.findIndex((n) => cleanLookupKey(n) === cleanLookupKey(mvObj.name));
        if (idx > 0) romMv = idx;
      }
      if (!romMv && mvObj?.num && mvObj.num <= 559) romMv = mvObj.num;
    }
    if (m === 0 && !romMv) romMv = 33;
    pk.setMove(m, romMv);
    pk.setPP(m, bb2MoveMaxPP(romMv));
  }

  for (const r of BB2_PK5_STAT_ROWS) {
    pk.setIV(r.pkIdx, Number(mon.ivs?.[r.key] ?? 31));
    pk.setEV(r.pkIdx, Number(mon.evs?.[r.key] ?? 0));
  }
  if (mon.isShiny) pk.makeShiny();

  const level = Math.max(1, Math.min(100, Number(mon.level) || 5));
  pk.exp = bb2ExpForLevel(info.growth, level);
  pk.setGenderFromRatio(info.genderRatio);
  return { pk, level, sp, info, defaultName };
}

function bb2FindSlotByMon(save, { speciesId, level, nickname }) {
  const sp = state.byId.get(speciesId);
  const romSp = sp?.num ? bb2NatDexToRom(sp.num) : 0;
  if (!save || !romSp) return null;
  const targetLv = Number(level) || 0;
  const targetNick = String(nickname || "").trim().toLowerCase();

  let best = null;
  let bestScore = -1;
  const evalCandidate = (candidate) => {
    if (!candidate.pk || candidate.pk.isEmpty || candidate.pk.species !== romSp) return;
    let score = 1;
    if (targetLv && bb2GetMonLevel(candidate.pk) === targetLv) score += 2;
    if (targetNick && String(candidate.pk.nickname || "").trim().toLowerCase() === targetNick) {
      score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  };

  save.getParty().forEach((pk, idx) => evalCandidate({ inParty: true, box: "party", slot: idx, pk }));
  for (let b = 0; b < BB2_BOX_COUNT; b++) {
    for (let s = 0; s < BB2_BOX_SLOTS; s++) {
      evalCandidate({ inParty: false, box: b, slot: s, pk: save.getBoxMon(b, s) });
    }
  }
  return best;
}

function bb2ApplyMysterySwapToSave(gaveInfo, receivedMon) {
  const save = state.bb2.save;
  if (!save || !gaveInfo || !receivedMon) return false;
  try {
    const { pk, level, info, defaultName } = bb2BuildPk5FromMon(save, receivedMon);
    const hit = bb2FindSlotByMon(save, gaveInfo);
    if (hit?.inParty) {
      const party = save.getParty();
      const stats6 = bb2CalcStats(info.base6, pk.getIVs(), pk.getEVs(), level, pk.nature);
      pk.setPartyStats(level, stats6);
      party[hit.slot] = pk;
      save.setParty(party);
    } else if (hit) {
      pk.asStored();
      save.setBoxMon(hit.box, hit.slot, pk);
    } else {
      const free = save.findFirstEmptyBoxSlot();
      if (!free) return false;
      pk.asStored();
      save.setBoxMon(free.box, free.slot, pk);
    }
    if (save.dexProblem() === null) {
      save.setDexCaught(pk.species, info.genderRatio === 254);
    }
    state.bb2.pendingMysterySwap = null;
    bb2PushChange(
      `Intercambio Misterioso en Save: ${gaveInfo.name || "Pokémon"} → ${defaultName} Nv.${level}`
    );
    renderBb2BoxesPane();
    renderBb2RewardsPane();
    renderBb2PendingSwapBanner();
    return true;
  } catch (err) {
    console.warn("No se pudo aplicar el intercambio al Save BB2:", err);
    return false;
  }
}

function bb2ApplyMonEditToSave(mon, { natureId = null, abilityName = "" } = {}) {
  const save = state.bb2.save;
  if (!save || !mon) return false;
  const hit = bb2FindSlotByMon(save, mon);
  if (!hit) return false;
  const pk = hit.pk;
  const poke = bb2ResolvePokeFromRomId(pk.species);
  const info = bb2GetPersonalInfo(pk.species, pk.form, poke);
  if (Number.isInteger(natureId)) {
    pk.nature = natureId;
  }
  if (abilityName) {
    const abId = bb2ResolveAbilityIdForSave(abilityName, info);
    pk.ability = abId;
    pk.hiddenAbility =
      info.abilities?.[2] === abId &&
      info.abilities?.[0] !== abId &&
      info.abilities?.[1] !== abId;
  }
  const lv = bb2GetMonLevel(pk);
  if (hit.inParty) {
    const party = save.getParty();
    const stats6 = bb2CalcStats(info.base6, pk.getIVs(), pk.getEVs(), lv, pk.nature);
    pk.setPartyStats(lv, stats6);
    party[hit.slot] = pk;
    save.setParty(party);
  } else {
    pk.asStored();
    save.setBoxMon(hit.box, hit.slot, pk);
  }
  const spName = bb2SpeciesDisplayName(pk.species, poke);
  const detail = Number.isInteger(natureId)
    ? `Naturaleza → ${NATURES[natureId]?.es || ""}`
    : `Habilidad → ${abilityName}`;
  bb2PushChange(`Editado en Save (${spName}): ${detail}`);
  renderBb2BoxesPane();
  return true;
}

function renderBb2PendingSwapBanner() {
  const el = $("bb2-pending-swap-banner");
  if (!el) return;
  const pendingSwap = state.bb2.pendingMysterySwap;
  const pendingEdits = Array.isArray(state.locke.economy?.pendingBb2Edits)
    ? state.locke.economy.pendingBb2Edits
    : [];
  const hasSwap = Boolean(pendingSwap?.receivedMon);
  const hasEdits = pendingEdits.length > 0;
  if (!state.bb2.save || (!hasSwap && !hasEdits)) {
    el.classList.add("hidden");
    el.innerHTML = "";
    return;
  }
  const lines = [];
  if (hasSwap) {
    const sp = state.byId.get(pendingSwap.receivedMon.speciesId);
    const gotName = sp?.name || pendingSwap.receivedMon.speciesId;
    lines.push(
      `Intercambio Misterioso: <strong>${escapeHtml(pendingSwap.gaveInfo?.name || "Pokémon")}</strong> → <strong>${escapeHtml(gotName)} Nv.${pendingSwap.receivedMon.level}</strong>`
    );
  }
  if (hasEdits) {
    const editSummary = pendingEdits
      .slice(-4)
      .map((e) => `${escapeHtml(e.name || e.speciesId)} (${escapeHtml(e.label || "cambio")})`)
      .join(" · ");
    lines.push(
      `${pendingEdits.length} cambio(s) de Inventario: ${editSummary}${pendingEdits.length > 4 ? "…" : ""}`
    );
  }
  el.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;width:100%">
      <div>
        <strong>🔄 Cambios pendientes de aplicar al Save BB2</strong>
        <div class="dd-sub">${lines.join("<br />")}</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="btn-bb2-apply-pending-swap">💾 Aplicar al Save BB2</button>
    </div>
  `;
  el.classList.remove("hidden");
}

function bb2SwitchSubtab(tabId) {
  const validTab = ["rewards", "bag", "inject"].includes(tabId) ? tabId : "rewards";
  state.bb2.activeSubtab = validTab;
  document.querySelectorAll("[data-bb2-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.bb2Tab === validTab);
  });
  ["rewards", "bag", "inject"].forEach((id) => {
    $(`bb2-pane-${id}`)?.classList.toggle("hidden", id !== validTab);
  });
  if (validTab === "rewards") renderBb2RewardsPane();
  else if (validTab === "bag") renderBb2BagPane();
  else if (validTab === "inject") renderBb2InjectPane();
}

function renderBb2Editor() {
  if (!state.bb2.save) return;
  renderBb2HeaderBadges();
  renderBb2PendingSwapBanner();
  renderBb2BoxesPane();
  bb2SwitchSubtab(state.bb2.activeSubtab || "rewards");
}

function initBb2Editor() {
  $("bb2-pending-swap-banner")?.addEventListener("click", (e) => {
    if (!e.target.closest("#btn-bb2-apply-pending-swap")) return;
    let appliedCount = 0;
    let remainingEdits = [];
    const p = state.bb2.pendingMysterySwap;
    if (p?.receivedMon) {
      if (bb2ApplyMysterySwapToSave(p.gaveInfo, p.receivedMon)) {
        appliedCount += 1;
      }
    }
    const eco = state.locke.economy;
    const pendingEdits = Array.isArray(eco?.pendingBb2Edits) ? eco.pendingBb2Edits : [];
    for (const ed of pendingEdits) {
      const ok = bb2ApplyMonEditToSave(ed, {
        natureId: Number.isInteger(ed.natureId) ? ed.natureId : null,
        abilityName: ed.abilityName || "",
      });
      if (ok) appliedCount += 1;
      else remainingEdits.push(ed);
    }
    if (eco) {
      eco.pendingBb2Edits = remainingEdits;
      persistAndRefreshMeta();
    }
    renderBb2PendingSwapBanner();
    if (appliedCount > 0) {
      showUiToast(
        `💾 ${appliedCount} cambio(s) aplicados al Save BB2${remainingEdits.length ? ` (${remainingEdits.length} sin coincidencia)` : ""}. Descarga el .sav actualizado.`,
        "success",
        4000
      );
    } else {
      showUiToast("No se encontró coincidencia en el Save BB2 para los cambios pendientes.", "warn", 3600);
    }
  });
  // Menú superior estilo PKHeX (Archivo / Herramientas / Opciones)
  const closePkxMenus = () => {
    document.querySelectorAll(".pkx-menu.open").forEach((m) => m.classList.remove("open"));
  };
  document.addEventListener("click", (e) => {
    const menuBtn = e.target.closest(".pkx-menu-btn");
    if (menuBtn) {
      const parent = menuBtn.closest(".pkx-menu");
      const wasOpen = parent?.classList.contains("open");
      closePkxMenus();
      if (parent && !wasOpen) parent.classList.add("open");
      return;
    }
    if (!e.target.closest(".pkx-menu")) closePkxMenus();
  });

  $("pkx-window")?.addEventListener("click", (e) => {
    const toolBtn = e.target.closest("[data-pkx-tool]");
    if (toolBtn) {
      closePkxMenus();
      bb2SwitchSubtab(toolBtn.dataset.pkxTool);
      $("bb2-subtabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const expBtn = e.target.closest("[data-pkx-export]");
    if (expBtn) {
      $("btn-bb2-download")?.click();
    }
  });

  // Pestañas derechas PKHeX (Caja / Equipo / SAV)
  document.querySelectorAll("[data-pkx-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.pkxView || "box";
      state.bb2.rightView = view;
      if (view === "party") {
        state.bb2.activeBoxView = "party";
        state.bb2.selectedSlot = { box: "party", slot: 0 };
      } else if (view === "box") {
        const b = typeof state.bb2.lastBox === "number" ? state.bb2.lastBox : 0;
        state.bb2.activeBoxView = b;
        state.bb2.selectedSlot = { box: b, slot: 0 };
      }
      renderBb2BoxesPane();
    });
  });

  $("pkx-box-prev")?.addEventListener("click", () => {
    const cur = typeof state.bb2.lastBox === "number" ? state.bb2.lastBox : 0;
    const next = (cur + BB2_BOX_COUNT - 1) % BB2_BOX_COUNT;
    state.bb2.rightView = "box";
    state.bb2.lastBox = next;
    state.bb2.activeBoxView = next;
    state.bb2.selectedSlot = { box: next, slot: 0 };
    renderBb2BoxesPane();
  });

  $("pkx-box-next")?.addEventListener("click", () => {
    const cur = typeof state.bb2.lastBox === "number" ? state.bb2.lastBox : 0;
    const next = (cur + 1) % BB2_BOX_COUNT;
    state.bb2.rightView = "box";
    state.bb2.lastBox = next;
    state.bb2.activeBoxView = next;
    state.bb2.selectedSlot = { box: next, slot: 0 };
    renderBb2BoxesPane();
  });

  // Cambio de sub-pestaña dentro del editor
  $("bb2-subtabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-bb2-tab]");
    if (btn) bb2SwitchSubtab(btn.dataset.bb2Tab);
  });

  // Cargar ROM .nds opcional (persistida en IndexedDB)
  $("bb2-rom-input")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      bb2ShowToast("⏳ Leyendo textos y tablas de la ROM .nds…");
      const meta = await bb2ExtractLightRomMeta(file);
      state.bb2.romMeta = meta;
      await bb2SaveCachedRomMeta(meta);
      renderBb2Editor();
      if (state.bb2.save) bb2SyncMemoryToLocke();
      bb2ShowToast(`✅ ROM cargada y guardada en caché: ${meta.items.length} ítems · ${meta.moves.length} movs · ${meta.abilities.length} habilidades.`);
    } catch (err) {
      bb2ShowToast(`⚠️ Error leyendo ROM: ${err.message}`, true);
    }
  });

  $("bb2-rom-clear")?.addEventListener("click", async () => {
    await bb2ClearCachedRomMeta();
    state.bb2.romMeta = null;
    renderBb2Editor();
    bb2ShowToast("🗑️ Caché de ROM eliminada (usando Modo Base).");
  });

  // Recompensas rápidas
  $("bb2-pane-rewards")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-bb2-reward]");
    const save = state.bb2.save;
    if (!btn || !save) return;
    const preset = BB2_REWARD_PRESETS[btn.dataset.bb2Reward];
    if (!preset) return;
    try {
      if (preset.currency === "money") {
        save.money = save.money + preset.delta;
        bb2PushChange(`Recompensa: ${preset.label} (Total: ${save.money.toLocaleString("es-ES")} ₽)`);
      } else if (preset.currency === "bp") {
        save.bp = save.bp + preset.delta;
        bb2PushChange(`Recompensa: ${preset.label} (Total: ${save.bp} PB)`);
      } else {
        const pocket = bb2GuessVanillaPocket(preset.itemId);
        const res = save.addItemToPocket(pocket, preset.itemId, preset.qty);
        bb2PushChange(`Recompensa mochila: ${preset.label} (Total en bolsillo: ×${res.totalQty})`);
      }
      renderBb2RewardsPane();
    } catch (err) {
      bb2ShowToast(`⚠️ ${err.message}`, true);
    }
  });

  $("btn-bb2-apply-money")?.addEventListener("click", () => {
    const save = state.bb2.save;
    if (!save) return;
    save.money = Number($("bb2-money-input").value) || 0;
    bb2PushChange(`Dinero actualizado a ${save.money.toLocaleString("es-ES")} ₽`);
    renderBb2RewardsPane();
  });

  $("btn-bb2-apply-bp")?.addEventListener("click", () => {
    const save = state.bb2.save;
    if (!save) return;
    save.bp = Number($("bb2-bp-input").value) || 0;
    bb2PushChange(`Puntos de Batalla actualizados a ${save.bp} PB`);
    renderBb2RewardsPane();
  });

  // Castigo: quitar objeto equipado (A la Basura / Venta Forzosa)
  const stripPartyItemAt = (slotIdx, labelPrefix) => {
    const save = state.bb2.save;
    if (!save) return;
    const party = save.getParty();
    const pk = party[slotIdx];
    if (!pk || pk.isEmpty || !pk.heldItem) {
      bb2ShowToast("⚠️ Ese Pokémon no lleva ningún objeto equipado.", true);
      return;
    }
    const oldItem = bb2ItemDisplayName(pk.heldItem);
    const spName = bb2SpeciesDisplayName(pk.species, bb2ResolvePokeFromRomId(pk.species));
    pk.heldItem = 0;
    party[slotIdx] = pk;
    save.setParty(party);
    bb2PushChange(`${labelPrefix}: retirado ${oldItem} de ${spName} (Equipo slot ${slotIdx + 1})`);
    renderBb2RewardsPane();
  };

  $("btn-bb2-strip-selected")?.addEventListener("click", () => {
    const rawIdx = $("bb2-punish-item-select")?.value;
    if (rawIdx === "" || rawIdx === undefined) {
      bb2ShowToast("⚠️ Ningún Pokémon del equipo lleva objeto equipado.", true);
      return;
    }
    stripPartyItemAt(Number(rawIdx), "Objeto retirado");
  });

  $("btn-bb2-strip-random")?.addEventListener("click", () => {
    const save = state.bb2.save;
    if (!save) return;
    const indices = [];
    save.getParty().forEach((pk, idx) => {
      if (!pk.isEmpty && pk.heldItem) indices.push(idx);
    });
    if (!indices.length) {
      bb2ShowToast("⚠️ Ningún Pokémon de tu equipo lleva objeto para retirar.", true);
      return;
    }
    const pick = indices[Math.floor(Math.random() * indices.length)];
    stripPartyItemAt(pick, "Carta A la Basura");
  });

  // Castigo: Tragedia (sortear + confirmar liberar de caja)
  $("btn-bb2-tragedy-roll")?.addEventListener("click", () => {
    const save = state.bb2.save;
    if (!save) return;
    const occupied = [];
    for (let b = 0; b < BB2_BOX_COUNT; b++) {
      for (let s = 0; s < BB2_BOX_SLOTS; s++) {
        const pk = save.getBoxMon(b, s);
        if (!pk.isEmpty) occupied.push({ box: b, slot: s, pk });
      }
    }
    if (!occupied.length) {
      bb2ShowToast("⚠️ Todas las cajas del PC están vacías.", true);
      return;
    }
    const chosen = occupied[Math.floor(Math.random() * occupied.length)];
    const poke = bb2ResolvePokeFromRomId(chosen.pk.species);
    state.bb2.pendingTragedyTarget = {
      box: chosen.box,
      slot: chosen.slot,
      speciesName: bb2SpeciesDisplayName(chosen.pk.species, poke),
      spriteUrl: poke ? getSpriteUrls(poke, chosen.pk.isShiny, false)[0] : "",
      level: bb2GetMonLevel(chosen.pk),
      boxLabel: `${save.boxName(chosen.box)} (Caja ${chosen.box + 1})`,
    };
    renderBb2RewardsPane();
  });

  $("btn-bb2-tragedy-confirm")?.addEventListener("click", () => {
    const save = state.bb2.save;
    const target = state.bb2.pendingTragedyTarget;
    if (!save || !target) return;
    save.setBoxMon(target.box, target.slot, null);
    state.bb2.pendingTragedyTarget = null;
    bb2PushChange(`Carta Tragedia: liberado ${target.speciesName} Nv.${target.level} de ${target.boxLabel}`);
    renderBb2RewardsPane();
  });

  // Mochila
  $("bb2-pocket-tabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-bb2-pocket]");
    if (!btn) return;
    state.bb2.activePocket = Number(btn.dataset.bb2Pocket) || 0;
    renderBb2BagPane();
  });

  $("bb2-bag-search")?.addEventListener("input", renderBb2BagPane);

  $("btn-bb2-bag-add")?.addEventListener("click", () => {
    const save = state.bb2.save;
    const itemSel = $("bb2-bag-item-select");
    if (!save || !itemSel?.value) return;
    const itemId = parseInt(itemSel.value, 10) || 0;
    const opt = itemSel.selectedOptions?.[0];
    const pocket = opt ? (parseInt(opt.dataset.pocket, 10) || 0) : bb2GuessVanillaPocket(itemId);
    const qty = Math.max(1, parseInt($("bb2-bag-qty")?.value || "1", 10) || 1);
    try {
      const res = save.addItemToPocket(pocket, itemId, qty);
      state.bb2.activePocket = pocket;
      bb2PushChange(`Mochila (${BB2_POCKETS[pocket].nameEs}): +${qty} ${bb2ItemDisplayName(itemId)} (total ×${res.totalQty})`);
      renderBb2BagPane();
    } catch (err) {
      bb2ShowToast(`⚠️ ${err.message}`, true);
    }
  });

  $("bb2-bag-list")?.addEventListener("change", (e) => {
    const inp = e.target.closest("[data-bag-qty]");
    const save = state.bb2.save;
    if (!inp || !save) return;
    const idx = Number(inp.dataset.bagQty);
    const p = state.bb2.activePocket;
    const entries = save.getPocket(p);
    if (!entries[idx]) return;
    entries[idx][1] = Math.max(1, Math.min(BB2_POCKETS[p].maxQty, parseInt(inp.value, 10) || 1));
    save.setPocket(p, entries);
    bb2PushChange(`Actualizada cantidad de ${bb2ItemDisplayName(entries[idx][0])} a ×${entries[idx][1]}`);
  });

  $("bb2-bag-list")?.addEventListener("click", (e) => {
    const del = e.target.closest("[data-bag-del]");
    const save = state.bb2.save;
    if (!del || !save) return;
    const idx = Number(del.dataset.bagDel);
    const p = state.bb2.activePocket;
    const entries = save.getPocket(p);
    const removed = entries.splice(idx, 1)[0];
    if (!removed) return;
    save.setPocket(p, entries);
    bb2PushChange(`Eliminado ${bb2ItemDisplayName(removed[0])} de ${BB2_POCKETS[p].nameEs}`);
    renderBb2BagPane();
  });

  // Equipo y Cajas (40)
  $("bb2-box-select")?.addEventListener("change", (e) => {
    const b = Math.max(0, Math.min(BB2_BOX_COUNT - 1, Number(e.target.value) || 0));
    state.bb2.rightView = "box";
    state.bb2.lastBox = b;
    state.bb2.activeBoxView = b;
    state.bb2.selectedSlot = { box: b, slot: 0 };
    renderBb2BoxesPane();
  });

  $("bb2-slot-grid")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-bb2-slot]");
    if (!card) return;
    state.bb2.selectedSlot = {
      box: state.bb2.activeBoxView,
      slot: Number(card.dataset.bb2Slot) || 0,
    };
    renderBb2BoxesPane();
  });

  // Inyector Rápido + Showdown
  $("bb2-inject-dest")?.addEventListener("change", bb2ToggleInjectDestFields);
  $("bb2-inj-search")?.addEventListener("input", bb2PopulateInjectQuickDropdowns);
  $("bb2-inj-species")?.addEventListener("change", bb2SyncInjectSpeciesDefaults);

  $("btn-bb2-inj-create")?.addEventListener("click", () => {
    const save = state.bb2.save;
    if (!save) return;
    try {
      const romSp = parseInt($("bb2-inj-species")?.value || "25", 10) || 25;
      const poke = bb2ResolvePokeFromRomId(romSp);
      const info = bb2GetPersonalInfo(romSp, 0, poke);
      const pk = save.createTemplateMon();
      pk.species = romSp;
      pk.form = 0;
      const level = Math.max(1, Math.min(100, parseInt($("bb2-inj-level")?.value || "25", 10) || 25));

      const nickVal = ($("bb2-inj-nick")?.value || "").trim();
      const defaultName = bb2SpeciesDisplayName(romSp, poke);
      if (nickVal && nickVal.toUpperCase() !== defaultName.toUpperCase()) {
        pk.nickname = nickVal.slice(0, 10);
        pk.isNicknamed = true;
      } else {
        pk.nickname = defaultName.slice(0, 10);
        pk.isNicknamed = false;
      }

      pk.heldItem = parseInt($("bb2-inj-item")?.value || "0", 10) || 0;
      const abId = parseInt($("bb2-inj-ability")?.value || "1", 10) || 1;
      pk.ability = abId;
      pk.hiddenAbility = info.abilities?.[2] === abId && info.abilities?.[0] !== abId && info.abilities?.[1] !== abId;
      pk.nature = parseInt($("bb2-inj-nature")?.value || "0", 10) || 0;

      for (let m = 0; m < 4; m++) {
        const mvId = parseInt($(`bb2-inj-m${m + 1}`)?.value || "0", 10) || 0;
        pk.setMove(m, mvId);
        pk.setPP(m, bb2MoveMaxPP(mvId));
      }

      const ivMode = $("bb2-inj-ivs-mode")?.value || "random";
      for (let i = 0; i < 6; i++) {
        pk.setEV(i, 0);
        pk.setIV(i, ivMode === "31" ? 31 : ivMode === "zero" ? 0 : Math.floor(Math.random() * 32));
      }
      if ($("bb2-inj-shiny")?.checked) pk.makeShiny();

      bb2PlaceMonIntoSave(pk, level, poke);
    } catch (err) {
      bb2ShowToast(`⚠️ ${err.message}`, true);
    }
  });

  $("btn-bb2-inj-showdown")?.addEventListener("click", () => {
    const save = state.bb2.save;
    const rawTxt = ($("bb2-inject-showdown")?.value || "").trim();
    if (!save || !rawTxt) {
      bb2ShowToast("⚠️ Pega primero un set Showdown válido.", true);
      return;
    }
    try {
      const sets = parseShowdownText(rawTxt, getSaveParserContext());
      if (!sets.length) {
        bb2ShowToast("⚠️ No se pudo reconocer ningún Pokémon en el texto pegado.", true);
        return;
      }
      const set = sets[0];
      const poke = state.byId.get(set.speciesId);
      if (!poke) {
        bb2ShowToast("⚠️ Especie no encontrada en el catálogo.", true);
        return;
      }
      const romSp = bb2NatDexToRom(poke.num);
      const info = bb2GetPersonalInfo(romSp, 0, poke);
      const pk = save.createTemplateMon();
      pk.species = romSp;
      pk.form = 0;
      const level = Math.max(1, Math.min(100, Number(set.level) || 50));

      const defaultName = bb2SpeciesDisplayName(romSp, poke);
      if (set.nickname && set.nickname.toUpperCase() !== defaultName.toUpperCase()) {
        pk.nickname = set.nickname.slice(0, 10);
        pk.isNicknamed = true;
      } else {
        pk.nickname = defaultName.slice(0, 10);
        pk.isNicknamed = false;
      }

      let itemId = 0;
      if (set.item && set.item !== "none") {
        const itObj = state.itemsById.get(set.item);
        if (itObj?.g45) itemId = itObj.g45;
        else if (state.bb2.romMeta?.items) {
          const cleanIt = cleanLookupKey(itObj?.name || set.item);
          const idx = state.bb2.romMeta.items.findIndex((n) => cleanLookupKey(n) === cleanIt);
          if (idx > 0) itemId = idx;
        }
      }
      pk.heldItem = itemId;

      let abId = info.abilities?.[0] || 1;
      if (set.ability) {
        const cleanAb = cleanLookupKey(set.ability);
        if (state.bb2.romMeta?.abilities) {
          const idx = state.bb2.romMeta.abilities.findIndex((n) => cleanLookupKey(n) === cleanAb);
          if (idx > 0) abId = idx;
        } else {
          const abObj = state.abilitiesByClean.get(cleanAb);
          if (abObj?.num) abId = abObj.num;
        }
      }
      pk.ability = abId;
      pk.hiddenAbility = info.abilities?.[2] === abId && info.abilities?.[0] !== abId && info.abilities?.[1] !== abId;
      pk.nature = Number(set.nature) || 0;

      const mvCatalog = state.bb2.romMeta?.moves;
      for (let m = 0; m < 4; m++) {
        const mid = set.moves?.[m];
        let romMv = 0;
        if (mid) {
          const mvObj = state.movesById.get(mid);
          if (mvCatalog && mvObj) {
            const idx = mvCatalog.findIndex((n) => cleanLookupKey(n) === cleanLookupKey(mvObj.name));
            if (idx > 0) romMv = idx;
          }
          if (!romMv && mvObj?.num && mvObj.num <= 559) romMv = mvObj.num;
        }
        pk.setMove(m, romMv);
        pk.setPP(m, bb2MoveMaxPP(romMv));
      }

      for (const r of BB2_PK5_STAT_ROWS) {
        pk.setIV(r.pkIdx, Number(set.ivs?.[r.key] ?? 31));
        pk.setEV(r.pkIdx, Number(set.evs?.[r.key] ?? 0));
      }
      if (set.isShiny) pk.makeShiny();

      bb2PlaceMonIntoSave(pk, level, poke);
    } catch (err) {
      bb2ShowToast(`⚠️ ${err.message}`, true);
    }
  });

  // Descargar Save Re-sellado
  $("btn-bb2-download")?.addEventListener("click", () => {
    const save = state.bb2.save;
    if (!save) return;
    try {
      const outBytes = save.build();
      const dlName = state.bb2.fileName || "Boundless Black 2.sav";
      const blob = new Blob([outBytes], { type: "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = dlName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      state.bb2.changeCount = 0;
      renderBb2HeaderBadges();
      bb2ShowToast(`💾 Descargado "${dlName}" con sello SHA-256 y CRC-16 válidos. Cierra el emulador antes de reemplazarlo.`);
    } catch (err) {
      bb2ShowToast(`⚠️ Error al re-sellar el save: ${err.message}`, true);
    }
  });
}

async function loadDatasets() {
  if (window.__POKEDATA_BUNDLE__) {
    return window.__POKEDATA_BUNDLE__;
  }
  const [pokeRes, chartRes, movesRes, itemsRes, abilitiesRes] = await Promise.all([
    fetch("data/pokemon.json"),
    fetch("data/typechart.json"),
    fetch("data/moves.json"),
    fetch("data/items.json"),
    fetch("data/abilities.json"),
  ]);
  return {
    pokemon: await pokeRes.json(),
    typeChart: await chartRes.json(),
    moves: await movesRes.json(),
    items: await itemsRes.json(),
    abilities: await abilitiesRes.json(),
  };
}

function cleanLookupKey(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

async function init() {
  try {
    const bundle = await loadDatasets();
    state.typeChart = bundle.typeChart;
    state.pokemon = indexPokemon(bundle.pokemon);
    state.byId = new Map(state.pokemon.map((p) => [p.id, p]));
    state.byNum = new Map();
    for (const p of state.pokemon) {
      if (p.formCategory === "base" && !state.byNum.has(p.num)) {
        state.byNum.set(p.num, p);
      }
    }

    state.moves = indexMoves(bundle.moves || []);
    state.movesById = new Map(state.moves.map((m) => [m.id, m]));
    state.movesByNum = new Map(state.moves.map((m) => [m.num, m]));

    state.items = indexItems(bundle.items || []);
    state.itemsById = new Map();
    state.itemsByG3 = new Map();
    state.itemsByG45 = new Map();
    state.itemsByClean = new Map();
    for (const it of state.items) {
      state.itemsById.set(it.id, it);
      if (it.g3) state.itemsByG3.set(it.g3, it);
      if (it.g45) state.itemsByG45.set(it.g45, it);
      state.itemsByClean.set(it.id, it);
      state.itemsByClean.set(cleanLookupKey(it.name), it);
      if (it.nameEs) state.itemsByClean.set(cleanLookupKey(it.nameEs), it);
    }
    const extraItemAliases = {
      bandafocus: "focussash",
      mineralevolutivo: "eviolite",
      gafaselegidas: "choicespecs",
      cintaelegida: "choiceband",
      panueloelegido: "choicescarf",
      cascoespina: "rockyhelmet",
      cascodentado: "rockyhelmet",
      chalecoasalto: "assaultvest",
      botasgruesas: "heavydutyboots",
      segurodebilidad: "weaknesspolicy",
      vidasfera: "lifeorb",
      restos: "leftovers",
      lodonegro: "blacksludge",
    };
    for (const [alias, targetId] of Object.entries(extraItemAliases)) {
      const targetObj = state.itemsById.get(targetId);
      if (targetObj && !state.itemsByClean.has(alias)) {
        state.itemsByClean.set(alias, targetObj);
      }
    }

    state.abilities = indexAbilities(bundle.abilities || []);
    state.abilitiesByNum = new Map();
    state.abilitiesByClean = new Map();
    for (const ab of state.abilities) {
      state.abilitiesByNum.set(ab.num, ab);
      state.abilitiesByClean.set(ab.id, ab);
      state.abilitiesByClean.set(cleanLookupKey(ab.name), ab);
      if (ab.nameEs) state.abilitiesByClean.set(cleanLookupKey(ab.nameEs), ab);
    }

    $("dataset-badge").textContent = `${state.pokemon.length.toLocaleString("es-ES")} formas · ${state.moves.length} movs`;
    $("loading-banner").classList.add("hidden");
    $("catalog-section").classList.remove("hidden");

    populateAllSelects();
    initTypeChartModal();
    bindEvents();
    initFirebaseRoomControls();
    initArenaShowdown();
    initCardsTab();
    initEconomyTimers();
    state.bb2.romMeta = await bb2LoadCachedRomMeta();
    initBb2Editor();
    persistAndRefreshMeta();

    // Default combat references
    state.combat.spdRival = state.byId.get("garchomp") || state.pokemon[0];
    state.combat.dmgAtk = state.byId.get("charizard") || state.pokemon[0];
    state.combat.dmgDef = state.byId.get("venusaur") || state.pokemon[0];
    $("dmg-move-type").value = "Fire";
    $("dmg-def-type1").value = "Grass";
    $("dmg-def-type2").value = "Poison";

    const initialHash = location.hash.replace(/^#/, "");
    const initialId = state.byId.has(initialHash) ? initialHash : "bulbasaur";
    selectPokemon(initialId, false);
    renderCatalog();

    const validTabs = ["home", "changelog", "champions", "dashboard", "pokedex", "team", "tracker", "guide", "combat", "arena", "cards", "economy", "social", "save"];
    const urlParams = new URLSearchParams(location.search);
    const requestedTab = (urlParams.get("tab") || "").trim().toLowerCase();
    if (urlParams.get("room")) {
      switchTab("social");
    } else if (requestedTab && validTabs.includes(requestedTab)) {
      switchTab(requestedTab);
    } else if (state.byId.has(initialHash)) {
      switchTab("pokedex");
    } else {
      let target = "home";
      try {
        const savedTab = localStorage.getItem("pokedata_active_tab");
        if (savedTab && validTabs.includes(savedTab)) target = savedTab;
      } catch {}
      switchTab(target);
    }

    // Test hook for automated verification
    window.__POKEDATA_APP__ = {
      state,
      CLOUD_CONFIG,
      isFileSystemAccessSupported,
      getAutoSyncStatus: () => (state.autoSync ? state.autoSync.getStatus() : null),
      renderEconomyTab,
      recordLockeEvent,
      renderFirebaseRoom,
      renderSocialTab,
      parseSaveBinary,
      handleSaveBuffer,
      parseShowdownText,
      calcSpeedCheck,
      calcLockeDamage,
      getSaveParserContext,
      createShowdownBattleSession,
      playArenaMoveAnimation,
      handleFirebaseBattleSync,
      sanitizeForFirebase,
      Bb2SaveFile,
      isBoundlessBlack2Buffer,
      bb2BuildCurrentSave: () => (state.bb2.save ? state.bb2.save.build() : null),
    };
  } catch (err) {
    $("loading-banner").textContent =
      "Error cargando los datos. Usa server.py o abre dist/pokedata-locke.html.";
    console.error(err);
  }
}

init();
