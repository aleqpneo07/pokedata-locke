/**
 * Catálogo completo de Economía de Sala, Tienda (8 bolsillos), Minijuegos
 * (Ruleta, Rasca y Gana, Gachapón), Misiones Autoverificadas y pools de premios/intercambios.
 * 100% cliente-side y compatible con bundle_singlefile.py.
 */

export const SHOP_POCKETS = [
  { id: "all", label: "Todos", icon: "🏪" },
  { id: "items", label: "Objetos", icon: "🎒" },
  { id: "medicine", label: "Medicinas", icon: "💊" },
  { id: "pokeballs", label: "Poké Balls", icon: "🔴" },
  { id: "battle", label: "Batalla", icon: "⚔️" },
  { id: "berries", label: "Bayas", icon: "🍒" },
  { id: "tms", label: "MT y MO", icon: "💿" },
  { id: "key", label: "Objetos llave", icon: "🗝️" },
  { id: "nuzlocke", label: "Nuzlocke", icon: "🔒" },
];

// 21 mentas oficiales (indices en NATURES de constants.js)
export const POOL_MINTS_21 = [
  { id: "lonelymint", name: "Menta Huraña", natureId: 1, desc: "+Ataque / −Defensa" },
  { id: "bravemint", name: "Menta Audaz", natureId: 2, desc: "+Ataque / −Velocidad" },
  { id: "adamantmint", name: "Menta Firme", natureId: 3, desc: "+Ataque / −At. Esp." },
  { id: "naughtymint", name: "Menta Pícara", natureId: 4, desc: "+Ataque / −Def. Esp." },
  { id: "boldmint", name: "Menta Osada", natureId: 5, desc: "+Defensa / −Ataque" },
  { id: "relaxedmint", name: "Menta Plácida", natureId: 7, desc: "+Defensa / −Velocidad" },
  { id: "impishmint", name: "Menta Agitada", natureId: 8, desc: "+Defensa / −At. Esp." },
  { id: "laxmint", name: "Menta Floja", natureId: 9, desc: "+Defensa / −Def. Esp." },
  { id: "timidmint", name: "Menta Miedosa", natureId: 10, desc: "+Velocidad / −Ataque" },
  { id: "hastymint", name: "Menta Activa", natureId: 11, desc: "+Velocidad / −Defensa" },
  { id: "seriousmint", name: "Menta Seria", natureId: 12, desc: "Neutra (sin cambios)" },
  { id: "jollymint", name: "Menta Alegre", natureId: 13, desc: "+Velocidad / −At. Esp." },
  { id: "naivemint", name: "Menta Ingenua", natureId: 14, desc: "+Velocidad / −Def. Esp." },
  { id: "modestmint", name: "Menta Modesta", natureId: 15, desc: "+At. Esp. / −Ataque" },
  { id: "mildmint", name: "Menta Afable", natureId: 16, desc: "+At. Esp. / −Defensa" },
  { id: "quietmint", name: "Menta Mansa", natureId: 17, desc: "+At. Esp. / −Velocidad" },
  { id: "rashmint", name: "Menta Alocada", natureId: 19, desc: "+At. Esp. / −Def. Esp." },
  { id: "calmmint", name: "Menta Serena", natureId: 20, desc: "+Def. Esp. / −Ataque" },
  { id: "gentlemint", name: "Menta Amable", natureId: 21, desc: "+Def. Esp. / −Defensa" },
  { id: "sassymint", name: "Menta Grosera", natureId: 22, desc: "+Def. Esp. / −Velocidad" },
  { id: "carefulmint", name: "Menta Cauta", natureId: 23, desc: "+Def. Esp. / −At. Esp." },
];

export const POOL_COMP_COMMON = [
  { id: "muscleband", name: "Cinta Fuerte", bb2ItemId: 266 },
  { id: "wiseglasses", name: "Gafas Especiales", bb2ItemId: 267 },
  { id: "expertbelt", name: "Cinta Experto", bb2ItemId: 268 },
  { id: "lightclay", name: "Refleluz", bb2ItemId: 269 },
  { id: "blacksludge", name: "Lodo Negro", bb2ItemId: 281 },
  { id: "shellbell", name: "Cascabel Concha", bb2ItemId: 253 },
  { id: "quickclaw", name: "Garra Rápida", bb2ItemId: 217 },
  { id: "scope_lens", name: "Periscopio", bb2ItemId: 232 },
  { id: "whiteherb", name: "Hierba Blanca", bb2ItemId: 214 },
  { id: "mentalherb", name: "Hierba Mental", bb2ItemId: 219 },
  { id: "sitrusberry", name: "Baya Zidra", bb2ItemId: 158 },
  { id: "lumberry", name: "Baya Ziuela", bb2ItemId: 157 },
];

export const POOL_COMP_RARE = [
  { id: "leftovers", name: "Restos", bb2ItemId: 234 },
  { id: "rockyhelmet", name: "Casco Dentado", bb2ItemId: 540 },
  { id: "eviolite", name: "Mineral Evolutivo", bb2ItemId: 538 },
  { id: "focussash", name: "Banda Focus", bb2ItemId: 275 },
  { id: "airballoon", name: "Globo Helio", bb2ItemId: 541 },
  { id: "flameorb", name: "Llamasfera", bb2ItemId: 273 },
  { id: "toxicorb", name: "Toxisfera", bb2ItemId: 272 },
  { id: "weaknesspolicy", name: "Seguro Debilidad", bb2ItemId: 639 },
  { id: "assaultvest", name: "Chaleco Asalto", bb2ItemId: 640 },
  { id: "safetygoggles", name: "Gafa Protectora", bb2ItemId: 650 },
];

