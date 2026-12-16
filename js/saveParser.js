import { NATURES, TYPE_META } from "./constants.js";
import { createEmptyMon } from "./storage.js";
import { spToEv } from "./statsCalc.js";
import {
  BB2_BOX_COUNT,
  BB2_BOX_SLOTS,
  isBoundlessBlack2Buffer,
  Bb2SaveFile,
  bb2RomToNatDex,
  bb2LevelForExp,
} from "./bb2Editor.js";

/**
 * Modular save-file & PKHeX/Showdown parser for Randomlocke / Nuzlocke.
 * Supports:
 * - Gen 3 GBA (.sav 128 KB / 64 KB: RS, Emerald, FRLG)
 * - Gen 4 NDS (.sav / .dsv 512 KB: DP, Pt, HGSS)
 * - Gen 5 NDS (.sav / .dsv 512 KB: BW, B2W2)
 * - Universal PKHeX / Showdown text teams
 */

const SAVE_BLOCK_POS = [
  0, 1, 2, 3,  0, 1, 3, 2,  0, 2, 1, 3,  0, 3, 1, 2,
  0, 2, 3, 1,  0, 3, 2, 1,  1, 0, 2, 3,  1, 0, 3, 2,
  2, 0, 1, 3,  3, 0, 1, 2,  2, 0, 3, 1,  3, 0, 2, 1,
  1, 2, 0, 3,  1, 3, 0, 2,  2, 1, 0, 3,  3, 1, 0, 2,
  2, 3, 0, 1,  3, 2, 0, 1,  1, 2, 3, 0,  1, 3, 2, 0,
  2, 1, 3, 0,  3, 1, 2, 0,  2, 3, 1, 0,  3, 2, 1, 0,
];

const SAVE_BLOCK_INV = [
  0, 1, 2, 4,  3, 5, 6, 7,  12, 18, 13, 19,
  8, 10, 14, 20,  16, 22, 9, 11,  15, 21, 17, 23,
];

// PKHeX SpeciesConverter.Table3InternalToNational for internal IDs 277..411
const TABLE3_INTERNAL_TO_NATIONAL = [
  -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25,
  -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -25, -11, -11,
  -11, -28, -28, -21, -21,  19, -31, -31, -28, -28,   7,   7, -15,
  -15,  35,  25,  25, -21,   3, -20,  16,  16,  45,  15,  15,  21,
   21, -12, -12,  -4,  -4,  -4, -39, -39, -28, -28, -17, -17,  22,
   22,  22, -13, -13,  15,  15, -11, -11, -52, -26, -26, -42, -42,
  -52, -49, -49, -25, -25,   0,  -6,  -6, -48, -77, -77, -77, -51,
  -51, -12, -77, -77, -77,  -7,  -7,  -7, -17, -24, -24, -43, -45,
  -12, -78, -78, -78, -34, -73, -73, -43, -43, -43, -43,-112,-112,
 -112, -24, -24, -24, -24, -24, -24, -24, -24, -24, -22, -22, -22,
  -27, -27, -24, -24, -53,
];

function convertGen3Species(internalId) {
  if (internalId <= 251) return internalId;
  if (internalId >= 277 && internalId <= 411) {
    return internalId + TABLE3_INTERNAL_TO_NATIONAL[internalId - 277];
  }
  return 0;
}

function calcCrc16Ccitt(bytes, start, len) {
  let crc = 0xFFFF;
  for (let i = start; i < start + len; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      else crc = (crc << 1) & 0xFFFF;
    }
  }
  return crc;
}

function decodeGen3String(bytes, offset, maxLen) {
  const G3_CHARS = {
    0x00: " ", 0xAB: "!", 0xAC: "?", 0xAD: ".", 0xAE: "-", 0xB8: ",",
    0xBA: "/", 0xF0: ":",
  };
  let out = "";
  for (let i = 0; i < maxLen; i++) {
    const c = bytes[offset + i];
    if (c === 0xFF) break;
    if (c >= 0xA1 && c <= 0xAA) out += String(c - 0xA1);
    else if (c >= 0xBB && c <= 0xD4) out += String.fromCharCode(65 + (c - 0xBB));
    else if (c >= 0xD5 && c <= 0xEE) out += String.fromCharCode(97 + (c - 0xD5));
    else if (G3_CHARS[c]) out += G3_CHARS[c];
  }
  return out.trim();
}

function decodeGen4String(view, offset, maxChars) {
  let out = "";
  for (let i = 0; i < maxChars; i++) {
    const c = view.getUint16(offset + i * 2, true);
    if (c === 0xFFFF || c === 0x0000) break;
    if (c >= 0x0121 && c <= 0x012A) out += String(c - 0x0121);
    else if (c >= 0x012B && c <= 0x0144) out += String.fromCharCode(65 + (c - 0x012B));
    else if (c >= 0x0145 && c <= 0x015E) out += String.fromCharCode(97 + (c - 0x0145));
    else if (c === 0x01DE) out += " ";
    else if (c === 0x01AB) out += "!";
    else if (c === 0x01AC) out += "?";
    else if (c === 0x01AD) out += ".";
    else if (c === 0x01AE) out += "-";
  }
  return out.trim();
}

