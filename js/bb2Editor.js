/**
 * Editor binario nativo para Pokémon Boundless Black 2 (1 MB · cabecera B2DEXEXT · 40 cajas).
 * Implementa la especificación exacta de bloques, PK5 (incluyendo habilidades > 255 "B2A"),
 * bolsillos de mochila, Pokédex dual y re-sellado anti-tamper SHA-256 + CRC-16-CCITT.
 * Funciona 100% offline y en file:// (SHA-256 síncrono en JavaScript puro).
 */

/* ---------- Constantes de layout Boundless Black 2 ---------- */

export const BB2_RAW_SIZE = 0x100000; // 1 MB
export const BB2_COPY_BASES = [0x00000, 0xC5000];
export const BB2_COPY_SPAN = 0x36300;
export const BB2_TABLE_OFF = 0x36200;
export const BB2_TABLE_ENTRIES = 90;
export const BB2_TABLE_COUNTER_OFF = BB2_TABLE_OFF + BB2_TABLE_ENTRIES * 2; // 0x362B4
export const BB2_TABLE_CRC_OFF = BB2_TABLE_OFF + BB2_TABLE_ENTRIES * 2 + 0x0E; // 0x362C2

export const BB2_BOX_COUNT = 40;
export const BB2_BOX_SLOTS = 30;
export const BB2_SIZE_STORED = 136;
export const BB2_SIZE_PARTY = 220;
export const BB2_BOX_LEN = BB2_BOX_SLOTS * BB2_SIZE_STORED; // 0xFF0

export const BB2_PARTY_OFF = 0x18E00;
export const BB2_PARTY_IDX = 26;
export const BB2_BAG_OFF = 0x18400;
export const BB2_BAG_IDX = 25;
export const BB2_TRAINER_OFF = 0x19400;
export const BB2_TRAINER_IDX = 27;
export const BB2_MONEY_OFF = 0x21100;
export const BB2_MONEY_IDX = 52;
export const BB2_MONEY_MAX = 9999999;
export const BB2_BADGE_OFF = 0x21104;
export const BB2_BP_OFF = 0x21B00;
export const BB2_BP_IDX = 57;
export const BB2_BP_MAX = 9999;

export const BB2_DEX_OFF = 0x21400;
export const BB2_DEX_LEN = 0x4DC;
export const BB2_DEX_IDX = 54;
export const BB2_DEXEXT_SLOTS = [0x80000, 0xA0000];
export const BB2_EXT_FIELD_LEN = 0x200;
export const BB2_EXT_LANG = 0x1200;
export const BB2_EXT_FORMS = 0x2000;
export const BB2_EXT_DEX_COPY = 0x4000;
export const BB2_EXT_MAX = 0x1000;

export const BB2_POCKETS = [
  { id: 0, key: "items",    nameEn: "Items",     nameEs: "Objetos",       offset: 0x000, slots: 310, maxQty: 999 },
  { id: 1, key: "key",      nameEn: "Key Items", nameEs: "Objetos Clave", offset: 0x4D8, slots: 83,  maxQty: 1 },
  { id: 2, key: "tms",      nameEn: "TMs & HMs", nameEs: "MTs y MOs",     offset: 0x624, slots: 109, maxQty: 1 },
  { id: 3, key: "medicine", nameEn: "Medicine",  nameEs: "Medicinas",     offset: 0x7D8, slots: 48,  maxQty: 999 },
  { id: 4, key: "berries",  nameEn: "Berries",   nameEs: "Bayas",         offset: 0x898, slots: 64,  maxQty: 999 },
];

export const BB2_BLOCKS = (() => {
  const list = [[0x0, 0x3E0]];
  for (let i = 0; i < 24; i++) list.push([0x400 + i * 0x1000, 0xFF0]);
  list.push(
    [0x18400, 0x9EC], [0x18E00, 0x534], [0x19400, 0xB0], [0x19500, 0xA8], [0x19600, 0x1338],
    [0x1AA00, 0x7C4], [0x1B200, 0xD54], [0x1C000, 0x94], [0x1C100, 0x658], [0x1C800, 0xA94],
    [0x1D300, 0x1AC], [0x1D500, 0x3EC], [0x1D900, 0x5C], [0x1DA00, 0x1E0], [0x1DC00, 0xA8],
    [0x1DD00, 0x460], [0x1E200, 0x1400], [0x1F700, 0x2A4], [0x1FA00, 0xE0], [0x1FB00, 0x34C],
    [0x1FF00, 0x4E0], [0x20400, 0xF8], [0x20500, 0x2FC], [0x20800, 0x94], [0x20900, 0x35C],
    [0x20D00, 0x1D4], [0x20F00, 0x1E0], [0x21100, 0xF0], [0x21200, 0x1B4], [0x21400, 0x4DC],
    [0x21900, 0x34], [0x21A00, 0x3C], [0x21B00, 0x1AC], [0x21D00, 0xB90], [0x22900, 0xAC],
    [0x22A00, 0x850], [0x23300, 0x284], [0x23600, 0x10], [0x23700, 0xA8], [0x23800, 0x16C],
    [0x23A00, 0x80], [0x23B00, 0xFC], [0x23C00, 0x16A8], [0x25300, 0x498], [0x25800, 0x60],
    [0x25900, 0xFC], [0x25A00, 0x3E4], [0x25E00, 0xF0]
  );
  for (let i = 0; i < 16; i++) list.push([0x25F00 + i * 0x1000, 0xFF0]);
  list.push([0x35F00, 0x290]);
  if (list.length !== BB2_TABLE_ENTRIES) {
    throw new Error(`BB2_BLOCKS invalid length: ${list.length}`);
  }
  return list;
})();

const BB2_DIGEST_SALT = new Uint8Array([
  0x42, 0x32, 0x44, 0x45, 0x58, 0x2D, 0x6E, 0x61, 0x74, 0x69, 0x76, 0x65, 0x2D, 0x76, 0x32, 0x00,
]); // "B2DEX-native-v2\0"

const BB2_LANG_INDEX = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 7: 5, 8: 6 };