export const POOL_COMP_LEGENDARY = [
  { id: "lifeorb", name: "Vidasfera", bb2ItemId: 270 },
  { id: "choiceband", name: "Cinta Elección", bb2ItemId: 220 },
  { id: "choicespecs", name: "Gafas Elección", bb2ItemId: 297 },
  { id: "choicescarf", name: "Pañuelo Elección", bb2ItemId: 287 },
  { id: "heavydutyboots", name: "Botas Gruesas" },
  { id: "loadeddice", name: "Dado Trucado" },
  { id: "clearamulet", name: "Amuleto Puro" },
  { id: "covertcloak", name: "Capa Furtiva" },
  { id: "boosterenergy", name: "Energía Potenciadora" },
];

export const POOL_EVO_ITEMS = [
  { id: "firestone", name: "Piedra Fuego", bb2ItemId: 82 },
  { id: "waterstone", name: "Piedra Agua", bb2ItemId: 84 },
  { id: "thunderstone", name: "Piedra Trueno", bb2ItemId: 83 },
  { id: "leafstone", name: "Piedra Hoja", bb2ItemId: 85 },
  { id: "moonstone", name: "Piedra Lunar", bb2ItemId: 81 },
  { id: "sunstone", name: "Piedra Solar", bb2ItemId: 80 },
  { id: "shinystone", name: "Piedra Día", bb2ItemId: 107 },
  { id: "duskstone", name: "Piedra Noche", bb2ItemId: 108 },
  { id: "dawnstone", name: "Piedra Alba", bb2ItemId: 109 },
  { id: "ovalstone", name: "Piedra Oval", bb2ItemId: 110 },
  { id: "metalcoat", name: "Revest. Metálico", bb2ItemId: 233 },
  { id: "kingsrock", name: "Roca del Rey", bb2ItemId: 221 },
  { id: "dragonscale", name: "Escama Dragón", bb2ItemId: 235 },
  { id: "upgrade", name: "Mejora", bb2ItemId: 252 },
  { id: "dubiousdisc", name: "Disco Extraño", bb2ItemId: 324 },
  { id: "protector", name: "Protector", bb2ItemId: 321 },
  { id: "electirizer", name: "Electrizador", bb2ItemId: 322 },
  { id: "magmarizer", name: "Magmatizador", bb2ItemId: 323 },
  { id: "reapercloth", name: "Tela Terrible", bb2ItemId: 325 },
  { id: "razorclaw", name: "Garra Afilada", bb2ItemId: 326 },
  { id: "razorfang", name: "Colmillo Agudo", bb2ItemId: 327 },
  { id: "prismscale", name: "Escama Bella", bb2ItemId: 537 },
];

export const POOL_EGG_SPECIES = [
  "articuno", "zapdos", "moltres", "mewtwo", "mew",
  "raikou", "entei", "suicune", "lugia", "hooh", "celebi",
  "regirock", "regice", "registeel", "latias", "latios", "kyogre", "groudon", "rayquaza", "jirachi", "deoxys",
  "uxie", "mesprit", "azelf", "dialga", "palkia", "heatran", "regigigas", "giratina", "cresselia", "darkrai", "shaymin", "arceus",
  "victini", "cobalion", "terrakion", "virizion", "tornadus", "thundurus", "reshiram", "zekrom", "landorus", "kyurem", "keldeo", "genesect",
  "xerneas", "yveltal", "zygarde", "diancie", "hoopa", "volcanion",
  "tapukoko", "tapulele", "tapubulu", "tapufini", "solgaleo", "lunala", "necrozma", "magearna", "marshadow", "zeraora",
  "zacian", "zamazenta", "eternatus", "kubfu", "urshifu", "regieleki", "regidrago", "spectrier", "calyrex",
  "koraidon", "miraidon", "chienpao", "chiyu", "tinglu", "wochien", "ogerpon", "terapagos",
];

// Números Pokédex Nacional de Legendarios, Singulares, Ultraentes y Paradoja (excluidos de Intercambio Misterioso)
export const LEGENDARY_MYTHICAL_NUMS = new Set([
  144, 145, 146, 150, 151,
  243, 244, 245, 249, 250, 251,
  377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
  480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493,
  494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
  716, 717, 718, 719, 720, 721,
  772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809,
  888, 889, 890, 891, 892, 893, 894, 895, 896, 897, 898, 905,
  984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995, 1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1014, 1015, 1016, 1017, 1020, 1021, 1022, 1023, 1024, 1025,
]);

const _ecoCatMegaStones = [
  ["venusaurite", "Venusaurita"],
  ["blastoisinite", "Blastoisita"],
  ["scizorite", "Scizorita"],
  ["heracronite", "Heracrossita"],
  ["houndoominite", "Houndoomita"],
  ["charizarditex", "Charizardita X"],
  ["charizarditey", "Charizardita Y"],
  ["alakazite", "Alakazamita"],
  ["gengarite", "Gengarita"],
  ["kangaskhanite", "Kangaskhanita"],
  ["aggronite", "Aggronita"],
  ["pinsirite", "Pinsirita"],
  ["medichamite", "Medichamita"],
  ["banettite", "Banettita"],
  ["absolite", "Absolita"],
  ["gyaradosite", "Gyaradosita"],
  ["aerodactylite", "Aerodactylita"],
  ["garchompite", "Garchompita"],
  ["abomasite", "Abomasnowita"],
  ["ampharosite", "Ampharosita"],
  ["tyranitarite", "Tyranitarita"],
  ["blazikenite", "Blazikenita"],
  ["gardevoirite", "Gardevoirita"],
  ["mawilite", "Mawilita"],
  ["manectite", "Manectricita"],
  ["lucarionite", "Lucarita"],
].map(([id, name]) => ({
  id,
  name,
  pocket: "items",
  price: 50,
  action: "bag",
  desc: "Megapiedra para activar la Megaevolución en combate.",
}));

