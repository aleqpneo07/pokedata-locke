/**
 * Motor híbrido de animaciones de combate para la Arena Showdown.
 * Combina sprites oficiales de efectos (/fx/*.png de Pokémon Showdown, cargados sin crossOrigin
 * y con fallback procedural 100% offline) con renderizado Canvas 2D a 60 FPS:
 * rayos ramificados, llamaradas, olas, terremotos, meteoros, cortes, puños, patadas,
 * mordiscos, esferas, tormentas de hojas, drenaje, ondas sónicas, escudos, boosts,
 * curación, trampas (Roca Sigilo / Púas / Púas Tóxicas / Red Viscosa) y Pokéball.
 *
 * Código 100% original — no copia código AGPLv3 de pokemon-showdown-client.
 * Compatible con ES Modules nativos y bundle_singlefile.py (prefijo interno _ba).
 */

const _BA_FX_BASE = "https://play.pokemonshowdown.com/fx/";
const _BA_VERIFIED_FX = [
  "fireball", "wisp", "lightning", "electroball", "waterwisp", "shell",
  "iceball", "icicle", "energyball", "leaf1", "leaf2", "petal",
  "shadowball", "blackwisp", "moon", "poisonwisp", "poisoncaltrop",
  "rock1", "rock2", "rock3", "mudwisp", "bone", "feather", "gear",
  "sword", "shine", "heart", "rainbow", "hitmarker", "impact",
  "fist", "foot", "leftslash", "rightslash", "caltrop", "web", "pokeball",
];

const _BA_TYPE_THEMES = {
  Normal:   { color: "#e2e8f0", accent: "#94a3b8", fx: "impact" },
  Fire:     { color: "#f97316", accent: "#fef08a", fx: "fireball" },
  Water:    { color: "#38bdf8", accent: "#bae6fd", fx: "waterwisp" },
  Electric: { color: "#facc15", accent: "#fef9c3", fx: "lightning" },
  Grass:    { color: "#22c55e", accent: "#bbf7d0", fx: "leaf1" },
  Ice:      { color: "#67e8f9", accent: "#ecfeff", fx: "icicle" },
  Fighting: { color: "#ea580c", accent: "#fed7aa", fx: "fist" },
  Poison:   { color: "#a855f7", accent: "#e9d5ff", fx: "poisonwisp" },
  Ground:   { color: "#d97706", accent: "#fde68a", fx: "mudwisp" },
  Flying:   { color: "#93c5fd", accent: "#eff6ff", fx: "feather" },
  Psychic:  { color: "#ec4899", accent: "#fbcfe8", fx: "shine" },
  Bug:      { color: "#84cc16", accent: "#ecfccb", fx: "leaf2" },
  Rock:     { color: "#ca8a04", accent: "#fef08a", fx: "rock1" },
  Ghost:    { color: "#7c3aed", accent: "#ddd6fe", fx: "shadowball" },
  Dragon:   { color: "#6366f1", accent: "#c7d2fe", fx: "wisp" },
  Dark:     { color: "#64748b", accent: "#cbd5e1", fx: "blackwisp" },
  Steel:    { color: "#94a3b8", accent: "#f8fafc", fx: "gear" },
  Fairy:    { color: "#f472b6", accent: "#fce7f3", fx: "heart" },
};