/** Orden Pokédex Nacional (#1..#1025) -> ID interno de especie de la ROM Boundless Black 2 */
export const BB2_NATIONAL = [
  ...Array.from({ length: 649 }, (_, i) => i + 1),
  809, 810, 811, 812, 813, 814, 710, 711, 712, 769, 770, 713, 714, 715, 883, 884, 885, 801, 802,
  716, 717, 718, 751, 752, 719, 720, 915, 867, 868, 901, 902, 903, 775, 776, 782, 783, 815, 816,
  947, 948, 737, 738, 860, 861, 803, 804, 894, 895, 963, 964, 923, 922, 787, 879, 874, 875, 876,
  847, 918, 919, 916, 917, 950, 951, 843, 844, 1000, 960, 1008, 967, 1065, 1021, 977, 978, 975,
  979, 980, 981, 982, 983, 984, 788, 789, 790, 777, 778, 791, 792, 793, 907, 908, 929, 721, 722,
  723, 724, 939, 821, 822, 753, 754, 739, 740, 838, 839, 871, 872, 819, 820, 807, 808, 898, 899,
  900, 818, 1022, 909, 741, 742, 880, 976, 779, 1066, 970, 928, 933, 931, 848, 873, 823, 946, 768,
  942, 943, 944, 1012, 961, 969, 966, 1052, 1053, 1001, 1002, 1018, 1017, 974, 1037, 1038, 1039,
  1040, 1054, 1013, 971, 1041, 1042, 1043, 1044, 1032, 1045, 1046, 985, 986, 987, 910, 911, 912,
  988, 989, 990, 725, 726, 755, 756, 757, 887, 888, 889, 758, 759, 862, 863, 771, 772, 743, 744,
  773, 774, 784, 785, 786, 882, 952, 953, 794, 795, 865, 745, 746, 829, 830, 845, 846, 825, 826,
  896, 897, 840, 841, 842, 854, 855, 856, 727, 824, 1023, 1019, 1024, 1067, 913, 914, 864, 866,
  796, 797, 1068, 945, 877, 890, 827, 828, 1025, 1026, 957, 956, 932, 934, 935, 936, 1003, 1004,
  965, 1069, 962, 1047, 1070, 1071, 972, 959, 1048, 1009, 973, 1011, 958, 853, 837, 1030, 991,
  992, 993, 994, 995, 996, 997, 998, 999, 760, 761, 762, 763, 728, 729, 730, 731, 732, 805, 806,
  764, 765, 733, 734, 735, 930, 798, 799, 800, 831, 832, 833, 747, 748, 766, 767, 869, 870, 849,
  850, 881, 1049, 858, 859, 817, 920, 921, 886, 906, 891, 892, 834, 835, 836, 749, 750, 857, 937,
  938, 780, 781, 893, 878, 851, 852, 926, 927, 925, 1033, 955, 949, 940, 941, 1010, 736, 924,
  1031, 954, 1055, 1056, 1057, 1058, 1059, 1060, 1072, 1073, 1074, 1075, 1076, 1077, 1027, 1028,
  1005, 904, 905, 1014, 1078, 1015, 1016, 1061, 1079, 1006, 1007, 1062, 1080, 1034, 1050, 1035,
  1081, 968, 1029, 1051, 1020, 1036, 1063, 1064, 1082, 1083, 1084, 1085,
];

export const BB2_ROM_TO_NAT = (() => {
  const m = new Map();
  BB2_NATIONAL.forEach((romId, idx) => m.set(romId, idx + 1));
  return m;
})();

export function bb2NatDexToRom(natNum) {
  const n = Math.trunc(Number(natNum) || 0);
  if (n >= 1 && n <= BB2_NATIONAL.length) return BB2_NATIONAL[n - 1];
  return n;
}

export function bb2RomToNatDex(romId) {
  const id = Math.trunc(Number(romId) || 0);
  return BB2_ROM_TO_NAT.get(id) ?? id;
}

/* ---------- Helpers binarios, CRC16 & SHA-256 síncrono ---------- */

export const bb2U16 = (b, o) => b[o] | (b[o + 1] << 8);
export const bb2U32 = (b, o) =>
  (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
export const bb2W16 = (b, o, v) => {
  b[o] = v & 0xFF;
  b[o + 1] = (v >>> 8) & 0xFF;
};
export const bb2W32 = (b, o, v) => {
  b[o] = v & 0xFF;
  b[o + 1] = (v >>> 8) & 0xFF;
  b[o + 2] = (v >>> 16) & 0xFF;
  b[o + 3] = (v >>> 24) & 0xFF;
};
export const bb2Ascii = (b, o, n) => String.fromCharCode(...b.subarray(o, o + n));
export const bb2Clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function bb2Crc16(data) {
  let c = 0xFFFF;
  for (let i = 0; i < data.length; i++) {
    c ^= data[i] << 8;
    for (let k = 0; k < 8; k++) {
      c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
  }
  return c;
}

const BB2_SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export class Bb2Sha256 {
  constructor() {
    this.h = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ]);
    this.buf = new Uint8Array(64);
    this.bufLen = 0;
    this.total = 0;
    this.w = new Uint32Array(64);
  }

  update(data) {
    let i = 0;
    this.total += data.length;
    if (this.bufLen) {
      const take = Math.min(64 - this.bufLen, data.length);
      this.buf.set(data.subarray(0, take), this.bufLen);
      this.bufLen += take;
      i = take;
      if (this.bufLen === 64) {
        this._block(this.buf, 0);
        this.bufLen = 0;
      }
    }
    for (; i + 64 <= data.length; i += 64) this._block(data, i);
    if (i < data.length) {
      this.buf.set(data.subarray(i), 0);
      this.bufLen = data.length - i;
    }
    return this;
  }

  digest() {
    const bits = this.total * 8;
    const pad = new Uint8Array((this.bufLen < 56 ? 56 : 120) - this.bufLen + 8);
    pad[0] = 0x80;
    const hi = Math.floor(bits / 0x100000000);
    const lo = bits >>> 0;
    const n = pad.length;
    pad[n - 8] = hi >>> 24;
    pad[n - 7] = hi >>> 16;
    pad[n - 6] = hi >>> 8;
    pad[n - 5] = hi;
    pad[n - 4] = lo >>> 24;
    pad[n - 3] = lo >>> 16;
    pad[n - 2] = lo >>> 8;
    pad[n - 1] = lo;
    const t = this.total;
    this.update(pad);
    this.total = t;
    const out = new Uint8Array(32);
    for (let k = 0; k < 8; k++) {
      out[k * 4] = this.h[k] >>> 24;
      out[k * 4 + 1] = this.h[k] >>> 16;
      out[k * 4 + 2] = this.h[k] >>> 8;
      out[k * 4 + 3] = this.h[k];
    }
    return out;
  }

  _block(d, o) {
    const w = this.w;
    const h = this.h;
    for (let t = 0; t < 16; t++) {
      w[t] = (d[o + t * 4] << 24) | (d[o + t * 4 + 1] << 16) | (d[o + t * 4 + 2] << 8) | d[o + t * 4 + 3];
    }
    for (let t = 16; t < 64; t++) {
      const a = w[t - 15];
      const b = w[t - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [A, B, C, D, E, F, G, H] = h;
    for (let t = 0; t < 64; t++) {
      const S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7));
      const ch = (E & F) ^ (~E & G);
      const t1 = (H + S1 + ch + BB2_SHA256_K[t] + w[t]) | 0;
      const S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
      const mj = (A & B) ^ (A & C) ^ (B & C);
      const t2 = (S0 + mj) | 0;
      H = G;
      G = F;
      F = E;
      E = (D + t1) | 0;
      D = C;
      C = B;
      B = A;
      A = (t1 + t2) | 0;
    }
    h[0] += A;
    h[1] += B;
    h[2] += C;
    h[3] += D;
    h[4] += E;
    h[5] += F;
    h[6] += G;
    h[7] += H;
  }
}