const _ecoCatShopMints = [
  ["adamantmint", "Menta Firme", 3],
  ["boldmint", "Menta Osada", 5],
  ["bravemint", "Menta Audaz", 2],
  ["calmmint", "Menta Serena", 20],
  ["carefulmint", "Menta Cauta", 23],
  ["gentlemint", "Menta Amable", 21],
  ["hastymint", "Menta Activa", 11],
  ["impishmint", "Menta Agitada", 8],
  ["jollymint", "Menta Alegre", 13],
  ["laxmint", "Menta Floja", 9],
  ["lonelymint", "Menta Huraña", 1],
].map(([id, name, natureId]) => ({
  id,
  name,
  pocket: "medicine",
  price: 20,
  action: "mint",
  directEffect: true,
  natureId,
  desc: "Cambia directamente la naturaleza efectiva de un Pokémon de tu equipo o PC.",
}));

export const SHOP_CATALOG = [
  // 🎒 Objetos (28)
  { id: "amuletcoin", name: "Moneda Amuleto", pocket: "items", price: 20, action: "bag", bb2ItemId: 223, desc: "Duplica el dinero obtenido en combates de entrenador." },
  { id: "heartscale", name: "Escama Corazón", pocket: "items", price: 20, action: "bag", bb2ItemId: 93, desc: "Sirve para recordar movimientos olvidados." },
  ..._ecoCatMegaStones,

  // 💊 Medicinas (17)
  { id: "ppup", name: "Más PP", pocket: "medicine", price: 20, action: "bag", bb2ItemId: 51, desc: "Aumenta los PP máximos de un movimiento." },
  { id: "rarecandy_x5", name: "Caramelo Raro ×5", pocket: "medicine", price: 25, action: "bag", bb2ItemId: 50, qty: 5, desc: "Sube 1 nivel a un Pokémon (pack de 5)." },
  { id: "abilitypatch", name: "Parche Habilidad", pocket: "medicine", price: 20, action: "ability_patch", directEffect: true, desc: "Cambia la habilidad a su habilidad oculta (muestra vista previa)." },
  ..._ecoCatShopMints,
  { id: "abilitycapsule_nerfed", name: "Cápsula Habilidad nerfeada", pocket: "medicine", price: 60, action: "ability_capsule_blind", directEffect: true, desc: "Cambia a otra habilidad normal aleatoria (a ciegas)." },
  { id: "abilitypatch_nerfed", name: "Parche Habilidad nerfeado", pocket: "medicine", price: 90, action: "ability_patch_blind", directEffect: true, desc: "Cambia a habilidad oculta sin vista previa." },
  { id: "abilitycapsule", name: "Cápsula Habilidad", pocket: "medicine", price: 100, action: "ability_capsule", directEffect: true, bb2ItemId: 645, desc: "Permite elegir entre las habilidades normales con vista previa." },

  // 🔴 Poké Balls (3)
  { id: "masterball", name: "Master Ball", pocket: "pokeballs", price: 25, action: "bag", bb2ItemId: 1, desc: "Captura infalible de cualquier Pokémon salvaje." },
  { id: "ultraball_x5", name: "Ultraball ×5", pocket: "pokeballs", price: 10, action: "bag", bb2ItemId: 2, qty: 5, desc: "Pack de 5 Ultraballs (×2 de ratio de captura)." },
  { id: "quickball_x5", name: "Veloz Ball ×5", pocket: "pokeballs", price: 15, action: "bag", bb2ItemId: 15, qty: 5, desc: "Pack de 5 Veloz Balls (×5 en el primer turno)." },

  // ⚔️ Batalla (4)
  { id: "lifeorb_shop", name: "Vidasfera", pocket: "battle", price: 45, action: "bag", bb2ItemId: 270, desc: "Multiplica el daño de ataques ×1.3 (-10% PS por golpe)." },
  { id: "leftovers_shop", name: "Restos", pocket: "battle", price: 40, action: "bag", bb2ItemId: 234, desc: "Recupera 1/16 de los PS máximos cada turno." },
  { id: "choicescarf_shop", name: "Pañuelo Elección", pocket: "battle", price: 55, action: "bag", bb2ItemId: 287, desc: "Multiplica la Velocidad ×1.5 (bloquea en 1 movimiento)." },
  { id: "focussash_shop", name: "Banda Focus", pocket: "battle", price: 35, action: "bag", bb2ItemId: 275, desc: "Resiste un golpe fulminante con 1 PS estando a tope." },

  // 🍒 Bayas (3)
  { id: "sitrusberry_x5", name: "Baya Zidra ×5", pocket: "berries", price: 10, action: "bag", bb2ItemId: 158, qty: 5, desc: "Restaura 25% PS al bajar del 50% (pack de 5)." },
  { id: "lumberry_x5", name: "Baya Ziuela ×5", pocket: "berries", price: 15, action: "bag", bb2ItemId: 157, qty: 5, desc: "Cura cualquier problema de estado o confusión (pack de 5)." },
  { id: "pechaberry_x5", name: "Baya Meloc ×5", pocket: "berries", price: 5, action: "bag", bb2ItemId: 151, qty: 5, desc: "Cura el envenenamiento (pack de 5)." },

  // 💿 MT y MO (1)
  { id: "random_tm_disk", name: "MT Aleatoria (Disco)", pocket: "tms", price: 100, action: "open_tm", previewPool: "tms", desc: "Desbloquea un movimiento aleatorio de nuestro catálogo." },

  // 🗝️ Objetos llave (2)
  { id: "bicycle", name: "Bici", pocket: "key", price: 0, action: "bag", desc: "Objeto llave gratuito de cortesía." },
  { id: "shinycharm", name: "Amuleto Iris", pocket: "key", price: 100, action: "bag", bb2ItemId: 632, desc: "Aumenta la probabilidad de encontrar Pokémon shiny." },

  // 🔒 Nuzlocke (15)
  { id: "random_mint", name: "Menta aleatoria", pocket: "nuzlocke", price: 15, action: "open_random", previewPool: "mints21", desc: "Abre una caja sorpresa con 1 de las 21 mentas." },
  { id: "choice_mint", name: "Menta a elección", pocket: "nuzlocke", price: 20, action: "choose", previewPool: "mints21", desc: "Elige cualquier menta de entre las 21 disponibles." },
  { id: "random_comp", name: "Objeto competitivo aleatorio", pocket: "nuzlocke", price: 25, action: "open_random", previewPool: "compAll", desc: "Abre un objeto competitivo sorpresa (común/raro/legendario)." },
  { id: "choice_comp_common", name: "Objeto competitivo común a elección", pocket: "nuzlocke", price: 30, action: "choose", previewPool: "compCommon", desc: "Elige 1 objeto competitivo de la gama común." },
  { id: "choice_evo", name: "Objeto evolutivo a elección", pocket: "nuzlocke", price: 30, action: "choose", previewPool: "evoItems", desc: "Elige una piedra u objeto evolutivo." },
  { id: "extra_capture", name: "Captura extra", pocket: "nuzlocke", price: 50, action: "extra_capture", webOnly: true, desc: "Permiso web para capturar un Pokémon adicional en cualquier ruta." },
  { id: "revive_mon", name: "Revivir un Pokémon", pocket: "nuzlocke", price: 50, action: "revive", directEffect: true, desc: "Rescata a un Pokémon caído del Cementerio y lo devuelve al PC/Equipo." },
  { id: "choice_comp_rare", name: "Objeto competitivo raro a elección", pocket: "nuzlocke", price: 100, action: "choose", previewPool: "compRare", desc: "Elige 1 objeto competitivo raro (Restos, Banda Focus, Mineral Evol., etc.)." },
  { id: "random_tm", name: "MT Aleatoria", pocket: "nuzlocke", price: 100, action: "open_tm", previewPool: "tms", desc: "Abre una MT aleatoria (revela el movimiento en la web)." },
  { id: "choice_comp_leg", name: "Objeto competitivo legendario a elección", pocket: "nuzlocke", price: 200, action: "choose", previewPool: "compLegendary", desc: "Elige 1 objeto top (Vidasfera, Cinta/Gafas/Pañuelo Elección, Botas Gruesas…)." },
  { id: "random_egg", name: "Huevo aleatorio", pocket: "nuzlocke", price: 250, action: "open_egg", desc: "Eclosiona un Pokémon legendario o singular sorpresa (sin vista previa)." },
  { id: "spin_voucher", name: "Tirada de Ruleta", pocket: "nuzlocke", price: 30, action: "instant", instant: "bonus_spin", hiddenInShop: true, desc: "Se añade al instante como tirada bonus dorada en la Ruleta (solo obtenible en Misiones o premios)." },
  { id: "token_general", name: "Token general", pocket: "nuzlocke", price: 35, action: "instant", instant: "token_general", desc: "Sirve para intercambio directo, misterioso o donación." },
  { id: "token_direct", name: "Token de intercambio", pocket: "nuzlocke", price: 25, action: "instant", instant: "token_direct", desc: "Sirve para intercambio directo o donación." },
  { id: "token_mystery", name: "Token de Intercambio Misterioso", pocket: "nuzlocke", price: 25, action: "instant", instant: "token_mystery", desc: "Sirve para hacer un Intercambio Misterioso instantáneo." },
];