function decodeGen5String(view, offset, maxChars) {
  let out = "";
  for (let i = 0; i < maxChars; i++) {
    const c = view.getUint16(offset + i * 2, true);
    if (c === 0xFFFF || c === 0x0000) break;
    if (c >= 0x20 && c < 0xFFFE) out += String.fromCharCode(c);
  }
  return out.trim();
}

function countBits8(mask) {
  let c = 0;
  for (let i = 0; i < 8; i++) if (mask & (1 << i)) c++;
  return c;
}

function normalizeSaveBuffer(arrayBuffer) {
  let bytes = new Uint8Array(arrayBuffer);
  if (bytes.length > 0x80000) {
    const tailText = new TextDecoder("ascii", { fatal: false }).decode(
      bytes.slice(Math.max(0, bytes.length - 128))
    );
    if (tailText.includes("DESMUME SAVE")) {
      if (bytes.length >= 0x100000) {
        bytes = bytes.slice(0, 0x100000);
      } else {
        bytes = bytes.slice(0, 0x80000);
      }
    }
  }
  return bytes;
}

function unshuffleBlocks(srcBytes, startOffset, blockSize, sv) {
  const invSv = SAVE_BLOCK_INV[sv % 24];
  const order = SAVE_BLOCK_POS.slice(invSv * 4, invSv * 4 + 4);
  const out = new Uint8Array(blockSize * 4);
  for (let slot = 0; slot < 4; slot++) {
    const dest = order[slot];
    out.set(
      srcBytes.slice(startOffset + slot * blockSize, startOffset + (slot + 1) * blockSize),
      dest * blockSize
    );
  }
  return out;
}

function decryptGen45Pkm(rawBytes, offset, isParty) {
  const size = isParty ? 220 : 136;
  if (offset + size > rawBytes.length) return null;
  const buf = rawBytes.slice(offset, offset + size);
  const dv = new DataView(buf.buffer);
  const pid = dv.getUint32(0x00, true);
  const checksum = dv.getUint16(0x06, true);
  if (pid === 0 && checksum === 0) return null;

  let seed = checksum;
  let calcSum = 0;
  for (let pos = 0x08; pos < 0x88; pos += 2) {
    seed = (Math.imul(seed, 0x41C64E6D) + 0x00006073) >>> 0;
    const dec = dv.getUint16(pos, true) ^ ((seed >>> 16) & 0xFFFF);
    dv.setUint16(pos, dec, true);
    calcSum = (calcSum + dec) & 0xFFFF;
  }

  if (calcSum !== checksum) return null;

  const sv = ((pid & 0x3E000) >>> 13) % 24;
  const unshuffled = unshuffleBlocks(buf, 0x08, 32, sv);
  buf.set(unshuffled, 0x08);

  if (isParty) {
    let pSeed = pid;
    for (let pos = 0x88; pos < 0xEC && pos + 2 <= buf.length; pos += 2) {
      pSeed = (Math.imul(pSeed, 0x41C64E6D) + 0x00006073) >>> 0;
      const dec = dv.getUint16(pos, true) ^ ((pSeed >>> 16) & 0xFFFF);
      dv.setUint16(pos, dec, true);
    }
  }
  return buf;
}

function parseGen3Mon(rawBytes, offset, isParty, context) {
  const size = isParty ? 100 : 80;
  if (offset + size > rawBytes.length) return null;
  const buf = rawBytes.slice(offset, offset + size);
  const dv = new DataView(buf.buffer);

  const flags = buf[0x13];
  if ((flags & 0x02) === 0) return null;

  const pid = dv.getUint32(0x00, true);
  const otId = dv.getUint32(0x04, true);
  const checksum = dv.getUint16(0x1C, true);
  const key = (pid ^ otId) >>> 0;

  let sum = 0;
  for (let p = 0x20; p < 0x50; p += 4) {
    const val = (dv.getUint32(p, true) ^ key) >>> 0;
    dv.setUint32(p, val, true);
    sum = (sum + (val & 0xFFFF) + ((val >>> 16) & 0xFFFF)) & 0xFFFF;
  }
  if (sum !== checksum) return null;

  const unshuffled = unshuffleBlocks(buf, 0x20, 12, pid % 24);
  buf.set(unshuffled, 0x20);

  // G=0x20, A=0x2C, E=0x38, M=0x44
  const internalSpecies = dv.getUint16(0x20, true);
  const dexNum = convertGen3Species(internalSpecies);
  const species = context.pokemonByNum.get(dexNum);
  if (!species) return null;

  const heldItemNum = dv.getUint16(0x22, true);
  const heldItemObj = heldItemNum ? context.itemsByG3?.get(heldItemNum) : null;

  const moveNums = [
    dv.getUint16(0x2C, true),
    dv.getUint16(0x2E, true),
    dv.getUint16(0x30, true),
    dv.getUint16(0x32, true),
  ].filter((n) => n > 0);
  const moves = moveNums
    .map((n) => context.movesByNum.get(n)?.id)
    .filter(Boolean);

  const evs = {
    hp: buf[0x38], atk: buf[0x39], def: buf[0x3A],
    spe: buf[0x3B], spa: buf[0x3C], spd: buf[0x3D],
  };

  const iv32 = dv.getUint32(0x48, true);
  const ivs = {
    hp: iv32 & 31,
    atk: (iv32 >>> 5) & 31,
    def: (iv32 >>> 10) & 31,
    spe: (iv32 >>> 15) & 31,
    spa: (iv32 >>> 20) & 31,
    spd: (iv32 >>> 25) & 31,
  };
  const abilityBit = (iv32 >>> 31) & 1;
  const abilityName = species.abilities[abilityBit]?.name || species.abilities[0]?.name || "";
  const metLoc = buf[0x45];
  const nickname = decodeGen3String(buf, 0x08, 10);
  const nature = pid % 25;

  let level = 5;
  let hpCur = null;
  let hpMax = null;
  let realStats = null;
  if (isParty) {
    level = buf[0x54] || 5;
    hpCur = dv.getUint16(0x56, true);
    hpMax = dv.getUint16(0x58, true);
    realStats = {
      hp: hpMax,
      atk: dv.getUint16(0x5A, true),
      def: dv.getUint16(0x5C, true),
      spe: dv.getUint16(0x5E, true),
      spa: dv.getUint16(0x60, true),
      spd: dv.getUint16(0x62, true),
    };
  }

  return createEmptyMon(species, level, {
    pid: String(pid),
    nickname: nickname && nickname.toUpperCase() !== species.name.toUpperCase() ? nickname : "",
    hpCur,
    hpMax,
    nature,
    ability: abilityName,
    item: heldItemObj ? heldItemObj.id : "none",
    moves,
    ivs,
    evs,
    realStats,
    metLocation: metLoc ? `Zona #${metLoc}` : "",
  });
}