export function bb2Sha256(...parts) {
  const s = new Bb2Sha256();
  for (const p of parts) s.update(p);
  return s.digest();
}

export function bb2DecodeStr(b, off, byteLen) {
  let out = "";
  for (let i = off; i + 1 < off + byteLen; i += 2) {
    const c = bb2U16(b, i);
    if (c === 0xFFFF || c === 0x0000) break;
    out += c === 0x246D ? "♂" : c === 0x246E ? "♀" : String.fromCharCode(c);
  }
  return out;
}

export function bb2EncodeStr(s, maxChars) {
  const chars = Array.from(String(s || "")).slice(0, maxChars - 1);
  const out = new Uint8Array(maxChars * 2).fill(0xFF);
  chars.forEach((ch, i) => {
    const code = ch === "♂" ? 0x246D : ch === "♀" ? 0x246E : ch.charCodeAt(0);
    bb2W16(out, i * 2, code);
  });
  return out;
}

/* ---------- Curvas EXP y Stats en orden Gen 5 [HP, Atk, Def, Spe, SpA, SpD] ---------- */

export function bb2ExpForLevel(growth, n) {
  if (n <= 1) return 0;
  const c = n * n * n;
  const fl = Math.floor;
  switch (growth) {
    case 0: return c;
    case 1:
      if (n < 50) return fl((c * (100 - n)) / 50);
      if (n < 68) return fl((c * (150 - n)) / 100);
      if (n < 98) return fl((c * fl((1911 - 10 * n) / 3)) / 500);
      return fl((c * (160 - n)) / 100);
    case 2:
      if (n < 15) return fl((c * (fl((n + 1) / 3) + 24)) / 50);
      if (n < 36) return fl((c * (n + 14)) / 50);
      return fl((c * (fl(n / 2) + 32)) / 50);
    case 3: return Math.max(0, fl((6 * c) / 5) - 15 * n * n + 100 * n - 140);
    case 4: return fl((4 * c) / 5);
    case 5: return fl((5 * c) / 4);
    default: return c;
  }
}

export function bb2LevelForExp(growth, exp) {
  let lv = 1;
  while (lv < 100 && bb2ExpForLevel(growth, lv + 1) <= exp) lv++;
  return lv;
}

/** Calcula [HP, Atk, Def, Spe, SpA, SpD] en el orden exacto de Gen 5. */
export function bb2CalcStats(base6, ivs6, evs6, level, nature) {
  const lv = bb2Clamp(Math.trunc(level || 1), 1, 100);
  const nat = Math.trunc(nature || 0) % 25;
  const up = Math.floor(nat / 5);
  const down = nat % 5;
  const out = [];
  for (let i = 0; i < 6; i++) {
    const core = Math.floor(((2 * base6[i] + ivs6[i] + Math.floor(evs6[i] / 4)) * lv) / 100);
    if (i === 0) {
      out.push(base6[0] === 1 ? 1 : core + lv + 10);
      continue;
    }
    let v = core + 5;
    if (up !== down) {
      if (i - 1 === up) v = Math.floor((v * 110) / 100);
      else if (i - 1 === down) v = Math.floor((v * 90) / 100);
    }
    out.push(v);
  }
  return out;
}

/** Convierte objeto stats de PokéData {hp,atk,def,spa,spd,spe} al vector Gen 5 [HP, Atk, Def, Spe, SpA, SpD]. */
export function bb2StatsObjToGen5Arr(obj) {
  return [
    Number(obj?.hp ?? 50),
    Number(obj?.atk ?? 50),
    Number(obj?.def ?? 50),
    Number(obj?.spe ?? 50),
    Number(obj?.spa ?? 50),
    Number(obj?.spd ?? 50),
  ];
}

export function bb2GuessVanillaPocket(itemId) {
  const id = Math.trunc(Number(itemId) || 0);
  if ((id >= 17 && id <= 54) || id === 134 || id === 591) return 3; // Medicinas
  if (id >= 149 && id <= 212) return 4; // Bayas
  if ((id >= 328 && id <= 425) || (id >= 618 && id <= 620)) return 2; // MTs y MOs
  if ((id >= 428 && id <= 491) || (id >= 501 && id <= 533) || (id >= 621 && id <= 638)) return 1; // Clave
  return 0; // Objetos
}

/* ---------- Estructura Gen 5 PK5 (136 bytes almacenado, 220 bytes equipo) ---------- */

const BB2_PK5_ORDERS = [
  "ABCD", "ABDC", "ACBD", "ACDB", "ADBC", "ADCB", "BACD", "BADC",
  "BCAD", "BCDA", "BDAC", "BDCA", "CABD", "CADB", "CBAD", "CBDA",
  "CDAB", "CDBA", "DABC", "DACB", "DBAC", "DBCA", "DCAB", "DCBA",
];

function bb2PkCrypt(data, seed, start, end) {
  const out = new Uint8Array(data);
  let s = seed >>> 0;
  for (let i = start; i < end; i += 2) {
    s = (Math.imul(s, 0x41C64E6D) + 0x6073) >>> 0;
    bb2W16(out, i, bb2U16(out, i) ^ (s >>> 16));
  }
  return out;
}

function bb2PkShuffle(data, sv, unshuffle) {
  const order = BB2_PK5_ORDERS[sv];
  const out = new Uint8Array(data);
  ["A", "B", "C", "D"].forEach((letter, i) => {
    const pos = order.indexOf(letter);
    const src = unshuffle ? 8 + pos * 32 : 8 + i * 32;
    const dst = unshuffle ? 8 + i * 32 : 8 + pos * 32;
    out.set(data.subarray(src, src + 32), dst);
  });
  return out;
}

export function bb2PkChecksum(dec) {
  let s = 0;
  for (let i = 8; i < BB2_SIZE_STORED; i += 2) s = (s + bb2U16(dec, i)) & 0xFFFF;
  return s;
}