// Tabla exacta de la Ruleta diaria (sala #4562 PokéLocke: 4 rarezas, 10 premios)
export const ROULETTE_RARITIES = {
  common: { label: "Común", pct: 50, color: "#94a3b8" },
  rare: { label: "Raro", pct: 30, color: "#3b82f6" },
  epic: { label: "Épico", pct: 15, color: "#a855f7" },
  legendary: { label: "Legendario", pct: 5, color: "#f59e0b" },
};

export const ROULETTE_PRIZES = [
  { shopId: "heartscale", name: "Escama Corazón", rarity: "rare", weight: 5.0 },
  { shopId: "spin_voucher", name: "Tirada de Ruleta", rarity: "rare", weight: 7.1 },
  { shopId: "choice_evo", name: "Objeto evolutivo a elección", rarity: "rare", weight: 17.9 },
  { shopId: "revive_mon", name: "Revivir un Pokémon", rarity: "epic", weight: 3.4 },
  { shopId: "random_comp", name: "Objeto competitivo aleatorio", rarity: "epic", weight: 3.6 },
  { shopId: "extra_capture", name: "Captura extra", rarity: "epic", weight: 4.0 },
  { shopId: "masterball", name: "Master Ball", rarity: "epic", weight: 4.0 },
  { shopId: "random_egg", name: "Huevo aleatorio", rarity: "legendary", weight: 0.6 },
  { shopId: "choice_comp_leg", name: "Objeto competitivo legendario a elección", rarity: "legendary", weight: 1.3 },
  { shopId: "abilitycapsule", name: "Cápsula Habilidad", rarity: "legendary", weight: 3.0 },
];