function parseGen3Save(bytes, context) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const MAGIC = 0x08012025;

  function readSlot(baseOfs) {
    const sections = new Map();
    let maxSaveIdx = -1;
    for (let i = 0; i < 14; i++) {
      const secOfs = baseOfs + i * 4096;
      if (secOfs + 4096 > bytes.length) return null;
      const sig = dv.getUint32(secOfs + 0xFF8, true);
      if (sig !== MAGIC) continue;
      const secId = dv.getUint16(secOfs + 0xFF4, true);
      const saveIdx = dv.getUint32(secOfs + 0xFFC, true);
      if (saveIdx > maxSaveIdx) maxSaveIdx = saveIdx;
      sections.set(secId, secOfs);
    }
    return sections.size >= 14 ? { saveIdx: maxSaveIdx, sections } : null;
  }

  const slotA = readSlot(0x00000);
  const slotB = bytes.length >= 0x1C000 ? readSlot(0x0E000) : null;
  const active = slotA && slotB ? (slotB.saveIdx > slotA.saveIdx ? slotB : slotA) : slotA || slotB;
  if (!active) return null;

  const sec0 = active.sections.get(0);
  const sec1 = active.sections.get(1);
  const gameCode = dv.getUint32(sec0 + 0xAC, true);
  let versionName = "Pokémon Esmeralda (GBA)";
  let variant = "E";
  if (gameCode === 0) {
    versionName = "Pokémon Rubí / Zafiro (GBA)";
    variant = "RS";
  } else if (gameCode === 1) {
    versionName = "Pokémon Rojo Fuego / Verde Hoja (GBA)";
    variant = "FRLG";
  }

  const trainerName = decodeGen3String(bytes, sec0, 7) || "Entrenador";

  // Concat SaveBlock1 (sectors 1..4) for badge flags
  const sb1 = new Uint8Array(3968 * 4);
  for (let s = 1; s <= 4; s++) {
    const ofs = active.sections.get(s);
    sb1.set(bytes.slice(ofs, ofs + 3968), (s - 1) * 3968);
  }
  let badgeByte = 0;
  if (variant === "FRLG") {
    badgeByte = sb1[0x0FE4];
  } else if (variant === "E") {
    badgeByte = ((sb1[0x137C] >> 7) & 1) | ((sb1[0x137D] & 0x7F) << 1);
  } else {
    badgeByte = ((sb1[0x1320] >> 7) & 1) | ((sb1[0x1321] & 0x7F) << 1);
  }
  const badges = Array.from({ length: 8 }, (_, i) => Boolean(badgeByte & (1 << i)));

  // Party
  const partyCountOfs = variant === "FRLG" ? sec1 + 0x0034 : sec1 + 0x0234;
  const partyListOfs = variant === "FRLG" ? sec1 + 0x0038 : sec1 + 0x0238;
  const partyCount = Math.min(6, bytes[partyCountOfs] || 0);
  const party = [];
  for (let i = 0; i < partyCount; i++) {
    const mon = parseGen3Mon(bytes, partyListOfs + i * 100, true, context);
    if (mon) party.push(mon);
  }

  // PC Storage (sectors 5..13)
  const storage = new Uint8Array(3968 * 9);
  for (let s = 5; s <= 13; s++) {
    const ofs = active.sections.get(s);
    storage.set(bytes.slice(ofs, ofs + 3968), (s - 5) * 3968);
  }
  const pc = [];
  const graveyard = [];
  const gyBox = Number(context.graveyardBox) || 0;
  for (let box = 0; box < 14; box++) {
    for (let slot = 0; slot < 30; slot++) {
      const ofs = 4 + (box * 30 + slot) * 80;
      const mon = parseGen3Mon(storage, ofs, false, context);
      if (mon) {
        mon.boxNumber = box + 1;
        if (gyBox === box + 1) graveyard.push(mon);
        else pc.push(mon);
      }
    }
  }

  return {
    gen: 3,
    gameName: versionName,
    trainerName,
    badges,
    badgeCount: badges.filter(Boolean).length,
    party,
    pc,
    graveyard,
  };
}