export function bb2PkDecrypt(raw) {
  const pid = bb2U32(raw, 0);
  const chk = bb2U16(raw, 6);
  let data = bb2PkCrypt(raw, chk, 8, BB2_SIZE_STORED);
  if (raw.length > BB2_SIZE_STORED) {
    data = bb2PkCrypt(data, pid, BB2_SIZE_STORED, raw.length);
  }
  return bb2PkShuffle(data, ((pid >>> 13) & 31) % 24, true);
}

export function bb2PkEncrypt(dec) {
  const pid = bb2U32(dec, 0);
  const chk = bb2U16(dec, 6);
  let data = bb2PkShuffle(dec, ((pid >>> 13) & 31) % 24, false);
  data = bb2PkCrypt(data, chk, 8, BB2_SIZE_STORED);
  if (dec.length > BB2_SIZE_STORED) {
    data = bb2PkCrypt(data, pid, BB2_SIZE_STORED, dec.length);
  }
  return data;
}

export class Bb2Pk5 {
  constructor(raw = null) {
    this.d = raw ? bb2PkDecrypt(raw) : new Uint8Array(BB2_SIZE_STORED);
    this.party = this.d.length > BB2_SIZE_STORED;
  }

  get isEmpty() { return this.species === 0; }
  get checksumOk() { return bb2PkChecksum(this.d) === bb2U16(this.d, 6); }

  get pid() { return bb2U32(this.d, 0); }
  set pid(v) { bb2W32(this.d, 0, v >>> 0); }

  get species() { return bb2U16(this.d, 0x08); }
  set species(v) { bb2W16(this.d, 0x08, v); }

  get heldItem() { return bb2U16(this.d, 0x0A); }
  set heldItem(v) { bb2W16(this.d, 0x0A, v); }

  get tid() { return bb2U16(this.d, 0x0C); }
  set tid(v) { bb2W16(this.d, 0x0C, v); }

  get sid() { return bb2U16(this.d, 0x0E); }
  set sid(v) { bb2W16(this.d, 0x0E, v); }

  get exp() { return bb2U32(this.d, 0x10); }
  set exp(v) { bb2W32(this.d, 0x10, v >>> 0); }

  get friendship() { return this.d[0x14]; }
  set friendship(v) { this.d[0x14] = v & 0xFF; }

  get nature() { return this.d[0x41]; }
  set nature(v) { this.d[0x41] = v & 0xFF; }

  get ball() { return this.d[0x83]; }
  set ball(v) { this.d[0x83] = v & 0xFF; }

  /** Soporte de habilidades > 255 de Boundless Black 2: bytes 0x43..0x47 = 01 'B2A' <hi> */
  get ability() {
    const d = this.d;
    if (d[0x44] === 0x42 && d[0x45] === 0x32 && d[0x46] === 0x41) {
      return d[0x15] | (d[0x47] << 8);
    }
    return d[0x15];
  }
  set ability(v) {
    const val = Math.max(0, Math.trunc(v || 0));
    this.d[0x15] = val & 0xFF;
    this.d.set(val > 255 ? [1, 0x42, 0x32, 0x41, (val >> 8) & 0xFF] : [0, 0, 0, 0, 0], 0x43);
  }

  get form() { return this.d[0x40] >> 3; }
  set form(v) { this.d[0x40] = (this.d[0x40] & 7) | ((v & 31) << 3); }

  get hiddenAbility() { return !!(this.d[0x42] & 1); }
  set hiddenAbility(v) { this.d[0x42] = (this.d[0x42] & ~1) | (v ? 1 : 0); }

  getMove(i) { return bb2U16(this.d, 0x28 + i * 2); }
  setMove(i, v) { bb2W16(this.d, 0x28 + i * 2, v); }

  getPP(i) { return this.d[0x30 + i]; }
  setPP(i, v) { this.d[0x30 + i] = v & 0xFF; }

  getPPUp(i) { return this.d[0x34 + i]; }
  setPPUp(i, v) { this.d[0x34 + i] = bb2Clamp(v, 0, 3); }

  /** i: 0=HP, 1=Atk, 2=Def, 3=Spe, 4=SpA, 5=SpD */
  getEV(i) { return this.d[0x18 + i]; }
  setEV(i, v) { this.d[0x18 + i] = bb2Clamp(Math.trunc(v || 0), 0, 252); }

  /** i: 0=HP, 1=Atk, 2=Def, 3=Spe, 4=SpA, 5=SpD */
  getIV(i) { return (bb2U32(this.d, 0x38) >>> (5 * i)) & 31; }
  setIV(i, v) {
    const w = (bb2U32(this.d, 0x38) & ~(31 << (5 * i))) >>> 0;
    bb2W32(this.d, 0x38, (w | (bb2Clamp(Math.trunc(v || 0), 0, 31) << (5 * i))) >>> 0);
  }

  getEVs() { return [0, 1, 2, 3, 4, 5].map((i) => this.getEV(i)); }
  getIVs() { return [0, 1, 2, 3, 4, 5].map((i) => this.getIV(i)); }

  get isEgg() { return !!((bb2U32(this.d, 0x38) >>> 30) & 1); }
  get isNicknamed() { return !!(bb2U32(this.d, 0x38) >>> 31); }
  set isNicknamed(v) {
    bb2W32(this.d, 0x38, ((bb2U32(this.d, 0x38) & 0x7FFFFFFF) | ((v ? 1 : 0) << 31)) >>> 0);
  }

  get nickname() { return bb2DecodeStr(this.d, 0x48, 0x16); }
  set nickname(s) { this.d.set(bb2EncodeStr(s, 11), 0x48); }

  get otName() { return bb2DecodeStr(this.d, 0x68, 0x10); }
  set otName(s) { this.d.set(bb2EncodeStr(s, 8), 0x68); }

  get otGender() { return this.d[0x84] >> 7; }
  set otGender(v) { this.d[0x84] = (this.d[0x84] & 0x7F) | ((v & 1) << 7); }

  get isShiny() {
    const p = this.pid;
    return (this.tid ^ this.sid ^ (p >>> 16) ^ (p & 0xFFFF)) < 8;
  }
  makeShiny() {
    const low = this.pid & 0xFFFF;
    const high = this.tid ^ this.sid ^ low;
    this.pid = ((high << 16) | low) >>> 0;
  }
  clearShiny() {
    if (this.isShiny) this.pid = (this.pid ^ 0x10000000) >>> 0;
  }

  setGenderFromRatio(ratio) {
    let g = this.d[0x40] & ~0x06;
    if (ratio === 255) g |= 0x04;
    else if (ratio === 254 || (ratio !== 0 && (this.pid & 0xFF) < ratio)) g |= 0x02;
    this.d[0x40] = g;
  }