// Tabla exacta de Rasca y Gana (sala #4562 PokéLocke: 7 símbolos, 3.9% sin premio)
export const SCRATCH_PRIZES = [
  { speciesId: "bulbasaur", label: "Bulbasaur", kind: "coins", amount: 5, pct: 70.0 },
  { speciesId: "charmander", label: "Charmander", kind: "coins", amount: 5, pct: 10.0 },
  { speciesId: "squirtle", label: "Squirtle", kind: "coins", amount: 5, pct: 10.0 },
  { speciesId: "chikorita", label: "Chikorita", kind: "coins", amount: 25, pct: 5.0 },
  { speciesId: "nidoking", label: "Nidoking", kind: "coins", amount: 100, pct: 0.8 },
  { speciesId: "gyarados", label: "Gyarados", kind: "coins", amount: 150, pct: 0.3 },
  { speciesId: "darkrai", label: "Darkrai", kind: "items", amount: 2, pct: 0.1 },
];

// Letras de Gachapón (sala #4562 PokéLocke: S = Master Ball morada)
export const GACHAPON_LETTERS = [
  { letter: "Z", coins: 1, weight: 52, color: "#94a3b8", label: "Común" },
  { letter: "C", coins: 20, weight: 28, color: "#22c55e", label: "Poco común" },
  { letter: "B", coins: 40, weight: 13, color: "#3b82f6", label: "Rara" },
  { letter: "A", coins: 70, weight: 5.5, color: "#a855f7", label: "Épica" },
  { letter: "S", coins: 120, weight: 1.5, color: "#f59e0b", label: "Master Ball" },
];