function normalizeSpeciesName(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function resolveGen45Species(dexNum, nickname, isNicknamed, isDexExpanded, context) {
  if ((isDexExpanded || dexNum > 649) && !isNicknamed && nickname) {
    const clean = normalizeSpeciesName(nickname);
    if (clean) {
      let baseMatch = null;
      let anyMatch = null;
      for (const p of context.pokemonList || []) {
        const nEn = normalizeSpeciesName(p.name);
        const nEs = normalizeSpeciesName(p.nameEs);
        if (nEn === clean || nEs === clean) {
          if (p.formCategory === "base") {
            baseMatch = p;
            break;
          }
          if (!anyMatch) anyMatch = p;
        }
      }
      if (baseMatch) return baseMatch;
      if (anyMatch) return anyMatch;

      if (nickname.endsWith(".") && clean.length >= 5) {
        for (const p of context.pokemonList || []) {
          if (p.formCategory !== "base") continue;
          const nEn = normalizeSpeciesName(p.name);
          const nEs = normalizeSpeciesName(p.nameEs);
          if (nEs.startsWith(clean) || nEn.startsWith(clean)) {
            return p;
          }
        }
      }
    }
  }
  return context.pokemonByNum.get(dexNum) || null;
}

function parseGen45Mon(rawBytes, offset, isParty, gen, variant, context, isDexExpanded = false) {
  const buf = decryptGen45Pkm(rawBytes, offset, isParty);
  if (!buf) return null;
  const dv = new DataView(buf.buffer);

  const pid = dv.getUint32(0x00, true);
  const dexNum = dv.getUint16(0x08, true);

  const iv32 = dv.getUint32(0x38, true);
  const isNicknamed = Boolean((iv32 >>> 31) & 1);
  const nickname =
    gen === 5
      ? decodeGen5String(dv, 0x48, 11)
      : decodeGen4String(dv, 0x48, 11);

  const species = resolveGen45Species(dexNum, nickname, isNicknamed, isDexExpanded, context);
  if (!species) return null;

  const abilityId = buf[0x15];
  const heldItemNum = dv.getUint16(0x0A, true);
  const heldItemObj = heldItemNum ? context.itemsByG45?.get(heldItemNum) : null;
  const evs = {
    hp: buf[0x18], atk: buf[0x19], def: buf[0x1A],
    spe: buf[0x1B], spa: buf[0x1C], spd: buf[0x1D],
  };

  const moveNums = [
    dv.getUint16(0x28, true),
    dv.getUint16(0x2A, true),
    dv.getUint16(0x2C, true),
    dv.getUint16(0x2E, true),
  ].filter((n) => n > 0);
  const moves = moveNums
    .map((n) => context.movesByNum.get(n)?.id)
    .filter(Boolean);

  const ivs = {
    hp: iv32 & 31,
    atk: (iv32 >>> 5) & 31,
    def: (iv32 >>> 10) & 31,
    spe: (iv32 >>> 15) & 31,
    spa: (iv32 >>> 20) & 31,
    spd: (iv32 >>> 25) & 31,
  };

  const nature = gen === 5 ? buf[0x41] % 25 : pid % 25;

  const metLoc =
    variant === "DP" ? dv.getUint16(0x78, true) : dv.getUint16(0x7E, true);

  let level = 5;
  let hpCur = null;
  let hpMax = null;
  let realStats = null;
  if (isParty) {
    level = buf[0x8C] || 5;
    hpCur = dv.getUint16(0x8E, true);
    hpMax = dv.getUint16(0x90, true);
    realStats = {
      hp: hpMax,
      atk: dv.getUint16(0x92, true),
      def: dv.getUint16(0x94, true),
      spe: dv.getUint16(0x96, true),
      spa: dv.getUint16(0x98, true),
      spd: dv.getUint16(0x9A, true),
    };
  }

  const finalNickname =
    isNicknamed && nickname && nickname.toUpperCase() !== species.name.toUpperCase()
      ? nickname
      : "";

  const exactAbilityName = abilityId ? context.abilitiesByNum?.get(abilityId)?.name : "";
  const fallbackAbilityName =
    species.abilities[abilityId % Math.max(1, species.abilities.length)]?.name || "";

  return createEmptyMon(species, level, {
    pid: String(pid),
    nickname: finalNickname,
    hpCur,
    hpMax,
    nature,
    ability: exactAbilityName || fallbackAbilityName,
    item: heldItemObj ? heldItemObj.id : "none",
    moves,
    ivs,
    evs,
    realStats,
    metLocation: metLoc ? `Zona #${metLoc}` : "",
  });
}

function parseGen4Save(bytes, context) {
  if (bytes.length < 0x80000) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const variants = [
    {
      id: "DP",
      name: "Diamante / Perla (NDS)",
      genSize: 0xC100,
      footerSize: 0x14,
      storStart: 0xC100,
      storSize: 0x121E0,
      trainer1: 0x64,
      party: 0x98,
      boxStart: 4,
      boxStride: 30 * 136,
    },
    {
      id: "Pt",
      name: "Pokémon Platino (NDS)",
      genSize: 0xCF2C,
      footerSize: 0x14,
      storStart: 0xCF2C,
      storSize: 0x121E4,
      trainer1: 0x68,
      party: 0xA0,
      boxStart: 4,
      boxStride: 30 * 136,
    },
    {
      id: "HGSS",
      name: "HeartGold / SoulSilver (NDS)",
      genSize: 0xF628,
      footerSize: 0x10,
      storStart: 0xF700,
      storSize: 0x12310,
      trainer1: 0x64,
      party: 0x98,
      boxStart: 0,
      boxStride: 0x1000,
    },
  ];

  let matched = null;
  for (const v of variants) {
    for (const slotBase of [0x00000, 0x40000]) {
      const dataLen = v.genSize - v.footerSize;
      const storedCrc = dv.getUint16(slotBase + v.genSize - 2, true);
      const calcCrc = calcCrc16Ccitt(bytes, slotBase, dataLen);
      if (storedCrc === calcCrc) {
        const saveCnt = dv.getUint32(slotBase + v.genSize - v.footerSize + 4, true);
        if (!matched || saveCnt > matched.saveCnt) {
          matched = { v, slotBase, saveCnt };
        }
      }
    }
  }
  if (!matched) return null;

  const { v, slotBase } = matched;
  const genBuf = bytes.slice(slotBase, slotBase + v.genSize);
  const storBuf = bytes.slice(slotBase + v.storStart, slotBase + v.storStart + v.storSize);
  const genDv = new DataView(genBuf.buffer);

  const trainerName = decodeGen4String(genDv, v.trainer1, 8) || "Entrenador";
  const badgeMask = genBuf[v.trainer1 + 0x1A];
  const badges = Array.from({ length: 8 }, (_, i) => Boolean(badgeMask & (1 << i)));

  const partyCount = Math.min(6, genBuf[v.party - 4] || 0);
  const party = [];
  for (let i = 0; i < partyCount; i++) {
    const mon = parseGen45Mon(genBuf, v.party + i * 236, true, 4, v.id, context);
    if (mon) party.push(mon);
  }

  const pc = [];
  const graveyard = [];
  const gyBox = Number(context.graveyardBox) || 0;
  for (let box = 0; box < 18; box++) {
    for (let slot = 0; slot < 30; slot++) {
      const ofs = v.boxStart + box * v.boxStride + slot * 136;
      const mon = parseGen45Mon(storBuf, ofs, false, 4, v.id, context);
      if (mon) {
        mon.boxNumber = box + 1;
        if (gyBox === box + 1) graveyard.push(mon);
        else pc.push(mon);
      }
    }
  }

  return {
    gen: 4,
    gameName: v.name,
    trainerName,
    badges,
    badgeCount: badges.filter(Boolean).length,
    party,
    pc,
    graveyard,
  };
}

function parseGen5Save(bytes, context) {
  if (bytes.length < 0x80000) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const isDexExpanded =
    bytes.length >= 0x80008 &&
    new TextDecoder("ascii", { fatal: false }).decode(bytes.slice(0x80000, 0x80008)) === "B2DEXEXT";

  const variants = [
    {
      id: "B2W2",
      name: isDexExpanded
        ? "Blanco 2 / Negro 2 (NDS · Dex Expandida)"
        : "Blanco 2 / Negro 2 (NDS)",
      backupOfs: 0x26000,
      chkOfs: 0x25F00,
      chkLen: 0x94,
      chkCrcOfs: 0x25FA2,
      trainerLen: 0xB0,
      trainerCrcOfs: 0x194B2,
      miscOfs: 0x21100,
      miscLen: 0xF0,
      miscCrcOfs: 0x211F2,
    },
    {
      id: "BW",
      name: "Blanco / Negro (NDS)",
      backupOfs: 0x24000,
      chkOfs: 0x23F00,
      chkLen: 0x8C,
      chkCrcOfs: 0x23F9A,
      trainerLen: 0x68,
      trainerCrcOfs: 0x1946A,
      miscOfs: 0x21200,
      miscLen: 0xEC,
      miscCrcOfs: 0x212EE,
    },
  ];

  let picked = null;
  let bestScore = 0;
  for (const v of variants) {
    for (const base of [0x00000, v.backupOfs]) {
      let score = 0;
      const partyCrc = calcCrc16Ccitt(bytes, base + 0x18E00, 0x0534);
      const storedPartyCrc = dv.getUint16(base + 0x19336, true);
      if (partyCrc === storedPartyCrc) score += 1;

      const chkBlockCrc = calcCrc16Ccitt(bytes, base + v.chkOfs, v.chkLen);
      const storedChkCrc = dv.getUint16(base + v.chkCrcOfs, true);
      if (chkBlockCrc === storedChkCrc) score += 2;

      const trCrc = calcCrc16Ccitt(bytes, base + 0x19400, v.trainerLen);
      const storedTrCrc = dv.getUint16(base + v.trainerCrcOfs, true);
      if (trCrc === storedTrCrc) score += 2;

      const miscCrc = calcCrc16Ccitt(bytes, base + v.miscOfs, v.miscLen);
      const storedMiscCrc = dv.getUint16(base + v.miscCrcOfs, true);
      if (miscCrc === storedMiscCrc) score += 2;

      if (score > bestScore) {
        bestScore = score;
        picked = { v, base };
      }
    }
  }
  if (!picked || bestScore < 1) return null;

  const { v, base } = picked;
  const slotBuf = bytes.slice(base, base + v.backupOfs);
  const slotDv = new DataView(slotBuf.buffer);

  const trainerName = decodeGen5String(slotDv, 0x19404, 8) || "Entrenador";
  const badgeMask = slotBuf[v.miscOfs + 0x04];
  const badges = Array.from({ length: 8 }, (_, i) => Boolean(badgeMask & (1 << i)));

  const partyCount = Math.min(6, slotBuf[0x18E04] || 0);
  const party = [];
  for (let i = 0; i < partyCount; i++) {
    const mon = parseGen45Mon(slotBuf, 0x18E08 + i * 220, true, 5, v.id, context, isDexExpanded);
    if (mon) party.push(mon);
  }

  const pc = [];
  const graveyard = [];
  const gyBox = Number(context.graveyardBox) || 0;
  for (let box = 0; box < 24; box++) {
    for (let slot = 0; slot < 30; slot++) {
      const ofs = 0x00400 + box * 0x1000 + slot * 136;
      const mon = parseGen45Mon(slotBuf, ofs, false, 5, v.id, context, isDexExpanded);
      if (mon) {
        mon.boxNumber = box + 1;
        if (gyBox === box + 1) graveyard.push(mon);
        else pc.push(mon);
      }
    }
  }

  return {
    gen: 5,
    gameName: v.name,
    trainerName,
    badges,
    badgeCount: badges.filter(Boolean).length,
    party,
    pc,
    graveyard,
  };
}

function convertBb2PkToLockeMon(pk, context) {
  if (!pk || pk.isEmpty) return null;

  const romSp = pk.species;
  const natNum = bb2RomToNatDex(romSp);
  const nickname = pk.nickname || "";
  const isNicknamed = pk.isNicknamed;

  let species = context.pokemonByNum.get(natNum) || null;
  if (!species && romSp > 649 && !isNicknamed && nickname) {
    species = resolveGen45Species(natNum, nickname, isNicknamed, true, context);
  }
  if (!species && context.bb2RomMeta?.species?.[romSp]) {
    species = resolveGen45Species(natNum, context.bb2RomMeta.species[romSp], false, true, context);
  }
  if (!species) return null;

  const cleanFn = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const abId = pk.ability;
  let exactAbilityName = "";
  const romAbName = context.bb2RomMeta?.abilities?.[abId];
  if (romAbName && romAbName !== "--") {
    exactAbilityName = context.abilitiesByClean?.get(cleanFn(romAbName))?.name || romAbName;
  }
  if (!exactAbilityName && abId) {
    exactAbilityName = context.abilitiesByNum?.get(abId)?.name || "";
  }
  const fallbackAbilityName =
    species.abilities[abId % Math.max(1, species.abilities.length)]?.name || "";

  const itemId = pk.heldItem;
  let heldItemId = "none";
  if (itemId) {
    const romItemName = context.bb2RomMeta?.items?.[itemId];
    const byRom = romItemName ? context.itemsByClean?.get(cleanFn(romItemName)) : null;
    const byG45 = context.itemsByG45?.get(itemId);
    heldItemId = byRom?.id || byG45?.id || "none";
  }

  const moves = [];
  for (let i = 0; i < 4; i++) {
    const mvId = pk.getMove(i);
    if (!mvId) continue;
    let resolved = context.movesByNum?.get(mvId)?.id;
    const romMvName = context.bb2RomMeta?.moves?.[mvId];
    if (romMvName) {
      const hit = context.movesList?.find((m) => cleanFn(m.name) === cleanFn(romMvName));
      if (hit) resolved = hit.id;
    }
    if (resolved) moves.push(resolved);
  }

  const ivs = {
    hp: pk.getIV(0),
    atk: pk.getIV(1),
    def: pk.getIV(2),
    spe: pk.getIV(3),
    spa: pk.getIV(4),
    spd: pk.getIV(5),
  };
  const evs = {
    hp: pk.getEV(0),
    atk: pk.getEV(1),
    def: pk.getEV(2),
    spe: pk.getEV(3),
    spa: pk.getEV(4),
    spd: pk.getEV(5),
  };

  let level = 5;
  let hpCur = null;
  let hpMax = null;
  let realStats = null;
  if (pk.party) {
    level = pk.partyLevel || 5;
    hpCur = pk.partyHpCur;
    const ps = pk.partyStats;
    hpMax = ps ? ps[0] : null;
    if (ps) {
      realStats = {
        hp: ps[0],
        atk: ps[1],
        def: ps[2],
        spe: ps[3],
        spa: ps[4],
        spd: ps[5],
      };
    }
  } else {
    const romPersonal = context.bb2RomMeta?.personal?.[romSp];
    const growth = romPersonal ? romPersonal.growth : 0;
    level = bb2LevelForExp(growth, pk.exp);
  }

  const finalNickname =
    isNicknamed && nickname && nickname.toUpperCase() !== species.name.toUpperCase()
      ? nickname
      : "";

  return createEmptyMon(species, level, {
    pid: String(pk.pid),
    nickname: finalNickname,
    hpCur,
    hpMax,
    nature: pk.nature % 25,
    ability: exactAbilityName || fallbackAbilityName,
    item: heldItemId,
    moves,
    ivs,
    evs,
    realStats,
    isShiny: pk.isShiny,
    metLocation: pk.metLocation ? `Zona #${pk.metLocation}` : "",
  });
}

export function parseBoundlessBlack2SaveInstance(save, context) {
  const party = save
    .getParty()
    .map((pk) => convertBb2PkToLockeMon(pk, context))
    .filter(Boolean);

  const pc = [];
  const graveyard = [];
  const gyBox = Number(context.graveyardBox) || 0;
  for (let box = 0; box < BB2_BOX_COUNT; box++) {
    for (let slot = 0; slot < BB2_BOX_SLOTS; slot++) {
      const mon = convertBb2PkToLockeMon(save.getBoxMon(box, slot), context);
      if (mon) {
        mon.boxNumber = box + 1;
        if (gyBox === box + 1) graveyard.push(mon);
        else pc.push(mon);
      }
    }
  }

  return {
    gen: 5,
    isBb2: true,
    gameName: "Pokémon Boundless Black 2 (NDS · 40 Cajas)",
    trainerName: save.trainerName,
    badges: save.badgesArray,
    badgeCount: save.badgeCount,
    money: save.money,
    bp: save.bp,
    sealOk: save.sealOk(),
    boxCount: BB2_BOX_COUNT,
    party,
    pc,
    graveyard,
  };
}

function parseBoundlessBlack2Save(bytes, context) {
  const save = new Bb2SaveFile(bytes, "save");
  return parseBoundlessBlack2SaveInstance(save, context);
}

export function parseSaveBinary(arrayBuffer, context) {
  const bytes = normalizeSaveBuffer(arrayBuffer);

  // Try Gen 3 first (128 KB or 64 KB)
  if (bytes.length === 0x20000 || bytes.length === 0x10000) {
    const g3 = parseGen3Save(bytes, context);
    if (g3) return g3;
  }

  // Boundless Black 2 (1 MB B2DEXEXT, 40 boxes)
  if (isBoundlessBlack2Buffer(bytes)) {
    return parseBoundlessBlack2Save(bytes, context);
  }

  // Try Gen 5 then Gen 4 (512 KB)
  if (bytes.length >= 0x80000) {
    const g5 = parseGen5Save(bytes, context);
    if (g5) return g5;
    const g4 = parseGen4Save(bytes, context);
    if (g4) return g4;
  }

  throw new Error(
    "Formato de save no reconocido. Soporta .sav Gen 3 (GBA) y .sav/.dsv Gen 4-5 (NDS), o usa el importador de texto PKHeX."
  );
}

const ITEM_ES_ALIASES = {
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

const STAT_PARSE_MAP = {
  hp: "hp", ps: "hp",
  atk: "atk", atq: "atk",
  def: "def",
  spa: "spa", ate: "spa",
  spd: "spd", defe: "spd",
  spe: "spe", vel: "spe",
};

/**
 * Universal PKHeX / Showdown text importer.
 */
export function parseShowdownText(text, context) {
  const blocks = String(text || "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const imported = [];
  const cleanName = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const byCleanName = new Map();
  for (const p of context.pokemonList) {
    byCleanName.set(cleanName(p.name), p);
    if (!byCleanName.has(cleanName(p.nameEs))) {
      byCleanName.set(cleanName(p.nameEs), p);
    }
  }

  const moveByClean = new Map();
  for (const m of context.movesList) {
    moveByClean.set(cleanName(m.name), m);
    moveByClean.set(cleanName(m.nameEs), m);
  }

  const typeByClean = new Map();
  for (const [enType, meta] of Object.entries(TYPE_META)) {
    typeByClean.set(cleanName(enType), enType);
    typeByClean.set(cleanName(meta.es), enType);
  }

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    // Header line: "Mote (Species) (M/F) @ Item" or "Species @ Item"
    let header = lines[0];
    let itemText = "";
    const atIdx = header.indexOf("@");
    if (atIdx !== -1) {
      itemText = header.slice(atIdx + 1).trim();
      header = header.slice(0, atIdx).trim();
    }
    const gMatch = header.match(/\s+\((M|F)\)$/i);
    const gender = gMatch ? gMatch[1].toUpperCase() : "";
    header = header.replace(/\s+\((M|F)\)$/i, "").trim();

    let nickname = "";
    let speciesRaw = header;
    const parenMatch = header.match(/^(.*)\(([^)]+)\)$/);
    if (parenMatch) {
      nickname = parenMatch[1].trim();
      speciesRaw = parenMatch[2].trim();
    }

    const sp =
      context.pokemonById.get(cleanName(speciesRaw)) ||
      byCleanName.get(cleanName(speciesRaw));
    if (!sp) continue;

    let itemId = "none";
    if (itemText) {
      const cItem = cleanName(itemText);
      const aliasTarget = ITEM_ES_ALIASES[cItem] || cItem;
      const matched =
        context.itemsByClean?.get(aliasTarget) ||
        context.itemsById?.get(aliasTarget) ||
        context.itemsByClean?.get(cItem);
      itemId = matched ? matched.id : aliasTarget || "none";
    }

    let level = 100;
    let nature = 0;
    let ability = sp.abilities[0]?.name || "";
    let teraType = "";
    let isShiny = false;
    const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    const moves = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^Level:/i.test(line)) {
        level = Math.max(1, Math.min(100, parseInt(line.slice(6).trim(), 10) || 100));
      } else if (/^Ability:/i.test(line)) {
        const rawAb = line.slice(8).trim();
        const abObj = context.abilitiesByClean?.get(cleanName(rawAb));
        ability = abObj ? abObj.name : rawAb;
      } else if (/^Tera Type:/i.test(line)) {
        const rawTera = line.slice(10).trim();
        teraType = typeByClean.get(cleanName(rawTera)) || rawTera;
      } else if (/^Shiny:\s*Yes/i.test(line)) {
        isShiny = true;
      } else if (/^SPs:/i.test(line)) {
        const chunks = line.slice(4).split("/");
        for (const ch of chunks) {
          const m = ch.trim().match(/^(\d+)\s+([a-zA-Z.]+)$/);
          if (m) {
            const stKey = STAT_PARSE_MAP[cleanName(m[2])];
            if (stKey) evs[stKey] = spToEv(parseInt(m[1], 10) || 0);
          }
        }
      } else if (/^EVs:/i.test(line)) {
        const chunks = line.slice(4).split("/");
        for (const ch of chunks) {
          const m = ch.trim().match(/^(\d+)\s+([a-zA-Z.]+)$/);
          if (m) {
            const stKey = STAT_PARSE_MAP[cleanName(m[2])];
            if (stKey) evs[stKey] = Math.max(0, Math.min(252, parseInt(m[1], 10) || 0));
          }
        }
      } else if (/^IVs:/i.test(line)) {
        const chunks = line.slice(4).split("/");
        for (const ch of chunks) {
          const m = ch.trim().match(/^(\d+)\s+([a-zA-Z.]+)$/);
          if (m) {
            const stKey = STAT_PARSE_MAP[cleanName(m[2])];
            if (stKey) ivs[stKey] = Math.max(0, Math.min(31, parseInt(m[1], 10) || 0));
          }
        }
      } else if (/Nature$/i.test(line)) {
        const natWord = line.replace(/Nature$/i, "").trim().toLowerCase();
        const foundNat = NATURES.find(
          (n) => n.en.toLowerCase() === natWord || n.es.toLowerCase() === natWord
        );
        if (foundNat) nature = foundNat.id;
      } else if (line.startsWith("-")) {
        const mvRaw = line.slice(1).trim();
        const mv =
          moveByClean.get(cleanName(mvRaw)) ||
          moveByClean.get(cleanName(mvRaw.replace(/\[[^\]]+\]/g, "")));
        if (mv && moves.length < 4) moves.push(mv.id);
      }
    }

    imported.push(
      createEmptyMon(sp, level, {
        nickname,
        gender,
        nature,
        ability,
        item: itemId,
        evs,
        ivs,
        teraType,
        isShiny,
        moves,
      })
    );
  }

  return imported;
}