  get genderSymbol() { return this.d[0x40] & 4 ? "-" : this.d[0x40] & 2 ? "♀" : "♂"; }
  get metLocation() { return bb2U16(this.d, 0x7E); }

  get partyLevel() { return this.party ? this.d[0x8C] : 0; }
  get partyHpCur() { return this.party ? bb2U16(this.d, 0x8E) : 0; }
  get partyStats() {
    if (!this.party) return null;
    return [0, 1, 2, 3, 4, 5].map((i) => bb2U16(this.d, 0x90 + i * 2));
  }

  asParty() {
    if (!this.party) {
      const d = new Uint8Array(BB2_SIZE_PARTY);
      d.set(this.d);
      this.d = d;
      this.party = true;
    }
  }

  asStored() {
    this.d = this.d.slice(0, BB2_SIZE_STORED);
    this.party = false;
  }

  /** stats6 = [HP, Atk, Def, Spe, SpA, SpD] */
  setPartyStats(level, stats6) {
    this.asParty();
    bb2W32(this.d, 0x88, 0); // curar estado
    this.d[0x8C] = bb2Clamp(Math.trunc(level || 1), 1, 100);
    bb2W16(this.d, 0x8E, stats6[0]);
    stats6.forEach((v, i) => bb2W16(this.d, 0x90 + i * 2, v));
  }

  copy() {
    const c = new Bb2Pk5(null);
    c.d = new Uint8Array(this.d);
    c.party = this.party;
    return c;
  }

  toBytes() {
    bb2W16(this.d, 6, bb2PkChecksum(this.d));
    return bb2PkEncrypt(this.d);
  }
}

/* ---------- Detector e instancia completa Bb2SaveFile ---------- */

export function isBoundlessBlack2Buffer(bytes) {
  if (!bytes || bytes.length < BB2_RAW_SIZE) return false;
  const hasDexext =
    bb2Ascii(bytes, 0x80000, 8) === "B2DEXEXT" || bb2Ascii(bytes, 0xA0000, 8) === "B2DEXEXT";
  if (!hasDexext) return false;
  return BB2_COPY_BASES.some(
    (b) => bb2Crc16(bytes.subarray(b + BB2_TABLE_OFF, b + BB2_TABLE_OFF + BB2_TABLE_ENTRIES * 2)) === bb2U16(bytes, b + BB2_TABLE_CRC_OFF)
  );
}

const bb2BoxBlock = (box) =>
  box < 24
    ? [0x400 + box * 0x1000, BB2_BOX_LEN, 1 + box]
    : [0x25F00 + (box - 24) * 0x1000, BB2_BOX_LEN, 73 + (box - 24)];