// Diccionario explícito de animaciones para ~140 movimientos icónicos/competitivos
const _BA_MOVE_PROFILES = {
  // Fuego
  flamethrower: { kind: "fireStream", noLunge: true, flash: "#f97316" },
  fireblast: { kind: "fireStream", heavy: true, noLunge: true, flash: "#ef4444", shake: true },
  overheat: { kind: "fireStream", heavy: true, noLunge: true, flash: "#f97316", shake: true },
  heatwave: { kind: "fireStream", heavy: true, noLunge: true, flash: "#fb923c" },
  lavaplume: { kind: "fireStream", heavy: true, noLunge: true, flash: "#f97316" },
  incinerate: { kind: "fireStream", noLunge: true },
  blueflare: { kind: "fireStream", color: "#38bdf8", heavy: true, noLunge: true, flash: "#38bdf8", shake: true },
  flareblitz: { kind: "elementalTackle", fx: "fireball", color: "#f97316", flash: "#f97316", shake: true },
  flamecharge: { kind: "elementalTackle", fx: "fireball", color: "#fb923c" },
  sacredfire: { kind: "fireStream", heavy: true, noLunge: true, flash: "#f59e0b" },
  pyroball: { kind: "shadowOrb", fx: "fireball", color: "#f97316", heavy: true, shake: true },
  torchsong: { kind: "soundWave", color: "#f97316", fx: "fireball", noLunge: true },
  willowisp: { kind: "shadowOrb", fx: "wisp", color: "#60a5fa", noLunge: true },
  eruption: { kind: "explosion", color: "#f97316", fx: "fireball", noLunge: true, shake: true, flash: "#f97316" },
  armorcanon: { kind: "beam", color: "#f97316", fx: "fireball", noLunge: true, flash: "#f97316", shake: true },
  armorcannon: { kind: "beam", color: "#f97316", fx: "fireball", noLunge: true, flash: "#f97316", shake: true },
  bitterblade: { kind: "slash", color: "#f97316", fx: "fireball" },

  // Eléctrico
  thunderbolt: { kind: "lightningStrike", noLunge: true, flash: "#facc15" },
  thunder: { kind: "lightningStrike", heavy: true, noLunge: true, flash: "#fef08a", shake: true },
  discharge: { kind: "lightningStrike", heavy: true, noLunge: true, flash: "#facc15" },
  voltswitch: { kind: "lightningStrike", noLunge: true },
  thunderwave: { kind: "lightningStrike", light: true, noLunge: true },
  spark: { kind: "elementalTackle", fx: "lightning", color: "#facc15" },
  wildcharge: { kind: "elementalTackle", fx: "lightning", color: "#facc15", shake: true },
  zingzap: { kind: "elementalTackle", fx: "lightning", color: "#facc15" },
  electroball: { kind: "shadowOrb", fx: "electroball", color: "#facc15", noLunge: true },
  electroweb: { kind: "hazardThrow", fx: "web", color: "#facc15", noLunge: true },
  overdrive: { kind: "soundWave", color: "#facc15", fx: "lightning", noLunge: true },
  paraboliccharge: { kind: "drain", color: "#facc15", fx: "electroball", noLunge: true },

  // Agua
  surf: { kind: "waterWave", noLunge: true, flash: "#0ea5e9" },
  muddywater: { kind: "waterWave", color: "#92400e", fx: "mudwisp", noLunge: true },
  scald: { kind: "waterWave", noLunge: true },
  hydropump: { kind: "beam", color: "#38bdf8", fx: "waterwisp", heavy: true, noLunge: true, flash: "#38bdf8", shake: true },
  hydrosteam: { kind: "beam", color: "#38bdf8", fx: "waterwisp", noLunge: true },
  waterfall: { kind: "waterWave", heavy: true },
  liquidation: { kind: "waterWave" },
  aquajet: { kind: "elementalTackle", fx: "waterwisp", color: "#38bdf8" },
  wavecrash: { kind: "waterWave", heavy: true, shake: true },
  razorshell: { kind: "slash", color: "#38bdf8", fx: "shell" },
  bubblebeam: { kind: "waterWave", noLunge: true },
  whirlpool: { kind: "waterWave", noLunge: true },
  watershuriken: { kind: "shadowOrb", fx: "waterwisp", color: "#38bdf8", noLunge: true },
  originpulse: { kind: "beam", color: "#0ea5e9", fx: "waterwisp", heavy: true, noLunge: true, flash: "#0ea5e9", shake: true },

  // Hielo
  icebeam: { kind: "beam", color: "#67e8f9", fx: "icicle", noLunge: true, flash: "#cffafe" },
  blizzard: { kind: "meteorFall", fx: "iceball", color: "#67e8f9", heavy: true, noLunge: true, flash: "#ecfeff", shake: true },
  iciclecrash: { kind: "meteorFall", fx: "icicle", color: "#67e8f9", noLunge: true, shake: true },
  iceshard: { kind: "shadowOrb", fx: "icicle", color: "#a5f3fc", noLunge: true },
  freezedry: { kind: "beam", color: "#a5f3fc", fx: "iceball", noLunge: true },
  tripleaxel: { kind: "kickImpact", color: "#67e8f9", fx: "icicle" },
  aurorabeam: { kind: "beam", color: "#67e8f9", fx: "rainbow", noLunge: true },
  auroraveil: { kind: "protectShield", color: "#67e8f9", noLunge: true },

  // Planta
  gigadrain: { kind: "drain", color: "#22c55e", fx: "energyball", noLunge: true },
  megadrain: { kind: "drain", color: "#22c55e", fx: "energyball", noLunge: true },
  absorb: { kind: "drain", color: "#22c55e", fx: "energyball", noLunge: true },
  hornleech: { kind: "drain", color: "#22c55e", fx: "leaf1" },
  leechlife: { kind: "drain", color: "#84cc16", fx: "energyball" },
  strengthsap: { kind: "drain", color: "#22c55e", fx: "heart", noLunge: true },
  leafstorm: { kind: "leafStorm", fx: "leaf1", color: "#22c55e", heavy: true, noLunge: true },
  petalblizzard: { kind: "leafStorm", fx: "petal", color: "#f472b6", heavy: true, noLunge: true },
  petaldance: { kind: "leafStorm", fx: "petal", color: "#f472b6", noLunge: true },
  razorleaf: { kind: "leafStorm", fx: "leaf2", color: "#22c55e", noLunge: true },
  magicalleaf: { kind: "leafStorm", fx: "leaf1", color: "#4ade80", noLunge: true },
  flowertrick: { kind: "leafStorm", fx: "petal", color: "#22c55e", noLunge: true },
  energyball: { kind: "shadowOrb", fx: "energyball", color: "#22c55e", noLunge: true },
  seedbomb: { kind: "shadowOrb", fx: "energyball", color: "#16a34a", noLunge: true },
  solarbeam: { kind: "beam", color: "#84cc16", fx: "shine", heavy: true, noLunge: true, flash: "#fef08a", shake: true },
  leafblade: { kind: "slash", color: "#22c55e", fx: "leaf1" },
  woodhammer: { kind: "elementalTackle", fx: "leaf1", color: "#15803d", shake: true },
  trailblaze: { kind: "leafStorm", fx: "leaf1", color: "#4ade80" },
  spore: { kind: "leafStorm", fx: "petal", color: "#facc15", noLunge: true },
  leechseed: { kind: "hazardThrow", fx: "leaf2", color: "#22c55e", noLunge: true },
  synthesis: { kind: "healAura", color: "#22c55e", noLunge: true },

  // Tierra y Roca
  earthquake: { kind: "earthquake", noLunge: true, shake: true },
  earthpower: { kind: "earthquake", fx: "rock1", noLunge: true, shake: true },
  bulldoze: { kind: "earthquake", noLunge: true, shake: true },
  stompingtantrum: { kind: "earthquake", shake: true },
  headlongrush: { kind: "earthquake", shake: true },
  highhorsepower: { kind: "earthquake", shake: true },
  magnitude: { kind: "earthquake", noLunge: true, shake: true },
  scorchingsands: { kind: "earthquake", fx: "fireball", color: "#f59e0b", noLunge: true },
  precipiceblades: { kind: "earthquake", fx: "rock2", heavy: true, noLunge: true, shake: true },
  rockslide: { kind: "meteorFall", fx: "rock1", color: "#ca8a04", noLunge: true, shake: true },
  stoneedge: { kind: "meteorFall", fx: "rock2", color: "#d97706", noLunge: true, shake: true },
  powergem: { kind: "meteorFall", fx: "shine", color: "#facc15", noLunge: true },
  diamondstorm: { kind: "meteorFall", fx: "shine", color: "#e0f2fe", noLunge: true, shake: true },
  stealthrock: { kind: "hazardThrow", fx: "rock1", color: "#a16207", noLunge: true },
  spikes: { kind: "hazardThrow", fx: "caltrop", color: "#d4a373", noLunge: true },
  toxicspikes: { kind: "hazardThrow", fx: "poisoncaltrop", color: "#a855f7", noLunge: true },
  stickyweb: { kind: "hazardThrow", fx: "web", color: "#e2e8f0", noLunge: true },

  // Lucha
  closecombat: { kind: "punchFlurry", color: "#ea580c", heavy: true, shake: true },
  drainpunch: { kind: "punchFlurry", color: "#22c55e" },
  machpunch: { kind: "punchFlurry", color: "#f97316" },
  focuspunch: { kind: "punchFlurry", color: "#ef4444", heavy: true, shake: true },
  dynamicpunch: { kind: "punchFlurry", color: "#ea580c", shake: true },
  hammerarm: { kind: "punchFlurry", color: "#dc2626", shake: true },
  megapunch: { kind: "punchFlurry", color: "#e2e8f0" },
  firepunch: { kind: "punchFlurry", color: "#f97316", fx: "fireball" },
  icepunch: { kind: "punchFlurry", color: "#67e8f9", fx: "icicle" },
  thunderpunch: { kind: "punchFlurry", color: "#facc15", fx: "lightning" },
  bulletpunch: { kind: "punchFlurry", color: "#94a3b8", fx: "gear" },
  meteormash: { kind: "punchFlurry", color: "#94a3b8", fx: "shine", shake: true },
  bodypress: { kind: "elementalTackle", fx: "impact", color: "#ea580c", shake: true },
  aurasphere: { kind: "shadowOrb", fx: "electroball", color: "#38bdf8", noLunge: true },
  focusblast: { kind: "shadowOrb", fx: "energyball", color: "#f97316", heavy: true, noLunge: true, flash: "#fb923c", shake: true },
  highjumpkick: { kind: "kickImpact", color: "#ea580c", shake: true },
  lowkick: { kind: "kickImpact", color: "#ea580c" },
  blazekick: { kind: "kickImpact", color: "#f97316", fx: "fireball" },
  doublekick: { kind: "kickImpact", color: "#ea580c" },
  megakick: { kind: "kickImpact", color: "#e2e8f0", shake: true },
  sacredsword: { kind: "slash", color: "#38bdf8", fx: "sword" },
  bulkup: { kind: "statBoost", color: "#ea580c", noLunge: true },

  // Fantasma y Siniestro
  shadowball: { kind: "shadowOrb", fx: "shadowball", color: "#7c3aed", noLunge: true, flash: "#4c1d95" },
  shadowsneak: { kind: "elementalTackle", fx: "blackwisp", color: "#7c3aed" },
  shadowclaw: { kind: "slash", color: "#7c3aed", fx: "blackwisp" },
  hex: { kind: "shadowOrb", fx: "wisp", color: "#9333ea", noLunge: true },
  poltergeist: { kind: "meteorFall", fx: "blackwisp", color: "#7c3aed", noLunge: true, shake: true },
  astralbarrage: { kind: "meteorFall", fx: "shadowball", color: "#a855f7", heavy: true, noLunge: true, flash: "#581c87", shake: true },
  darkpulse: { kind: "shadowOrb", fx: "blackwisp", color: "#475569", pulse: true, noLunge: true },
  crunch: { kind: "bite", color: "#475569" },
  bite: { kind: "bite", color: "#64748b" },
  psychicfangs: { kind: "bite", color: "#ec4899" },
  icefang: { kind: "bite", color: "#67e8f9", fx: "icicle" },
  firefang: { kind: "bite", color: "#f97316", fx: "fireball" },
  thunderfang: { kind: "bite", color: "#facc15", fx: "lightning" },
  poisonfang: { kind: "bite", color: "#a855f7", fx: "poisonwisp" },
  hyperfang: { kind: "bite", color: "#e2e8f0" },
  jawlock: { kind: "bite", color: "#475569", shake: true },
  nightslash: { kind: "slash", color: "#64748b", fx: "blackwisp" },
  kowtowcleave: { kind: "slash", color: "#475569", fx: "sword" },
  knockoff: { kind: "elementalTackle", fx: "blackwisp", color: "#64748b" },
  suckerpunch: { kind: "punchFlurry", color: "#475569", fx: "blackwisp" },
  nastyplot: { kind: "statBoost", color: "#7c3aed", noLunge: true },
  snarl: { kind: "soundWave", color: "#64748b", fx: "blackwisp", noLunge: true },

  // Dragón
  dracometeor: { kind: "meteorFall", fx: "fireball", color: "#6366f1", heavy: true, noLunge: true, flash: "#6366f1", shake: true },
  dragonpulse: { kind: "beam", color: "#6366f1", fx: "wisp", noLunge: true, flash: "#818cf8" },
  dragonclaw: { kind: "slash", color: "#6366f1", fx: "wisp" },
  outrage: { kind: "elementalTackle", fx: "wisp", color: "#6366f1", shake: true },
  dragondance: { kind: "statBoost", color: "#6366f1", fx: "wisp", noLunge: true },
  clangingscales: { kind: "soundWave", color: "#6366f1", fx: "shine", noLunge: true, shake: true },
  glaiverush: { kind: "slash", color: "#6366f1", fx: "sword", shake: true },

  // Veneno
  sludgebomb: { kind: "sludgeLob", color: "#a855f7", noLunge: true },
  sludgewave: { kind: "waterWave", color: "#a855f7", fx: "poisonwisp", noLunge: true },
  gunkshot: { kind: "sludgeLob", color: "#9333ea", heavy: true, noLunge: true, shake: true },
  toxic: { kind: "sludgeLob", color: "#a855f7", noLunge: true },
  venoshock: { kind: "sludgeLob", color: "#c084fc", noLunge: true },
  acidspray: { kind: "sludgeLob", color: "#a855f7", noLunge: true },
  crosspoison: { kind: "slash", color: "#a855f7", fx: "poisonwisp" },
  mortalspin: { kind: "sludgeLob", color: "#a855f7" },

  // Psíquico y Hada
  psychic: { kind: "shadowOrb", fx: "shine", color: "#ec4899", pulse: true, noLunge: true, flash: "#ec4899" },
  psyshock: { kind: "shadowOrb", fx: "shine", color: "#f472b6", pulse: true, noLunge: true },
  psybeam: { kind: "beam", color: "#ec4899", fx: "rainbow", noLunge: true },
  psychocut: { kind: "slash", color: "#ec4899", fx: "shine" },
  calmmind: { kind: "statBoost", color: "#ec4899", fx: "shine", noLunge: true },
  trickroom: { kind: "protectShield", color: "#a855f7", noLunge: true, flash: "#a855f7" },
  moonblast: { kind: "shadowOrb", fx: "moon", color: "#f472b6", heavy: true, noLunge: true, flash: "#fbcfe8" },
  dazzlinggleam: { kind: "beam", color: "#f9a8d4", fx: "shine", heavy: true, noLunge: true, flash: "#fdf2f8" },
  playrough: { kind: "elementalTackle", fx: "heart", color: "#f472b6" },
  drainingkiss: { kind: "drain", color: "#f472b6", fx: "heart", noLunge: true },
  moonlight: { kind: "healAura", color: "#f472b6", fx: "moon", noLunge: true },
  alluringvoice: { kind: "soundWave", color: "#f472b6", fx: "heart", noLunge: true },

  // Acero, Volador, Bicho y Normal
  flashcannon: { kind: "beam", color: "#cbd5e1", fx: "gear", noLunge: true, flash: "#e2e8f0" },
  steelbeam: { kind: "beam", color: "#cbd5e1", fx: "gear", heavy: true, noLunge: true, flash: "#f8fafc", shake: true },
  ironhead: { kind: "elementalTackle", fx: "gear", color: "#cbd5e1", shake: true },
  heavyslam: { kind: "earthquake", fx: "impact", color: "#94a3b8", shake: true },
  makeitrain: { kind: "meteorFall", fx: "shine", color: "#fbbf24", heavy: true, noLunge: true, flash: "#fef08a", shake: true },
  behemothblade: { kind: "slash", color: "#94a3b8", fx: "sword", shake: true },
  shiftgear: { kind: "statBoost", color: "#94a3b8", fx: "gear", noLunge: true },
  irondefense: { kind: "protectShield", color: "#94a3b8", noLunge: true },
  bravebird: { kind: "meteorFall", fx: "feather", color: "#93c5fd", heavy: true, shake: true },
  hurricane: { kind: "meteorFall", fx: "feather", color: "#60a5fa", heavy: true, noLunge: true, shake: true },
  airslash: { kind: "slash", color: "#93c5fd", fx: "feather" },
  roost: { kind: "healAura", color: "#93c5fd", fx: "feather", noLunge: true },
  oblivionwing: { kind: "drain", color: "#ef4444", fx: "feather", noLunge: true },
  tailwind: { kind: "leafStorm", fx: "feather", color: "#e0f2fe", noLunge: true },
  defog: { kind: "leafStorm", fx: "feather", color: "#cbd5e1", noLunge: true },
  xscissor: { kind: "slash", color: "#84cc16", fx: "leaf2" },
  bugbuzz: { kind: "soundWave", color: "#84cc16", fx: "leaf2", noLunge: true },
  quiverdance: { kind: "statBoost", color: "#84cc16", fx: "petal", noLunge: true },
  uturn: { kind: "elementalTackle", fx: "leaf2", color: "#84cc16" },
  pollenpuff: { kind: "shadowOrb", fx: "energyball", color: "#facc15", noLunge: true },
  swordsdance: { kind: "statBoost", color: "#f59e0b", fx: "sword", noLunge: true },
  shellsmash: { kind: "statBoost", color: "#ef4444", fx: "shell", noLunge: true, shake: true },
  agility: { kind: "statBoost", color: "#38bdf8", fx: "shine", noLunge: true },
  hyperbeam: { kind: "beam", color: "#fbbf24", fx: "shine", heavy: true, noLunge: true, flash: "#fef08a", shake: true },
  gigaimpact: { kind: "elementalTackle", fx: "impact", color: "#fbbf24", heavy: true, shake: true },
  boomburst: { kind: "soundWave", color: "#f1f5f9", heavy: true, noLunge: true, shake: true, flash: "#ffffff" },
  hypervoice: { kind: "soundWave", color: "#e2e8f0", noLunge: true },
  uproar: { kind: "soundWave", color: "#f59e0b", noLunge: true },
  perishsong: { kind: "soundWave", color: "#7c3aed", fx: "blackwisp", noLunge: true },
  roar: { kind: "soundWave", color: "#94a3b8", noLunge: true },
  extremespeed: { kind: "elementalTackle", fx: "shine", color: "#f8fafc" },
  quickattack: { kind: "elementalTackle", fx: "impact", color: "#e2e8f0" },
  rapidspin: { kind: "elementalTackle", fx: "gear", color: "#e2e8f0" },
  explosion: { kind: "explosion", color: "#f97316", fx: "fireball", noLunge: true, shake: true, flash: "#fef08a" },
  selfdestruct: { kind: "explosion", color: "#f97316", fx: "fireball", noLunge: true, shake: true, flash: "#ffffff" },
  mistyexplosion: { kind: "explosion", color: "#f472b6", fx: "petal", noLunge: true, shake: true, flash: "#fce7f3" },
  mindblown: { kind: "explosion", color: "#f97316", fx: "fireball", noLunge: true, shake: true, flash: "#f97316" },
  protect: { kind: "protectShield", color: "#38bdf8", noLunge: true },
  detect: { kind: "protectShield", color: "#facc15", noLunge: true },
  kingsshield: { kind: "protectShield", color: "#fbbf24", noLunge: true },
  spikyshield: { kind: "protectShield", color: "#22c55e", noLunge: true },
  banefulbunker: { kind: "protectShield", color: "#a855f7", noLunge: true },
  obstruct: { kind: "protectShield", color: "#64748b", noLunge: true },
  silktrap: { kind: "protectShield", color: "#84cc16", noLunge: true },
  reflect: { kind: "protectShield", color: "#f59e0b", noLunge: true },
  lightscreen: { kind: "protectShield", color: "#ec4899", noLunge: true },
  substitute: { kind: "protectShield", color: "#94a3b8", noLunge: true },
  recover: { kind: "healAura", color: "#22c55e", noLunge: true },
  softboiled: { kind: "healAura", color: "#22c55e", noLunge: true },
  slackoff: { kind: "healAura", color: "#22c55e", noLunge: true },
  morningsun: { kind: "healAura", color: "#facc15", noLunge: true },
  wish: { kind: "healAura", color: "#f472b6", fx: "shine", noLunge: true },
  rest: { kind: "healAura", color: "#38bdf8", noLunge: true },
  milkdrink: { kind: "healAura", color: "#22c55e", noLunge: true },
  healorder: { kind: "healAura", color: "#84cc16", noLunge: true },
};