export function exportTeamToShowdownText(teamList, context) {
  const statLabels = [
    ["hp", "HP"],
    ["atk", "Atk"],
    ["def", "Def"],
    ["spa", "SpA"],
    ["spd", "SpD"],
    ["spe", "Spe"],
  ];

  const blocks = [];
  for (const mon of (teamList || []).slice(0, 6)) {
    const sp = context.pokemonById.get(mon.speciesId);
    if (!sp) continue;

    const out = [];
    const cleanNick = String(mon.nickname || "").trim();
    const baseHead = cleanNick && cleanNick.toUpperCase() !== sp.name.toUpperCase()
      ? `${cleanNick} (${sp.name})`
      : sp.name;
    const genderSuffix = mon.gender === "M" || mon.gender === "F" ? ` (${mon.gender})` : "";
    const nameHead = `${baseHead}${genderSuffix}`;
    const itemName =
      mon.item && mon.item !== "none"
        ? context.itemsById?.get(mon.item)?.name || mon.item
        : "";
    out.push(itemName ? `${nameHead} @ ${itemName}` : nameHead);

    const abName = mon.customAbility || mon.ability || sp.abilities[0]?.name || "";
    if (abName) out.push(`Ability: ${abName}`);
    out.push(`Level: ${Math.max(1, Math.min(100, Number(mon.level) || 50))}`);
    if (mon.isShiny) out.push("Shiny: Yes");
    if (mon.teraType) out.push(`Tera Type: ${mon.teraType}`);

    const evs = mon.evs || {};
    const evParts = statLabels
      .filter(([k]) => (Number(evs[k]) || 0) > 0)
      .map(([k, lbl]) => `${evs[k]} ${lbl}`);
    if (evParts.length > 0) out.push(`EVs: ${evParts.join(" / ")}`);

    const natObj = NATURES.find((n) => n.id === Number(mon.nature)) || NATURES[0];
    out.push(`${natObj.en} Nature`);

    const ivs = mon.ivs || {};
    const ivParts = statLabels
      .filter(([k]) => ivs[k] !== undefined && Number(ivs[k]) < 31)
      .map(([k, lbl]) => `${ivs[k]} ${lbl}`);
    if (ivParts.length > 0) out.push(`IVs: ${ivParts.join(" / ")}`);

    for (const mid of (mon.moves || []).slice(0, 4)) {
      const mvName = context.movesById.get(mid)?.name || mid;
      if (mvName) out.push(`- ${mvName}`);
    }

    blocks.push(out.join("\n"));
  }
  return blocks.join("\n\n");
}