export class Bb2SaveFile {
  constructor(bytes, name = "BoundlessBlack2.sav") {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u8.length < BB2_RAW_SIZE) {
      throw new Error(`El archivo ocupa ${u8.length} bytes; Boundless Black 2 requiere mínimo 1 MB (1.048.576 bytes).`);
    }
    this.name = name;
    this.raw = u8.slice(0, BB2_RAW_SIZE);
    this.trailer = u8.slice(BB2_RAW_SIZE); // Footer .dsv DeSmuME intacto
    this.base = this._pickCopy();
    this.dirty = new Set();
  }

  _u16(o) { return bb2U16(this.raw, this.base + o); }
  _u32(o) { return bb2U32(this.raw, this.base + o); }

  _tableOk(base) {
    return (
      bb2Crc16(this.raw.subarray(base + BB2_TABLE_OFF, base + BB2_TABLE_OFF + BB2_TABLE_ENTRIES * 2)) ===
      bb2U16(this.raw, base + BB2_TABLE_CRC_OFF)
    );
  }

  _pickCopy() {
    const ok = BB2_COPY_BASES.filter((b) => this._tableOk(b));
    if (!ok.length) {
      throw new Error("No se encontró ninguna tabla de checksum válida en 0x36200 (layout BB2 no reconocido).");
    }
    let best = ok[0];
    for (const b of ok) {
      if (bb2U32(this.raw, b + BB2_TABLE_COUNTER_OFF) > bb2U32(this.raw, best + BB2_TABLE_COUNTER_OFF)) {
        best = b;
      }
    }
    return best;
  }

  _read(off, n) {
    return this.raw.subarray(this.base + off, this.base + off + n);
  }

  _write(off, data, blockIdx) {
    this.raw.set(data, this.base + off);
    this.dirty.add(blockIdx);
  }

  /* ---- Sello anti-tamper B2DEXEXT ---- */
  mainDigest() {
    const h = new Bb2Sha256().update(BB2_DIGEST_SALT);
    const hdr = new Uint8Array(8);
    BB2_BLOCKS.forEach(([off, ln], i) => {
      bb2W32(hdr, 0, i);
      bb2W32(hdr, 4, ln);
      h.update(hdr);
      h.update(this._read(off, ln));
    });
    h.update(this._read(BB2_TABLE_OFF, 0xC4));
    return h.digest();
  }

  _liveDexext() {
    const counter = this._u32(BB2_TABLE_COUNTER_OFF);
    for (const slot of BB2_DEXEXT_SLOTS) {
      if (bb2Ascii(this.raw, slot, 8) === "B2DEXEXT" && bb2U32(this.raw, slot + 0x14) === counter) {
        return slot;
      }
    }
    return null;
  }

  sealOk() {
    const slot = this._liveDexext();
    if (slot === null) return false;
    const d = this.mainDigest();
    return d.every((v, i) => this.raw[slot + 0x34 + i] === v);
  }

  _reseal() {
    const slot = this._liveDexext();
    if (slot === null) {
      throw new Error("No se encontró el slot B2DEXEXT coincidente con el contador del save; no se pudo sellar.");
    }
    const hdr = this.raw.slice(slot, slot + 0x80);
    const plen = bb2U32(hdr, 0x0C);
    hdr.set(this.mainDigest(), 0x34);
    hdr.fill(0, 0x54, 0x74);
    hdr.set(bb2Sha256(hdr, this.raw.subarray(slot + 0x80, slot + 0x80 + plen)), 0x54);
    this.raw.set(hdr, slot);
  }

  verifyBlocks() {
    const bad = [];
    BB2_BLOCKS.forEach(([off, ln], idx) => {
      const c = bb2Crc16(this._read(off, ln));
      if (c !== this._u16(off + ln + 2) || c !== this._u16(BB2_TABLE_OFF + idx * 2)) {
        bad.push(`${idx}@0x${off.toString(16)}`);
      }
    });
    if (!this._tableOk(this.base)) bad.push("table");
    return bad;
  }

  /* ---- Pokédex dual (0x21400 + B2DEXEXT) ---- */
  dexProblem() {
    const slot = this._liveDexext();
    if (slot === null) return "Sin slot B2DEXEXT activo coincidente.";
    if (bb2U32(this.raw, slot + 0x0C) < BB2_EXT_DEX_COPY + BB2_DEX_LEN || bb2U32(this.raw, slot + 0x10) !== BB2_EXT_MAX) {
      return "Layout de Pokédex extendida desconocido.";
    }
    const copy = slot + 0x80 + BB2_EXT_DEX_COPY;
    const main = this._read(BB2_DEX_OFF, BB2_DEX_LEN);
    if (this._u32(BB2_DEX_OFF) !== 0xBEEFCAFE || !main.every((v, i) => this.raw[copy + i] === v)) {
      return "Las copias de la Pokédex no coinciden.";
    }
    return null;
  }

  _putBit(o, mask, on) {
    if (on) this.raw[o] |= mask;
    else this.raw[o] &= ~mask;
  }

  _dexBit(field, sp, on) {
    const slot = this._liveDexext();
    if (slot === null) return false;
    const o = slot + 0x80 + field * BB2_EXT_FIELD_LEN + (sp >> 3);
    const mask = 1 << (sp & 7);
    if (on === undefined) return !!(this.raw[o] & mask);
    this._putBit(o, mask, on);
    if (sp <= 649 && sp >= 1) {
      const b = sp - 1;
      this._putBit(this.base + BB2_DEX_OFF + 0x08 + field * 0x54 + (b >> 3), 1 << (b & 7), on);
    }
    return on;
  }

  _dexLang(sp, lang, on) {
    if (sp > 493 || sp < 1) return;
    const slot = this._liveDexext();
    if (slot === null) return;
    this._putBit(slot + 0x80 + BB2_EXT_LANG + lang * BB2_EXT_FIELD_LEN + (sp >> 3), 1 << (sp & 7), on);
    const b = (sp - 1) * 7 + lang;
    this._putBit(this.base + BB2_DEX_OFF + 0x328 + (b >> 3), 1 << (b & 7), on);
  }

  setDexCaught(romSpecies, femaleOnly = false) {
    if (this.dexProblem() !== null || !romSpecies) return false;
    const slot = this._liveDexext();
    const ext = slot + 0x80;
    const wasCaught = this._dexBit(0, romSpecies);
    const wasSeen = [0, 1, 2, 3].some((k) => this._dexBit(1 + k, romSpecies));
    if (!wasSeen) {
      const k = femaleOnly ? 1 : 0;
      this._dexBit(1 + k, romSpecies, true);
      this._dexBit(5 + k, romSpecies, true);
      bb2W16(this.raw, ext + BB2_EXT_FORMS + romSpecies * 2, 0);
    }
    this._dexBit(0, romSpecies, true);
    const langByte = this._read(BB2_TRAINER_OFF + 0x1E, 1)[0];
    this._dexLang(romSpecies, BB2_LANG_INDEX[langByte] ?? 1, true);
    this.dirty.add(BB2_DEX_IDX);
    this.raw.set(this._read(BB2_DEX_OFF, BB2_DEX_LEN).slice(), ext + BB2_EXT_DEX_COPY);
    return !wasCaught;
  }

  /* ---- Entrenador, medallas, dinero y PB ---- */
  get trainerName() { return bb2DecodeStr(this._read(BB2_TRAINER_OFF + 4, 16), 0, 16) || "Entrenador"; }
  get tid() { return this._u16(BB2_TRAINER_OFF + 0x14); }
  get sid() { return this._u16(BB2_TRAINER_OFF + 0x16); }
  get trainerGender() { return this._read(BB2_TRAINER_OFF + 0x21, 1)[0] & 1; }
  get trainerLang() { return this._read(BB2_TRAINER_OFF + 0x1E, 1)[0] || 7; }

  get badgeFlags() { return this.raw[this.base + BB2_BADGE_OFF]; }
  get badgesArray() {
    const f = this.badgeFlags;
    return Array.from({ length: 8 }, (_, i) => Boolean(f & (1 << i)));
  }
  get badgeCount() {
    let n = 0;
    let f = this.badgeFlags;
    while (f) {
      n += f & 1;
      f >>= 1;
    }
    return n;
  }

  get money() { return this._u32(BB2_MONEY_OFF); }
  set money(v) {
    const b = new Uint8Array(4);
    bb2W32(b, 0, bb2Clamp(Math.trunc(Number(v) || 0), 0, BB2_MONEY_MAX));
    this._write(BB2_MONEY_OFF, b, BB2_MONEY_IDX);
  }

  get bp() { return this._u16(BB2_BP_OFF); }
  set bp(v) {
    const b = new Uint8Array(2);
    bb2W16(b, 0, bb2Clamp(Math.trunc(Number(v) || 0), 0, BB2_BP_MAX));
    this._write(BB2_BP_OFF, b, BB2_BP_IDX);
  }

  /* ---- Cajas (40 cajas × 30 huecos) ---- */
  boxName(box) {
    const off = box < 24 ? 4 + box * 0x28 : 0x35F00 + (box - 24) * 0x28;
    return bb2DecodeStr(this._read(off, 0x28), 0, 0x28) || `Caja ${box + 1}`;
  }

  getBoxMon(box, slot) {
    const [off] = bb2BoxBlock(box);
    return new Bb2Pk5(this._read(off + slot * BB2_SIZE_STORED, BB2_SIZE_STORED));
  }

  setBoxMon(box, slot, pk) {
    const [off, , idx] = bb2BoxBlock(box);
    let raw;
    if (!pk) {
      raw = new Bb2Pk5(null).toBytes();
    } else {
      const clone = pk.copy();
      clone.asStored();
      raw = clone.toBytes();
    }
    this._write(off + slot * BB2_SIZE_STORED, raw, idx);
  }

  findFirstEmptyBoxSlot() {
    for (let b = 0; b < BB2_BOX_COUNT; b++) {
      for (let s = 0; s < BB2_BOX_SLOTS; s++) {
        if (this.getBoxMon(b, s).isEmpty) return { box: b, slot: s };
      }
    }
    return null;
  }

  /* ---- Equipo (1..6) ---- */
  get partyCount() { return Math.min(6, this._u32(BB2_PARTY_OFF + 4)); }

  getParty() {
    const out = [];
    for (let i = 0; i < this.partyCount; i++) {
      out.push(new Bb2Pk5(this._read(BB2_PARTY_OFF + 8 + i * BB2_SIZE_PARTY, BB2_SIZE_PARTY)));
    }
    return out;
  }

  setParty(mons) {
    if (mons.length < 1 || mons.length > 6) {
      throw new Error("El equipo debe tener entre 1 y 6 Pokémon.");
    }
    const blob = new Uint8Array(BB2_SIZE_PARTY * 6);
    mons.forEach((pk, i) => {
      if (!pk.party) throw new Error("Falta recalcular los stats de combate de un Pokémon del equipo.");
      blob.set(pk.toBytes(), i * BB2_SIZE_PARTY);
    });
    const cnt = new Uint8Array(4);
    bb2W32(cnt, 0, mons.length);
    this._write(BB2_PARTY_OFF + 4, cnt, BB2_PARTY_IDX);
    this._write(BB2_PARTY_OFF + 8, blob, BB2_PARTY_IDX);
  }

  /* ---- Mochila (5 bolsillos) ---- */
  getPocket(p) {
    const meta = BB2_POCKETS[p];
    if (!meta) return [];
    const out = [];
    for (let i = 0; i < meta.slots; i++) {
      const o = this.base + BB2_BAG_OFF + meta.offset + i * 4;
      const item = bb2U16(this.raw, o);
      if (item) out.push([item, bb2U16(this.raw, o + 2)]);
    }
    return out;
  }

  setPocket(p, items) {
    const meta = BB2_POCKETS[p];
    if (!meta) return;
    const list = items
      .filter(([it]) => it > 0)
      .map(([it, q]) => [it, bb2Clamp(Math.trunc(q || 1), 1, meta.maxQty)])
      .slice(0, meta.slots);
    const blob = new Uint8Array(4 * meta.slots);
    list.forEach(([it, q], i) => {
      bb2W16(blob, i * 4, it);
      bb2W16(blob, i * 4 + 2, q);
    });
    this._write(BB2_BAG_OFF + meta.offset, blob, BB2_BAG_IDX);
  }

  addItemToPocket(p, itemId, addQty = 1) {
    const meta = BB2_POCKETS[p];
    if (!meta) throw new Error("Bolsillo inválido.");
    const list = this.getPocket(p);
    const qtyAdd = Math.max(1, Math.trunc(Number(addQty) || 1));
    const idx = list.findIndex(([id]) => id === itemId);
    let totalQty = 0;
    if (idx !== -1) {
      totalQty = bb2Clamp(list[idx][1] + qtyAdd, 1, meta.maxQty);
      list[idx][1] = totalQty;
    } else {
      if (list.length >= meta.slots) {
        throw new Error(`El bolsillo ${meta.nameEs} está lleno (${meta.slots} huecos).`);
      }
      totalQty = bb2Clamp(qtyAdd, 1, meta.maxQty);
      list.push([itemId, totalQty]);
    }
    this.setPocket(p, list);
    return { pocket: p, itemId, totalQty };
  }

  /* ---- Plantilla segura para crear un Pokémon nuevo ---- */
  createTemplateMon() {
    let src = this.getParty().find((p) => !p.isEmpty);
    if (!src) {
      for (let b = 0; b < BB2_BOX_COUNT && !src; b++) {
        for (let s = 0; s < BB2_BOX_SLOTS; s++) {
          const cand = this.getBoxMon(b, s);
          if (!cand.isEmpty) {
            src = cand;
            break;
          }
        }
      }
    }

    const pk = src ? src.copy() : new Bb2Pk5(null);
    pk.asStored();
    const d = pk.d;
    if (src) {
      // Limpia flags de estado anterior, cintas y huevo conservando OT/TID/SID y zona válida Gen 5
      d[0x16] = 0;
      d.fill(0, 0x1E, 0x28);
      d.fill(0, 0x3C, 0x40);
      d.fill(0, 0x60, 0x64);
      d[0x40] &= ~0x01;
      d[0x82] = 0;
      bb2W32(d, 0x38, bb2U32(d, 0x38) & 0x3FFFFFFF);
    } else {
      pk.otName = this.trainerName;
      pk.tid = this.tid;
      pk.sid = this.sid;
      pk.otGender = this.trainerGender;
      d[0x17] = this.trainerLang;
      d[0x5F] = 22; // B2 origin
      pk.ball = 4; // Poké Ball
      bb2W16(d, 0x7E, 16);
      d[0x84] = (d[0x84] & 0x80) | 5;
    }

    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      pk.pid = crypto.getRandomValues(new Uint32Array(1))[0];
    } else {
      pk.pid = Math.floor(Math.random() * 0xFFFFFFFF) >>> 0;
    }
    pk.friendship = 255;
    pk.heldItem = 0;
    return pk;
  }

  /* ---- Recálculo CRC-16, espejo 0xC5000 y re-sellado SHA-256 ---- */
  _fixChecksums() {
    for (const idx of this.dirty) {
      const [off, ln] = BB2_BLOCKS[idx];
      const c = bb2Crc16(this._read(off, ln));
      bb2W16(this.raw, this.base + off + ln + 2, c);
      bb2W16(this.raw, this.base + BB2_TABLE_OFF + idx * 2, c);
    }
    bb2W16(
      this.raw,
      this.base + BB2_TABLE_CRC_OFF,
      bb2Crc16(this._read(BB2_TABLE_OFF, BB2_TABLE_ENTRIES * 2))
    );
    this.dirty.clear();
  }

  build() {
    this._fixChecksums();
    const src = this.raw.slice(this.base, this.base + BB2_COPY_SPAN);
    for (const b of BB2_COPY_BASES) {
      this.raw.set(src, b);
    }
    this._reseal();
    if (!this.sealOk()) {
      throw new Error("Falló la verificación interna del sello SHA-256 tras guardar.");
    }
    const out = new Uint8Array(this.raw.length + this.trailer.length);
    out.set(this.raw);
    out.set(this.trailer, this.raw.length);
    return out;
  }
}