const _baSprites = new Map();
let _baPreloaded = false;
let _baCanvas = null;
let _baCtx = null;
let _baRafId = 0;
let _baActiveAnims = [];
let _baW = 640;
let _baH = 360;

export function preloadBattleFxSprites() {
  if (_baPreloaded) return;
  _baPreloaded = true;
  if (typeof location !== "undefined" && location.protocol === "file:") {
    return; // Modo offline file:// usa gráficos procedurales Canvas 2D sin errores de red
  }
  for (const key of _BA_VERIFIED_FX) {
    const img = new Image();
    // Sin img.crossOrigin: evita errores CORS porque /fx/*.png no envía Access-Control-Allow-Origin.
    // Nunca se llama a getImageData() ni toDataURL() en el canvas.
    img.decoding = "async";
    img.onerror = () => {
      _baSprites.delete(key);
    };
    img.src = `${_BA_FX_BASE}${key}.png`;
    _baSprites.set(key, img);
  }
}

function _baGetSprite(key) {
  if (!key) return null;
  const img = _baSprites.get(key);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

function _baClamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function _baLerp(a, b, t) {
  return a + (b - a) * t;
}

function _baEaseOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function _baEaseInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function _baEnsureCanvas() {
  const canvas = document.getElementById("ps-fx-canvas");
  if (!canvas) return null;
  const stage = canvas.closest(".ps-center-arena") || canvas.parentElement;
  if (!stage) return null;
  const w = Math.max(320, Math.round(stage.clientWidth || 640));
  const h = Math.max(200, Math.round(stage.clientHeight || 360));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (_baCanvas !== canvas || canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    _baCanvas = canvas;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    _baW = w;
    _baH = h;
    _baCtx = canvas.getContext("2d");
  }
  if (_baCtx) {
    _baCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { canvas, ctx: _baCtx, stage, w: _baW, h: _baH };
}

function _baGetAnchorPoints(stage, w, h) {
  const sr = stage.getBoundingClientRect();
  const pick = (zoneId, fxPct, fyPct) => {
    const img = document.querySelector(`#${zoneId} .ps-sprite`);
    if (img && sr.width > 0 && sr.height > 0) {
      const r = img.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) {
        return {
          x: (r.left - sr.left + r.width / 2) * (w / sr.width),
          y: (r.top - sr.top + r.height / 2) * (h / sr.height),
        };
      }
    }
    return { x: fxPct * w, y: fyPct * h };
  };
  return {
    me: pick("arena-me-zone", 0.27, 0.68),
    opp: pick("arena-opp-zone", 0.73, 0.36),
  };
}

function _baTriggerStageShake(stage) {
  if (!stage) return;
  stage.classList.remove("ps-stage-shake");
  void stage.offsetWidth;
  stage.classList.add("ps-stage-shake");
  setTimeout(() => stage.classList.remove("ps-stage-shake"), 460);
}

function _baTriggerStageFlash(color) {
  const layer = document.getElementById("ps-fx-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "ps-stage-flash";
  el.style.setProperty("--stage-flash-color", color || "#ffffff");
  layer.appendChild(el);
  setTimeout(() => el.remove(), 380);
}

function _baDrawSprite(ctx, key, x, y, size, angle = 0, alpha = 1) {
  const img = _baGetSprite(key);
  if (!img) return false;
  ctx.save();
  ctx.globalAlpha = _baClamp(alpha, 0, 1);
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
  return true;
}

function _baDrawGlowCircle(ctx, x, y, radius, innerColor, outerColor, alpha = 1) {
  if (radius <= 0.5 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = _baClamp(alpha, 0, 1);
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.45, outerColor);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function _baDrawShockRing(ctx, x, y, rx, ry, color, width = 3, alpha = 1) {
  if (rx <= 0.5 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = _baClamp(alpha, 0, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function _baBuildLightningPath(x1, y1, x2, y2, segs = 10, jitter = 18) {
  const pts = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (Math.random() - 0.5) * 2 * jitter;
    pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

function _baDrawBolt(ctx, pts, color, glowWidth, coreWidth, alpha) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = _baClamp(alpha, 0, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowBlur = 16;
  ctx.shadowColor = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = glowWidth;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = coreWidth;
  ctx.stroke();
  ctx.restore();
}

export function resolveMoveAnimationProfile(moveId, moveName, moveType, moveCat) {
  const key = String(moveId || moveName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const theme = _BA_TYPE_THEMES[moveType] || _BA_TYPE_THEMES.Normal;
  const explicit = _BA_MOVE_PROFILES[key];
  if (explicit) {
    return {
      kind: explicit.kind,
      color: explicit.color || theme.color,
      accent: theme.accent,
      fx: explicit.fx || theme.fx,
      heavy: Boolean(explicit.heavy),
      light: Boolean(explicit.light),
      pulse: Boolean(explicit.pulse),
      noLunge: Boolean(explicit.noLunge),
      shake: Boolean(explicit.shake),
      flash: explicit.flash || "",
    };
  }

  // Clasificador inteligente de respaldo para los 951 movimientos
  const nameKey = `${key} ${String(moveName || "").toLowerCase()}`;
  let kind = "";
  let noLunge = moveCat !== "Physical";
  let fx = theme.fx;
  let shake = false;

  if (/slash|cut|blade|claw|scissor|cleave|tajo|corte|garra|hoja|espada/.test(nameKey)) kind = "slash";
  else if (/punch|fist|palm|chop|hammer|puño|golpe|palma|martillo/.test(nameKey)) kind = "punchFlurry";
  else if (/kick|knee|stomp|patada|pisot/.test(nameKey)) kind = "kickImpact";
  else if (/bite|fang|crunch|jaw|mord|colmillo|triturar/.test(nameKey)) kind = "bite";
  else if (/beam|cannon|rayo|hiperrayo|cañ|pulse|pulso/.test(nameKey)) { kind = "beam"; noLunge = true; }
  else if (/bolt|thunder|volt|spark|trueno|relámpago|electr/.test(nameKey)) { kind = "lightningStrike"; noLunge = true; }
  else if (/flame|fire|blast|burn|heat|lava|llama|fuego|ígne/.test(nameKey)) { kind = "fireStream"; noLunge = true; }
  else if (/surf|wave|hydro|water|scald|agua|ola|hidro|torrente/.test(nameKey)) { kind = "waterWave"; noLunge = moveCat !== "Physical"; }
  else if (/quake|earth|mud|sand|ground|terremoto|tierra|arena/.test(nameKey)) { kind = "earthquake"; noLunge = true; shake = true; }
  else if (/meteor|rock|stone|blizzard|icicle|roca|piedra|ventisca|carámbano/.test(nameKey)) { kind = "meteorFall"; noLunge = true; shake = true; }
  else if (/drain|absorb|leech|kiss|drena|chupa|beso/.test(nameKey)) { kind = "drain"; noLunge = moveCat !== "Physical"; }
  else if (/sludge|gunk|acid|poison|venen|tóxic|ácid|bomba lodo/.test(nameKey)) { kind = "sludgeLob"; noLunge = true; }
  else if (/voice|song|buzz|boom|roar|snarl|voz|canto|zumbido|rugido|estruendo/.test(nameKey)) { kind = "soundWave"; noLunge = true; }
  else if (/leaf|petal|seed|flower|hoja|pétalo|semilla|flor/.test(nameKey)) { kind = "leafStorm"; noLunge = moveCat !== "Physical"; }
  else if (/explo|destruct|explos|autodestr/.test(nameKey)) { kind = "explosion"; noLunge = true; shake = true; }
  else if (/protect|detect|shield|guard|screen|reflect|veil|substitut|protecc|pantalla|reflejo|sustituto/.test(nameKey)) { kind = "protectShield"; noLunge = true; }
  else if (/dance|mind|plot|bulk|smash|agility|coil|gear|defense|amnesia|danza|maquinación|agilidad/.test(nameKey)) { kind = "statBoost"; noLunge = true; }
  else if (/recover|roost|heal|wish|rest|softboil|moonlight|respiro|recup|deseo|descanso/.test(nameKey)) { kind = "healAura"; noLunge = true; }
  else if (/spike|stealth|web|púa|trampa|red/.test(nameKey)) { kind = "hazardThrow"; noLunge = true; }
  else if (/ball|orb|sphere|bomb|bola|esfera|bomba/.test(nameKey)) { kind = "shadowOrb"; noLunge = true; }
  else if (moveCat === "Status") { kind = "statBoost"; noLunge = true; }
  else if (moveCat === "Special") {
    if (moveType === "Fire") kind = "fireStream";
    else if (moveType === "Electric") kind = "lightningStrike";
    else if (moveType === "Water") kind = "waterWave";
    else if (moveType === "Ice") kind = "beam";
    else if (moveType === "Grass") kind = "leafStorm";
    else if (moveType === "Ground") { kind = "earthquake"; shake = true; }
    else if (moveType === "Rock") { kind = "meteorFall"; shake = true; }
    else if (moveType === "Poison") kind = "sludgeLob";
    else kind = "shadowOrb";
    noLunge = true;
  } else {
    kind = "elementalTackle";
    noLunge = false;
  }

  return { kind, color: theme.color, accent: theme.accent, fx, heavy: false, light: false, pulse: false, noLunge, shake, flash: "" };
}

function _baPushAnim(durationMs, drawFn) {
  _baActiveAnims.push({ start: performance.now(), duration: durationMs, draw: drawFn });
  if (!_baRafId) {
    _baRafId = requestAnimationFrame(_baTick);
  }
}

function _baTick(now) {
  const env = _baEnsureCanvas();
  if (!env || !_baCtx) {
    _baRafId = 0;
    return;
  }
  const { ctx, w, h } = env;
  ctx.clearRect(0, 0, w, h);

  const alive = [];
  for (const anim of _baActiveAnims) {
    const t = (now - anim.start) / anim.duration;
    if (t >= 1) continue;
    anim.draw(ctx, _baClamp(t, 0, 1), w, h);
    alive.push(anim);
  }
  _baActiveAnims = alive;

  if (_baActiveAnims.length > 0) {
    _baRafId = requestAnimationFrame(_baTick);
  } else {
    ctx.clearRect(0, 0, w, h);
    _baRafId = 0;
  }
}

export function clearArenaAnimations() {
  _baActiveAnims = [];
  if (_baRafId) {
    cancelAnimationFrame(_baRafId);
    _baRafId = 0;
  }
  if (_baCtx) {
    _baCtx.clearRect(0, 0, _baW, _baH);
  }
}

/* ---------- 21 Rutinas Visuales Coreografiadas ---------- */

function _baSpawnMoveRoutine(profile, from, to, isMe, stage) {
  const { kind, color, accent, fx, heavy, pulse } = profile;
  if (profile.shake) _baTriggerStageShake(stage);
  if (profile.flash) _baTriggerStageFlash(profile.flash);

  if (kind === "fireStream") {
    const count = heavy ? 26 : 18;
    const seeds = Array.from({ length: count }, (_, i) => ({
      delay: (i / count) * 0.45,
      spread: (Math.random() - 0.5) * (heavy ? 52 : 34),
      size: (heavy ? 36 : 26) + Math.random() * 18,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 8,
    }));
    _baPushAnim(640, (ctx, t) => {
      for (const s of seeds) {
        const lt = _baClamp((t - s.delay) / 0.52, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        const arc = Math.sin(lt * Math.PI) * s.spread;
        const x = _baLerp(from.x, to.x, lt) + arc * 0.4;
        const y = _baLerp(from.y, to.y, lt) - Math.sin(lt * Math.PI) * 18 + arc * 0.6;
        const alpha = Math.sin(lt * Math.PI);
        const sz = s.size * (0.6 + lt * 0.65);
        _baDrawGlowCircle(ctx, x, y, sz * 0.85, "#fef08a", color, alpha * 0.55);
        if (!_baDrawSprite(ctx, fx || "fireball", x, y, sz, s.rot + lt * s.spin, alpha)) {
          _baDrawGlowCircle(ctx, x, y, sz * 0.55, "#ffffff", color, alpha * 0.9);
        }
      }
      if (t > 0.45) {
        const bt = (t - 0.45) / 0.55;
        _baDrawGlowCircle(ctx, to.x, to.y, (heavy ? 110 : 80) * _baEaseOut(bt), "#ffffff", color, (1 - bt) * 0.75);
        _baDrawShockRing(ctx, to.x, to.y, 68 * bt, 44 * bt, "#fef08a", 3.5, (1 - bt) * 0.8);
      }
    });
    return;
  }

  if (kind === "lightningStrike") {
    const bolts = [
      _baBuildLightningPath(to.x + (Math.random() - 0.5) * 24, 0, to.x, to.y, 11, 22),
      _baBuildLightningPath(from.x, from.y, to.x, to.y, 9, 16),
      _baBuildLightningPath(to.x - 18, 12, to.x + 28, to.y + 8, 7, 14),
    ];
    const sparks = Array.from({ length: 16 }, () => ({
      ang: Math.random() * Math.PI * 2,
      spd: 45 + Math.random() * 85,
      sz: 12 + Math.random() * 14,
    }));
    _baPushAnim(560, (ctx, t) => {
      const flicker = t < 0.65 ? (Math.sin(t * 58) > -0.25 ? 1 : 0.35) : (1 - (t - 0.65) / 0.35);
      _baDrawBolt(ctx, bolts[0], color, heavy ? 14 : 10, heavy ? 4.5 : 3, flicker);
      if (t > 0.1) _baDrawBolt(ctx, bolts[1], color, 7, 2.2, flicker * 0.9);
      if (heavy && t > 0.18) _baDrawBolt(ctx, bolts[2], accent, 6, 2, flicker * 0.75);
      const it = _baClamp((t - 0.15) / 0.7, 0, 1);
      _baDrawGlowCircle(ctx, to.x, to.y, (heavy ? 95 : 70) * Math.sin(it * Math.PI), "#ffffff", color, flicker * 0.7);
      _baDrawSprite(ctx, "lightning", to.x, to.y - 16, (heavy ? 92 : 68) * (0.85 + 0.3 * it), 0, flicker);
      for (const sp of sparks) {
        const sx = to.x + Math.cos(sp.ang) * sp.spd * it;
        const sy = to.y + Math.sin(sp.ang) * sp.spd * it;
        _baDrawGlowCircle(ctx, sx, sy, sp.sz, "#ffffff", color, (1 - it) * 0.9);
      }
    });
    return;
  }

  if (kind === "beam") {
    const particles = Array.from({ length: 18 }, (_, i) => ({
      offset: i / 18,
      amp: (Math.random() - 0.5) * 26,
      sz: 18 + Math.random() * 14,
      spin: (Math.random() - 0.5) * 10,
    }));
    _baPushAnim(620, (ctx, t) => {
      const grow = _baEaseOut(_baClamp(t / 0.3, 0, 1));
      const fade = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
      const ex = _baLerp(from.x, to.x, grow);
      const ey = _baLerp(from.y, to.y, grow);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineCap = "round";
      ctx.shadowBlur = 22;
      ctx.shadowColor = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = (heavy ? 36 : 24) * (0.85 + 0.2 * Math.sin(t * 36));
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = heavy ? 18 : 12;
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = heavy ? 9 : 6;
      ctx.stroke();
      ctx.restore();
      for (const p of particles) {
        const lt = (t * 1.4 + p.offset) % 1;
        if (lt > grow) continue;
        const px = _baLerp(from.x, to.x, lt) + Math.sin(lt * 16) * p.amp * 0.4;
        const py = _baLerp(from.y, to.y, lt) + Math.cos(lt * 16) * p.amp * 0.5;
        if (!_baDrawSprite(ctx, fx, px, py, p.sz, lt * p.spin, fade * 0.9)) {
          _baDrawGlowCircle(ctx, px, py, p.sz * 0.5, "#ffffff", color, fade * 0.8);
        }
      }
      if (t > 0.25) {
        const bt = _baClamp((t - 0.25) / 0.75, 0, 1);
        _baDrawShockRing(ctx, to.x, to.y, 26 + 68 * bt, 18 + 44 * bt, color, 4, (1 - bt) * 0.9);
        _baDrawGlowCircle(ctx, to.x, to.y, 58 * fade, "#ffffff", color, fade * 0.75);
      }
    });
    return;
  }

  if (kind === "waterWave") {
    const drops = Array.from({ length: 20 }, () => ({
      offset: Math.random() * 0.35,
      dy: (Math.random() - 0.5) * 76,
      sz: 24 + Math.random() * 20,
      rot: Math.random() * Math.PI * 2,
    }));
    _baPushAnim(620, (ctx, t) => {
      const p = _baEaseInOut(t);
      const wx = _baLerp(isMe ? -40 : _baW + 40, isMe ? _baW + 40 : -40, p);
      const wy = _baLerp(from.y + 18, to.y - 10, p);
      const alpha = Math.sin(t * Math.PI);
      // Cresta de ola estilizada
      ctx.save();
      ctx.globalAlpha = alpha * 0.55;
      const g = ctx.createLinearGradient(wx - 70, wy - 70, wx + 70, wy + 70);
      g.addColorStop(0, "rgba(255,255,255,0.85)");
      g.addColorStop(0.35, color);
      g.addColorStop(1, "rgba(2,132,199,0.2)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 95, 118, isMe ? -0.35 : 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const d of drops) {
        const lt = _baClamp((t - d.offset) / 0.65, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        const dx = _baLerp(from.x, to.x, lt) + (Math.random() - 0.5) * 6;
        const dy = _baLerp(from.y, to.y, lt) + d.dy - Math.sin(lt * Math.PI) * 28;
        if (!_baDrawSprite(ctx, fx || "waterwisp", dx, dy, d.sz, d.rot + lt * 4, Math.sin(lt * Math.PI))) {
          _baDrawGlowCircle(ctx, dx, dy, d.sz * 0.45, "#e0f2fe", color, Math.sin(lt * Math.PI));
        }
      }
      if (t > 0.42) {
        const st = (t - 0.42) / 0.58;
        _baDrawShockRing(ctx, to.x, to.y + 18, 92 * st, 34 * st, "#bae6fd", 4, (1 - st) * 0.85);
      }
    });
    return;
  }

  if (kind === "earthquake") {
    const rocks = Array.from({ length: 14 }, (_, i) => ({
      x: to.x + (i - 6.5) * 24 + (Math.random() - 0.5) * 14,
      vy: 60 + Math.random() * 68,
      delay: Math.random() * 0.25,
      sz: 20 + Math.random() * 18,
      rot: Math.random() * Math.PI * 2,
      sprite: i % 3 === 0 ? "rock2" : i % 3 === 1 ? "rock1" : (fx || "mudwisp"),
    }));
    _baPushAnim(660, (ctx, t) => {
      for (let r = 0; r < 3; r++) {
        const rt = _baClamp((t - r * 0.14) / 0.72, 0, 1);
        if (rt <= 0) continue;
        _baDrawShockRing(ctx, to.x, to.y + 28, 30 + 150 * _baEaseOut(rt), 12 + 46 * _baEaseOut(rt), color, 5 - r, (1 - rt) * 0.85);
      }
      for (const rk of rocks) {
        const lt = _baClamp((t - rk.delay) / 0.65, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        const y = to.y + 32 - Math.sin(lt * Math.PI) * rk.vy;
        if (!_baDrawSprite(ctx, rk.sprite, rk.x, y, rk.sz, rk.rot + lt * 6, Math.sin(lt * Math.PI))) {
          _baDrawGlowCircle(ctx, rk.x, y, rk.sz * 0.5, "#fde68a", color, Math.sin(lt * Math.PI));
        }
      }
    });
    return;
  }

  if (kind === "meteorFall") {
    const count = heavy ? 8 : 5;
    const meteors = Array.from({ length: count }, (_, i) => ({
      delay: (i / count) * 0.36,
      ox: (Math.random() - 0.5) * 90,
      oy: (Math.random() - 0.5) * 32,
      sz: (heavy ? 40 : 32) + Math.random() * 14,
    }));
    _baPushAnim(680, (ctx, t) => {
      for (const m of meteors) {
        const lt = _baClamp((t - m.delay) / 0.52, 0, 1);
        if (lt <= 0) continue;
        const sx = to.x + m.ox + (isMe ? -115 : 115);
        const sy = -36;
        const tx = to.x + m.ox * 0.45;
        const ty = to.y + m.oy;
        if (lt < 0.72) {
          const ft = lt / 0.72;
          const x = _baLerp(sx, tx, ft);
          const y = _baLerp(sy, ty, ft);
          // Estela luminosa
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 8;
          ctx.globalAlpha = 0.55;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(_baLerp(sx, tx, Math.max(0, ft - 0.25)), _baLerp(sy, ty, Math.max(0, ft - 0.25)));
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.restore();
          _baDrawGlowCircle(ctx, x, y, m.sz * 0.8, "#ffffff", color, 0.7);
          if (!_baDrawSprite(ctx, fx || "rock1", x, y, m.sz, ft * 7, 1)) {
            _baDrawGlowCircle(ctx, x, y, m.sz * 0.55, "#ffffff", color, 1);
          }
        } else {
          const bt = (lt - 0.72) / 0.28;
          _baDrawGlowCircle(ctx, tx, ty, m.sz * 1.45 * bt, "#ffffff", color, (1 - bt) * 0.85);
          _baDrawShockRing(ctx, tx, ty, m.sz * 1.6 * bt, m.sz * 0.9 * bt, accent, 3, (1 - bt) * 0.85);
        }
      }
    });
    return;
  }

  if (kind === "slash") {
    _baPushAnim(480, (ctx, t) => {
      const s1 = _baClamp(t / 0.55, 0, 1);
      const s2 = _baClamp((t - 0.2) / 0.55, 0, 1);
      if (s1 > 0 && s1 < 1) {
        const a = Math.sin(s1 * Math.PI);
        _baDrawSprite(ctx, "leftslash", to.x - 10 + s1 * 18, to.y - 10 + s1 * 18, 92, -0.15, a);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = color;
        ctx.lineWidth = 10 * (1 - s1 * 0.5);
        ctx.lineCap = "round";
        ctx.shadowBlur = 14;
        ctx.shadowColor = color;
        ctx.beginPath();
        ctx.moveTo(to.x - 52, to.y - 44);
        ctx.quadraticCurveTo(to.x + 8, to.y - 6, to.x + 54, to.y + 42);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
      if (s2 > 0 && s2 < 1) {
        const a = Math.sin(s2 * Math.PI);
        _baDrawSprite(ctx, "rightslash", to.x + 10 - s2 * 18, to.y - 10 + s2 * 18, 92, 0.15, a);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 8 * (1 - s2 * 0.5);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(to.x + 52, to.y - 42);
        ctx.quadraticCurveTo(to.x - 8, to.y, to.x - 52, to.y + 42);
        ctx.stroke();
        ctx.restore();
      }
      if (fx && fx !== "leftslash" && fx !== "rightslash") {
        _baDrawSprite(ctx, fx, to.x + 28 * t, to.y - 24 * t, 32, t * 5, Math.sin(t * Math.PI));
      }
    });
    return;
  }

  if (kind === "punchFlurry") {
    const count = heavy ? 5 : 3;
    const hits = Array.from({ length: count }, (_, i) => ({
      delay: (i / count) * 0.48,
      ox: (Math.random() - 0.5) * 48,
      oy: (Math.random() - 0.5) * 42,
      ang: (Math.random() - 0.5) * 0.8,
    }));
    _baPushAnim(560, (ctx, t) => {
      for (const h of hits) {
        const lt = _baClamp((t - h.delay) / 0.45, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        const x = to.x + h.ox;
        const y = to.y + h.oy;
        const a = Math.sin(lt * Math.PI);
        _baDrawShockRing(ctx, x, y, 16 + 40 * lt, 16 + 40 * lt, color, 3.5, (1 - lt) * 0.85);
        _baDrawSprite(ctx, "impact", x, y, 66 * (0.6 + lt * 0.7), h.ang, a * 0.9);
        if (!_baDrawSprite(ctx, "fist", x + (isMe ? -14 : 14) * (1 - lt), y + (isMe ? 10 : -10) * (1 - lt), 44 * (0.8 + 0.35 * (1 - lt)), h.ang, a)) {
          _baDrawGlowCircle(ctx, x, y, 28, "#ffffff", color, a);
        }
        if (fx && fx !== "fist" && fx !== "impact") {
          _baDrawSprite(ctx, fx, x + h.ox * 0.4, y - 16 * lt, 26, lt * 6, a * 0.9);
        }
      }
    });
    return;
  }

  if (kind === "kickImpact") {
    _baPushAnim(500, (ctx, t) => {
      const a = Math.sin(t * Math.PI);
      const slide = _baEaseOut(_baClamp(t / 0.45, 0, 1));
      const x = _baLerp(from.x, to.x, slide);
      const y = _baLerp(from.y, to.y, slide);
      _baDrawShockRing(ctx, to.x, to.y, 18 + 66 * t, 14 + 44 * t, color, 4, (1 - t) * 0.9);
      _baDrawSprite(ctx, "impact", to.x, to.y, 76 * (0.5 + 0.8 * t), 0.3, a * 0.85);
      if (!_baDrawSprite(ctx, "foot", x, y, 52, isMe ? -0.45 : 0.45, a)) {
        _baDrawGlowCircle(ctx, x, y, 32, "#ffffff", color, a);
      }
      if (fx && fx !== "foot") {
        _baDrawSprite(ctx, fx, to.x, to.y - 18 * t, 34, t * 5, a);
      }
    });
    return;
  }

  if (kind === "bite") {
    _baPushAnim(500, (ctx, t) => {
      const snap = t < 0.42 ? _baEaseOut(t / 0.42) : 1 - _baClamp((t - 0.58) / 0.42, 0, 1);
      const gap = _baLerp(42, 2, snap);
      const alpha = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      // Mandíbula superior
      for (let i = -2; i <= 2; i++) {
        const bx = to.x + i * 18;
        ctx.beginPath();
        ctx.moveTo(bx - 8, to.y - gap - 22);
        ctx.lineTo(bx + 8, to.y - gap - 22);
        ctx.lineTo(bx, to.y - gap);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Mandíbula inferior
      for (let i = -2; i <= 2; i++) {
        const bx = to.x + i * 18;
        ctx.beginPath();
        ctx.moveTo(bx - 8, to.y + gap + 22);
        ctx.lineTo(bx + 8, to.y + gap + 22);
        ctx.lineTo(bx, to.y + gap);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      if (t > 0.36) {
        const bt = (t - 0.36) / 0.64;
        _baDrawSprite(ctx, "impact", to.x, to.y, 76 * (0.6 + bt * 0.7), 0, (1 - bt) * 0.9);
        if (fx) _baDrawSprite(ctx, fx, to.x + 20 * bt, to.y - 20 * bt, 28, bt * 5, (1 - bt));
      }
    });
    return;
  }

  if (kind === "shadowOrb") {
    const trail = Array.from({ length: 12 }, (_, i) => ({
      lag: (i + 1) * 0.032,
      spread: (Math.random() - 0.5) * 18,
    }));
    _baPushAnim(620, (ctx, t) => {
      if (pulse) {
        for (let r = 0; r < 3; r++) {
          const rt = _baClamp((t - r * 0.14) / 0.75, 0, 1);
          if (rt <= 0) continue;
          const rx = _baLerp(from.x, to.x, rt);
          const ry = _baLerp(from.y, to.y, rt);
          _baDrawShockRing(ctx, rx, ry, 18 + 38 * rt, 18 + 38 * rt, color, 4, (1 - rt) * 0.85);
        }
      }
      const fly = _baClamp((t - 0.12) / 0.56, 0, 1);
      if (t < 0.7) {
        const ox = _baLerp(from.x, to.x, _baEaseInOut(fly));
        const oy = _baLerp(from.y, to.y, _baEaseInOut(fly)) - Math.sin(fly * Math.PI) * 26;
        for (const tr of trail) {
          const lt = _baClamp(fly - tr.lag, 0, 1);
          if (lt <= 0) continue;
          const tx = _baLerp(from.x, to.x, _baEaseInOut(lt));
          const ty = _baLerp(from.y, to.y, _baEaseInOut(lt)) - Math.sin(lt * Math.PI) * 26 + tr.spread * (1 - lt);
          _baDrawGlowCircle(ctx, tx, ty, 12 + (1 - tr.lag * 2) * 8, accent, color, 0.32 * (1 - tr.lag * 2));
        }
        const sz = (heavy ? 64 : 50) * (t < 0.12 ? 0.4 + (t / 0.12) * 0.6 : 1 + fly * 0.25);
        _baDrawGlowCircle(ctx, ox, oy, sz * 0.9, "#ffffff", color, 0.7);
        if (!_baDrawSprite(ctx, fx || "shadowball", ox, oy, sz, t * 12, 1)) {
          _baDrawGlowCircle(ctx, ox, oy, sz * 0.55, "#ffffff", color, 1);
        }
      } else {
        const bt = (t - 0.7) / 0.3;
        _baDrawGlowCircle(ctx, to.x, to.y, (heavy ? 110 : 80) * _baEaseOut(bt), "#ffffff", color, (1 - bt) * 0.9);
        _baDrawShockRing(ctx, to.x, to.y, 24 + 72 * bt, 18 + 52 * bt, color, 4, (1 - bt) * 0.9);
        _baDrawSprite(ctx, "hitmarker", to.x, to.y, 58 * (0.7 + bt * 0.6), 0, 1 - bt);
      }
    });
    return;
  }

  if (kind === "leafStorm") {
    const count = heavy ? 24 : 16;
    const leaves = Array.from({ length: count }, (_, i) => ({
      delay: (i / count) * 0.4,
      sway: (Math.random() - 0.5) * 60,
      sz: 22 + Math.random() * 14,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 14,
      sprite: fx === "petal" ? "petal" : fx === "feather" ? "feather" : i % 2 === 0 ? "leaf1" : "leaf2",
    }));
    _baPushAnim(640, (ctx, t) => {
      for (const l of leaves) {
        const lt = _baClamp((t - l.delay) / 0.58, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        const x = _baLerp(from.x, to.x, lt) + Math.sin(lt * Math.PI * 3) * l.sway * 0.4;
        const y = _baLerp(from.y, to.y, lt) + Math.cos(lt * Math.PI * 3) * l.sway * 0.35;
        const a = Math.sin(lt * Math.PI);
        if (!_baDrawSprite(ctx, l.sprite, x, y, l.sz, l.rot + lt * l.spin, a)) {
          _baDrawGlowCircle(ctx, x, y, l.sz * 0.45, accent, color, a);
        }
      }
      if (t > 0.45) {
        const bt = (t - 0.45) / 0.55;
        _baDrawShockRing(ctx, to.x, to.y, 54 * bt, 36 * bt, color, 3, (1 - bt) * 0.8);
      }
    });
    return;
  }

  if (kind === "drain") {
    const orbs = Array.from({ length: 12 }, (_, i) => ({
      delay: (i / 12) * 0.42,
      arc: (Math.random() - 0.5) * 64,
      sz: 18 + Math.random() * 12,
    }));
    _baPushAnim(680, (ctx, t) => {
      _baDrawGlowCircle(ctx, to.x, to.y, 52 * (1 - t * 0.6), "#ffffff", color, 0.45 * (1 - t));
      for (const o of orbs) {
        const lt = _baClamp((t - o.delay) / 0.55, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        // Curva desde el objetivo HACIA el usuario
        const x = _baLerp(to.x, from.x, lt) + Math.sin(lt * Math.PI) * o.arc * 0.4;
        const y = _baLerp(to.y, from.y, lt) + Math.sin(lt * Math.PI) * o.arc * 0.6;
        const a = Math.sin(lt * Math.PI);
        _baDrawGlowCircle(ctx, x, y, o.sz * 0.9, "#ffffff", color, a * 0.7);
        _baDrawSprite(ctx, fx || "energyball", x, y, o.sz, lt * 6, a);
      }
      if (t > 0.5) {
        const ht = (t - 0.5) / 0.5;
        _baDrawShockRing(ctx, from.x, from.y, 46 * ht, 20 * ht, "#4ade80", 3, (1 - ht) * 0.9);
      }
    });
    return;
  }

  if (kind === "sludgeLob") {
    const blobs = Array.from({ length: heavy ? 10 : 6 }, (_, i) => ({
      delay: (i / (heavy ? 10 : 6)) * 0.35,
      ox: (Math.random() - 0.5) * 44,
      oy: (Math.random() - 0.5) * 28,
      sz: 24 + Math.random() * 16,
    }));
    _baPushAnim(620, (ctx, t) => {
      for (const b of blobs) {
        const lt = _baClamp((t - b.delay) / 0.58, 0, 1);
        if (lt <= 0) continue;
        const tx = to.x + b.ox;
        const ty = to.y + b.oy;
        if (lt < 0.72) {
          const ft = lt / 0.72;
          const x = _baLerp(from.x, tx, ft);
          const y = _baLerp(from.y, ty, ft) - Math.sin(ft * Math.PI) * 68;
          if (!_baDrawSprite(ctx, "poisonwisp", x, y, b.sz, ft * 8, 1)) {
            _baDrawGlowCircle(ctx, x, y, b.sz * 0.55, accent, color, 0.95);
          }
        } else {
          const bt = (lt - 0.72) / 0.28;
          _baDrawShockRing(ctx, tx, ty, b.sz * (0.6 + bt * 0.9), b.sz * (0.4 + bt * 0.5), color, 3.5, (1 - bt) * 0.9);
        }
      }
    });
    return;
  }

  if (kind === "soundWave") {
    _baPushAnim(620, (ctx, t) => {
      for (let r = 0; r < 5; r++) {
        const rt = _baClamp((t - r * 0.1) / 0.62, 0, 1);
        if (rt <= 0 || rt >= 1) continue;
        const x = _baLerp(from.x, to.x, rt);
        const y = _baLerp(from.y, to.y, rt);
        _baDrawShockRing(ctx, x, y, 16 + (heavy ? 76 : 52) * rt, 16 + (heavy ? 76 : 52) * rt, r % 2 === 0 ? color : accent, 4, (1 - rt) * 0.85);
      }
      if (fx) _baDrawSprite(ctx, fx, _baLerp(from.x, to.x, t), _baLerp(from.y, to.y, t), 34, t * 6, Math.sin(t * Math.PI));
    });
    return;
  }

  if (kind === "explosion") {
    const puffs = Array.from({ length: 18 }, () => ({
      ang: Math.random() * Math.PI * 2,
      spd: 55 + Math.random() * 160,
      sz: 28 + Math.random() * 34,
    }));
    _baPushAnim(720, (ctx, t) => {
      _baDrawGlowCircle(ctx, _baW / 2, _baH / 2, 260 * _baEaseOut(t), "#ffffff", color, (1 - t) * 0.78);
      _baDrawShockRing(ctx, from.x, from.y, 260 * t, 175 * t, "#fef08a", 6 * (1 - t) + 1, (1 - t) * 0.9);
      for (const p of puffs) {
        const x = from.x + Math.cos(p.ang) * p.spd * _baEaseOut(t);
        const y = from.y + Math.sin(p.ang) * p.spd * _baEaseOut(t);
        _baDrawSprite(ctx, fx || "fireball", x, y, p.sz, t * 6, (1 - t) * 0.95);
      }
    });
    return;
  }

  if (kind === "protectShield") {
    _baPushAnim(620, (ctx, t) => {
      const a = Math.sin(t * Math.PI);
      const r = 56 + 12 * Math.sin(t * Math.PI * 3);
      ctx.save();
      ctx.globalAlpha = a * 0.28;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(from.x, from.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + t * 0.5;
        const hx = from.x + Math.cos(ang) * r;
        const hy = from.y + Math.sin(ang) * r * 0.86;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.stroke();
      ctx.restore();
      _baDrawShockRing(ctx, from.x, from.y, r * 1.15, r * 0.95, color, 2.5, a * 0.7);
    });
    return;
  }

  if (kind === "statBoost") {
    const orbitCount = fx === "sword" || fx === "gear" ? 5 : 8;
    _baPushAnim(620, (ctx, t) => {
      const a = Math.sin(t * Math.PI);
      for (let i = 0; i < 3; i++) {
        const rt = _baClamp((t - i * 0.14) / 0.7, 0, 1);
        _baDrawShockRing(ctx, from.x, from.y + 24 - rt * 66, 44 + rt * 18, 16 + rt * 8, color, 3, (1 - rt) * 0.85);
      }
      for (let i = 0; i < orbitCount; i++) {
        const ang = (i / orbitCount) * Math.PI * 2 + t * 5.2;
        const ox = from.x + Math.cos(ang) * 46;
        const oy = from.y + Math.sin(ang) * 18 - t * 28;
        if (!_baDrawSprite(ctx, fx || "shine", ox, oy, fx === "sword" ? 32 : 24, fx === "gear" ? t * 10 : 0, a)) {
          _baDrawGlowCircle(ctx, ox, oy, 10, "#ffffff", color, a);
        }
      }
    });
    return;
  }

  if (kind === "healAura") {
    const sparkles = Array.from({ length: 12 }, (_, i) => ({
      ox: (Math.random() - 0.5) * 84,
      delay: (i / 12) * 0.35,
      sz: 16 + Math.random() * 12,
      sp: i % 3 === 0 ? "heart" : "shine",
    }));
    _baPushAnim(660, (ctx, t) => {
      _baDrawGlowCircle(ctx, from.x, from.y, 70 * Math.sin(t * Math.PI), "#ffffff", color, 0.45 * Math.sin(t * Math.PI));
      for (const s of sparkles) {
        const lt = _baClamp((t - s.delay) / 0.65, 0, 1);
        if (lt <= 0 || lt >= 1) continue;
        const x = from.x + s.ox;
        const y = from.y + 28 - lt * 88;
        if (!_baDrawSprite(ctx, s.sp, x, y, s.sz, 0, Math.sin(lt * Math.PI))) {
          _baDrawGlowCircle(ctx, x, y, s.sz * 0.5, "#ffffff", color, Math.sin(lt * Math.PI));
        }
      }
    });
    return;
  }

  if (kind === "hazardThrow") {
    const count = fx === "web" ? 3 : 5;
    const items = Array.from({ length: count }, (_, i) => ({
      delay: i * 0.08,
      ox: (i - (count - 1) / 2) * 28,
      oy: 24 + (Math.random() - 0.5) * 20,
      sz: fx === "web" ? 48 : 26,
    }));
    _baPushAnim(640, (ctx, t) => {
      for (const it of items) {
        const lt = _baClamp((t - it.delay) / 0.65, 0, 1);
        if (lt <= 0) continue;
        const x = _baLerp(from.x, to.x + it.ox, _baEaseOut(lt));
        const y = _baLerp(from.y, to.y + it.oy, _baEaseOut(lt)) - Math.sin(lt * Math.PI) * 64;
        const a = lt > 0.8 ? 1 - (lt - 0.8) / 0.2 : 1;
        if (!_baDrawSprite(ctx, fx || "rock1", x, y, it.sz, fx === "web" ? 0 : lt * 9, a)) {
          _baDrawGlowCircle(ctx, x, y, it.sz * 0.45, accent, color, a);
        }
      }
    });
    return;
  }

  // Fallback físico enriquecido (elementalTackle)
  const sparks = Array.from({ length: 12 }, () => ({
    ang: Math.random() * Math.PI * 2,
    spd: 35 + Math.random() * 68,
    sz: 16 + Math.random() * 14,
  }));
  _baPushAnim(480, (ctx, t) => {
    const dash = _baEaseOut(_baClamp(t / 0.42, 0, 1));
    ctx.save();
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(from.x + i * 14, from.y + i * 10);
      ctx.lineTo(_baLerp(from.x, to.x, dash) + i * 14, _baLerp(from.y, to.y, dash) + i * 10);
      ctx.stroke();
    }
    ctx.restore();
    if (t > 0.22) {
      const bt = (t - 0.22) / 0.78;
      _baDrawShockRing(ctx, to.x, to.y, 18 + 56 * bt, 14 + 40 * bt, color, 4, (1 - bt) * 0.9);
      _baDrawSprite(ctx, "hitmarker", to.x, to.y, 58 * (0.65 + bt * 0.55), 0, 1 - bt);
      _baDrawSprite(ctx, "impact", to.x, to.y, 68 * (0.6 + bt * 0.65), 0, (1 - bt) * 0.85);
      for (const sp of sparks) {
        const sx = to.x + Math.cos(sp.ang) * sp.spd * bt;
        const sy = to.y + Math.sin(sp.ang) * sp.spd * bt;
        if (!_baDrawSprite(ctx, fx || "impact", sx, sy, sp.sz, bt * 6, 1 - bt)) {
          _baDrawGlowCircle(ctx, sx, sy, sp.sz * 0.45, "#ffffff", color, 1 - bt);
        }
      }
    }
  });
}

export function playArenaMoveAnimation({ moveId = "", moveName = "", moveType = "Normal", moveCat = "Physical", isMe = true, color = "" } = {}) {
  preloadBattleFxSprites();
  const env = _baEnsureCanvas();
  if (!env) return { noLunge: moveCat !== "Physical" };
  const pts = _baGetAnchorPoints(env.stage, env.w, env.h);
  const from = isMe ? pts.me : pts.opp;
  const to = isMe ? pts.opp : pts.me;
  const profile = resolveMoveAnimationProfile(moveId, moveName, moveType, moveCat);
  if (color && !_BA_MOVE_PROFILES[String(moveId || "").toLowerCase().replace(/[^a-z0-9]/g, "")]) {
    profile.color = color;
  }
  _baSpawnMoveRoutine(profile, from, to, isMe, env.stage);
  return profile;
}

function _baDrawMegaHelix(ctx, cx, cy, r, rot, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = _baClamp(alpha, 0, 1);
  ctx.lineCap = "round";
  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, "#ec4899");
  grad.addColorStop(0.28, "#facc15");
  grad.addColorStop(0.55, "#22c55e");
  grad.addColorStop(0.78, "#38bdf8");
  grad.addColorStop(1, "#a855f7");
  ctx.shadowBlur = 18;
  ctx.shadowColor = "#e879f9";
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4.2;

  for (const sign of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const p = i / 24;
      const y = _baLerp(-r * 1.15, r * 1.15, p);
      const x = Math.sin(p * Math.PI * 2) * r * 0.48 * sign;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  for (let i = 1; i <= 5; i++) {
    const p = i / 6;
    const y = _baLerp(-r * 1.05, r * 1.05, p);
    const x = Math.sin(p * Math.PI * 2) * r * 0.44;
    if (Math.abs(x) < r * 0.14) continue;
    ctx.beginPath();
    ctx.moveTo(-x, y);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function playArenaEventAnimation({ type, isMe = true, hazardName = "", color = "" } = {}) {
  preloadBattleFxSprites();
  const env = _baEnsureCanvas();
  if (!env) return;
  const pts = _baGetAnchorPoints(env.stage, env.w, env.h);
  const self = isMe ? pts.me : pts.opp;
  const other = isMe ? pts.opp : pts.me;

  if (type === "switch") {
    const startX = isMe ? -30 : env.w + 30;
    const startY = isMe ? env.h * 0.62 : env.h * 0.24;
    _baPushAnim(460, (ctx, t) => {
      if (t < 0.65) {
        const ft = t / 0.65;
        const x = _baLerp(startX, self.x, ft);
        const y = _baLerp(startY, self.y, ft) - Math.sin(ft * Math.PI) * 58;
        if (!_baDrawSprite(ctx, "pokeball", x, y, 28, ft * 12, 1)) {
          _baDrawGlowCircle(ctx, x, y, 16, "#ffffff", "#ef4444", 1);
        }
      } else {
        const bt = (t - 0.65) / 0.35;
        _baDrawGlowCircle(ctx, self.x, self.y, 74 * _baEaseOut(bt), "#ffffff", "#bae6fd", (1 - bt) * 0.95);
        _baDrawShockRing(ctx, self.x, self.y, 58 * bt, 36 * bt, "#ffffff", 3, 1 - bt);
      }
    });
  } else if (type === "hazard") {
    const hk = String(hazardName || "").toLowerCase();
    const fx = hk.includes("web") ? "web" : hk.includes("toxic") ? "poisoncaltrop" : hk.includes("spike") ? "caltrop" : "rock1";
    const col = hk.includes("toxic") ? "#a855f7" : hk.includes("web") ? "#e2e8f0" : "#ca8a04";
    _baSpawnMoveRoutine({ kind: "hazardThrow", fx, color: col, accent: "#ffffff", noLunge: true }, other, self, !isMe, env.stage);
  } else if (type === "damage") {
    _baPushAnim(360, (ctx, t) => {
      _baDrawSprite(ctx, "hitmarker", self.x, self.y, 54 * (0.7 + t * 0.5), 0, 1 - t);
    });
  } else if (type === "heal") {
    _baSpawnMoveRoutine({ kind: "healAura", color: "#22c55e", accent: "#bbf7d0", fx: "shine", noLunge: true }, self, other, isMe, env.stage);
  } else if (type === "boost") {
    _baSpawnMoveRoutine({ kind: "statBoost", color: color || "#3b82f6", accent: "#e0f2fe", fx: "shine", noLunge: true }, self, other, isMe, env.stage);
  } else if (type === "mega_charge") {
    const palette = ["#ec4899", "#38bdf8", "#facc15", "#a855f7", "#22c55e"];
    const orbs = Array.from({ length: 18 }, (_, i) => ({
      ang: (i / 18) * Math.PI * 2,
      rad: 84 + (i % 3) * 26,
      col: palette[i % palette.length],
      sz: 8 + (i % 3) * 3,
    }));
    _baPushAnim(660, (ctx, t) => {
      const ease = _baEaseInOut(t);
      _baDrawGlowCircle(
        ctx,
        self.x,
        self.y,
        36 + 74 * ease,
        "#ffffff",
        "#e879f9",
        0.35 + 0.52 * ease
      );
      _baDrawMegaHelix(ctx, self.x, self.y - 6, 28 + 18 * ease, t * 5.2, Math.sin(t * Math.PI) * 0.95);
      for (const orb of orbs) {
        const a = orb.ang + t * 5.4;
        const dist = orb.rad * (1 - ease * 0.88);
        const ox = self.x + Math.cos(a) * dist;
        const oy = self.y + Math.sin(a) * dist * 0.72;
        _baDrawGlowCircle(ctx, ox, oy, orb.sz, "#ffffff", orb.col, 0.92 * (0.4 + 0.6 * t));
      }
      _baDrawShockRing(ctx, self.x, self.y, 92 * (1 - ease * 0.7), 62 * (1 - ease * 0.7), "#38bdf8", 3.2, t * 0.85);
    });
  } else if (type === "mega" || type === "mega_burst") {
    const palette = ["#ec4899", "#38bdf8", "#facc15", "#a855f7", "#22c55e", "#f43f5e"];
    const shards = Array.from({ length: 24 }, (_, i) => ({
      ang: (i / 24) * Math.PI * 2 + (i % 2) * 0.08,
      spd: 72 + (i % 4) * 32,
      col: palette[i % palette.length],
      sz: 9 + (i % 3) * 4,
    }));
    _baTriggerStageFlash("#e879f9");
    _baTriggerStageShake(env.stage);
    _baPushAnim(960, (ctx, t) => {
      const fade = 1 - t;
      _baDrawGlowCircle(
        ctx,
        self.x,
        self.y,
        142 * Math.sin(Math.min(1, t * 1.1) * Math.PI),
        "#ffffff",
        "#a855f7",
        0.78 * Math.sin(Math.min(1, t * 1.05) * Math.PI)
      );
      for (let r = 0; r < 3; r++) {
        const rt = _baClamp((t - r * 0.1) / 0.78, 0, 1);
        if (rt <= 0) continue;
        _baDrawShockRing(
          ctx,
          self.x,
          self.y,
          24 + 132 * _baEaseOut(rt),
          18 + 90 * _baEaseOut(rt),
          palette[r * 2],
          4.5 - r,
          (1 - rt) * 0.92
        );
      }
      _baDrawSprite(ctx, "rainbow", self.x, self.y, 114 * (0.65 + t * 0.9), t * 3.4, Math.sin(t * Math.PI) * 0.88);
      _baDrawMegaHelix(ctx, self.x, self.y - 8, 42 + 16 * t, -t * 3.2, fade * 0.92);
      const st = _baEaseOut(t);
      for (const sh of shards) {
        const sx = self.x + Math.cos(sh.ang) * sh.spd * st;
        const sy = self.y + Math.sin(sh.ang) * sh.spd * 0.78 * st;
        _baDrawGlowCircle(ctx, sx, sy, sh.sz * (1 - t * 0.45), "#ffffff", sh.col, fade * 0.95);
      }
    });
  } else if (type === "forme_burst") {
    const sparkles = Array.from({ length: 14 }, (_, i) => ({
      ang: (i / 14) * Math.PI * 2,
      spd: 58 + (i % 3) * 24,
    }));
    _baTriggerStageFlash("#fde047");
    _baPushAnim(620, (ctx, t) => {
      const fade = 1 - t;
      _baDrawGlowCircle(ctx, self.x, self.y, 92 * Math.sin(t * Math.PI), "#ffffff", "#38bdf8", 0.65 * Math.sin(t * Math.PI));
      _baDrawShockRing(ctx, self.x, self.y, 20 + 96 * _baEaseOut(t), 14 + 64 * _baEaseOut(t), "#facc15", 4, fade);
      for (const sp of sparkles) {
        const sx = self.x + Math.cos(sp.ang) * sp.spd * _baEaseOut(t);
        const sy = self.y + Math.sin(sp.ang) * sp.spd * 0.76 * _baEaseOut(t);
        _baDrawGlowCircle(ctx, sx, sy, 8 * fade + 2, "#ffffff", "#38bdf8", fade);
      }
    });
  } else if (type === "tera") {
    const tCol = color || "#a855f7";
    const facets = Array.from({ length: 16 }, (_, i) => ({
      ang: (i / 16) * Math.PI * 2,
      spd: 54 + (i % 3) * 28,
      sz: 8 + (i % 2) * 5,
    }));
    _baTriggerStageFlash(tCol);
    _baPushAnim(760, (ctx, t) => {
      const fade = 1 - t;
      const e = _baEaseOut(t);
      _baDrawGlowCircle(ctx, self.x, self.y, 118 * Math.sin(t * Math.PI), "#ffffff", tCol, 0.7 * Math.sin(t * Math.PI));
      _baDrawShockRing(ctx, self.x, self.y, 22 + 108 * e, 16 + 76 * e, tCol, 4.2, fade);
      _baDrawShockRing(ctx, self.x, self.y, 14 + 78 * e, 12 + 52 * e, "#ffffff", 2.5, fade * 0.9);
      for (const f of facets) {
        const fx = self.x + Math.cos(f.ang + t * 1.4) * f.spd * e;
        const fy = self.y + Math.sin(f.ang + t * 1.4) * f.spd * 0.8 * e;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(f.ang + t * 4);
        ctx.globalAlpha = fade * 0.95;
        ctx.fillStyle = f.sz > 10 ? "#ffffff" : tCol;
        ctx.shadowBlur = 10;
        ctx.shadowColor = tCol;
        ctx.beginPath();
        ctx.moveTo(0, -f.sz);
        ctx.lineTo(f.sz * 0.65, 0);
        ctx.lineTo(0, f.sz);
        ctx.lineTo(-f.sz * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });
  } else if (type === "crit") {
    _baTriggerStageShake(env.stage);
    _baTriggerStageFlash("#fef08a");
  } else if (type === "supereffective") {
    _baPushAnim(320, (ctx, t) => {
      _baDrawShockRing(ctx, self.x, self.y, 22 + 74 * t, 16 + 52 * t, "#f97316", 4.5, 1 - t);
    });
  }
}
