(() => {
  "use strict";

  const TOKEN = document.querySelector('meta[name="pd-token"]')?.content || "";

  const ACCENT_SWATCHES = [
    "#3b82f6", "#06b6d4", "#0ea5e9", "#6366f1",
    "#8b5cf6", "#a855f7", "#d946ef", "#ec4899",
    "#f43f5e", "#f97316", "#f59e0b", "#eab308",
    "#b45309", "#78552b", "#64748b", "#475569",
  ];

  const POCKETS = [
    { key: "items",    label: "Objetos",     color: "#94a3b8", icon: "🎒", empty: "Sin objetos todavía" },
    { key: "medicine", label: "Medicinas",   color: "#22c55e", icon: "💊", empty: "Sin medicinas todavía" },
    { key: "pokeballs",label: "Poké Balls",  color: "#f97316", icon: "🔴", empty: "Sin Poké Balls todavía" },
    { key: "battle",   label: "Batalla",     color: "#eab308", icon: "⚔️", empty: "Sin objetos de batalla todavía" },
    { key: "berries",  label: "Bayas",       color: "#ef4444", icon: "🍒", empty: "Sin bayas todavía" },
    { key: "tms",      label: "MT y MO",     color: "#38bdf8", icon: "💿", empty: "Sin MTs ni MOs todavía" },
    { key: "nuzlocke", label: "Nuzlocke",    color: "#8b5cf6", icon: "🔒", empty: "Sin objetos Nuzlocke todavía" },
  ];

  const ITEM_SPRITE_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/";

  const ITEM_SPRITE_SLUGS = {
    amuletcoin: "amulet-coin", heartscale: "heart-scale",
    venusaurite: "venusaurite", blastoisinite: "blastoisinite", scizorite: "scizorite",
    heracronite: "heracronite", houndoominite: "houndoominite", charizarditex: "charizardite-x",
    charizarditey: "charizardite-y", alakazite: "alakazite", gengarite: "gengarite",
    kangaskhanite: "kangaskhanite", aggronite: "aggronite", pinsirite: "pinsirite",
    medichamite: "medichamite", banettite: "banettite", absolite: "absolite",
    gyaradosite: "gyaradosite", aerodactylite: "aerodactylite", garchompite: "garchompite",
    abomasite: "abomasite", ampharosite: "ampharosite", tyranitarite: "tyranitarite",
    blazikenite: "blazikenite", gardevoirite: "gardevoirite", mawilite: "mawilite",
    manectite: "manectite", lucarionite: "lucarionite",
    ppup: "pp-up", rarecandy_x5: "rare-candy", abilitypatch: "ability-patch",
    abilitypatch_nerfed: "ability-patch", abilitycapsule: "ability-capsule",
    abilitycapsule_nerfed: "ability-capsule",
    lonelymint: "lonely-mint", bravemint: "brave-mint", adamantmint: "adamant-mint",
    naughtymint: "naughty-mint", boldmint: "bold-mint", relaxedmint: "relaxed-mint",
    impishmint: "impish-mint", laxmint: "lax-mint", timidmint: "timid-mint",
    hastymint: "hasty-mint", seriousmint: "serious-mint", jollymint: "jolly-mint",
    naivemint: "naive-mint", modestmint: "modest-mint", mildmint: "mild-mint",
    quietmint: "quiet-mint", rashmint: "rash-mint", calmmint: "calm-mint",
    gentlemint: "gentle-mint", sassymint: "sassy-mint", carefulmint: "careful-mint",
    masterball: "master-ball", ultraball_x5: "ultra-ball", quickball_x5: "quick-ball",
    lifeorb_shop: "life-orb", lifeorb: "life-orb", leftovers_shop: "leftovers",
    leftovers: "leftovers", choicescarf_shop: "choice-scarf", choicescarf: "choice-scarf",
    focussash_shop: "focus-sash", focussash: "focus-sash",
    muscleband: "muscle-band", wiseglasses: "wise-glasses", expertbelt: "expert-belt",
    lightclay: "light-clay", blacksludge: "black-sludge", shellbell: "shell-bell",
    quickclaw: "quick-claw", scope_lens: "scope-lens", scopelens: "scope-lens",
    whiteherb: "white-herb", mentalherb: "mental-herb", rockyhelmet: "rocky-helmet",
    eviolite: "eviolite", airballoon: "air-balloon", flameorb: "flame-orb",
    toxicorb: "toxic-orb", weaknesspolicy: "weakness-policy", assaultvest: "assault-vest",
    safetygoggles: "safety-goggles", choiceband: "choice-band", choicespecs: "choice-specs",
    heavydutyboots: "heavy-duty-boots", loadeddice: "loaded-dice", clearamulet: "clear-amulet",
    covertcloak: "covert-cloak", boosterenergy: "booster-energy",
    sitrusberry_x5: "sitrus-berry", sitrusberry: "sitrus-berry",
    lumberry_x5: "lum-berry", lumberry: "lum-berry",
    pechaberry_x5: "pecha-berry", pechaberry: "pecha-berry",
    firestone: "fire-stone", waterstone: "water-stone", thunderstone: "thunder-stone",
    leafstone: "leaf-stone", moonstone: "moon-stone", sunstone: "sun-stone",
    shinystone: "shiny-stone", duskstone: "dusk-stone", dawnstone: "dawn-stone",
    ovalstone: "oval-stone", metalcoat: "metal-coat", kingsrock: "kings-rock",
    dragonscale: "dragon-scale", upgrade: "up-grade", dubiousdisc: "dubious-disc",
    protector: "protector", electirizer: "electirizer", magmarizer: "magmarizer",
    reapercloth: "reaper-cloth", razorclaw: "razor-claw", razorfang: "razor-fang",
    prismscale: "prism-scale",
    random_tm_disk: "tm-normal", random_tm: "tm-psychic", bicycle: "bicycle",
    shinycharm: "shiny-charm", random_mint: "serious-mint", choice_mint: "adamant-mint",
    random_comp: "expert-belt", choice_comp_common: "muscle-band",
    choice_comp_rare: "leftovers", choice_comp_leg: "life-orb", choice_evo: "shiny-stone",
    extra_capture: "premier-ball", revive_mon: "max-revive", random_egg: "mystery-egg",
    spin_voucher: "coin-case", token_general: "pass-orb", token_direct: "linking-cord",
    token_mystery: "pal-pad",
  };

  const BB2_ID_SPRITE_SLUGS = {
    1: "master-ball", 2: "ultra-ball", 15: "quick-ball", 50: "rare-candy", 51: "pp-up",
    80: "sun-stone", 81: "moon-stone", 82: "fire-stone", 83: "thunder-stone", 84: "water-stone",
    85: "leaf-stone", 93: "heart-scale", 107: "shiny-stone", 108: "dusk-stone", 109: "dawn-stone",
    110: "oval-stone", 151: "pecha-berry", 157: "lum-berry", 158: "sitrus-berry",
    214: "white-herb", 217: "quick-claw", 219: "mental-herb", 220: "choice-band",
    221: "kings-rock", 223: "amulet-coin", 232: "scope-lens", 233: "metal-coat",
    234: "leftovers", 235: "dragon-scale", 252: "up-grade", 253: "shell-bell",
    266: "muscle-band", 267: "wise-glasses", 268: "expert-belt", 269: "light-clay",
    270: "life-orb", 272: "toxic-orb", 273: "flame-orb", 275: "focus-sash",
    281: "black-sludge", 287: "choice-scarf", 297: "choice-specs", 321: "protector",
    322: "electirizer", 323: "magmarizer", 324: "dubious-disc", 325: "reaper-cloth",
    326: "razor-claw", 327: "razor-fang", 537: "prism-scale", 538: "eviolite",
    540: "rocky-helmet", 541: "air-balloon", 632: "shiny-charm",
    639: "gengarite", 640: "gardevoirite", 641: "ampharosite", 642: "venusaurite",
    643: "charizardite-x", 644: "blastoisinite", 647: "blazikenite", 648: "medichamite",
    649: "houndoominite", 650: "aggronite", 651: "banettite", 652: "tyranitarite",
    653: "scizorite", 654: "pinsirite", 655: "aerodactylite", 656: "lucarionite",
    657: "abomasite", 658: "kangaskhanite", 659: "gyaradosite", 660: "absolite",
    661: "charizardite-y", 662: "alakazite", 663: "heracronite", 664: "mawilite",
    665: "manectite", 666: "garchompite",
    742: "booster-energy",
    749: "lonely-mint", 750: "adamant-mint", 751: "naughty-mint", 752: "brave-mint",
    753: "bold-mint", 754: "impish-mint", 755: "lax-mint", 756: "relaxed-mint",
    757: "modest-mint", 758: "mild-mint", 759: "rash-mint", 760: "quiet-mint",
    761: "calm-mint", 762: "gentle-mint", 763: "careful-mint", 764: "sassy-mint",
    765: "timid-mint", 766: "hasty-mint", 767: "jolly-mint", 768: "naive-mint",
    769: "serious-mint", 770: "ability-capsule", 771: "ability-patch",
    813: "assault-vest", 814: "heavy-duty-boots", 815: "weakness-policy", 816: "safety-goggles",
  };

  const BB2_CANONICAL_ID_BY_KEY = {
    lonelymint: 749, adamantmint: 750, naughtymint: 751, bravemint: 752,
    boldmint: 753, impishmint: 754, laxmint: 755, relaxedmint: 756,
    modestmint: 757, mildmint: 758, rashmint: 759, quietmint: 760,
    calmmint: 761, gentlemint: 762, carefulmint: 763, sassymint: 764,
    timidmint: 765, hastymint: 766, jollymint: 767, naivemint: 768,
    seriousmint: 769,
    abilitycapsule: 770, abilitycapsule_nerfed: 770,
    abilitypatch: 771, abilitypatch_nerfed: 771,
    boosterenergy: 742, assaultvest: 813, heavydutyboots: 814,
    weaknesspolicy: 815, safetygoggles: 816,
    gengarite: 639, gardevoirite: 640, ampharosite: 641, venusaurite: 642,
    charizarditex: 643, blastoisinite: 644, blazikenite: 647, medichamite: 648,
    houndoominite: 649, aggronite: 650, banettite: 651, tyranitarite: 652,
    scizorite: 653, pinsirite: 654, aerodactylite: 655, lucarionite: 656,
    abomasite: 657, kangaskhanite: 658, gyaradosite: 659, absolite: 660,
    charizarditey: 661, alakazite: 662, heracronite: 663, mawilite: 664,
    manectite: 665, garchompite: 666,
  };

  function resolveEntryBb2Id(it) {
    if (!it || it.used || it.webOnly) return 0;
    const act = String(it.action || "bag");
    const revId = it.opened && it.revealed ? String(it.revealed.id || "") : "";
    const key = String(it.itemId || "");
    if (["choose", "open_random", "open_tm", "open_egg"].includes(act)) {
      if (!it.opened) return 0;
      if (revId && BB2_CANONICAL_ID_BY_KEY[revId]) return BB2_CANONICAL_ID_BY_KEY[revId];
      return Number(it.revealed?.bb2ItemId || 0);
    }
    if (revId && BB2_CANONICAL_ID_BY_KEY[revId]) return BB2_CANONICAL_ID_BY_KEY[revId];
    if (key && BB2_CANONICAL_ID_BY_KEY[key]) return BB2_CANONICAL_ID_BY_KEY[key];
    return Number(it.bb2ItemId || 0);
  }

  function getItemSpriteUrl(it) {
    if (!it || typeof it !== "object") return "";
    if (it.opened && it.revealed && typeof it.revealed === "object") {
      if (it.revealed.type) return `${ITEM_SPRITE_BASE}tm-${String(it.revealed.type).toLowerCase()}.png`;
      if (it.revealed.id && ITEM_SPRITE_SLUGS[it.revealed.id]) {
        return `${ITEM_SPRITE_BASE}${ITEM_SPRITE_SLUGS[it.revealed.id]}.png`;
      }
    }
    if (it.type) return `${ITEM_SPRITE_BASE}tm-${String(it.type).toLowerCase()}.png`;
    const key = it.itemId || it.shopId || it.id || "";
    if (key && ITEM_SPRITE_SLUGS[key]) return `${ITEM_SPRITE_BASE}${ITEM_SPRITE_SLUGS[key]}.png`;
    const bb2Id = Number(it.revealed?.bb2ItemId || it.bb2ItemId || 0);
    if (bb2Id && BB2_ID_SPRITE_SLUGS[bb2Id]) return `${ITEM_SPRITE_BASE}${BB2_ID_SPRITE_SLUGS[bb2Id]}.png`;
    return "";
  }

  const RANDOMIZER_TABS = [
    { id: "traits",   label: "Características" },
    { id: "starters", label: "Iniciales y Estáticos" },
    { id: "moves",    label: "Movimientos" },
    { id: "trainers", label: "Pokémon Rivales" },
    { id: "wild",     label: "Pokémon Salvajes" },
    { id: "tms",      label: "MT/MO y Tutores" },
    { id: "items",    label: "Objetos" },
    { id: "misc",     label: "Miscelánea" },
  ];

  const PRESETS = {
    "": null,
    classic: {
      baseStats: "unchanged", types: "unchanged", abilities: "random", twoAbilities: true,
      noWonderGuard: true, followEvos: true, banBadAbilities: true, fixImpossibleEvos: true,
      impossibleLevel: 37, startersMode: "random3stage", wildMode: "random", trainersMode: "random",
      tmsMode: "random", fieldItems: "random", fasterText: true,
    },
    chaos: {
      baseStats: "random", types: "randomFull", abilities: "random", twoAbilities: true,
      noWonderGuard: false, followEvos: false, banBadAbilities: false, fixImpossibleEvos: true,
      impossibleLevel: 35, startersMode: "randomAny", wildMode: "randomArea", trainersMode: "randomFull",
      tmsMode: "random", movesMode: "random", fieldItems: "random", fasterText: true,
    },
    balanced: {
      baseStats: "shuffle", types: "randomEvos", abilities: "random", twoAbilities: true,
      noWonderGuard: true, followEvos: true, banTrapping: true, banBadAbilities: true,
      fixImpossibleEvos: true, impossibleLevel: 40, startersMode: "similarBst",
      wildMode: "similarBst", trainersMode: "similarBst", tmsMode: "compat", fieldItems: "random",
      fasterText: true,
    },
    wildTrainers: {
      baseStats: "unchanged", types: "unchanged", abilities: "unchanged",
      wildMode: "random", trainersMode: "random", startersMode: "unchanged",
      tmsMode: "unchanged", fieldItems: "unchanged", fasterText: true,
    },
  };

  const DEFAULT_RAND_CFG = {
    mode: "new",
    romPath: "",
    romOutPath: "",
    preset: "",
    seed: "",
    baseStats: "unchanged",
    updateStatsGen: false,
    standardizeExp: false,
    types: "unchanged",
    forceDualType: false,
    abilities: "random",
    noWonderGuard: false,
    followEvos: false,
    banTrapping: false,
    mergeDupes: false,
    followMegas: false,
    banNegative: false,
    twoAbilities: true,
    banBadAbilities: false,
    evos: "unchanged",
    fixImpossibleEvos: true,
    impossibleLevel: 37,
    easierEvos: true,
    easierLevel: 40,
    removeTimeEvos: true,
    startersMode: "random3stage",
    staticMode: "random",
    movesMode: "unchanged",
    movesetPower: false,
    trainersMode: "random",
    rivalStarterCarry: true,
    wildMode: "random",
    wildCatchRate: false,
    tmsMode: "random",
    tutorMode: "unchanged",
    fieldItems: "random",
    banBadItems: true,
    fasterText: true,
    nationalDexPatch: false,
  };

  const EMU_LINKS = [
    { id: "mgba", name: "mGBA", sub: "GBA (.gba · .sav)", url: "https://mgba.io/downloads.html" },
    { id: "melonds", name: "melonDS", sub: "DS (.nds · .sav / .dsv)", url: "https://melonds.kuribo64.net/downloads.php" },
    { id: "desmume", name: "DeSmuME", sub: "DS (.nds · .dsv)", url: "https://desmume.org/download/" },
    { id: "azahar", name: "Azahar", sub: "3DS (.3ds / .cci)", url: "https://github.com/azahar-emu/azahar/releases" },
    { id: "switch", name: "Ryujinx / Switch", sub: "Switch (.nsp / .xci)", url: "https://github.com/Ryubing/Stable-Releases/releases" },
  ];

  const AVATARS = [
    "darkrai", "infernape", "pikachu", "charizard", "gengar", "lucario",
    "garchomp", "greninja", "gardevoir", "scizor", "tyranitar", "dragonite",
    "umbreon", "mimikyu", "meowscarada", "rayquaza",
  ];

  const S = {
    view: "home",
    state: null,
    libFilter: "ALL",
    invSearch: "",
    invPocket: "all",
    invOpen: new Set(POCKETS.map((p) => p.key)),
    invSelected: new Set(),
    randTab: "traits",
    randCfg: { ...DEFAULT_RAND_CFG },
    openAccordions: new Set(["accent", "conn"]),
    howToOpen: true,
    audioCtx: null,
    pollTimer: null,
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function playUiBeep(freq = 540, dur = 0.045) {
    if (!S.state?.session?.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!S.audioCtx) S.audioCtx = new AC();
      const osc = S.audioCtx.createOscillator();
      const gain = S.audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.035, S.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, S.audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(S.audioCtx.destination);
      osc.start();
      osc.stop(S.audioCtx.currentTime + dur);
    } catch {}
  }

  function toast(msg, kind = "ok") {
    const wrap = $("#toast-container");
    const el = document.createElement("div");
    el.className = `toast is-${kind}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  async function apiGet(path) {
    const res = await fetch(path, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function apiPost(path, body = {}) {
    const res = await fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-PD-Token": TOKEN,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function hexLuminance(hex) {
    const c = String(hex || "#3b82f6").replace("#", "");
    if (c.length !== 6) return 0.3;
    const r = parseInt(c.slice(0, 2), 16) / 255;
    const g = parseInt(c.slice(2, 4), 16) / 255;
    const b = parseInt(c.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function applyVisualPrefs() {
    const sess = S.state?.session || {};
    const accent = sess.accentColor || "#3b82f6";
    const root = document.documentElement;
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-fg", hexLuminance(accent) > 0.62 ? "#0a0d12" : "#ffffff");
    root.style.setProperty("--accent-soft", `color-mix(in srgb, ${accent} 18%, transparent)`);
    root.style.setProperty("--accent-border", `color-mix(in srgb, ${accent} 48%, transparent)`);

    const op = Math.max(0, Math.min(1, Number(sess.wallpaperOpacity ?? 0.38)));
    root.style.setProperty("--wallpaper-opacity", String(op));
    root.style.setProperty("--wallpaper-blur", `${Number(sess.wallpaperBlur ?? 2)}px`);
    const wp = $("#wallpaper-bg");
    if (wp) {
      if (S.state?.wallpaperUrl) wp.style.backgroundImage = `url("${S.state.wallpaperUrl}")`;
      else wp.style.backgroundImage = "none";
    }
  }

  function coverGradient(name = "", plat = "DS") {
    const maps = {
      DS: "linear-gradient(145deg, #271b40 0%, #6d2859 100%)",
      GBA: "linear-gradient(145deg, #134e4a 0%, #1d4ed8 100%)",
      "3DS": "linear-gradient(145deg, #312e81 0%, #7c3aed 100%)",
      Switch: "linear-gradient(145deg, #7f1d1d 0%, #2563eb 100%)",
    };
    return maps[plat] || maps.DS;
  }

  function renderRomCoverHtml(game, showCaption = true) {
    const plat = game.platform || "DS";
    const letter = (game.name || "P").trim().charAt(0).toUpperCase() || "P";
    const bg = coverGradient(game.name, plat);
    const room = game.roomCode || "";
    const inner = game.coverFile
      ? `<img src="/covers/${encodeURIComponent(game.coverFile)}?t=${Date.now() % 100000}" alt="${esc(game.name)}" />`
      : `<span class="rom-monogram">${esc(letter)}</span>`;
    return `
      <div class="rom-cover" style="background:${bg}">
        ${inner}
        <span class="plat-badge">${esc(plat)}</span>
      </div>
      ${
        showCaption
          ? `<div class="rom-title" title="${esc(game.name)}">${esc(game.name)}</div>
             ${room ? `<div class="rom-room"><span class="status-dot is-ok"></span>${esc(room)}</div>` : ""}`
          : ""
      }
    `;
  }

  function formatTs(ms) {
    if (!ms) return "—";
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function renderTopbar() {
    const sess = S.state?.session || {};
    const name = sess.playerName || "Entrenador";
    const room = (sess.roomCode || "").trim();
    const hasCloud = Boolean(sess.dbUrl && room);
    $("#topbar-user-name").textContent = name;
    $("#topbar-avatar").textContent = name.charAt(0).toUpperCase() || "P";
    $("#topbar-room-code").textContent = room || "LOCAL";
    const dot = $("#topbar-room-dot");
    dot.className = "status-dot " + (S.state?.watcher?.active ? "is-ok" : hasCloud ? "is-ok" : "is-warn");
    const verEl = $("#sidebar-version");
    if (verEl) verEl.textContent = `v${S.state?.appVersion || "2.2.0"}`;
  }

  function openModal({ title, bodyHtml, footHtml = "", onBind = null }) {
    $("#modal-title").textContent = title;
    $("#modal-body").innerHTML = bodyHtml;
    $("#modal-foot").innerHTML = footHtml;
    $("#modal-backdrop").classList.remove("hidden");
    if (onBind) onBind($("#modal-box"));
  }

  function closeModal() {
    $("#modal-backdrop").classList.add("hidden");
  }

  /* ---------- Views ---------- */

  function renderActiveView() {
    if (!S.state) return;
    applyVisualPrefs();
    renderTopbar();
    document.querySelectorAll("#sidebar-nav .nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === S.view);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${S.view}`);
    });
    if (S.view === "home") renderHome();
    else if (S.view === "library") renderLibrary();
    else if (S.view === "inventory") renderInventory();
    else if (S.view === "randomizer") renderRandomizer();
    else if (S.view === "settings") renderSettings();
    else if (S.view === "licenses") renderLicenses();
    else if (S.view === "help") renderHelp();
  }

  function getContinueGame() {
    const lib = S.state?.library || [];
    if (!lib.length) return null;
    const sorted = [...lib].sort((a, b) => (Number(b.lastPlayedAt) || 0) - (Number(a.lastPlayedAt) || 0));
    return sorted[0];
  }

  function renderHome() {
    const root = $("#view-home");
    const game = getContinueGame();
    const w = S.state.watcher || {};
    const ls = S.state.lastSync || {};
    const pl = S.state.remotePlayer;
    const eco = pl?.economy || {};
    const badges = Array.isArray(pl?.tracker?.badges) ? pl.tracker.badges.filter(Boolean).length : ls.badges ?? 0;
    const partyCnt = Array.isArray(pl?.team) ? pl.team.length : ls.partyCount ?? 0;
    const gyCnt = Array.isArray(pl?.graveyard) ? pl.graveyard.length : ls.graveyardCount ?? 0;
    const room = game?.roomCode || S.state.session?.roomCode || ls.room || "LOCAL";
    const hasFirebase = Boolean((S.state.session?.dbUrl || "").trim());
    const coins = Number(eco.coins ?? 0);
    const webUrl = S.state.resolvedWebUrl || S.state.defaultWebUrl || "https://aleqpneo07.github.io/pokedata-locke/";
    const inviteUrl = S.state.resolvedInviteUrl || webUrl;
    const upd = S.state.updateInfo || {};
    const updateBannerHtml = upd.hasUpdate
      ? `<div class="update-banner glass-card">
           <div class="update-banner-text">
             <strong>⬆ Nueva versión disponible: ${esc(upd.latestVersion || "")}</strong>
             <span class="muted">Tienes v${esc(S.state.appVersion || "2.2.0")} instalada</span>
           </div>
           <div class="row-wrap">
             <button type="button" class="btn btn-accent" id="home-btn-upd-install">⬇ Actualizar ahora</button>
             <button type="button" class="btn" id="home-btn-upd-notes">Ver notas</button>
           </div>
         </div>`
      : "";

    const contHtml = game
      ? `
        <div class="continue-grid">
          <button type="button" class="rom-card" id="home-cont-card">${renderRomCoverHtml(game, true)}</button>
          <div class="continue-meta">
            <h2>${esc(game.name)}</h2>
            <div class="continue-sub">
              <span class="plat-pill-inline">${esc(game.platform || "DS")}</span>
              <span>${game.lastPlayedAt ? formatTs(game.lastPlayedAt) : "Listo para jugar"}</span>
            </div>
            <div class="continue-actions">
              <button type="button" class="btn btn-accent" id="home-btn-play">▶ Jugar ahora</button>
              ${w.active ? `<button type="button" class="btn btn-danger" id="home-btn-stop">■ Detener Sync</button>` : ""}
            </div>
          </div>
        </div>
      `
      : `<div class="row-wrap" style="justify-content:space-between">
           <span class="muted">Todavía no has añadido ninguna ROM a tu biblioteca.</span>
           <button type="button" class="btn btn-accent" id="home-btn-add">+ Añadir ROM</button>
         </div>`;

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="page-title-row">
            <img src="/assets/logo.png" alt="" />
            <h1 class="page-title">Inicio</h1>
          </div>
        </div>
      </div>

      <div class="stack">
        ${updateBannerHtml}
        <div class="glass-card">
          <div class="card-section-head"><span>CONTINUAR</span><span>${w.active ? "● VIGILANDO SAVE" : ""}</span></div>
          <div class="card-body">${contHtml}</div>
        </div>

        <div class="glass-card">
          <div class="card-section-head"><span>TU PARTIDA EN LA WEB</span><span class="mono">₽ ${coins}</span></div>
          <div class="card-body">
            <div class="sync-row-info">
              <div style="font-weight:700;display:flex;align-items:center;gap:7px">
                <span class="status-dot ${w.active || ls.at ? "is-ok" : "is-warn"}"></span>
                <span>${ls.at && ls.syncedToCloud !== false ? `Última subida: ${formatTs(ls.at)}` : (w.statusText || "Sin subidas recientes")}</span>
              </div>
              <div class="muted" style="font-size:12px">
                ${partyCnt} Pokémon · ${badges} medallas · ${gyCnt} bajas · sala ${esc(room)}
              </div>
            </div>
            <div class="row-wrap">
              ${!hasFirebase ? `<button type="button" class="btn btn-accent" id="home-btn-cfg-fb">⚙ Configurar Firebase</button>` : ""}
              ${game?.savePath ? `<button type="button" class="btn" id="home-btn-backup">🛡️ Backup .sav</button>` : ""}
              <button type="button" class="btn" id="home-btn-why">¿Por qué no sube?</button>
              <button type="button" class="btn" id="home-btn-log">Abrir registro</button>
              <button type="button" class="btn" id="home-btn-sync">↻ Sincronizar ahora</button>
            </div>
          </div>
        </div>

        <div class="glass-card" style="padding:14px 16px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <button type="button" class="open-web-bar" id="home-btn-web" style="background:transparent;border:0;padding:0;color:inherit;text-align:left;cursor:pointer;flex:1;min-width:240px">
              <div class="open-web-left">
                <div class="open-web-icon">⌂</div>
                <div>
                  <strong style="display:block;font-size:13.5px">Abrir web oficial</strong>
                  <span class="muted mono" style="font-size:11.5px;display:block">${esc(webUrl)}</span>
                </div>
              </div>
              <span class="muted" style="font-size:16px">→</span>
            </button>
            <div class="row-wrap">
              ${hasFirebase ? `<button type="button" class="btn btn-accent" id="home-btn-web-room">🔗 Mi Sala</button>` : ""}
              <button type="button" class="btn" id="home-btn-copy-link">📋 Copiar enlace</button>
              <button type="button" class="btn" id="home-btn-web-notes">📝 Notas</button>
            </div>
          </div>
        </div>

        <div class="accordion ${S.howToOpen ? "open" : ""}" id="home-howto">
          <button type="button" class="accordion-head" id="home-howto-toggle">
            <span class="accordion-caret">▸</span>
            <span class="mono" style="font-size:10.5px;letter-spacing:0.08em;color:var(--muted)">CÓMO FUNCIONA</span>
          </button>
          <div class="accordion-body">
            <div class="steps-list">
              <div class="step-item"><span class="step-num">1</span><span>Crea o únete a una sala en la web para jugar con amigos.</span></div>
              <div class="step-item"><span class="step-num">2</span><span>Añade tu ROM en Biblioteca, vincula tu save y asígnala a tu sala.</span></div>
              <div class="step-item"><span class="step-num">3</span><span>Pulsa «Jugar ahora» para abrir el emulador con Auto-Sync en directo.</span></div>
            </div>
          </div>
        </div>
      </div>
    `;

    $("#home-btn-add")?.addEventListener("click", () => openRomModal(null));
    $("#home-btn-upd-install")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/updates/install");
        toast(res.message || "Actualizando launcher…");
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-upd-notes")?.addEventListener("click", () => {
      apiPost("/api/open-url", { url: upd.releaseUrl || "https://github.com/aleqpneo07/pokedata-locke/releases/latest" });
    });
    $("#home-btn-cfg-fb")?.addEventListener("click", () => {
      S.view = "settings";
      S.openAccordions.add("conn");
      renderActiveView();
    });
    $("#home-cont-card")?.addEventListener("click", () => game && openGameActionsModal(game));
    $("#home-btn-play")?.addEventListener("click", async () => {
      if (!game) return;
      try {
        playUiBeep(660, 0.06);
        await apiPost("/api/play", { id: game.id });
        toast(`Iniciando ${game.name} con Auto-Sync…`);
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-stop")?.addEventListener("click", async () => {
      await apiPost("/api/sync/stop");
      toast("Auto-Sync detenido", "warn");
      await refreshState();
    });
    $("#home-btn-sync")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/sync/now", { id: game?.id });
        toast(res.message || "Sincronizado con la nube");
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-backup")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/backup-save", { id: game?.id, savePath: game?.savePath || "" });
        toast(`Backup creado: ${res.fileName}`);
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-web")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/open-web", { target: "web" });
        toast(`Abriendo ${res.url || webUrl}`);
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-web-room")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/open-web", { target: "room" });
        toast(`Abriendo sala en ${res.url || inviteUrl}`);
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-web-notes")?.addEventListener("click", async () => {
      try {
        await apiPost("/api/open-web", { target: "changelog" });
        toast("Abriendo notas de actualización en la web");
      } catch (e) { toast(e.message, "err"); }
    });
    $("#home-btn-copy-link")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(hasFirebase ? inviteUrl : webUrl);
        toast(hasFirebase ? "Enlace de invitación de sala copiado" : "Enlace oficial de la web copiado");
      } catch {
        toast(hasFirebase ? inviteUrl : webUrl);
      }
    });
    $("#home-howto-toggle")?.addEventListener("click", () => {
      S.howToOpen = !S.howToOpen;
      renderHome();
    });
    $("#home-btn-why")?.addEventListener("click", () => {
      openModal({
        title: "¿Por qué no sube mi partida?",
        bodyHtml: `
          <ul style="padding-left:18px;margin:0;display:grid;gap:8px;font-size:12.5px">
            <li>Comprueba en <strong>Ajustes → Conexión</strong> que la URL de Firebase (<code>.firebasedatabase.app</code>) y el código de sala coinciden con la web.</li>
            <li>En <strong>Biblioteca</strong>, edita tu juego y confirma que el archivo <code>.dsv</code> / <code>.sav</code> apunta al guardado real de tu emulador.</li>
            <li>Guarda la partida dentro del juego (no uses solo savestate) para que el archivo en disco cambie su firma SHA-256.</li>
            <li>Las reglas de tu Firebase Realtime Database deben permitir lectura y escritura en <code>/rooms/$roomId</code>.</li>
          </ul>
        `,
        footHtml: `<button class="btn btn-accent" id="m-ok">Entendido</button>`,
        onBind: (box) => $("#m-ok", box).addEventListener("click", closeModal),
      });
    });
    $("#home-btn-log")?.addEventListener("click", openLogsModal);
  }

  async function openLogsModal() {
    try {
      const logs = await apiGet("/api/logs");
      openModal({
        title: "Registro de sincronización y canjes",
        bodyHtml: `
          <strong class="muted" style="font-size:11px">WATCHER.LOG</strong>
          <div class="console-box" style="margin-bottom:12px">${esc(logs.watcherLog || "Sin actividad aún.")}</div>
          <strong class="muted" style="font-size:11px">CANJES_APLICADOS.LOG</strong>
          <div class="console-box">${esc(logs.redeemLog || "Sin canjes aplicados aún.")}</div>
        `,
        footHtml: `<button class="btn" id="m-dir">Abrir carpeta de datos</button><button class="btn btn-accent" id="m-ok">Cerrar</button>`,
        onBind: (box) => {
          $("#m-dir", box).addEventListener("click", () => apiPost("/api/open-data-dir"));
          $("#m-ok", box).addEventListener("click", closeModal);
        },
      });
    } catch (e) { toast(e.message, "err"); }
  }

  function renderLibrary() {
    const root = $("#view-library");
    const lib = S.state.library || [];
    const filtered = lib.filter((g) => S.libFilter === "ALL" || (g.platform || "DS") === S.libFilter);
    const withRoom = filtered.filter((g) => (g.roomCode || "").trim());
    const withoutRoom = filtered.filter((g) => !(g.roomCode || "").trim());

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="page-title-row">
            <img src="/assets/logo.png" alt="" />
            <h1 class="page-title">Biblioteca</h1>
          </div>
          <p class="page-sub">Ordenado por última vez jugado</p>
        </div>
        <div class="page-actions">
          <button type="button" class="icon-btn" id="lib-btn-help" title="Ayuda">?</button>
          <button type="button" class="btn btn-accent" id="lib-btn-add">+ Añadir ROM</button>
        </div>
      </div>

      <div class="filter-pills">
        ${["ALL", "GBA", "DS", "3DS", "Switch"]
          .map(
            (p) =>
              `<button type="button" class="filter-pill ${S.libFilter === p ? "active" : ""}" data-plat="${p}">${
                p === "ALL" ? "Todas" : p
              }</button>`
          )
          .join("")}
      </div>

      ${
        withRoom.length
          ? `<div class="group-label"><span style="color:var(--ok)">★</span> CON SALA ASIGNADA</div>
             <div class="roms-grid">${withRoom.map((g) => `<button type="button" class="rom-card" data-gid="${esc(g.id)}">${renderRomCoverHtml(g, true)}</button>`).join("")}</div>`
          : ""
      }
      ${
        withoutRoom.length
          ? `<div class="group-label" style="margin-top:22px">OTRAS ROMS</div>
             <div class="roms-grid">${withoutRoom.map((g) => `<button type="button" class="rom-card" data-gid="${esc(g.id)}">${renderRomCoverHtml(g, true)}</button>`).join("")}</div>`
          : ""
      }
      ${
        !filtered.length
          ? `<div class="glass-card card-body muted">No hay ROMs en esta vista. Pulsa «+ Añadir ROM» para agregar tu partida.</div>`
          : ""
      }
    `;

    $("#lib-btn-add")?.addEventListener("click", () => openRomModal(null));
    $("#lib-btn-help")?.addEventListener("click", () => { S.view = "help"; renderActiveView(); });
    root.querySelectorAll("[data-plat]").forEach((btn) =>
      btn.addEventListener("click", () => {
        S.libFilter = btn.dataset.plat;
        renderLibrary();
      })
    );
    root.querySelectorAll("[data-gid]").forEach((card) =>
      card.addEventListener("click", () => {
        const g = lib.find((x) => x.id === card.dataset.gid);
        if (g) openGameActionsModal(g);
      })
    );
  }

  function openGameActionsModal(game) {
    openModal({
      title: game.name,
      bodyHtml: `
        <div class="continue-grid" style="margin-bottom:14px">
          <div class="rom-card" style="cursor:default">${renderRomCoverHtml(game, false)}</div>
          <div class="muted" style="font-size:12px;display:grid;gap:5px;flex:1">
            <div><strong style="color:var(--text)">Plataforma:</strong> ${esc(game.platform || "DS")}</div>
            <div><strong style="color:var(--text)">Sala:</strong> ${esc(game.roomCode || "Sin asignar")}</div>
            <div><strong style="color:var(--text)">Save:</strong> <span class="mono">${esc(game.savePath || "No vinculado")}</span></div>
            <div><strong style="color:var(--text)">ROM:</strong> <span class="mono">${esc(game.romPath || "No definida")}</span></div>
            <div><strong style="color:var(--text)">Caja Cementerio:</strong> ${Number(game.gyBox) || 0}</div>
          </div>
        </div>
        <div class="row-wrap">
          <button class="btn btn-accent" id="ga-play">▶ Jugar ahora</button>
          <button class="btn" id="ga-sync">↻ Sincronizar ahora</button>
          ${game.savePath ? `<button class="btn" id="ga-backup">🛡️ Backup .sav</button>` : ""}
          <button class="btn" id="ga-edit">Editar</button>
          <button class="btn" id="ga-cover">Cambiar portada</button>
          <button class="btn btn-danger" id="ga-del">Quitar</button>
        </div>
      `,
      onBind: (box) => {
        $("#ga-play", box).addEventListener("click", async () => {
          closeModal();
          try {
            await apiPost("/api/play", { id: game.id });
            toast(`Iniciando ${game.name}…`);
            await refreshState();
          } catch (e) { toast(e.message, "err"); }
        });
        $("#ga-sync", box).addEventListener("click", async () => {
          closeModal();
          try {
            const res = await apiPost("/api/sync/now", { id: game.id });
            toast(res.message || "Sync OK");
            await refreshState();
          } catch (e) { toast(e.message, "err"); }
        });
        $("#ga-backup", box)?.addEventListener("click", async () => {
          try {
            const res = await apiPost("/api/backup-save", { id: game.id, savePath: game.savePath });
            toast(`Backup creado: ${res.fileName}`);
          } catch (e) { toast(e.message, "err"); }
        });
        $("#ga-edit", box).addEventListener("click", () => {
          closeModal();
          openRomModal(game);
        });
        $("#ga-cover", box).addEventListener("click", async () => {
          try {
            const res = await apiPost("/api/browse", { kind: "cover", gameId: game.id });
            if (res.coverFile) {
              toast("Portada actualizada");
              closeModal();
              await refreshState();
            }
          } catch (e) { toast(e.message, "err"); }
        });
        $("#ga-del", box).addEventListener("click", async () => {
          await apiPost("/api/library/delete", { id: game.id });
          closeModal();
          toast("ROM quitada de la biblioteca", "warn");
          await refreshState();
        });
      },
    });
  }

  function openRomModal(existing) {
    const g = existing || {
      name: "",
      platform: "DS",
      gameId: "boundless_b2",
      roomCode: S.state.session?.roomCode || "",
      romPath: "",
      emuPath: S.state.session?.emulators?.melonds || S.state.session?.emulators?.mgba || "",
      savePath: "",
      gyBox: S.state.session?.gyBox || 0,
    };
    openModal({
      title: existing ? "Editar ROM" : "Añadir ROM",
      bodyHtml: `
        <div class="stack">
          <div class="form-grid-2">
            <div class="form-field"><label>Nombre</label><input class="input" id="rm-name" value="${esc(g.name)}" placeholder="Boundless Black 2" /></div>
            <div class="form-field"><label>Plataforma</label>
              <select class="select" id="rm-plat">
                ${["GBA", "DS", "3DS", "Switch"].map((p) => `<option value="${p}" ${g.platform === p ? "selected" : ""}>${p}</option>`).join("")}
              </select>
            </div>
            <div class="form-field"><label>Sala asignada</label><input class="input" id="rm-room" value="${esc(g.roomCode)}" placeholder="LOCKE-XXXX" /></div>
            <div class="form-field"><label>Caja Cementerio (0-40)</label><input class="input" id="rm-gy" type="number" min="0" max="40" value="${Number(g.gyBox) || 0}" /></div>
          </div>
          <div class="form-field"><label>Archivo ROM</label>
            <div class="row-wrap"><input class="input" style="flex:1" id="rm-rom" value="${esc(g.romPath)}" /><button type="button" class="btn" id="rm-b-rom">Examinar</button></div>
          </div>
          <div class="form-field"><label>Emulador (.exe)</label>
            <div class="row-wrap"><input class="input" style="flex:1" id="rm-emu" value="${esc(g.emuPath)}" /><button type="button" class="btn" id="rm-b-emu">Examinar</button></div>
          </div>
          <div class="form-field"><label>Save (.dsv / .sav)</label>
            <div class="row-wrap"><input class="input" style="flex:1" id="rm-save" value="${esc(g.savePath)}" /><button type="button" class="btn" id="rm-b-save">Examinar</button><button type="button" class="btn" id="rm-auto">Autodetectar</button></div>
          </div>
        </div>
      `,
      footHtml: `<button class="btn" id="rm-cancel">Cancelar</button><button class="btn btn-accent" id="rm-ok">Guardar</button>`,
      onBind: (box) => {
        $("#rm-cancel", box).addEventListener("click", closeModal);
        $("#rm-b-rom", box).addEventListener("click", async () => {
          const r = await apiPost("/api/browse", { kind: "rom" });
          if (r.path) {
            $("#rm-rom", box).value = r.path;
            if (!$("#rm-name", box).value.trim()) {
              $("#rm-name", box).value = r.path.split(/[\\/]/).pop().replace(/\.[^.]+$/, "");
            }
          }
        });
        $("#rm-b-emu", box).addEventListener("click", async () => {
          const r = await apiPost("/api/browse", { kind: "emu" });
          if (r.path) $("#rm-emu", box).value = r.path;
        });
        $("#rm-b-save", box).addEventListener("click", async () => {
          const r = await apiPost("/api/browse", { kind: "save" });
          if (r.path) $("#rm-save", box).value = r.path;
        });
        $("#rm-auto", box).addEventListener("click", async () => {
          const r = await apiPost("/api/library/autodetect-save", {
            romPath: $("#rm-rom", box).value,
            emuPath: $("#rm-emu", box).value,
          });
          if (r.savePath) {
            $("#rm-save", box).value = r.savePath;
            toast("Save detectado automáticamente");
          } else toast("No se encontró ningún save cerca", "warn");
        });
        $("#rm-ok", box).addEventListener("click", async () => {
          const name = $("#rm-name", box).value.trim();
          if (!name) return toast("Pon un nombre a la ROM", "warn");
          await apiPost("/api/library/save", {
            id: existing?.id || "",
            name,
            platform: $("#rm-plat", box).value,
            gameId: existing?.gameId || ($("#rm-plat", box).value === "GBA" ? "emerald" : "boundless_b2"),
            roomCode: $("#rm-room", box).value.trim().toUpperCase(),
            romPath: $("#rm-rom", box).value.trim(),
            emuPath: $("#rm-emu", box).value.trim(),
            savePath: $("#rm-save", box).value.trim(),
            gyBox: Number($("#rm-gy", box).value) || 0,
            coverFile: existing?.coverFile || "",
          });
          closeModal();
          toast("ROM guardada");
          await refreshState();
        });
      },
    });
  }

  function renderInventory() {
    const root = $("#view-inventory");
    const room = S.state.session?.roomCode || getContinueGame()?.roomCode || "LOCAL";
    const inv = Array.isArray(S.state.remotePlayer?.economy?.inventory)
      ? S.state.remotePlayer.economy.inventory
      : [];
    const q = S.invSearch.trim().toLowerCase();

    const byPocket = {};
    POCKETS.forEach((p) => (byPocket[p.key] = []));
    inv.forEach((item) => {
      if (!item || typeof item !== "object") return;
      if (q && !String(item.name || "").toLowerCase().includes(q) && !String(item.revealed?.name || "").toLowerCase().includes(q)) return;
      const effId = resolveEntryBb2Id(item);
      const isMedId = (effId >= 749 && effId <= 771) || effId === 811 || effId === 812 || effId === 823;
      const targetPocket = isMedId ? "medicine" : item.pocket;
      const k = byPocket[targetPocket] ? targetPocket : "items";
      byPocket[k].push(item);
    });

    const isRedeemable = (it) => resolveEntryBb2Id(it) > 0;
    const visiblePockets = S.invPocket === "all" ? POCKETS : POCKETS.filter((p) => p.key === S.invPocket);
    const selectableUids = visiblePockets.flatMap((p) => byPocket[p.key].filter(isRedeemable).map((it) => it.uid));
    const bb2ReadyUids = inv.filter((it) => !it.used && isRedeemable(it)).map((it) => it.uid);

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="page-title-row">
            <img src="/assets/logo.png" alt="" />
            <h1 class="page-title">Inventario</h1>
          </div>
          <p class="page-sub">Objetos de <span class="status-dot is-ok"></span> ${esc(room)}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="icon-btn" id="inv-help">?</button>
          <button type="button" class="btn" id="inv-history">Historial</button>
          <button type="button" class="btn" id="inv-refresh">↻ Actualizar</button>
        </div>
      </div>

      <div class="search-input-wrap">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input class="input" id="inv-search" placeholder="Buscar objeto…" value="${esc(S.invSearch)}" />
      </div>

      <div class="pocket-pills">
        ${POCKETS.map((p) => {
          const cnt = byPocket[p.key].filter((i) => !i.used).length;
          return `<button type="button" class="pocket-pill ${S.invPocket === p.key ? "active" : ""}" data-pk="${p.key}" style="--p-col:${p.color}">${esc(p.label)} (${cnt})</button>`;
        }).join("")}
      </div>

      <div class="glass-card inv-action-bar">
        <span>${S.invSelected.size ? `${S.invSelected.size} objeto(s) seleccionado(s)` : "Toca los objetos que quieras canjear"}</span>
        <div class="row-wrap">
          ${bb2ReadyUids.length >= 2 ? `<button type="button" class="btn" id="inv-redeem-all-ready">⚡ Canjear todos listos (${bb2ReadyUids.length})</button>` : ""}
          <button type="button" class="btn" id="inv-sel-all" ${selectableUids.length ? "" : "disabled"}>Seleccionar todo</button>
          <button type="button" class="btn btn-accent" id="inv-redeem" ${S.invSelected.size ? "" : "disabled"}>Canjear seleccionados</button>
        </div>
      </div>

      ${visiblePockets
        .map((p) => {
          const items = byPocket[p.key];
          const open = S.invOpen.has(p.key);
          const body = !items.length
            ? `<div class="pocket-empty">${esc(p.empty)}</div>`
            : `<div class="inv-items-grid">
                 ${items
                   .map((it) => {
                     const red = isRedeemable(it);
                     const sel = S.invSelected.has(it.uid);
                     const badge = it.used ? "✅ Canjeado" : red ? "💾 BB2 listo" : "🌐 En web";
                     const titleLabel = it.opened && it.revealed?.name ? `${it.revealed.name} (${it.name})` : it.name;
                     const imgUrl = getItemSpriteUrl(it);
                     const pocketEmoji = p.icon || "📦";
                     return `<label class="inv-item-card ${sel ? "is-selected" : ""} ${it.used ? "is-used" : ""}">
                       <input type="checkbox" data-uid="${esc(it.uid)}" ${sel ? "checked" : ""} ${red ? "" : "disabled"} />
                       <span class="inv-item-thumb">
                         ${imgUrl ? `<img src="${esc(imgUrl)}" alt="" class="inv-item-img" loading="lazy" decoding="async" data-item-img="1" />` : ""}
                         <span class="inv-item-fallback ${imgUrl ? "hidden" : ""}">${pocketEmoji}</span>
                       </span>
                       <div class="inv-item-meta">
                         <div class="inv-item-title">${esc(titleLabel)} ×${it.qty || 1}</div>
                         <div class="inv-item-sub">${badge}</div>
                       </div>
                     </label>`;
                   })
                   .join("")}
               </div>`;
          return `<div class="pocket-group">
            <button type="button" class="pocket-head" data-toggle-pk="${p.key}">
              <span><span class="muted" style="margin-right:6px">${open ? "▾" : "▸"}</span><span style="color:${p.color}">●</span> ${esc(p.label)}</span>
              <span class="muted mono" style="font-size:11px">${items.length}</span>
            </button>
            ${open ? body : ""}
          </div>`;
        })
        .join("")}
    `;

    root.querySelectorAll("img[data-item-img]").forEach((img) => {
      const onOk = () => {
        if (img.naturalWidth > 0 && img.naturalWidth <= 40) img.classList.add("is-pixel-art");
      };
      const onErr = () => {
        img.classList.add("hidden");
        const fb = img.parentElement?.querySelector(".inv-item-fallback");
        if (fb) fb.classList.remove("hidden");
      };
      if (img.complete) {
        if (img.naturalWidth > 0) onOk();
        else onErr();
      } else {
        img.addEventListener("load", onOk, { once: true });
        img.addEventListener("error", onErr, { once: true });
      }
    });

    $("#inv-help")?.addEventListener("click", () => { S.view = "help"; renderActiveView(); });
    $("#inv-history")?.addEventListener("click", openLogsModal);
    $("#inv-refresh")?.addEventListener("click", async () => {
      try {
        await apiPost("/api/cloud/refresh");
        toast("Inventario actualizado desde Firebase");
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
    $("#inv-search")?.addEventListener("input", (e) => {
      S.invSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderInventory();
      const inp = $("#inv-search");
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    });
    root.querySelectorAll("[data-pk]").forEach((b) =>
      b.addEventListener("click", () => {
        S.invPocket = S.invPocket === b.dataset.pk ? "all" : b.dataset.pk;
        renderInventory();
      })
    );
    root.querySelectorAll("[data-toggle-pk]").forEach((b) =>
      b.addEventListener("click", () => {
        const k = b.dataset.togglePk;
        if (S.invOpen.has(k)) S.invOpen.delete(k);
        else S.invOpen.add(k);
        renderInventory();
      })
    );
    root.querySelectorAll("input[data-uid]").forEach((chk) =>
      chk.addEventListener("change", () => {
        if (chk.checked) S.invSelected.add(chk.dataset.uid);
        else S.invSelected.delete(chk.dataset.uid);
        renderInventory();
      })
    );
    $("#inv-sel-all")?.addEventListener("click", () => {
      if (S.invSelected.size === selectableUids.length) S.invSelected.clear();
      else selectableUids.forEach((u) => S.invSelected.add(u));
      renderInventory();
    });
    $("#inv-redeem-all-ready")?.addEventListener("click", async () => {
      if (!bb2ReadyUids.length) return;
      try {
        const game = getContinueGame();
        const res = await apiPost("/api/inventory/redeem", { selectedUids: bb2ReadyUids, savePath: game?.savePath || "" });
        S.invSelected.clear();
        toast(`Canjeados ${res.redeemed.length} objeto(s) listos con backup .bak`);
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
    $("#inv-redeem")?.addEventListener("click", async () => {
      const uids = [...S.invSelected];
      if (!uids.length) return;
      try {
        const game = getContinueGame();
        const res = await apiPost("/api/inventory/redeem", { selectedUids: uids, savePath: game?.savePath || "" });
        S.invSelected.clear();
        toast(`Canjeados ${res.redeemed.length} objeto(s) con backup .bak`);
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
  }

  function renderRandomizerBody() {
    const c = S.randCfg;
    const radio = (name, val, lbl) =>
      `<label class="opt-row"><input type="radio" name="r-${name}" data-rk="${name}" value="${val}" ${c[name] === val ? "checked" : ""} /><span>${esc(lbl)}</span></label>`;
    const chk = (key, lbl) =>
      `<label class="opt-row"><input type="checkbox" data-ck="${key}" ${c[key] ? "checked" : ""} /><span>${esc(lbl)}</span></label>`;

    if (S.randTab === "traits") {
      return `
        <div class="fieldset-grid">
          <fieldset class="fieldset-box" style="grid-column:1 / -1">
            <legend>Estadísticas Base</legend>
            <div class="row-wrap" style="gap:18px">
              ${radio("baseStats", "unchanged", "Sin cambios")}
              ${radio("baseStats", "shuffle", "Barajar")}
              ${radio("baseStats", "random", "Aleatorio")}
              ${chk("updateStatsGen", "Actualizar stats a generación actual")}
              ${chk("standardizeExp", "Estandarizar curvas EXP")}
            </div>
          </fieldset>
          <fieldset class="fieldset-box">
            <legend>Tipos</legend>
            ${radio("types", "unchanged", "Sin cambios")}
            ${radio("types", "randomEvos", "Aleatorio (sigue evols.)")}
            ${radio("types", "randomFull", "Completamente aleatorio")}
            ${chk("forceDualType", "Forzar doble tipo")}
          </fieldset>
          <fieldset class="fieldset-box">
            <legend>Habilidades</legend>
            <div class="form-grid-2">
              <div>
                ${radio("abilities", "unchanged", "Sin cambios")}
                ${radio("abilities", "random", "Aleatorio")}
                ${chk("noWonderGuard", "Prohibir Wonder Guard")}
                ${chk("followEvos", "Seguir evoluciones")}
                ${chk("banTrapping", "Prohibir trampa")}
              </div>
              <div>
                ${chk("mergeDupes", "Combinar duplicadas")}
                ${chk("followMegas", "Seguir Mega Evols.")}
                ${chk("twoAbilities", "Garantizar dos habilidades")}
                ${chk("banBadAbilities", "Prohibir habilidades malas")}
              </div>
            </div>
          </fieldset>
          <fieldset class="fieldset-box" style="grid-column:1 / -1">
            <legend>Evoluciones</legend>
            <div class="row-wrap" style="justify-content:space-between;flex-wrap:wrap">
              <div>
                ${radio("evos", "unchanged", "Sin cambios")}
                ${radio("evos", "random", "Aleatorio")}
                ${radio("evos", "everyLevel", "Aleatorio cada nivel")}
              </div>
              <div>
                <div class="opt-row"><input type="checkbox" data-ck="fixImpossibleEvos" ${c.fixImpossibleEvos ? "checked" : ""} /><span>Cambiar evoluciones imposibles</span><input class="opt-num" type="number" data-nk="impossibleLevel" value="${c.impossibleLevel}" /></div>
                <div class="opt-row"><input type="checkbox" data-ck="easierEvos" ${c.easierEvos ? "checked" : ""} /><span>Facilitar evoluciones</span><input class="opt-num" type="number" data-nk="easierLevel" value="${c.easierLevel}" /></div>
                ${chk("removeTimeEvos", "Eliminar evols. por tiempo")}
              </div>
            </div>
          </fieldset>
        </div>`;
    }
    if (S.randTab === "starters") {
      return `<div class="fieldset-grid">
        <fieldset class="fieldset-box"><legend>Iniciales</legend>
          ${radio("startersMode", "unchanged", "Sin cambios")}
          ${radio("startersMode", "random3stage", "Aleatorio (3 fases)")}
          ${radio("startersMode", "similarBst", "BST similar")}
          ${radio("startersMode", "randomAny", "Completamente aleatorio")}
        </fieldset>
        <fieldset class="fieldset-box"><legend>Estáticos y Legendarios</legend>
          ${radio("staticMode", "unchanged", "Sin cambios")}
          ${radio("staticMode", "random", "Aleatorio (respetar tier)")}
          ${radio("staticMode", "randomFull", "Completamente aleatorio")}
        </fieldset>
      </div>`;
    }
    if (S.randTab === "moves") {
      return `<div class="fieldset-grid">
        <fieldset class="fieldset-box"><legend>Movimientos por nivel</legend>
          ${radio("movesMode", "unchanged", "Sin cambios")}
          ${radio("movesMode", "preferType", "Aleatorio (mismo tipo)")}
          ${radio("movesMode", "random", "Completamente aleatorio")}
          ${chk("movesetPower", "Potencia equilibrada según nivel")}
        </fieldset>
      </div>`;
    }
    if (S.randTab === "trainers") {
      return `<div class="fieldset-grid">
        <fieldset class="fieldset-box"><legend>Equipos rivales</legend>
          ${radio("trainersMode", "unchanged", "Sin cambios")}
          ${radio("trainersMode", "similarBst", "BST similar")}
          ${radio("trainersMode", "random", "Aleatorio")}
          ${radio("trainersMode", "randomFull", "Aleatorio total")}
          ${chk("rivalStarterCarry", "El rival conserva su inicial")}
        </fieldset>
      </div>`;
    }
    if (S.randTab === "wild") {
      return `<div class="fieldset-grid">
        <fieldset class="fieldset-box"><legend>Pokémon salvajes</legend>
          ${radio("wildMode", "unchanged", "Sin cambios")}
          ${radio("wildMode", "similarBst", "BST similar")}
          ${radio("wildMode", "randomArea", "Por zona / área")}
          ${radio("wildMode", "random", "Completamente aleatorio")}
          ${chk("wildCatchRate", "Ajustar ratio mínimo de captura")}
        </fieldset>
      </div>`;
    }
    if (S.randTab === "tms") {
      return `<div class="fieldset-grid">
        <fieldset class="fieldset-box"><legend>MT / MO</legend>
          ${radio("tmsMode", "unchanged", "Sin cambios")}
          ${radio("tmsMode", "compat", "Aleatorias y compatibles")}
          ${radio("tmsMode", "random", "Completamente aleatorias")}
        </fieldset>
        <fieldset class="fieldset-box"><legend>Tutores</legend>
          ${radio("tutorMode", "unchanged", "Sin cambios")}
          ${radio("tutorMode", "random", "Aleatorios")}
        </fieldset>
      </div>`;
    }
    if (S.randTab === "items") {
      return `<div class="fieldset-grid">
        <fieldset class="fieldset-box"><legend>Objetos de campo y tiendas</legend>
          ${radio("fieldItems", "unchanged", "Sin cambios")}
          ${radio("fieldItems", "shuffle", "Barajar")}
          ${radio("fieldItems", "random", "Aleatorios")}
          ${chk("banBadItems", "Excluir objetos inútiles")}
        </fieldset>
      </div>`;
    }
    return `<div class="fieldset-grid">
      <fieldset class="fieldset-box"><legend>Motor Universal Randomizer ZX (JAR)</legend>
        <div class="form-field" style="margin-bottom:8px"><label>PokeRandoZX.jar</label>
          <div class="row-wrap"><input class="input" style="flex:1" id="rn-jar" value="${esc(S.state.session?.randomizerJar || "")}" /><button type="button" class="btn" id="rn-b-jar">Examinar</button></div>
        </div>
        <div class="form-field" style="margin-bottom:8px"><label>Ajustes base (.rnqs opcional)</label>
          <div class="row-wrap"><input class="input" style="flex:1" id="rn-rnqs" value="${esc(S.state.session?.randomizerRnqs || "")}" /><button type="button" class="btn" id="rn-b-rnqs">Examinar</button></div>
        </div>
        <div class="form-field"><label>Semilla opcional</label><input class="input" data-tk="seed" value="${esc(c.seed)}" placeholder="Aleatoria" /></div>
      </fieldset>
      <fieldset class="fieldset-box"><legend>Opciones extra</legend>
        ${chk("fasterText", "Texto rápido")}
        ${chk("nationalDexPatch", "Habilitar Pokédex Nacional desde el inicio")}
        <div class="muted" style="font-size:11.5px;margin-top:8px">Java detectado: <span class="mono">${esc(S.state.javaPath || "No encontrado")}</span></div>
      </fieldset>
    </div>`;
  }

  function renderRandomizer() {
    const root = $("#view-randomizer");
    const room = S.state.session?.roomCode || "LOCAL";
    const isHack = /boundless/i.test(S.randCfg.romPath || "");

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="page-title-row">
            <img src="/assets/logo.png" alt="" />
            <h1 class="page-title">Randomizer</h1>
          </div>
          <p class="page-sub">Configura y randomiza una ROM con precisión.</p>
        </div>
        <button type="button" class="icon-btn" id="rn-help">?</button>
      </div>

      <div class="glass-card card-body">
        <div class="rand-grid-top">
          <div class="field-row"><label>Sala</label><select class="select" id="rn-room"><option value="${esc(room)}">${esc(room)}</option></select></div>
          <div class="row-wrap">
            <span class="muted" style="font-size:12px;font-weight:700">Modo</span>
            <label class="opt-row"><input type="radio" name="rn-mode" value="new" ${S.randCfg.mode === "new" ? "checked" : ""} />Nueva</label>
            <label class="opt-row"><input type="radio" name="rn-mode" value="patch" ${S.randCfg.mode === "patch" ? "checked" : ""} />Completar una ya randomizada</label>
          </div>
          <div class="field-row"><label>ROM</label><input class="input" id="rn-rom" value="${esc(S.randCfg.romPath)}" placeholder="Selecciona una ROM limpia (.gba / .nds / .3ds)" /></div>
          <div class="row-wrap">
            <button type="button" class="btn" id="rn-b-rom">Examinar…</button>
            <span class="muted" style="font-size:12px;font-weight:700">Preset</span>
            <select class="select" style="width:200px" id="rn-preset">
              <option value="">Selecciona un preset…</option>
              <option value="classic" ${S.randCfg.preset === "classic" ? "selected" : ""}>Clásico Randomlocke</option>
              <option value="chaos" ${S.randCfg.preset === "chaos" ? "selected" : ""}>Caos Total</option>
              <option value="balanced" ${S.randCfg.preset === "balanced" ? "selected" : ""}>Equilibrado</option>
              <option value="wildTrainers" ${S.randCfg.preset === "wildTrainers" ? "selected" : ""}>Solo Salvajes y Entrenadores</option>
            </select>
          </div>
        </div>
        <div class="muted" style="font-size:11.5px;margin-top:8px">
          Estado: ${S.state.javaPath ? "● Java listo · " : "○ Falta Java · "}Borrador local sincronizado. Elige las opciones y pulsa «Publicar en la sala».
        </div>
        ${isHack ? `<div class="warn-banner">⚠️ Aviso: parece un ROM hack (Boundless Black 2). NO re-randomices ROM hacks con protección anti-tamper B2DEXEXT o tablas ampliadas.</div>` : ""}

        <div class="rand-tabs">
          ${RANDOMIZER_TABS.map((t) => `<button type="button" class="rand-tab ${S.randTab === t.id ? "active" : ""}" data-rt="${t.id}">${esc(t.label)}</button>`).join("")}
        </div>

        <div id="rn-tab-content">${renderRandomizerBody()}</div>

        <div class="glass-card card-body" style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;padding:10px 14px">
          <span class="muted" style="font-size:12px">Borrador guardado automáticamente en tu equipo.</span>
          <button type="button" class="btn" id="rn-discard">Descartar borrador</button>
        </div>

        <div class="row-wrap" style="margin-top:12px">
          <button type="button" class="btn btn-accent" id="rn-run">Randomizar ROM</button>
          <button type="button" class="btn" id="rn-export">Guardar ajustes</button>
          <button type="button" class="btn" id="rn-import">Cargar ajustes</button>
          <button type="button" class="btn" id="rn-publish">Publicar en la sala</button>
        </div>

        ${S.state.randLog ? `<div class="console-box">${esc(S.state.randLog)}</div>` : ""}
      </div>
    `;

    const saveDraft = () => apiPost("/api/randomizer/draft", { action: "save", draft: S.randCfg }).catch(() => {});

    $("#rn-help")?.addEventListener("click", () => { S.view = "help"; renderActiveView(); });
    $("#rn-rom")?.addEventListener("input", (e) => { S.randCfg.romPath = e.target.value; saveDraft(); });
    $("#rn-b-rom")?.addEventListener("click", async () => {
      const r = await apiPost("/api/browse", { kind: "rom" });
      if (r.path) { S.randCfg.romPath = r.path; saveDraft(); renderRandomizer(); }
    });
    root.querySelectorAll('input[name="rn-mode"]').forEach((r) =>
      r.addEventListener("change", () => { S.randCfg.mode = r.value; saveDraft(); })
    );
    $("#rn-preset")?.addEventListener("change", (e) => {
      const pk = e.target.value;
      S.randCfg.preset = pk;
      if (PRESETS[pk]) Object.assign(S.randCfg, PRESETS[pk]);
      saveDraft();
      renderRandomizer();
    });
    root.querySelectorAll("[data-rt]").forEach((b) =>
      b.addEventListener("click", () => { S.randTab = b.dataset.rt; renderRandomizer(); })
    );
    root.querySelectorAll("[data-rk]").forEach((r) =>
      r.addEventListener("change", () => { S.randCfg[r.dataset.rk] = r.value; saveDraft(); })
    );
    root.querySelectorAll("[data-ck]").forEach((ck) =>
      ck.addEventListener("change", () => { S.randCfg[ck.dataset.ck] = ck.checked; saveDraft(); })
    );
    root.querySelectorAll("[data-nk]").forEach((n) =>
      n.addEventListener("change", () => { S.randCfg[n.dataset.nk] = Number(n.value) || 0; saveDraft(); })
    );
    root.querySelectorAll("[data-tk]").forEach((t) =>
      t.addEventListener("input", () => { S.randCfg[t.dataset.tk] = t.value; saveDraft(); })
    );
    $("#rn-b-jar")?.addEventListener("click", async () => {
      const r = await apiPost("/api/browse", { kind: "jar" });
      if (r.path) { await apiPost("/api/session", { randomizerJar: r.path }); await refreshState(); }
    });
    $("#rn-b-rnqs")?.addEventListener("click", async () => {
      const r = await apiPost("/api/browse", { kind: "rnqs" });
      if (r.path) { await apiPost("/api/session", { randomizerRnqs: r.path }); await refreshState(); }
    });
    $("#rn-discard")?.addEventListener("click", async () => {
      S.randCfg = { ...DEFAULT_RAND_CFG };
      await apiPost("/api/randomizer/draft", { action: "discard" });
      toast("Borrador descartado", "warn");
      renderRandomizer();
    });
    $("#rn-export")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/randomizer/export", { config: S.randCfg });
        if (res.path) toast("Ajustes guardados en JSON");
      } catch (e) { toast(e.message, "err"); }
    });
    $("#rn-import")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/randomizer/import");
        if (res.config) { Object.assign(S.randCfg, res.config); saveDraft(); toast("Ajustes cargados"); renderRandomizer(); }
      } catch (e) { toast(e.message, "err"); }
    });
    $("#rn-publish")?.addEventListener("click", async () => {
      try {
        await apiPost("/api/randomizer/publish", { config: S.randCfg });
        toast("Configuración publicada en la sala Firebase");
      } catch (e) { toast(e.message, "err"); }
    });
    $("#rn-run")?.addEventListener("click", async () => {
      try {
        const out = await apiPost("/api/browse", { kind: "save_out" });
        if (!out.path) return;
        const res = await apiPost("/api/randomizer/run", {
          romIn: S.randCfg.romPath,
          romOut: out.path,
          jarPath: S.state.session?.randomizerJar || "",
          rnqsPath: S.state.session?.randomizerRnqs || "",
          seed: S.randCfg.seed || "",
        });
        toast(res.message || "Ejecutando Randomizer…");
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
  }

  function renderSettings() {
    const root = $("#view-settings");
    const sess = S.state.session || {};
    const acc = (id, title, bodyHtml) => `
      <div class="accordion ${S.openAccordions.has(id) ? "open" : ""}" data-acc="${id}">
        <button type="button" class="accordion-head" data-acc-btn="${id}">
          <span class="accordion-caret">▸</span><span>${esc(title)}</span>
        </button>
        <div class="accordion-body">${bodyHtml}</div>
      </div>`;

    const emuRows = EMU_LINKS.map((em) => {
      const val = sess.emulators?.[em.id] || S.state.emulatorsDetected?.[em.id] || "";
      return `<div class="emu-row">
        <div class="emu-meta"><strong>${esc(em.name)}</strong><small>${esc(em.sub)}</small></div>
        <input class="input" style="flex:1" data-emu-val="${em.id}" value="${esc(val)}" placeholder="No configurado" />
        <button type="button" class="btn" data-emu-browse="${em.id}">Examinar</button>
        <button type="button" class="btn" data-emu-url="${esc(em.url)}">Oficial</button>
      </div>`;
    }).join("");

    const libCovers = (S.state.library || [])
      .map(
        (g) => `<div class="emu-row">
          <div class="emu-meta" style="width:200px"><strong>${esc(g.name)}</strong><small>${esc(g.coverFile || "Portada automática")}</small></div>
          <button type="button" class="btn" data-cov-pick="${esc(g.id)}">Elegir imagen</button>
          <button type="button" class="btn" data-cov-clear="${esc(g.id)}">Restaurar</button>
        </div>`
      )
      .join("") || `<span class="muted">Añade primero una ROM en Biblioteca.</span>`;

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="page-title-row">
            <img src="/assets/logo.png" alt="" />
            <h1 class="page-title">Ajustes</h1>
          </div>
        </div>
        <button type="button" class="icon-btn" id="st-help">?</button>
      </div>

      ${acc(
        "conn",
        "Conexión & Sala Firebase",
        `<div class="form-grid-2">
          <div class="form-field" style="grid-column:1 / -1">
            <label>Acceso rápido · Pegar enlace de invitación de la web</label>
            <div class="row-wrap">
              <input class="input" style="flex:1" id="st-invite-paste" placeholder="Pega el enlace de «Copiar invitación» de la web (?room=...&db=...)" />
              <button type="button" class="btn" id="st-invite-apply">Rellenar</button>
            </div>
          </div>
          <div class="form-field" style="grid-column:1 / -1"><label>URL Firebase RTDB</label><input class="input" id="st-db" value="${esc(sess.dbUrl || "")}" placeholder="https://tu-proyecto-default-rtdb.europe-west1.firebasedatabase.app" /></div>
          <div class="form-field"><label>Código de sala</label><input class="input" id="st-room" value="${esc(sess.roomCode || "")}" placeholder="LOCKE-XXXX" /></div>
          <div class="form-field"><label>Tu nombre</label><input class="input" id="st-name" value="${esc(sess.playerName || "Entrenador")}" /></div>
          <div class="form-field"><label>Avatar</label><select class="select" id="st-avatar">${AVATARS.map((a) => `<option value="${a}" ${sess.avatar === a ? "selected" : ""}>${a}</option>`).join("")}</select></div>
          <div class="form-field"><label>Caja Cementerio (0-40)</label><input class="input" type="number" id="st-gy" min="0" max="40" value="${Number(sess.gyBox) || 0}" /></div>
          <div class="form-field"><label>Intervalo sync (s)</label><input class="input" type="number" step="0.5" min="0.8" max="30" id="st-int" value="${Number(sess.interval) || 2}" /></div>
          <div class="form-field" style="grid-column:1 / -1">
            <label>URL Web oficial</label>
            <div class="row-wrap">
              <input class="input" style="flex:1" id="st-web" value="${esc(S.state.resolvedWebUrl || sess.webUrl || "")}" />
              <button type="button" class="btn" id="st-web-reset" title="Restaurar enlace oficial de GitHub Pages">Restaurar oficial</button>
            </div>
          </div>
        </div>
        <div class="row-wrap" style="margin-top:12px">
          <button type="button" class="btn btn-accent" id="st-save-conn">Guardar conexión</button>
          <button type="button" class="btn" id="st-test-conn">Probar conexión</button>
          <button type="button" class="btn" id="st-open-dir">Abrir carpeta de datos</button>
        </div>`
      )}

      ${acc(
        "lang",
        "Idioma",
        `<p class="accordion-desc">Idioma de la aplicación.</p>
         <select class="select" style="max-width:220px" id="st-lang">
           <option value="es" ${sess.language !== "en" ? "selected" : ""}>Español</option>
           <option value="en" ${sess.language === "en" ? "selected" : ""}>English</option>
         </select>`
      )}

      ${acc(
        "sound",
        "Sonido",
        `<p class="accordion-desc">Sonidos sutiles del propio Launcher al navegar y al sincronizar. No afecta al sonido de los emuladores.</p>
         <label class="opt-row"><input type="checkbox" id="st-sound" ${sess.sound !== false ? "checked" : ""} /><span>Sonidos de la interfaz</span></label>`
      )}

      ${acc(
        "updates",
        "Actualizaciones",
        (() => {
          const upd = S.state.updateInfo || {};
          const appVer = S.state.appVersion || "2.2.0";
          const statusLine = upd.hasUpdate
            ? `<span style="color:var(--ok);font-weight:700">⬆ Nueva versión disponible: ${esc(upd.latestVersion || "")}</span>`
            : upd.message
            ? `<span class="muted">${esc(upd.message)}</span>`
            : `<span class="muted">Cada actualización de la web compila automáticamente una versión nueva del Launcher.</span>`;
          return `<p class="accordion-desc">Versión instalada: <strong class="mono">v${esc(appVer)}</strong> (WebView2 Desktop).</p>
            <p class="accordion-desc" style="margin-top:-4px">${statusLine}</p>
            <label class="opt-row" style="margin-bottom:10px"><input type="checkbox" id="st-autoupdate" ${sess.autoUpdate !== false ? "checked" : ""} /><span>Actualizar Launcher automáticamente al iniciar cuando la web publique nueva versión</span></label>
            <div class="row-wrap">
              <button type="button" class="btn" id="st-upd-check">↻ Buscar actualizaciones</button>
              ${upd.hasUpdate ? `<button type="button" class="btn btn-accent" id="st-upd-install">⬇ Actualizar ahora</button>` : ""}
              <button type="button" class="btn" id="st-upd-dl">⬇ Descarga manual (.exe)</button>
              <button type="button" class="btn" id="st-check-web">📝 Ver Notas en la Web</button>
            </div>`;
        })()
      )}

      ${acc(
        "accent",
        "Color de acento",
        `<p class="accordion-desc">Color destacado de la app (botones, resaltados, pestaña activa). El texto encima se ajusta solo para leerse bien.</p>
         <div class="swatches-row">
           ${ACCENT_SWATCHES.map(
             (hex) =>
               `<button type="button" class="swatch ${String(sess.accentColor || "#3b82f6").toLowerCase() === hex ? "active" : ""}" data-swatch="${hex}" style="background:${hex}" title="${hex}"></button>`
           ).join("")}
           <label class="swatch-custom" title="Color personalizado">+<input type="color" id="st-accent-custom" value="${esc(sess.accentColor || "#3b82f6")}" /></label>
         </div>`
      )}

      ${acc(
        "bg",
        "Fondo",
        `<p class="accordion-desc">Elige un fondo personalizado para el launcher. Se verá suavemente detrás de las tarjetas translúcidas.</p>
         <div class="row-wrap" style="margin-bottom:10px">
           <button type="button" class="btn btn-accent" id="st-wp-pick">Elegir fondo…</button>
           <button type="button" class="btn" id="st-wp-clear">Restaurar predeterminado</button>
         </div>
         <div class="form-grid-2">
           <div class="form-field"><label>Opacidad (${Math.round((sess.wallpaperOpacity ?? 0.38) * 100)}%)</label><input type="range" id="st-wp-op" min="0" max="0.9" step="0.02" value="${sess.wallpaperOpacity ?? 0.38}" /></div>
           <div class="form-field"><label>Desenfoque (${sess.wallpaperBlur ?? 2}px)</label><input type="range" id="st-wp-blur" min="0" max="14" step="1" value="${sess.wallpaperBlur ?? 2}" /></div>
         </div>`
      )}

      ${acc("covers", "Portadas de juegos", libCovers)}
      ${acc("emus", "Emuladores (GBA / DS / 3DS / Switch)", emuRows)}
    `;

    $("#st-help")?.addEventListener("click", () => { S.view = "help"; renderActiveView(); });
    root.querySelectorAll("[data-acc-btn]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const id = btn.dataset.accBtn;
        if (S.openAccordions.has(id)) S.openAccordions.delete(id);
        else S.openAccordions.add(id);
        btn.closest(".accordion")?.classList.toggle("open");
      })
    );
    $("#st-invite-apply")?.addEventListener("click", () => {
      const raw = ($("#st-invite-paste")?.value || "").trim();
      if (!raw) return toast("Pega primero el enlace de invitación o URL de Firebase.", "warn");
      try {
        const u = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
        const dbParam = u.searchParams.get("db");
        const roomParam = u.searchParams.get("room");
        if (dbParam || roomParam) {
          if (dbParam) $("#st-db").value = dbParam.trim();
          if (roomParam) $("#st-room").value = roomParam.trim().toUpperCase();
          toast("URL y sala rellenadas. Revisa tu nombre y pulsa Guardar conexión.");
          return;
        }
        if (u.hostname.includes("firebasedatabase.app") || u.hostname.includes("firebaseio.com")) {
          $("#st-db").value = u.origin;
          toast("URL de Firebase rellenada. Revisa tu sala y pulsa Guardar conexión.");
          return;
        }
        toast("El enlace no contiene parámetros ?db= / ?room= ni una URL .firebasedatabase.app.", "warn");
      } catch {
        toast("Formato de enlace no válido.", "err");
      }
    });
    $("#st-save-conn")?.addEventListener("click", async () => {
      await apiPost("/api/session", {
        dbUrl: $("#st-db").value.trim(),
        roomCode: $("#st-room").value.trim().toUpperCase(),
        playerName: $("#st-name").value.trim() || "Entrenador",
        avatar: $("#st-avatar").value,
        gyBox: Number($("#st-gy").value) || 0,
        interval: Number($("#st-int").value) || 2,
        webUrl: $("#st-web").value.trim(),
      });
      toast("Conexión guardada");
      await refreshState();
    });
    $("#st-test-conn")?.addEventListener("click", async () => {
      try {
        await apiPost("/api/session", {
          dbUrl: $("#st-db").value.trim(),
          roomCode: $("#st-room").value.trim().toUpperCase(),
          playerName: $("#st-name").value.trim() || "Entrenador",
        });
        await apiPost("/api/cloud/refresh");
        toast("Conexión OK con Firebase");
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
    $("#st-open-dir")?.addEventListener("click", () => apiPost("/api/open-data-dir"));
    $("#st-upd-check")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/updates/check");
        const u = res.updateInfo || {};
        toast(u.message || "Comprobación completada", u.hasUpdate ? "ok" : "ok");
        await refreshState();
      } catch (e) { toast(e.message, "err"); }
    });
    $("#st-upd-install")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/updates/install");
        toast(res.message || "Actualizando launcher…");
      } catch (e) { toast(e.message, "err"); }
    });
    $("#st-upd-dl")?.addEventListener("click", () => {
      apiPost("/api/open-url", {
        url: S.state.latestDownloadUrl || "https://github.com/aleqpneo07/pokedata-locke/releases/latest/download/PokeData-Launcher.exe",
      });
    });
    $("#st-web-reset")?.addEventListener("click", async () => {
      const defUrl = S.state.defaultWebUrl || "https://aleqpneo07.github.io/pokedata-locke/";
      $("#st-web").value = defUrl;
      await apiPost("/api/session", { webUrl: defUrl });
      toast("URL oficial restaurada");
      await refreshState();
    });
    $("#st-autoupdate")?.addEventListener("change", async (e) => {
      await apiPost("/api/session", { autoUpdate: e.target.checked });
      S.state.session.autoUpdate = e.target.checked;
      toast(e.target.checked ? "Auto-actualización activada" : "Auto-actualización manual", "ok");
    });
    $("#st-check-web")?.addEventListener("click", async () => {
      try {
        const res = await apiPost("/api/open-web", { target: "changelog" });
        toast(`Abriendo ${res.url || "notas en la web"}`);
      } catch (e) { toast(e.message, "err"); }
    });
    $("#st-lang")?.addEventListener("change", async (e) => {
      await apiPost("/api/session", { language: e.target.value });
      await refreshState();
    });
    $("#st-sound")?.addEventListener("change", async (e) => {
      await apiPost("/api/session", { sound: e.target.checked });
      S.state.session.sound = e.target.checked;
      if (e.target.checked) playUiBeep(720, 0.06);
    });
    root.querySelectorAll("[data-swatch]").forEach((sw) =>
      sw.addEventListener("click", async () => {
        const col = sw.dataset.swatch;
        S.state.session.accentColor = col;
        applyVisualPrefs();
        root.querySelectorAll("[data-swatch]").forEach((x) => x.classList.toggle("active", x === sw));
        playUiBeep(620, 0.04);
        await apiPost("/api/session", { accentColor: col });
      })
    );
    $("#st-accent-custom")?.addEventListener("input", async (e) => {
      const col = e.target.value;
      S.state.session.accentColor = col;
      applyVisualPrefs();
      await apiPost("/api/session", { accentColor: col });
    });
    $("#st-wp-pick")?.addEventListener("click", async () => {
      const r = await apiPost("/api/browse", { kind: "wallpaper" });
      if (r.wallpaperUrl) { toast("Fondo actualizado"); await refreshState(); }
    });
    $("#st-wp-clear")?.addEventListener("click", async () => {
      await apiPost("/api/wallpaper/clear");
      toast("Fondo restaurado", "warn");
      await refreshState();
    });
    $("#st-wp-op")?.addEventListener("input", (e) => {
      S.state.session.wallpaperOpacity = Number(e.target.value);
      applyVisualPrefs();
    });
    $("#st-wp-op")?.addEventListener("change", (e) => apiPost("/api/session", { wallpaperOpacity: Number(e.target.value) }));
    $("#st-wp-blur")?.addEventListener("input", (e) => {
      S.state.session.wallpaperBlur = Number(e.target.value);
      applyVisualPrefs();
    });
    $("#st-wp-blur")?.addEventListener("change", (e) => apiPost("/api/session", { wallpaperBlur: Number(e.target.value) }));

    root.querySelectorAll("[data-cov-pick]").forEach((b) =>
      b.addEventListener("click", async () => {
        const r = await apiPost("/api/browse", { kind: "cover", gameId: b.dataset.covPick });
        if (r.coverFile) { toast("Portada actualizada"); await refreshState(); }
      })
    );
    root.querySelectorAll("[data-cov-clear]").forEach((b) =>
      b.addEventListener("click", async () => {
        await apiPost("/api/cover/clear", { gameId: b.dataset.covClear });
        toast("Portada restaurada", "warn");
        await refreshState();
      })
    );
    root.querySelectorAll("[data-emu-browse]").forEach((b) =>
      b.addEventListener("click", async () => {
        const eid = b.dataset.emuBrowse;
        const r = await apiPost("/api/browse", { kind: "emu" });
        if (r.path) {
          const emus = { ...(S.state.session.emulators || {}), [eid]: r.path };
          await apiPost("/api/session", { emulators: emus });
          toast("Emulador guardado");
          await refreshState();
        }
      })
    );
    root.querySelectorAll("[data-emu-url]").forEach((b) =>
      b.addEventListener("click", () => apiPost("/api/open-url", { url: b.dataset.emuUrl }))
    );
  }

  function renderLicenses() {
    $("#view-licenses").innerHTML = `
      <div class="page-head"><div><div class="page-title-row"><img src="/assets/logo.png" alt="" /><h1 class="page-title">Licencias y Créditos</h1></div></div></div>
      <div class="glass-card card-body stack">
        <div><strong>PokéData Locke Launcher</strong> — Código 100% original. No redistribuye ROMs ni emuladores propietarios.</div>
        <div class="muted" style="font-size:12.5px"><strong>Dependencias open-source:</strong> Python 3, pywebview (BSD-3), Pillow (HPND), watchdog (Apache-2.0), PyInstaller (GPLv2+ bootloader exception).</div>
        <div class="muted" style="font-size:12.5px"><strong>Emuladores compatibles (descarga oficial aparte):</strong> mGBA, melonDS, DeSmuME, Azahar, Ryujinx.</div>
      </div>
    `;
  }

  function renderHelp() {
    $("#view-help").innerHTML = `
      <div class="page-head"><div><div class="page-title-row"><img src="/assets/logo.png" alt="" /><h1 class="page-title">Ayuda</h1></div></div></div>
      <div class="glass-card card-body stack">
        <div><strong>1. ¿Cómo sincronizo mi partida automáticamente?</strong><p class="muted" style="margin:4px 0 0">Configura tu URL de Firebase y código de sala en Ajustes, vincula tu save en Biblioteca y pulsa «Jugar ahora». Cada vez que guardes partida dentro del juego, el launcher sube tu equipo, PC, cementerio y medallas.</p></div>
        <div><strong>2. ¿Cómo canjeo objetos de la Tienda en Boundless Black 2?</strong><p class="muted" style="margin:4px 0 0">Cierra el emulador, ve a Inventario, marca los objetos con insignia «BB2 listo» y pulsa «Canjear seleccionados». Se crea un backup <code>.bak</code> y se re-sella el doble SHA-256 <code>B2DEXEXT</code>.</p></div>
        <div><strong>3. ¿Dónde se guardan mis ajustes y logs?</strong><p class="muted mono" style="margin:4px 0 0">${esc(S.state.dataDir || "")}</p></div>
        <div><button type="button" class="btn btn-accent" id="help-open-dir">Abrir carpeta de datos</button></div>
      </div>
    `;
    $("#help-open-dir")?.addEventListener("click", () => apiPost("/api/open-data-dir"));
  }

  async function refreshState() {
    const prevDraft = S.state?.randDraft;
    S.state = await apiGet("/api/state");
    if (!prevDraft && S.state.randDraft) {
      Object.assign(S.randCfg, S.state.randDraft);
    }
    renderActiveView();
  }

  function silentCloudRefresh() {
    if (!(S.state?.session?.dbUrl || "").trim()) return;
    apiPost("/api/cloud/refresh")
      .then(() => refreshState())
      .catch(() => {});
  }

  function init() {
    $("#sidebar-nav").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view]");
      if (!btn) return;
      S.view = btn.dataset.view;
      playUiBeep(520, 0.03);
      renderActiveView();
      if (S.view === "inventory") silentCloudRefresh();
    });
    $("#btn-topbar-user").addEventListener("click", () => {
      S.view = "settings";
      S.openAccordions.add("conn");
      renderActiveView();
    });
    $("#modal-close").addEventListener("click", closeModal);
    $("#modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") closeModal();
    });

    refreshState()
      .then(() => silentCloudRefresh())
      .catch((err) => toast(`Error inicializando backend: ${err.message}`, "err"));
    S.pollTimer = setInterval(() => {
      if (!S.state) return;
      apiGet("/api/state")
        .then((next) => {
          const changed =
            JSON.stringify(next.watcher) !== JSON.stringify(S.state.watcher) ||
            JSON.stringify(next.lastSync) !== JSON.stringify(S.state.lastSync) ||
            JSON.stringify(next.updateInfo) !== JSON.stringify(S.state.updateInfo) ||
            next.randLog !== S.state.randLog;
          S.state = next;
          if (changed && (S.view === "home" || S.view === "randomizer")) {
            renderActiveView();
          } else {
            renderTopbar();
          }
        })
        .catch(() => {});
    }, 2500);
  }

  init();
})();