/* ---------- Extractor ligero opcional de ROM Boundless Black 2 (.nds) + IndexedDB ---------- */

const BB2_TEXT_NARC = "a/0/0/2";
const BB2_TXT_IDX = { species: 90, moves: 403, abilities: 374, items: 64 };
const BB2_ITEM_POCKET_MAP = { 0: 0, 1: 3, 2: 2, 3: 4, 4: 1 };
const BB2_ROM_TEXT_SPECIAL = { 0x246D: "♂", 0x246E: "♀", 0x2486: "PK", 0x2487: "MN", 0x2467: "×" };

function bb2ParseNarc(data) {
  if (bb2Ascii(data, 0, 4) !== "NARC") throw new Error("Archivo NARC inválido.");
  let pos = bb2U16(data, 0x0C);
  const entries = [];
  let gmif = 0;
  for (let s = 0; s < 3; s++) {
    const magic = bb2Ascii(data, pos, 4);
    const size = bb2U32(data, pos + 4);
    if (magic === "BTAF") {
      const count = bb2U16(data, pos + 8);
      for (let i = 0; i < count; i++) {
        entries.push([bb2U32(data, pos + 12 + i * 8), bb2U32(data, pos + 16 + i * 8)]);
      }
    } else if (magic === "GMIF") {
      gmif = pos + 8;
    }
    pos += size;
  }
  return entries.map(([s, e]) => data.subarray(gmif + s, gmif + e));
}