// 35 misiones autoverificadas (12 clásicas PokéLocke + 23 ampliadas para runs exigentes)
export const AUTO_MISSIONS_CATALOG = [
  // --- Aventura y Medallas ---
  {
    id: "am_team_full",
    title: "Escuadrón Completo (6/6)",
    desc: "Lleva un equipo activo completo de 6 Pokémon.",
    target: 6,
    reward: { kind: "coins", amount: 40, label: "40 ₽" },
  },
  {
    id: "am_badge_1",
    title: "Primera Medalla",
    desc: "Consigue tu 1.ª medalla de gimnasio.",
    target: 1,
    reward: { kind: "shop", shopId: "rarecandy_x5", amount: 1, label: "1× Caramelo Raro ×5" },
  },
  {
    id: "am_badge_2",
    title: "Segunda Medalla",
    desc: "Consigue tu 2.ª medalla de gimnasio.",
    target: 2,
    reward: { kind: "shop", shopId: "choice_mint", amount: 1, label: "1× Menta a elección" },
  },
  {
    id: "am_badge_3",
    title: "Tercera Medalla (Vale Batalla)",
    desc: "Consigue tu 3.ª medalla y recibe ₽ para equiparte en Tienda → Batalla.",
    target: 3,
    reward: { kind: "coins", amount: 55, label: "55 ₽" },
    shopTarget: { pocket: "battle", highlightId: "lifeorb_shop", label: "⚔️ Ver objetos de Batalla" },
  },
  {
    id: "am_badge_4",
    title: "Mitad de la Región (4 Medallas)",
    desc: "Consigue 4 medallas de gimnasio.",
    target: 4,
    reward: { kind: "shop", shopId: "choice_comp_rare", amount: 1, label: "1× Obj. competitivo raro a elección" },
  },
  {
    id: "am_badge_6",
    title: "Camino a la Élite (6 Medallas)",
    desc: "Consigue 6 medallas de gimnasio.",
    target: 6,
    reward: { kind: "shop", shopId: "abilitycapsule", amount: 1, label: "1× Cápsula Habilidad" },
  },
  {
    id: "am_badge_8",
    title: "Retador de la Liga (8 Medallas)",
    desc: "Consigue las 8 medallas de gimnasio.",
    target: 8,
    reward: { kind: "shop", shopId: "masterball", amount: 1, label: "1× Master Ball" },
  },
  {
    id: "am_clean_streak",
    title: "Racha limpia",
    desc: "Supera 1 gimnasio seguido sin perder ningún Pokémon.",
    target: 1,
    repeatable: true,
    reward: { kind: "spins", amount: 1, label: "1 tirada de ruleta" },
  },

  // --- Niveles y Poder ---
  {
    id: "am_level_20",
    title: "Primer Salto (Nv. 20)",
    desc: "Lleva al menos un Pokémon a nivel 20.",
    target: 20,
    reward: { kind: "shop", shopId: "quickball_x5", amount: 1, label: "1× Veloz Ball ×5" },
  },
  {
    id: "am_level_35",
    title: "Nivel alcanzado (35)",
    desc: "Consigue que un Pokémon llegue al menos a nivel 35.",
    target: 35,
    reward: { kind: "spins", amount: 1, label: "1 tirada de ruleta" },
  },
  {
    id: "am_level_50",
    title: "Entrenador Veterano (Nv. 50)",
    desc: "Consigue que un Pokémon llegue al menos a nivel 50.",
    target: 50,
    reward: { kind: "shop", shopId: "abilitypatch", amount: 1, label: "1× Parche Habilidad" },
  },
  {
    id: "am_level_65",
    title: "Fuerza de Élite (Nv. 65)",
    desc: "Consigue que un Pokémon llegue al menos a nivel 65.",
    target: 65,
    reward: { kind: "shop", shopId: "choice_comp_rare", amount: 1, label: "1× Obj. competitivo raro a elección" },
  },
  {
    id: "am_level_80",
    title: "Maestro de Combate (Nv. 80)",
    desc: "Consigue que un Pokémon llegue al menos a nivel 80.",
    target: 80,
    reward: { kind: "spins", amount: 2, label: "2 tiradas de ruleta" },
  },
  {
    id: "am_team_lv40",
    title: "Escuadrón Equilibrado (6 a Nv. 40+)",
    desc: "Ten 6 Pokémon en tu equipo activo al nivel 40 o más.",
    target: 6,
    reward: { kind: "coins", amount: 80, label: "80 ₽" },
  },
  {
    id: "am_bst_550",
    title: "Titán en el Equipo (BST 550+)",
    desc: "Incluye en tu equipo un Pokémon con 550 o más de stats base.",
    target: 1,
    reward: { kind: "shop", shopId: "choice_comp_common", amount: 1, label: "1× Obj. comp. común a elección" },
  },

  // --- Colección, Motes y Sinergias ---
  {
    id: "am_coll_10",
    title: "Coleccionista (10)",
    desc: "Ten al menos 10 Pokémon vivos entre tu equipo y tus cajas.",
    target: 10,
    reward: { kind: "spins", amount: 2, label: "2 tiradas de ruleta" },
  },
  {
    id: "am_coll_20",
    title: "Coleccionista (20)",
    desc: "Ten al menos 20 Pokémon vivos entre tu equipo y tus cajas.",
    target: 20,
    reward: { kind: "shop", shopId: "random_egg", amount: 1, label: "1× Huevo aleatorio" },
  },
  {
    id: "am_coll_30",
    title: "Coleccionista (30)",
    desc: "Ten al menos 30 Pokémon vivos entre tu equipo y tus cajas.",
    target: 30,
    reward: { kind: "shop", shopId: "revive_mon", amount: 1, label: "1× Revivir un Pokémon" },
  },
  {
    id: "am_coll_40",
    title: "Coleccionista (40)",
    desc: "Ten al menos 40 Pokémon vivos entre tu equipo y tus cajas.",
    target: 40,
    reward: { kind: "shop", shopId: "choice_comp_leg", amount: 1, label: "1× Obj. comp. legendario a elección" },
  },
  {
    id: "am_coll_55",
    title: "Arca Completa (55)",
    desc: "Reúne al menos 55 Pokémon vivos entre tu equipo y tus cajas.",
    target: 55,
    reward: { kind: "coins", amount: 150, label: "150 ₽" },
  },
  {
    id: "am_nickname",
    title: "Ponle un mote",
    desc: "Pon un apodo a un Pokémon de tu equipo o cajas.",
    target: 1,
    reward: { kind: "coins", amount: 25, label: "25 ₽" },
  },
  {
    id: "am_team_nicknames",
    title: "Vínculo Total (6 Motes)",
    desc: "Pon mote personalizado a los 6 miembros de tu equipo activo.",
    target: 6,
    reward: { kind: "shop", shopId: "sitrusberry_x5", amount: 1, label: "1× Baya Zidra ×5" },
  },
  {
    id: "am_team_items",
    title: "Equipados para la Guerra",
    desc: "Lleva 6 Pokémon en tu equipo activo con objeto equipado.",
    target: 6,
    reward: { kind: "shop", shopId: "random_comp", amount: 1, label: "1× Obj. competitivo aleatorio" },
  },
  {
    id: "am_team_diversity",
    title: "Cobertura Total (8 tipos)",
    desc: "Junta 8 o más tipos distintos entre los Pokémon de tu equipo activo.",
    target: 8,
    reward: { kind: "shop", shopId: "choice_evo", amount: 1, label: "1× Obj. evolutivo a elección" },
  },
  {
    id: "am_monotype",
    title: "Equipo monotipo",
    desc: "Ten un equipo activo de 6 Pokémon que compartan un mismo tipo.",
    target: 6,
    reward: { kind: "shop", shopId: "random_comp", amount: 1, label: "1× Obj. competitivo aleatorio" },
  },
  {
    id: "am_final_evos",
    title: "Solo evoluciones finales",
    desc: "Ten un equipo activo de 6 formado solo por últimas evoluciones.",
    target: 6,
    reward: { kind: "spins", amount: 1, label: "1 tirada de ruleta" },
  },
  {
    id: "am_shiny_coins",
    title: "Caza Shiny (Monedas)",
    desc: "Consigue un Pokémon shiny en tu equipo o cajas.",
    target: 1,
    reward: { kind: "coins", amount: 100, label: "100 ₽" },
  },
  {
    id: "am_shiny_revive",
    title: "Caza Shiny (Revivir)",
    desc: "Consigue un Pokémon shiny en tu equipo o cajas.",
    target: 1,
    reward: { kind: "shop", shopId: "revive_mon", amount: 1, label: "1× Revivir un Pokémon" },
  },

  // --- Tienda, Intercambios y Reto Diario ---
  {
    id: "am_first_shop",
    title: "Primera compra en la Tienda",
    desc: "Compra cualquier objeto en la Tienda de la sala.",
    target: 1,
    reward: { kind: "coins", amount: 50, label: "50 ₽" },
    ctaAction: { subtab: "shop", pocket: "all", label: "🏪 Ir a la Tienda" },
  },
  {
    id: "am_shop_battle",
    title: "Compra un objeto de Batalla",
    desc: "Compra un objeto competitivo en Tienda → Batalla (Restos, Vidasfera, Banda Focus o Pañuelo Elección).",
    target: 1,
    reward: { kind: "shop", shopId: "rarecandy_x5", amount: 1, label: "1× Caramelo Raro ×5" },
    ctaAction: { subtab: "shop", pocket: "battle", highlightId: "leftovers_shop", label: "⚔️ Ver en Tienda" },
  },
  {
    id: "am_shop_3",
    title: "Arsenal en Marcha (3 compras)",
    desc: "Realiza 3 compras en la Tienda para preparar tu equipo.",
    target: 3,
    reward: { kind: "shop", shopId: "leftovers_shop", amount: 1, label: "1× Restos" },
    ctaAction: { subtab: "shop", pocket: "all", label: "🏪 Ir a la Tienda" },
  },
  {
    id: "am_direct_trade",
    title: "Intercambia con un compañero",
    desc: "Completa un intercambio directo con otro miembro de la sala.",
    target: 1,
    reward: { kind: "shop", shopId: "extra_capture", amount: 1, label: "1× Captura extra" },
    ctaAction: { subtab: "trades", tradeMode: "direct", label: "🤝 Ir a Intercambios" },
  },
  {
    id: "am_mystery_trade",
    title: "Primer Intercambio Misterioso",
    desc: "Completa tu primer Intercambio Misterioso.",
    target: 1,
    reward: { kind: "coins", amount: 45, label: "45 ₽" },
    ctaAction: { subtab: "trades", tradeMode: "mystery", label: "🎲 Ir a Misterioso" },
  },
  {
    id: "am_donate_mon",
    title: "Espíritu Generoso",
    desc: "Dona un Pokémon a un compañero desde Intercambios → Donar.",
    target: 1,
    reward: { kind: "spins", amount: 1, label: "1 tirada de ruleta" },
    ctaAction: { subtab: "trades", tradeMode: "donate", label: "🎁 Ir a Donar" },
  },
  {
    id: "am_daily_first",
    title: "Mente Maestra (Reto Diario)",
    desc: "Completa los 4 modos del Reto Diario (4/4) y reclama el premio.",
    target: 1,
    reward: { kind: "spins", amount: 1, label: "1 tirada de ruleta" },
    ctaAction: { subtab: "missions", missionsView: "daily", label: "🧩 Ir al Reto Diario" },
  },
];