function bb2DecodeRomLine(chars) {
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c === 0xFFFF) break;
    if (c === 0xFFFE) out += "\n";
    else if (c === 0xF000) {
      if (i + 2 < chars.length) i += 2 + chars[i + 2];
    } else if (BB2_ROM_TEXT_SPECIAL[c]) {
      out += BB2_ROM_TEXT_SPECIAL[c];
    } else {
      out += String.fromCharCode(c);
    }
  }
  return out;
}

function bb2ParseGen5Text(data) {
  const numLines = bb2U16(data, 2);
  const secOff = bb2U32(data, 12);
  const lines = [];
  for (let i = 0; i < numLines; i++) {
    const rel = bb2U32(data, secOff + 4 + i * 8);
    const count = bb2U16(data, secOff + 8 + i * 8);
    const start = secOff + rel;
    if (!count) {
      lines.push("");
      continue;
    }
    const dec = new Array(count);
    let key = bb2U16(data, start + (count - 1) * 2) ^ 0xFFFF;
    for (let j = count - 1; j >= 0; j--) {
      dec[j] = bb2U16(data, start + j * 2) ^ key;
      key = ((key >> 3) | (key << 13)) & 0xFFFF;
    }
    lines.push(bb2DecodeRomLine(dec));
  }
  return lines;
}

export async function bb2ExtractLightRomMeta(romBlob) {
  const readSlice = async (off, size) => new Uint8Array(await romBlob.slice(off, off + size).arrayBuffer());
  const hdr = await readSlice(0, 0x200);
  const fntOff = bb2U32(hdr, 0x40);
  const fntSize = bb2U32(hdr, 0x44);
  const fatOff = bb2U32(hdr, 0x48);
  const fatSize = bb2U32(hdr, 0x4C);
  if (!fntSize || fntSize > 0x1000000 || !fatSize || fatSize > 0x1000000) {
    throw new Error("No parece una ROM válida de Nintendo DS (.nds).");
  }
  const fnt = await readSlice(fntOff, fntSize);
  const fatRaw = await readSlice(fatOff, fatSize);
  const fat = [];
  for (let i = 0; i < fatSize / 8; i++) fat.push([bb2U32(fatRaw, i * 8), bb2U32(fatRaw, i * 8 + 4)]);
  const paths = {};
  const walk = (dirId, prefix) => {
    let pos = bb2U32(fnt, (dirId & 0xFFF) * 8);
    let fid = bb2U16(fnt, (dirId & 0xFFF) * 8 + 4);
    for (;;) {
      const b = fnt[pos++];
      if (!b) break;
      const name = bb2Ascii(fnt, pos, b & 0x7F);
      pos += b & 0x7F;
      if (b & 0x80) {
        const sub = bb2U16(fnt, pos);
        pos += 2;
        walk(sub, prefix + name + "/");
      } else {
        paths[prefix + name] = fid++;
      }
    }
  };
  walk(0xF000, "");

  const readPath = async (p) => {
    if (!(p in paths)) throw new Error(`Falta ${p} en la ROM.`);
    const [s, e] = fat[paths[p]];
    return readSlice(s, e - s);
  };

  const textFiles = bb2ParseNarc(await readPath(BB2_TEXT_NARC));
  const species = bb2ParseGen5Text(textFiles[BB2_TXT_IDX.species]);
  if (species.length < 900) {
    throw new Error(`Esta ROM solo tiene ${species.length} especies (parece Black 2 normal, no Boundless Black 2).`);
  }
  const moves = bb2ParseGen5Text(textFiles[BB2_TXT_IDX.moves]);
  const abilities = bb2ParseGen5Text(textFiles[BB2_TXT_IDX.abilities]);
  const items = bb2ParseGen5Text(textFiles[BB2_TXT_IDX.items]);

  const personal = bb2ParseNarc(await readPath("a/0/1/6")).map((raw) => {
    const lo = [raw[0x18], raw[0x19], raw[0x1A]];
    const hi = raw[0x39] === 0x42 && raw[0x3A] === 0x32
      ? [0, 1, 2].map((k) => raw[0x35 + k] & 1)
      : [0, 0, 0];
    return {
      base: Array.from(raw.subarray(0, 6)),
      gender: raw[0x12],
      growth: raw[0x15],
      formIndex: bb2U16(raw, 0x1C),
      formCount: raw[0x20],
      abilities: lo.map((v, k) => v | (hi[k] << 8)),
    };
  });

  const movePP = bb2ParseNarc(await readPath("a/0/2/1")).map((m) => (m.length > 5 ? m[5] : 0));
  const itemPocket = bb2ParseNarc(await readPath("a/0/2/4")).map((d) =>
    d.length >= 10 ? (BB2_ITEM_POCKET_MAP[(bb2U16(d, 8) >> 7) & 0xF] ?? 0) : 0
  );

  return {
    version: 1,
    romName: romBlob.name || "Boundless Black 2.nds",
    species,
    moves,
    abilities,
    items,
    personal,
    movePP,
    itemPocket,
  };
}

const BB2_IDB_NAME = "pokedata-bb2-meta";
const BB2_IDB_KEY = "romMetaV1";

function bb2OpenMetaDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no disponible"));
      return;
    }
    const req = indexedDB.open(BB2_IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function bb2LoadCachedRomMeta() {
  try {
    const db = await bb2OpenMetaDb();
    return await new Promise((resolve) => {
      const tx = db.transaction("kv", "readonly");
      const r = tx.objectStore("kv").get(BB2_IDB_KEY);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function bb2SaveCachedRomMeta(meta) {
  try {
    const db = await bb2OpenMetaDb();
    await new Promise((resolve) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(meta, BB2_IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Modo privado o IndexedDB bloqueado
  }
}

export async function bb2ClearCachedRomMeta() {
  try {
    const db = await bb2OpenMetaDb();
    await new Promise((resolve) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").delete(BB2_IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Silencioso
  }
}