// Sprites oficiales de objetos (PokeAPI/sprites — todos verificados HTTP 200)
export const ITEM_SPRITE_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/";

export const ITEM_SPRITE_SLUGS = {
  // Objetos y Megapiedras
  amuletcoin: "amulet-coin",
  heartscale: "heart-scale",
  venusaurite: "venusaurite",
  blastoisinite: "blastoisinite",
  scizorite: "scizorite",
  heracronite: "heracronite",
  houndoominite: "houndoominite",
  charizarditex: "charizardite-x",
  charizarditey: "charizardite-y",
  alakazite: "alakazite",
  gengarite: "gengarite",
  kangaskhanite: "kangaskhanite",
  aggronite: "aggronite",
  pinsirite: "pinsirite",
  medichamite: "medichamite",
  banettite: "banettite",
  absolite: "absolite",
  gyaradosite: "gyaradosite",
  aerodactylite: "aerodactylite",
  garchompite: "garchompite",
  abomasite: "abomasite",
  ampharosite: "ampharosite",
  tyranitarite: "tyranitarite",
  blazikenite: "blazikenite",
  gardevoirite: "gardevoirite",
  mawilite: "mawilite",
  manectite: "manectite",
  lucarionite: "lucarionite",

  // Medicinas y 21 Mentas
  ppup: "pp-up",
  rarecandy_x5: "rare-candy",
  abilitypatch: "ability-patch",
  abilitypatch_nerfed: "ability-patch",
  abilitycapsule: "ability-capsule",
  abilitycapsule_nerfed: "ability-capsule",
  lonelymint: "lonely-mint",
  bravemint: "brave-mint",
  adamantmint: "adamant-mint",
  naughtymint: "naughty-mint",
  boldmint: "bold-mint",
  relaxedmint: "relaxed-mint",
  impishmint: "impish-mint",
  laxmint: "lax-mint",
  timidmint: "timid-mint",
  hastymint: "hasty-mint",
  seriousmint: "serious-mint",
  jollymint: "jolly-mint",
  naivemint: "naive-mint",
  modestmint: "modest-mint",
  mildmint: "mild-mint",
  quietmint: "quiet-mint",
  rashmint: "rash-mint",
  calmmint: "calm-mint",
  gentlemint: "gentle-mint",
  sassymint: "sassy-mint",
  carefulmint: "careful-mint",

  // Poké Balls
  masterball: "master-ball",
  ultraball_x5: "ultra-ball",
  quickball_x5: "quick-ball",

  // Batalla y Competitivos
  lifeorb_shop: "life-orb",
  lifeorb: "life-orb",
  leftovers_shop: "leftovers",
  leftovers: "leftovers",
  choicescarf_shop: "choice-scarf",
  choicescarf: "choice-scarf",
  focussash_shop: "focus-sash",
  focussash: "focus-sash",
  muscleband: "muscle-band",
  wiseglasses: "wise-glasses",
  expertbelt: "expert-belt",
  lightclay: "light-clay",
  blacksludge: "black-sludge",
  shellbell: "shell-bell",
  quickclaw: "quick-claw",
  scope_lens: "scope-lens",
  scopelens: "scope-lens",
  whiteherb: "white-herb",
  mentalherb: "mental-herb",
  rockyhelmet: "rocky-helmet",
  eviolite: "eviolite",
  airballoon: "air-balloon",
  flameorb: "flame-orb",
  toxicorb: "toxic-orb",
  weaknesspolicy: "weakness-policy",
  assaultvest: "assault-vest",
  safetygoggles: "safety-goggles",
  choiceband: "choice-band",
  choicespecs: "choice-specs",
  heavydutyboots: "heavy-duty-boots",
  loadeddice: "loaded-dice",
  clearamulet: "clear-amulet",
  covertcloak: "covert-cloak",
  boosterenergy: "booster-energy",

  // Bayas
  sitrusberry_x5: "sitrus-berry",
  sitrusberry: "sitrus-berry",
  lumberry_x5: "lum-berry",
  lumberry: "lum-berry",
  pechaberry_x5: "pecha-berry",
  pechaberry: "pecha-berry",

  // Evolutivos
  firestone: "fire-stone",
  waterstone: "water-stone",
  thunderstone: "thunder-stone",
  leafstone: "leaf-stone",
  moonstone: "moon-stone",
  sunstone: "sun-stone",
  shinystone: "shiny-stone",
  duskstone: "dusk-stone",
  dawnstone: "dawn-stone",
  ovalstone: "oval-stone",
  metalcoat: "metal-coat",
  kingsrock: "kings-rock",
  dragonscale: "dragon-scale",
  upgrade: "up-grade",
  dubiousdisc: "dubious-disc",
  protector: "protector",
  electirizer: "electirizer",
  magmarizer: "magmarizer",
  reapercloth: "reaper-cloth",
  razorclaw: "razor-claw",
  razorfang: "razor-fang",
  prismscale: "prism-scale",

  // MTs, Objetos llave y Nuzlocke
  random_tm_disk: "tm-normal",
  random_tm: "tm-psychic",
  bicycle: "bicycle",
  shinycharm: "shiny-charm",
  random_mint: "serious-mint",
  choice_mint: "adamant-mint",
  random_comp: "expert-belt",
  choice_comp_common: "muscle-band",
  choice_comp_rare: "leftovers",
  choice_comp_leg: "life-orb",
  choice_evo: "shiny-stone",
  extra_capture: "premier-ball",
  revive_mon: "max-revive",
  random_egg: "mystery-egg",
  spin_voucher: "coin-case",
  token_general: "pass-orb",
  token_direct: "linking-cord",
  token_mystery: "pal-pad",
};

export const BB2_ID_TO_SPRITE_SLUG = {
  1: "master-ball",
  2: "ultra-ball",
  15: "quick-ball",
  50: "rare-candy",
  51: "pp-up",
  80: "sun-stone",
  81: "moon-stone",
  82: "fire-stone",
  83: "thunder-stone",
  84: "water-stone",
  85: "leaf-stone",
  93: "heart-scale",
  107: "shiny-stone",
  108: "dusk-stone",
  109: "dawn-stone",
  110: "oval-stone",
  151: "pecha-berry",
  157: "lum-berry",
  158: "sitrus-berry",
  214: "white-herb",
  217: "quick-claw",
  219: "mental-herb",
  220: "choice-band",
  221: "kings-rock",
  223: "amulet-coin",
  232: "scope-lens",
  233: "metal-coat",
  234: "leftovers",
  235: "dragon-scale",
  252: "up-grade",
  253: "shell-bell",
  266: "muscle-band",
  267: "wise-glasses",
  268: "expert-belt",
  269: "light-clay",
  270: "life-orb",
  272: "toxic-orb",
  273: "flame-orb",
  275: "focus-sash",
  281: "black-sludge",
  287: "choice-scarf",
  297: "choice-specs",
  321: "protector",
  322: "electirizer",
  323: "magmarizer",
  324: "dubious-disc",
  325: "reaper-cloth",
  326: "razor-claw",
  327: "razor-fang",
  537: "prism-scale",
  538: "eviolite",
  540: "rocky-helmet",
  541: "air-balloon",
  632: "shiny-charm",
  639: "weakness-policy",
  640: "assault-vest",
  645: "ability-capsule",
  650: "safety-goggles",
};

export function getEconomyItemSpriteUrl(itemOrId) {
  if (!itemOrId) return "";
  if (typeof itemOrId === "string") {
    const slug = ITEM_SPRITE_SLUGS[itemOrId];
    return slug ? `${ITEM_SPRITE_BASE}${slug}.png` : "";
  }
  if (typeof itemOrId === "object") {
    if (itemOrId.opened && itemOrId.revealed && typeof itemOrId.revealed === "object") {
      if (itemOrId.revealed.type) {
        return `${ITEM_SPRITE_BASE}tm-${String(itemOrId.revealed.type).toLowerCase()}.png`;
      }
      if (itemOrId.revealed.id && ITEM_SPRITE_SLUGS[itemOrId.revealed.id]) {
        return `${ITEM_SPRITE_BASE}${ITEM_SPRITE_SLUGS[itemOrId.revealed.id]}.png`;
      }
    }
    if (itemOrId.type) {
      return `${ITEM_SPRITE_BASE}tm-${String(itemOrId.type).toLowerCase()}.png`;
    }
    const key = itemOrId.itemId || itemOrId.shopId || itemOrId.id || "";
    if (key && ITEM_SPRITE_SLUGS[key]) {
      return `${ITEM_SPRITE_BASE}${ITEM_SPRITE_SLUGS[key]}.png`;
    }
    const bb2Id = Number(itemOrId.revealed?.bb2ItemId || itemOrId.bb2ItemId || 0);
    if (bb2Id && BB2_ID_TO_SPRITE_SLUG[bb2Id]) {
      return `${ITEM_SPRITE_BASE}${BB2_ID_TO_SPRITE_SLUG[bb2Id]}.png`;
    }
  }
  return "";
}
