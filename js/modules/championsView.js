/**
 * Hub competitivo de Pokémon Champions (Reglamento M-D) con estética retrofuturista Silph OS.
 * Incluye las 6 vistas: Pokémon (Sets / Enfrentamientos / Stats / Equipos / Movimientos),
 * Constructor de Equipos, Habilidades, Objetos, Movimientos y Calc. 1v1.
 * - Prefijo interno _chv* para compatibilidad con bundle_singlefile.py (IIFE).
 */

import { NATURES, TYPES_ORDER, TYPE_META, getItemSpriteUrl } from "../constants.js";
import { computeTypeDefenses, groupTypeDefenses } from "../typeEffectiveness.js";
import { rfIcon } from "./retroIcons.js";
import {
  CHAMPIONS_REGULATIONS,
  CHAMPIONS_ABILITY_ROLES,
  CHAMPIONS_ITEM_EFFECTS,
  CHAMPIONS_MOVE_ROLES,
  CHAMPIONS_MOVE_MECHANICS,
  CHAMPIONS_META_POKEMON,
  CHAMPIONS_TEAMS,
} from "../data/championsData.js";
import {
  CHAMPIONS_MAX_SP,
  CHAMPIONS_TOTAL_SP,
  getChampionsMetaEntry,
  calcChampionsStats6,
  calcChampionsSpeedBenchmarks,
  computeChampionsBasePercentiles,
  computeStabCoverage,
  computeChampionsSpeedTiers,
  calcChampionsDamage,
  computeMetaMatchups,
  computeChampionsTeamCoverage,
  getChampionsCalcPresetSp,
  clampChampionsSpMap,
} from "../services/championsService.js";

const _CHV_STAT_ROWS = [
  { key: "hp", label: "PS", color: "#4ade80" },
  { key: "atk", label: "Atq", color: "#f87171" },
  { key: "def", label: "Def", color: "#facc15" },
  { key: "spa", label: "AtE", color: "#60a5fa" },
  { key: "spd", label: "DfE", color: "#a78bfa" },
  { key: "spe", label: "Vel", color: "#f472b6" },
];

const _CHV_NAT_SHORT = { atk: "Atq", def: "Def", spa: "AtE", spd: "DfE", spe: "Vel" };

function _chvEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _chvTypeBadge(t, small = false) {
  const m = TYPE_META[t];
  if (!m) return `<span class="ch-type-chip">${_chvEsc(t)}</span>`;
  return `<span class="type-badge ${small ? "type-sm" : ""} ch-type-chip" style="background:${m.color};color:${m.text}">${_chvEsc(m.es)}</span>`;
}

function _chvNatDiffText(natureId) {
  const n = NATURES[Number(natureId) || 0] || NATURES[0];
  if (!n || !n.up || !n.down || n.up === n.down) return "Neutra";
  return `+${_CHV_NAT_SHORT[n.up] || n.up} / −${_CHV_NAT_SHORT[n.down] || n.down}`;
}

function _chvSegBar(pct, segments = 12, colorClass = "") {
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const lit = Math.round((p / 100) * segments);
  let out = "";
  for (let i = 0; i < segments; i++) {
    out += `<span class="ch-seg-cell ${i < lit ? "is-lit " + colorClass : ""}"></span>`;
  }
  return `<span class="ch-seg-bar" aria-hidden="true">${out}</span>`;
}

function _chvItemIconHtml(itemId, itemsById, size = 20) {
  if (!itemId) return "";
  const it = itemsById?.get(itemId);
  const url = getItemSpriteUrl(it?.name || itemId);
  const fallbackGlyph = /(ite|itex|itey|itez)$/.test(itemId)
    ? rfIcon("mega", "rf-ico-sm")
    : itemId.endsWith("berry")
    ? rfIcon("berry", "rf-ico-sm")
    : rfIcon("items", "rf-ico-sm");
  return `<span class="ch-item-thumb" style="width:${size}px;height:${size}px"><img src="${_chvEsc(url)}" alt="${_chvEsc(it?.nameEs || itemId)}" width="${size}" height="${size}" class="ch-item-img" decoding="async" data-ch-item-img="1" /><span class="ch-item-fallback hidden">${fallbackGlyph}</span></span>`;
}

function _chvHorizonBar(icon, title, subtitle = "", rightHtml = "") {
  return `
    <div class="ch-horizon-banner">
      <div class="ch-horizon-inner">
        <div class="ch-horizon-title">
          <span class="ch-horizon-icon" aria-hidden="true">${icon}</span>
          <div>
            <h2>${_chvEsc(title)}</h2>
            ${subtitle ? `<p>${_chvEsc(subtitle)}</p>` : ""}
          </div>
        </div>
        <div class="ch-horizon-right">${rightHtml}</div>
      </div>
      <div class="ch-horizon-ground" aria-hidden="true"></div>
    </div>
  `;
}

function _chvDbQuickNav(active) {
  const btns = [
    ["pokemon", `${rfIcon("pokemon", "rf-ico-sm")}<span>Pokémon</span>`],
    ["moves", `${rfIcon("moves", "rf-ico-sm")}<span>Movimientos</span>`],
    ["abilities", `${rfIcon("abilities", "rf-ico-sm")}<span>Habilidades</span>`],
    ["items", `${rfIcon("items", "rf-ico-sm")}<span>Objetos</span>`],
  ];
  return `<div class="ch-db-quicknav">${btns
    .map(
      ([id, lbl]) =>
        `<button type="button" class="ch-chip-btn ${active === id ? "active" : ""}" data-ch-subview="${id}">${lbl}</button>`
    )
    .join("")}</div>`;
}

function _chvRenderPokemonRoster(ctx) {
  const ch = ctx.ch;
  const q = String(ch.rosterQuery || "").trim().toLowerCase();
  const typeF = ch.rosterType || "";
  const regF = ch.rosterReg || "";
  const megaOnly = Boolean(ch.rosterMegaOnly);
  const sortKey = ch.rosterSort || "usage";
  const allDex = Boolean(ch.rosterAllDex);

  const metaMap = new Map(CHAMPIONS_META_POKEMON.map((m) => [m.id, m]));
  const baseList = allDex
    ? ctx.pokemon.map((sp) => ({ sp, meta: metaMap.get(sp.id) || null }))
    : CHAMPIONS_META_POKEMON.map((m) => ({ sp: ctx.byId.get(m.id), meta: m })).filter((x) => x.sp);

  const filtered = baseList.filter(({ sp, meta }) => {
    if (q) {
      const hay = `${sp.name} ${sp.nameEs} ${sp.displayEs || ""} ${sp.num}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (typeF && !sp.types?.includes(typeF)) return false;
    if (regF && (!meta || meta.reg !== regF)) return false;
    if (megaOnly && sp.formCategory !== "mega") return false;
    return true;
  });

  filtered.sort((a, b) => {
    if (sortKey === "bst") {
      return (b.sp.bst || 0) - (a.sp.bst || 0) || (b.meta?.usage || 0) - (a.meta?.usage || 0);
    }
    if (sortKey === "spe") {
      return (
        (b.sp.stats?.spe || 0) - (a.sp.stats?.spe || 0) ||
        (b.meta?.usage || 0) - (a.meta?.usage || 0) ||
        (b.sp.bst || 0) - (a.sp.bst || 0)
      );
    }
    if (sortKey === "num") {
      return (a.sp.num || 0) - (b.sp.num || 0);
    }
    return (b.meta?.usage || 0) - (a.meta?.usage || 0) || (b.sp.bst || 0) - (a.sp.bst || 0);
  });

  const rowsHtml = filtered
    .slice(0, 120)
    .map(({ sp, meta }, idx) => {
      const isActive = sp.id === ch.selectedId;
      const spe50 = calcChampionsStats6(sp.stats, {}, 0).spe;
      const rightHtml =
        sortKey === "spe"
          ? `<span>Vel. ${spe50}</span><small class="dd-sub">Base ${sp.stats?.spe || 0}</small>`
          : sortKey === "bst"
          ? `<span>BST ${sp.bst}</span>${meta ? `<small class="dd-sub">${meta.usage.toFixed(1)}%</small>` : ""}`
          : `<span>${meta ? `${meta.usage.toFixed(1)}%` : `BST ${sp.bst}`}</span>${meta ? _chvSegBar(Math.min(100, meta.usage * 1.7), 8, "is-amber") : ""}`;
      return `
        <button type="button" class="ch-roster-card ${isActive ? "active" : ""}" data-ch-select-mon="${_chvEsc(sp.id)}">
          <span class="ch-roster-rank">${meta ? `#${idx + 1}` : `#${sp.num}`}</span>
          <img data-ch-sp="${_chvEsc(sp.id)}" alt="${_chvEsc(sp.name)}" class="ch-mini-sprite" />
          <div class="ch-roster-info">
            <strong>${_chvEsc(sp.displayEs || sp.name)}</strong>
            <div class="ch-roster-types">${(sp.types || []).map((t) => _chvTypeBadge(t, true)).join("")}</div>
          </div>
          <div class="ch-roster-usage">
            ${rightHtml}
          </div>
        </button>
      `;
    })
    .join("");

  return `
    <section class="ch-panel ch-roster-panel">
      <div class="ch-roster-toolbar">
        <input type="text" id="ch-roster-search" class="text-input ch-input" value="${_chvEsc(ch.rosterQuery || "")}" placeholder="Buscar Pokémon, Mega o #…" autocomplete="off" />
        <select id="ch-roster-type" class="select-input ch-select">
          <option value="">Todos los tipos</option>
          ${TYPES_ORDER.map((t) => `<option value="${t}" ${typeF === t ? "selected" : ""}>${TYPE_META[t].es}</option>`).join("")}
        </select>
        <select id="ch-roster-reg" class="select-input ch-select">
          <option value="">Todas las reg.</option>
          ${CHAMPIONS_REGULATIONS.map((r) => `<option value="${r.id}" ${regF === r.id ? "selected" : ""}>${r.id}</option>`).join("")}
        </select>
        <select id="ch-roster-sort" class="select-input ch-select">
          <option value="usage" ${sortKey === "usage" ? "selected" : ""}>Ordenar: Uso</option>
          <option value="bst" ${sortKey === "bst" ? "selected" : ""}>Ordenar: BST</option>
          <option value="spe" ${sortKey === "spe" ? "selected" : ""}>Ordenar: Velocidad</option>
          <option value="num" ${sortKey === "num" ? "selected" : ""}>Ordenar: N.º Dex</option>
        </select>
        <label class="check-inline"><input type="checkbox" id="ch-roster-mega" ${megaOnly ? "checked" : ""} /> Megas</label>
        <label class="check-inline"><input type="checkbox" id="ch-roster-all" ${allDex ? "checked" : ""} /> Dex completa (1379)</label>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-close-roster">▲ Cerrar lista</button>
      </div>
      <div class="ch-roster-grid">${rowsHtml || `<p class="card-desc">No se encontraron Pokémon con esos filtros.</p>`}</div>
    </section>
  `;
}

function _chvRenderPokemonView(ctx) {
  const ch = ctx.ch;
  const sp = ctx.byId.get(ch.selectedId) || ctx.byId.get("heatran") || ctx.pokemon[0];
  if (!sp) return "";
  const meta = getChampionsMetaEntry(sp.id);
  const rankIdx = CHAMPIONS_META_POKEMON.slice()
    .sort((a, b) => b.usage - a.usage)
    .findIndex((m) => m.id === sp.id);
  const rankLabel = rankIdx >= 0 ? `#${rankIdx + 1} de ${CHAMPIONS_META_POKEMON.length} especies` : "Fuera del top meta";

  const formIds = Array.isArray(sp.forms) && sp.forms.length > 0 ? sp.forms : [sp.id];
  const formPills = formIds
    .map((fid) => ctx.byId.get(fid))
    .filter(Boolean)
    .map((f) => {
      const label = f.forme ? f.forme.toUpperCase() : f.name.toUpperCase();
      return `<button type="button" class="ch-form-pill ${f.id === sp.id ? "active" : ""}" data-ch-select-mon="${_chvEsc(f.id)}">${_chvEsc(label)}</button>`;
    })
    .join("");

  const defenses = computeTypeDefenses(ctx.typeChart, sp.types);
  const groupedDef = groupTypeDefenses(defenses);
  const pctMap = computeChampionsBasePercentiles(sp, CHAMPIONS_META_POKEMON, ctx.byId);
  const speBench = calcChampionsSpeedBenchmarks(sp.stats?.spe);

  // Set efectivo actual (permite editar SP/Naturaleza en Stats y reflejarlo en Enfrentamientos)
  const defaultSpread = meta?.spreads?.[0] || {
    nature: meta?.natures?.[0]?.id ?? ((sp.stats?.atk || 0) >= (sp.stats?.spa || 0) ? 3 : 15),
    sp: (sp.stats?.atk || 0) >= (sp.stats?.spa || 0)
      ? { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 }
      : { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 },
  };
  const activeSp = ch.customSp || defaultSpread.sp;
  const activeNature = Number.isInteger(ch.customNature) ? ch.customNature : defaultSpread.nature;
  const activeStats6 = calcChampionsStats6(sp.stats, activeSp, activeNature);
  const activeItemId = meta?.items?.[0]?.id || "";
  const activeAbName = meta?.abilities?.[0]?.name || sp.abilities?.[0]?.name || "";
  const activeMoves = (meta?.moves || []).slice(0, 4).map((m) => m.id);
  const customSet = {
    speciesId: sp.id,
    item: activeItemId,
    ability: activeAbName,
    nature: activeNature,
    sp: activeStats6.sp,
    moves: activeMoves.length ? activeMoves : undefined,
  };

  const renderDefGroups = (compact = true) => {
    const groups = [
      ["4×", groupedDef.get(4) || [], "is-x4"],
      ["2×", groupedDef.get(2) || [], "is-x2"],
      ["½×", groupedDef.get(0.5) || [], "is-x05"],
      ["¼×", groupedDef.get(0.25) || [], "is-x025"],
      ["0×", groupedDef.get(0) || [], "is-x0"],
    ];
    if (!compact) groups.push(["1×", groupedDef.get(1) || [], "is-x1"]);
    return groups
      .filter(([, arr]) => arr.length > 0)
      .map(
        ([lbl, arr, cls]) =>
          `<div class="ch-def-row"><span class="ch-mult-badge ${cls}">${lbl}</span><div class="ch-def-chips">${arr.map((t) => _chvTypeBadge(t, true)).join("")}</div></div>`
      )
      .join("");
  };

  const abilitiesBlock = (meta?.abilities?.length ? meta.abilities : (sp.abilities || []).map((a) => ({ name: a.name, pct: null })))
    .map((ab) => {
      const clean = ab.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      const abObj = ctx.abilitiesByClean.get(clean);
      const abEs = abObj?.nameEs || ab.name;
      const pctTxt = ab.pct !== null ? `${ab.pct}%` : "";
      return `
        <div class="ch-hero-ab-item">
          <div class="ch-hero-ab-top"><strong>${_chvEsc(ab.name)}</strong>${abEs !== ab.name ? `<small>${_chvEsc(abEs)}</small>` : ""}${pctTxt ? `<span class="ch-pct-val">${pctTxt}</span>` : ""}</div>
        </div>
      `;
    })
    .join("");

  const baseStatsHtml = _CHV_STAT_ROWS.map((r) => {
    const val = Number(sp.stats?.[r.key]) || 0;
    const barPct = Math.min(100, Math.round((val / 180) * 100));
    const topPct = pctMap[r.key];
    return `
      <div class="ch-bstat-row">
        <span class="ch-bstat-lbl">${r.label}</span>
        <strong class="ch-bstat-num">${val}</strong>
        <span class="ch-bstat-track">${_chvSegBar(barPct, 12, `is-stat-${r.key}`)}</span>
        ${topPct ? `<span class="ch-top-badge ${topPct <= 25 ? "is-good" : ""}">Top ${topPct}%</span>` : ""}
      </div>
    `;
  }).join("");

  const pSub = ch.profileTab || "sets";
  const subTabsHtml = [
    ["sets", `${rfIcon("sets", "rf-ico-sm")}<span>SETS</span>`],
    ["matchups", `${rfIcon("matchups", "rf-ico-sm")}<span>ENFRENTAMIENTOS</span>`],
    ["stats", `${rfIcon("stats", "rf-ico-sm")}<span>STATS</span>`],
    ["teams", `${rfIcon("teams", "rf-ico-sm")}<span>EQUIPOS</span>`],
    ["moves", `${rfIcon("moves", "rf-ico-sm")}<span>MOVIMIENTOS</span>`],
  ]
    .map(
      ([id, lbl]) =>
        `<button type="button" class="ch-subtab ${pSub === id ? "active" : ""}" data-ch-profile-tab="${id}">${lbl}</button>`
    )
    .join("");

  // --- Content for active profile subtab ---
  let bodyHtml = "";
  if (pSub === "sets") {
    const topMoves = meta?.moves || [];
    const topItems = meta?.items || [];
    const topSpreads = meta?.spreads || [{ nature: activeNature, sp: activeStats6.sp, pct: 100 }];
    const topNats = meta?.natures || [{ id: activeNature, pct: 100 }];
    const teammates = meta?.teammates || [];

    const setMovesHtml = (topMoves.slice(0, 4).length ? topMoves.slice(0, 4) : [{ id: "protect", pct: 100 }])
      .map((m) => {
        const mv = ctx.movesById.get(m.id);
        const typeColor = TYPE_META[mv?.type]?.color || "#64748b";
        return `
          <div class="ch-set-move-pill" style="--mv-col:${typeColor}">
            <span class="ch-mv-dot"></span>
            <span class="ch-set-move-name">${_chvEsc(mv?.nameEs || mv?.name || m.id)}</span>
            <span class="ch-pct-val">${m.pct}%</span>
          </div>
        `;
      })
      .join("");

    const itemObj = ctx.itemsById.get(activeItemId);
    const natObj = NATURES[activeNature] || NATURES[0];

    bodyHtml = `
      <div class="ch-sets-layout">
        <div class="ch-sets-main">
          <div class="ch-panel">
            <div class="ch-panel-head">
              <div>
                <h3 class="ch-panel-title">SET MÁS COMÚN ${meta ? `<span class="dd-sub">· ${meta.matches.toLocaleString("es-ES")} partidas</span>` : ""}</h3>
              </div>
              <div class="ch-panel-actions">
                <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-copy-set">${rfIcon("copy", "rf-ico-sm")}<span>Copiar set</span></button>
                <button type="button" class="btn btn-primary btn-sm" id="btn-ch-add-builder">${rfIcon("builder", "rf-ico-sm")}<span>Constructor de equipos</span></button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-open-calc">${rfIcon("matchups", "rf-ico-sm")}<span>Calc. de daño</span></button>
              </div>
            </div>
            <div class="ch-set-moves-grid">${setMovesHtml}</div>
            <div class="ch-set-meta-grid">
              <div class="ch-set-meta-box">
                <small>Objeto</small>
                <div class="ch-set-item-line">${_chvItemIconHtml(activeItemId, ctx.itemsById, 20)}<strong>${_chvEsc(itemObj?.nameEs || itemObj?.name || "—")}</strong></div>
              </div>
              <div class="ch-set-meta-box">
                <small>Habilidad</small>
                <strong>${_chvEsc(activeAbName || "—")}</strong>
              </div>
              <div class="ch-set-meta-box">
                <small>Naturaleza</small>
                <strong>${_chvEsc(natObj.es)} <span class="ch-nat-diff">${_chvEsc(_chvNatDiffText(activeNature))}</span></strong>
              </div>
            </div>
            <div class="ch-sp-strip">
              <div class="ch-sp-strip-head"><span>Puntos de stat (SP 0–32)</span><button type="button" class="mini-btn" data-ch-profile-tab="stats">Probar en calculadora ▸</button></div>
              <table class="ch-sp-mini-table">
                <thead><tr><th></th>${_CHV_STAT_ROWS.map((r) => `<th style="color:${r.color}">${r.label}</th>`).join("")}</tr></thead>
                <tbody>
                  <tr><td>Puntos</td>${_CHV_STAT_ROWS.map((r) => `<td>${activeStats6.sp[r.key]}</td>`).join("")}</tr>
                  <tr><td>Nv. 50</td>${_CHV_STAT_ROWS.map((r) => `<td><strong>${activeStats6[r.key]}</strong></td>`).join("")}</tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="two-col-grid">
            <div class="ch-panel">
              <h3 class="ch-panel-title">MOVIMIENTOS</h3>
              <div class="ch-usage-list">
                ${(topMoves.length ? topMoves : []).map((m) => {
                  const mv = ctx.movesById.get(m.id);
                  const col = TYPE_META[mv?.type]?.color || "#64748b";
                  return `<div class="ch-usage-row"><span class="ch-mv-dot" style="background:${col}"></span><span class="ch-usage-name">${_chvEsc(mv?.nameEs || mv?.name || m.id)}</span><span class="ch-usage-bar"><span class="ch-usage-fill" style="width:${Math.min(100, m.pct)}%;background:${col}"></span></span><span class="ch-pct-val">${m.pct}%</span></div>`;
                }).join("") || `<p class="card-desc">Sin datos de uso registrados para esta especie.</p>`}
              </div>
            </div>

            <div class="ch-panel">
              <h3 class="ch-panel-title">OBJETOS</h3>
              <div class="ch-usage-list">
                ${(topItems.length ? topItems : []).map((it) => {
                  const obj = ctx.itemsById.get(it.id);
                  return `<div class="ch-usage-row">${_chvItemIconHtml(it.id, ctx.itemsById, 18)}<span class="ch-usage-name">${_chvEsc(obj?.nameEs || obj?.name || it.id)}</span><span class="ch-usage-bar"><span class="ch-usage-fill" style="width:${Math.min(100, it.pct)}%"></span></span><span class="ch-pct-val">${it.pct}%</span></div>`;
                }).join("") || `<p class="card-desc">Sin datos de objetos registrados para esta especie.</p>`}
              </div>
            </div>
          </div>

          <div class="two-col-grid">
            <div class="ch-panel">
              <h3 class="ch-panel-title">PUNTOS DE STAT (clic para aplicar)</h3>
              <div class="ch-spreads-list">
                ${topSpreads
                  .map((s) => {
                    const n = NATURES[s.nature] || NATURES[0];
                    return `<button type="button" class="ch-spread-btn" data-ch-apply-spread='${_chvEsc(JSON.stringify(s))}'>
                      <span class="ch-spread-nat">${_chvEsc(n.es)}</span>
                      <span class="ch-spread-vals">${_CHV_STAT_ROWS.map((r) => `<b style="color:${s.sp[r.key] > 0 ? r.color : "var(--text-dim)"}">${s.sp[r.key]}</b>`).join(" / ")}</span>
                      <span class="ch-pct-val">${s.pct}%</span>
                    </button>`;
                  })
                  .join("")}
              </div>
            </div>

            <div class="ch-panel">
              <h3 class="ch-panel-title">NATURALEZAS</h3>
              <div class="ch-usage-list">
                ${topNats
                  .map((n) => {
                    const obj = NATURES[n.id] || NATURES[0];
                    return `<div class="ch-usage-row"><span class="ch-usage-name"><strong>${_chvEsc(obj.es)}</strong> <small class="dd-sub">${_chvEsc(_chvNatDiffText(n.id))}</small></span><span class="ch-usage-bar"><span class="ch-usage-fill is-amber" style="width:${Math.min(100, n.pct)}%"></span></span><span class="ch-pct-val">${n.pct}%</span></div>`;
                  })
                  .join("")}
              </div>
            </div>
          </div>
        </div>

        <aside class="ch-panel ch-mates-panel">
          <h3 class="ch-panel-title">COMPAÑEROS COMUNES</h3>
          <div class="ch-mates-list">
            ${(teammates.length ? teammates : [])
              .map((tm) => {
                const tsp = ctx.byId.get(tm.id);
                if (!tsp) return "";
                return `<button type="button" class="ch-mate-row" data-ch-select-mon="${_chvEsc(tsp.id)}">
                  <img data-ch-sp="${_chvEsc(tsp.id)}" alt="" class="ch-mini-sprite" />
                  <span class="ch-mate-name">${_chvEsc(tsp.displayEs || tsp.name)}</span>
                  <span class="ch-pct-val">${tm.pct}%</span>
                  <span class="ch-mate-bar" style="width:${Math.min(100, tm.pct)}%"></span>
                </button>`;
              })
              .join("") || `<p class="card-desc">Sin sinergias registradas aún.</p>`}
          </div>
        </aside>
      </div>
    `;
  } else if (pSub === "matchups") {
    const mu = computeMetaMatchups({
      poke: sp,
      customSet,
      metaList: CHAMPIONS_META_POKEMON,
      byId: ctx.byId,
      movesById: ctx.movesById,
      typeChart: ctx.typeChart,
      doubles: ch.doubles !== false,
      limit: 16,
    });
    const muFilter = ch.muFilter || "all";
    const muQ = String(ch.muQuery || "").trim().toLowerCase();
    const filteredMuRows = mu.rows.filter((row) => {
      if (muQ && !`${row.oppName} ${row.oppId} ${row.myBest.moveName} ${row.oppBest.moveName}`.toLowerCase().includes(muQ)) return false;
      if (muFilter === "ohko") return row.myBest.koKind === "ohko" || row.myBest.koKind === "ohko_roll";
      if (muFilter === "favorable") return row.myBest.maxPct >= row.oppBest.maxPct || row.myBest.koKind === "ohko";
      if (muFilter === "threat") return row.oppBest.koKind === "ohko" || row.oppBest.maxPct >= 80;
      return true;
    });
    const stabCov = computeStabCoverage(sp.types, ctx.typeChart);
    const koCls = (k) => (k === "ohko" ? "is-ohko" : k === "ohko_roll" || k === "twohko" ? "is-twohko" : k === "immune" ? "is-imm" : "is-chip");
    const goodList = meta?.goodVs || [];
    const badList = meta?.badVs || [];

    bodyHtml = `
      <div class="ch-matchups-layout">
        <div class="ch-panel">
          <div class="ch-panel-head">
            <div>
              <h3 class="ch-panel-title">${_chvEsc((sp.displayEs || sp.name).toUpperCase())} CONTRA EL META</h3>
              <p class="card-desc">Simulación Nv. 50 (${ch.doubles !== false ? "Dobles" : "Individuales"}) · clic en una fila para abrirla en Calc. 1v1</p>
            </div>
            <div class="ch-panel-actions">
              <button type="button" class="mini-btn ${ch.doubles !== false ? "active" : ""}" id="btn-ch-mu-doubles">Dobles</button>
              <button type="button" class="mini-btn ${ch.doubles === false ? "active" : ""}" id="btn-ch-mu-singles">1v1</button>
            </div>
          </div>

          <div class="ch-mu-kpis">
            <div class="ch-mu-kpi"><span>OHKOs</span><strong>${mu.summary.ohkos} <small>/ ${mu.summary.total}</small></strong></div>
            <div class="ch-mu-kpi"><span>2HKOs</span><strong>${mu.summary.twoHkos} <small>/ ${mu.summary.total}</small></strong></div>
            <div class="ch-mu-kpi"><span>Aguanta 1 golpe</span><strong>${mu.summary.survives} <small>/ ${mu.summary.total}</small></strong></div>
            <div class="ch-mu-kpi"><span>Supera en Vel.</span><strong>${mu.summary.outspeeds} <small>/ ${mu.summary.total}</small></strong></div>
          </div>

          <div class="ch-mu-filter-bar">
            <div class="ch-seg-pills">
              <button type="button" class="mini-btn ${muFilter === "all" ? "active" : ""}" data-ch-mu-filter="all">Todos (${mu.rows.length})</button>
              <button type="button" class="mini-btn ${muFilter === "ohko" ? "active" : ""}" data-ch-mu-filter="ohko">OHKO</button>
              <button type="button" class="mini-btn ${muFilter === "favorable" ? "active" : ""}" data-ch-mu-filter="favorable">Favorables</button>
              <button type="button" class="mini-btn ${muFilter === "threat" ? "active" : ""}" data-ch-mu-filter="threat">Amenazas</button>
            </div>
            <input type="text" id="ch-mu-search" class="text-input ch-input ch-mu-search-inp" value="${_chvEsc(ch.muQuery || "")}" placeholder="Filtrar rival…" autocomplete="off" />
          </div>

          <div class="ch-table-scroll">
            <table class="ch-mu-table">
              <thead>
                <tr>
                  <th>Rival · uso</th>
                  <th>Tu mejor movimiento</th>
                  <th>Mejor movimiento rival</th>
                  <th>1.º</th>
                </tr>
              </thead>
              <tbody>
                ${filteredMuRows.length ? filteredMuRows
                  .map(
                    (row) => `
                  <tr class="ch-mu-row" data-ch-calc-vs="${_chvEsc(row.oppId)}">
                    <td>
                      <div class="ch-mu-opp">
                        <img data-ch-sp="${_chvEsc(row.oppId)}" alt="" class="ch-mini-sprite" />
                        <div><strong>${_chvEsc(row.oppName)}</strong><small class="dd-sub">${row.oppUsage.toFixed(0)}%</small></div>
                      </div>
                    </td>
                    <td>
                      <div class="ch-dmg-cell">
                        <div class="ch-dmg-head"><span class="ch-ko-badge ${koCls(row.myBest.koKind)}">${_chvEsc(row.myBest.koBadge)}</span><span>${_chvEsc(row.myBest.moveName)}</span><strong class="ch-pct-val">${row.myBest.minPct}–${row.myBest.maxPct}%</strong></div>
                        <div class="ch-dmg-bar"><span class="ch-dmg-fill is-me" style="width:${Math.min(100, row.myBest.maxPct)}%"></span></div>
                      </div>
                    </td>
                    <td>
                      <div class="ch-dmg-cell">
                        <div class="ch-dmg-head"><span class="ch-ko-badge ${koCls(row.oppBest.koKind)}">${_chvEsc(row.oppBest.koBadge)}</span><span>${_chvEsc(row.oppBest.moveName)}</span><strong class="ch-pct-val">${row.oppBest.minPct}–${row.oppBest.maxPct}%</strong></div>
                        <div class="ch-dmg-bar"><span class="ch-dmg-fill is-opp" style="width:${Math.min(100, row.oppBest.maxPct)}%"></span></div>
                      </div>
                    </td>
                    <td><span class="ch-first-badge is-${row.first}">${row.first === "me" ? "Tú" : row.first === "opp" ? "Rival" : "Empate"}</span></td>
                  </tr>`
                  )
                  .join("") : `<tr><td colspan="4" class="dd-sub" style="padding:14px">Sin enfrentamientos para este filtro.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <aside class="ch-panel ch-h2h-panel">
          <h3 class="ch-panel-title">CARA A CARA</h3>
          <div class="ch-h2h-sec-title is-good">Destaca contra</div>
          ${goodList.length
            ? goodList.map((g) => `<button type="button" class="ch-h2h-row is-good" data-ch-select-mon="${_chvEsc(g.id)}"><img data-ch-sp="${_chvEsc(g.id)}" alt="" class="ch-mini-sprite" /><div><strong>${_chvEsc(ctx.byId.get(g.id)?.displayEs || g.id)}</strong><small>${g.games} partidas</small></div><span class="ch-pct-val">${g.winrate}% vict.</span></button>`).join("")
            : `<p class="card-desc">Usa las filas de la izquierda para analizar cruces.</p>`}
          <div class="ch-h2h-sec-title is-bad" style="margin-top:12px">Sufre contra</div>
          ${badList.length
            ? badList.map((g) => `<button type="button" class="ch-h2h-row is-bad" data-ch-select-mon="${_chvEsc(g.id)}"><img data-ch-sp="${_chvEsc(g.id)}" alt="" class="ch-mini-sprite" /><div><strong>${_chvEsc(ctx.byId.get(g.id)?.displayEs || g.id)}</strong><small>${g.games} partidas</small></div><span class="ch-pct-val">${g.winrate}% vict.</span></button>`).join("")
            : `<p class="card-desc">Sin desventajas destacadas registradas.</p>`}
        </aside>
      </div>

      <div class="two-col-grid" style="margin-top:14px">
        <div class="ch-panel">
          <h3 class="ch-panel-title">DAÑO RECIBIDO</h3>
          <div class="ch-def-groups">${renderDefGroups(false)}</div>
        </div>
        <div class="ch-panel">
          <h3 class="ch-panel-title">COBERTURA STAB <span class="dd-sub">· Supereficaz vs. ${stabCov.superEffective.length} · Resistido por ${stabCov.resisted.length + stabCov.immune.length}</span></h3>
          <div class="ch-def-groups">
            <div class="ch-def-row"><span class="ch-mult-badge is-x05">2×</span><div class="ch-def-chips">${stabCov.superEffective.map((t) => _chvTypeBadge(t, true)).join("") || "—"}</div></div>
            <div class="ch-def-row"><span class="ch-mult-badge is-x2">½×</span><div class="ch-def-chips">${stabCov.resisted.map((t) => _chvTypeBadge(t, true)).join("") || "—"}</div></div>
            ${stabCov.immune.length ? `<div class="ch-def-row"><span class="ch-mult-badge is-x0">0×</span><div class="ch-def-chips">${stabCov.immune.map((t) => _chvTypeBadge(t, true)).join("")}</div></div>` : ""}
            <div class="ch-def-row"><span class="ch-mult-badge is-x1">1×</span><div class="ch-def-chips">${stabCov.neutral.map((t) => _chvTypeBadge(t, true)).join("") || "—"}</div></div>
          </div>
        </div>
      </div>
    `;
  } else if (pSub === "stats") {
    const tiers = computeChampionsSpeedTiers(sp, CHAMPIONS_META_POKEMON, ctx.byId);
    const commonSpreads = meta?.spreads || [];

    bodyHtml = `
      <div class="ch-stats-3col">
        <div class="ch-panel">
          <div class="ch-panel-head">
            <h3 class="ch-panel-title">CALCULADORA NV. 50</h3>
            <div class="ch-panel-actions">
              <select id="ch-stats-nature" class="select-input ch-select">
                ${NATURES.map((n) => `<option value="${n.id}" ${n.id === activeNature ? "selected" : ""}>${_chvEsc(n.es)} (${_chvEsc(_chvNatDiffText(n.id))})</option>`).join("")}
              </select>
              <button type="button" class="mini-btn" id="btn-ch-stats-meta" title="Restaurar reparto meta oficial">★ Meta</button>
              <button type="button" class="mini-btn" id="btn-ch-stats-reset" title="Resetear SP a 0">↺ 0 SP</button>
            </div>
          </div>

          <div class="ch-presets-row">
            <button type="button" class="mini-btn" data-ch-sp-preset="phys_fast">Of. Fís 32/32</button>
            <button type="button" class="mini-btn" data-ch-sp-preset="spa_fast">Of. Esp 32/32</button>
            <button type="button" class="mini-btn" data-ch-sp-preset="bulky_phys">Bulky Def</button>
            <button type="button" class="mini-btn" data-ch-sp-preset="bulky_spa">Bulky DfE</button>
          </div>

          ${commonSpreads.length ? `<div class="ch-spreads-list" style="margin-bottom:10px">${commonSpreads.slice(0, 3).map((s) => `<button type="button" class="ch-spread-btn" data-ch-apply-spread='${_chvEsc(JSON.stringify(s))}'><span class="ch-spread-nat">${_chvEsc(NATURES[s.nature]?.es || "")}</span><span class="ch-spread-vals">${_CHV_STAT_ROWS.map((r) => `<b style="color:${s.sp[r.key] > 0 ? r.color : "var(--text-dim)"}">${s.sp[r.key]}</b>`).join(" · ")}</span><span class="ch-pct-val">${s.pct}%</span></button>`).join("")}</div>` : ""}

          <div class="ch-sp-sliders">
            ${_CHV_STAT_ROWS.map((r) => {
              const baseVal = Number(sp.stats?.[r.key]) || 0;
              const curSp = activeStats6.sp[r.key];
              const finalVal = activeStats6[r.key];
              const minVal = r.key === "hp" ? (baseVal === 1 ? 1 : baseVal + 75) : Math.floor((baseVal + 20) * 0.9);
              const maxVal = r.key === "hp" ? (baseVal === 1 ? 1 : baseVal + 32 + 75) : Math.floor((baseVal + 32 + 20) * 1.1);
              return `
                <div class="ch-sp-row">
                  <span class="ch-bstat-lbl" style="color:${r.color}">${r.label}</span>
                  <span class="ch-sp-base">${baseVal}</span>
                  <input type="range" min="0" max="${CHAMPIONS_MAX_SP}" value="${curSp}" class="ch-sp-range" data-ch-sp-slider="${r.key}" />
                  <div class="ch-sp-stepper">
                    <button type="button" class="ch-step-btn" data-ch-sp-step="${r.key}" data-delta="-1">−</button>
                    <span>${curSp}</span>
                    <button type="button" class="ch-step-btn" data-ch-sp-step="${r.key}" data-delta="1">+</button>
                  </div>
                  <strong class="ch-sp-final">${finalVal}</strong>
                  <small class="ch-sp-range-txt">${minVal}–${maxVal}</small>
                </div>
              `;
            }).join("")}
          </div>
          <div class="ch-sp-footer">
            <span>Total Base: <strong>${sp.bst}</strong></span>
            <span>Quedan <strong>${activeStats6.spLeft}</strong> de ${CHAMPIONS_TOTAL_SP} puntos</span>
            <span>Total Nv. 50: <strong>${activeStats6.total}</strong></span>
          </div>
          <div style="margin-top:10px;display:flex;justify-content:flex-end">
            <button type="button" class="btn btn-primary btn-sm" id="btn-ch-stats-to-builder">${rfIcon("builder", "rf-ico-sm")}<span>Guardar en Constructor</span></button>
          </div>
        </div>

        <div class="ch-panel">
          <h3 class="ch-panel-title">VELOCIDAD AL NV. 50</h3>
          <div class="ch-spe-stack">
            <div class="ch-spe-card"><span>Vel. máx. (32 pts, +Vel)</span><strong>${speBench.maxPlus.val}</strong><small>×1.5 ${speBench.maxPlus.x15} · ×2 ${speBench.maxPlus.x2}</small></div>
            <div class="ch-spe-card"><span>Máx. neutra (32 pts)</span><strong>${speBench.maxNeutral.val}</strong><small>×1.5 ${speBench.maxNeutral.x15} · ×2 ${speBench.maxNeutral.x2}</small></div>
            <div class="ch-spe-card"><span>Sin inversión (0 pts)</span><strong>${speBench.uninvested.val}</strong><small>×1.5 ${speBench.uninvested.x15} · ×2 ${speBench.uninvested.x2}</small></div>
            <div class="ch-spe-card"><span>Vel. mín. (0 pts, −Vel)</span><strong>${speBench.min.val}</strong><small>×1.5 ${speBench.min.x15} · ×2 ${speBench.min.x2}</small></div>
          </div>
        </div>

        <div class="ch-panel">
          <h3 class="ch-panel-title">NIVEL DE VELOCIDAD (Base ${tiers.targetBase})</h3>
          <div class="ch-speed-hist">
            ${tiers.buckets
              .map((b, i) => {
                const hPct = Math.max(4, Math.round((b.count / tiers.maxBucket) * 100));
                const isTarget = i === tiers.targetBucketIdx;
                const isSlower = i < tiers.targetBucketIdx;
                return `<div class="ch-hist-col ${isTarget ? "is-target" : isSlower ? "is-slower" : ""}" title="${b.min}–${b.max}: ${b.count} especies">
                  ${isTarget ? `<img data-ch-sp="${_chvEsc(sp.id)}" alt="" class="ch-hist-sprite" />` : ""}
                  <span class="ch-hist-bar" style="height:${b.count ? hPct : 4}%"></span>
                </div>`;
              })
              .join("")}
          </div>
          <div class="ch-hist-axis"><span>0</span><span>50</span><span>100</span><span>150</span><span>200</span></div>
          <p class="ch-tier-summary">Más rápido que <strong>${tiers.fasterCount}</strong> (${tiers.fasterPct}%) · Más lento que <strong>${tiers.slowerCount}</strong> · Empata con <strong>${tiers.tiedCount}</strong></p>
          <div class="ch-tier-list">
            ${tiers.above.map((e) => `<button type="button" class="ch-tier-row" data-ch-select-mon="${_chvEsc(e.id)}"><span class="ch-tier-base">${e.baseSpe}</span><img data-ch-sp="${_chvEsc(e.id)}" alt="" class="ch-mini-sprite" /><span>${_chvEsc(e.nameEs)}</span><strong>${e.maxSpe}</strong></button>`).join("")}
            <div class="ch-tier-row is-self"><span class="ch-tier-base">${tiers.targetBase}</span><img data-ch-sp="${_chvEsc(sp.id)}" alt="" class="ch-mini-sprite" /><strong>${_chvEsc(sp.displayEs || sp.name)}</strong><strong>${tiers.targetMax}</strong></div>
            ${(tiers.tied || []).map((e) => `<button type="button" class="ch-tier-row" data-ch-select-mon="${_chvEsc(e.id)}"><span class="ch-tier-base">${e.baseSpe}</span><img data-ch-sp="${_chvEsc(e.id)}" alt="" class="ch-mini-sprite" /><span>${_chvEsc(e.nameEs)} <span class="ch-tier-tie-tag">Empate</span></span><strong>${e.maxSpe}</strong></button>`).join("")}
            ${tiers.below.map((e) => `<button type="button" class="ch-tier-row" data-ch-select-mon="${_chvEsc(e.id)}"><span class="ch-tier-base">${e.baseSpe}</span><img data-ch-sp="${_chvEsc(e.id)}" alt="" class="ch-mini-sprite" /><span>${_chvEsc(e.nameEs)}</span><strong>${e.maxSpe}</strong></button>`).join("")}
          </div>
        </div>
      </div>
    `;
  } else if (pSub === "teams") {
    const teamFilter = ch.teamFilter || "all";
    const list = CHAMPIONS_TEAMS.filter((t) => {
      if (teamFilter === "featured" && !t.featured) return false;
      if (teamFilter === "this" && !t.mons.some((m) => m.speciesId === sp.id)) return false;
      return true;
    });
    bodyHtml = `
      <div class="ch-panel">
        <div class="ch-panel-head">
          <h3 class="ch-panel-title">EQUIPOS DE TORNEO · Reglamento M-D</h3>
          <div class="ch-panel-actions">
            <button type="button" class="mini-btn ${teamFilter === "all" ? "active" : ""}" data-ch-team-filter="all">Todos (${CHAMPIONS_TEAMS.length})</button>
            <button type="button" class="mini-btn ${teamFilter === "this" ? "active" : ""}" data-ch-team-filter="this">Con ${_chvEsc(sp.name)}</button>
            <button type="button" class="mini-btn ${teamFilter === "featured" ? "active" : ""}" data-ch-team-filter="featured">Destacados</button>
          </div>
        </div>
        <div class="ch-teams-grid">
          ${list
            .map(
              (t) => `
            <article class="ch-team-card">
              <div class="ch-team-card-head">
                <span class="ch-rank-pill">${_chvEsc(t.badge)}</span>
                <strong>${_chvEsc(t.player)}</strong>
                <span class="dd-sub">${_chvEsc(t.record)}</span>
                <span class="dd-sub" style="margin-left:auto">${_chvEsc(t.date)}</span>
              </div>
              <div class="ch-team-sprites">
                ${t.mons
                  .map(
                    (m) =>
                      `<span class="ch-team-slot ${m.speciesId === sp.id ? "is-highlight" : ""}" title="${_chvEsc(ctx.byId.get(m.speciesId)?.name || m.speciesId)}"><img data-ch-sp="${_chvEsc(m.speciesId)}" alt="" class="ch-mini-sprite" /></span>`
                  )
                  .join("")}
              </div>
              <div class="ch-team-card-foot">
                <small class="dd-sub">${_chvEsc(t.event)}</small>
                <button type="button" class="mini-btn" data-ch-import-team="${_chvEsc(t.id)}">${rfIcon("import", "rf-ico-sm")}<span>Cargar en Constructor</span></button>
              </div>
            </article>`
            )
            .join("") || `<p class="card-desc">No hay equipos registrados para este filtro.</p>`}
        </div>
      </div>
    `;
  } else if (pSub === "moves") {
    const moveRows = (meta?.moves || []).map((m) => ({ ...m, mv: ctx.movesById.get(m.id) })).filter((x) => x.mv);
    bodyHtml = `
      <div class="ch-panel">
        <h3 class="ch-panel-title">MOVIMIENTOS PRINCIPALES DE ${_chvEsc((sp.displayEs || sp.name).toUpperCase())}</h3>
        <div class="ch-table-scroll">
          <table class="ch-db-table">
            <thead><tr><th>Movimiento</th><th>Tipo / Cat.</th><th>Uso</th><th>Pot.</th><th>Prec.</th><th>PP</th></tr></thead>
            <tbody>
              ${moveRows.length
                ? moveRows.map(({ mv, pct }) => `<tr><td><strong>${_chvEsc(mv.nameEs || mv.name)}</strong> <small class="dd-sub">${_chvEsc(mv.name)}</small></td><td>${_chvTypeBadge(mv.type, true)} <span class="ch-cat-tag">${mv.cat === "Physical" ? "Fís." : mv.cat === "Special" ? "Esp." : "Est."}</span></td><td><div class="ch-inline-bar">${_chvSegBar(pct, 10, "is-amber")}<strong>${pct}%</strong></div></td><td>${mv.power || "—"}</td><td>${mv.acc === true ? "—" : `${mv.acc}%`}</td><td>${mv.pp || "—"}</td></tr>`).join("")
                : `<tr><td colspan="6" class="dd-sub">Explora el catálogo completo en la pestaña Movimientos.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  return `
    ${ch.showRoster ? _chvRenderPokemonRoster(ctx) : ""}
    <div class="ch-profile-hero">
      <div class="ch-hero-sky">
        <div class="ch-hero-topbar">
          <div class="ch-hero-nav-group">
            <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-toggle-roster">${ch.showRoster ? "▲ Ocultar lista" : `${rfIcon("list", "rf-ico-sm")}<span>Lista</span>`}</button>
            <div class="ch-hero-nav-btns">
              <button type="button" class="mini-btn" id="btn-ch-prev-mon" title="Anterior en ranking meta" aria-label="Pokémon anterior">‹</button>
              <button type="button" class="mini-btn" id="btn-ch-next-mon" title="Siguiente en ranking meta" aria-label="Siguiente Pokémon">›</button>
            </div>
            <div class="ch-hero-quicksearch">
              <input type="text" id="ch-hero-quicksearch" class="text-input ch-input" placeholder="Saltar a Pokémon / Mega…" autocomplete="off" />
              <div id="ch-hero-quickdd" class="search-dropdown ch-hero-quickdd hidden"></div>
            </div>
          </div>
          <div class="ch-form-pills">${formPills}</div>
          <span class="ch-reg-badge">Reglamento M-D</span>
        </div>

        <div class="ch-hero-grid">
          <div class="ch-hero-sprite-col">
            <img data-ch-sp="${_chvEsc(sp.id)}" data-ch-big="1" alt="${_chvEsc(sp.name)}" class="ch-hero-sprite" />
            <div class="ch-pedestal" aria-hidden="true"></div>
          </div>

          <div class="ch-hero-center">
            <h1 class="ch-hero-name">${_chvEsc((sp.displayEs || sp.name).toUpperCase())}</h1>
            <div class="ch-hero-types-row">
              ${(sp.types || []).map((t) => _chvTypeBadge(t)).join("")}
              <span class="ch-dex-tag">N.º ${String(sp.num).padStart(3, "0")}</span>
            </div>
            <div class="ch-hero-kpis">
              <div class="ch-hero-kpi"><strong>${meta ? `${meta.usage}%` : "—"}</strong><span>Uso en equipos<small>${rankLabel}</small></span></div>
              <div class="ch-hero-kpi"><strong>${meta ? `${meta.winrate}%` : "—"}</strong><span>Victorias<small>${meta ? `${meta.matches.toLocaleString("es-ES")} partidas` : "Sin datos"}</small></span></div>
            </div>
            <div class="ch-hero-cards-2">
              <div class="ch-hero-subcard">
                <div class="ch-hero-subcard-title">DAÑO RECIBIDO</div>
                <div class="ch-def-groups">${renderDefGroups(true)}</div>
              </div>
              <div class="ch-hero-subcard">
                <div class="ch-hero-subcard-title">HABILIDADES <small>Reglamento M-D</small></div>
                ${abilitiesBlock}
              </div>
            </div>
          </div>

          <div class="ch-hero-stats-col">
            <div class="ch-hero-subcard">
              <div class="ch-hero-subcard-title">STATS BASE <span>Total <strong>${sp.bst}</strong></span></div>
              <div class="ch-bstats-list">${baseStatsHtml}</div>
              <div class="ch-hero-subcard-title" style="margin-top:10px"><span>${rfIcon("speed", "rf-ico-sm")} Velocidad al Nv. 50</span></div>
              <div class="ch-hero-spe-grid">
                <div><strong>${speBench.min.val}</strong><small>Vel. mín.</small></div>
                <div><strong>${speBench.uninvested.val}</strong><small>Sin inv.</small></div>
                <div><strong>${speBench.maxNeutral.val}</strong><small>Máx. neutra</small></div>
                <div><strong>${speBench.maxPlus.val}</strong><small>Vel. máx.</small></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="ch-horizon-ground" aria-hidden="true"></div>
    </div>

    <div class="ch-subtabs-bar" role="tablist">${subTabsHtml}</div>
    ${bodyHtml}
  `;
}

function _chvRenderAbilitiesView(ctx) {
  const ch = ctx.ch;
  const f = ch.abFilters || { q: "", roles: [], types: [], mega: "all", reg: "", sort: "usage" };
  const all = ctx.abilitiesIndex || [];
  const roleCounts = new Map();
  const typeCounts = new Map();
  let megaCount = 0;
  let nonMegaCount = 0;
  for (const ab of all) {
    for (const r of ab.roles) roleCounts.set(r, (roleCounts.get(r) || 0) + 1);
    for (const t of ab.types) typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
    if (ab.hasMegaUser) megaCount++;
    else nonMegaCount++;
  }

  const qNorm = String(f.q || "").trim().toLowerCase();
  const filtered = all.filter((ab) => {
    if (qNorm && !`${ab.name} ${ab.nameEs} ${ab.descEs} ${ab.users.map((u) => u.name).join(" ")}`.toLowerCase().includes(qNorm)) return false;
    if (f.roles.length && !f.roles.every((r) => ab.roles.includes(r))) return false;
    if (f.types.length && !f.types.some((t) => ab.types.includes(t))) return false;
    if (f.mega === "mega" && !ab.hasMegaUser) return false;
    if (f.mega === "nomg" && ab.onlyMega) return false;
    if (f.reg && ab.reg !== f.reg) return false;
    return true;
  });
  filtered.sort((a, b) => (f.sort === "name" ? a.name.localeCompare(b.name) : b.usage - a.usage || a.name.localeCompare(b.name)));

  return `
    ${_chvHorizonBar(rfIcon("abilities", "rf-ico-lg"), "HABILIDADES", "Base competitiva de Pokémon Champions con roles, tipos y uso real", _chvDbQuickNav("abilities"))}
    <div class="ch-db-layout">
      <aside class="ch-panel ch-filter-rail">
        <div class="ch-filter-group">
          <div class="ch-filter-title">ROL</div>
          ${CHAMPIONS_ABILITY_ROLES.map((r) => `<label class="ch-filter-chk"><input type="checkbox" data-ch-ab-role="${r.id}" ${f.roles.includes(r.id) ? "checked" : ""} /><span>${r.icon} ${_chvEsc(r.label)}</span><small>${roleCounts.get(r.id) || 0}</small></label>`).join("")}
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">TIPO DE POKÉMON</div>
          <div class="ch-type-filter-grid">
            ${TYPES_ORDER.map((t) => `<button type="button" class="ch-type-fbtn ${f.types.includes(t) ? "active" : ""}" data-ch-ab-type="${t}" style="--tc:${TYPE_META[t].color}"><span>${TYPE_META[t].es}</span><small>${typeCounts.get(t) || 0}</small></button>`).join("")}
          </div>
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">MEGAEVOLUCIÓN</div>
          <div class="ch-seg-pills">
            <button type="button" class="mini-btn ${f.mega === "all" ? "active" : ""}" data-ch-ab-mega="all">Todos</button>
            <button type="button" class="mini-btn ${f.mega === "mega" ? "active" : ""}" data-ch-ab-mega="mega">Megas (${megaCount})</button>
            <button type="button" class="mini-btn ${f.mega === "nomg" ? "active" : ""}" data-ch-ab-mega="nomg">Sin Mega (${nonMegaCount})</button>
          </div>
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">AÑADIDA EN</div>
          <div class="ch-seg-pills">
            <button type="button" class="mini-btn ${!f.reg ? "active" : ""}" data-ch-ab-reg="">Todas</button>
            ${CHAMPIONS_REGULATIONS.map((r) => `<button type="button" class="mini-btn ${f.reg === r.id ? "active" : ""}" data-ch-ab-reg="${r.id}">${r.id}</button>`).join("")}
          </div>
        </div>
      </aside>

      <section class="ch-panel">
        <div class="ch-db-toolbar">
          <input type="text" id="ch-ab-search" class="text-input ch-input" value="${_chvEsc(f.q || "")}" placeholder="Habilidad, efecto o Pokémon…" autocomplete="off" />
          <span class="meta-pill">${filtered.length} habilidades</span>
          ${
            (() => {
              const cnt = (f.q ? 1 : 0) + f.roles.length + f.types.length + (f.mega && f.mega !== "all" ? 1 : 0) + (f.reg ? 1 : 0);
              return cnt > 0 ? `<button type="button" class="mini-btn ch-clear-filters-btn" id="btn-ch-ab-clear">✕ Limpiar (${cnt})</button>` : "";
            })()
          }
          <select id="ch-ab-sort" class="select-input ch-select">
            <option value="usage" ${f.sort === "usage" ? "selected" : ""}>↕ Uso</option>
            <option value="name" ${f.sort === "name" ? "selected" : ""}>↕ Nombre</option>
          </select>
        </div>
        <div class="ch-table-scroll">
          <table class="ch-db-table">
            <thead><tr><th>Habilidad</th><th>Pokémon</th><th>Uso</th></tr></thead>
            <tbody>
              ${filtered
                .slice(0, 100)
                .map((ab) => {
                  const roleMeta = CHAMPIONS_ABILITY_ROLES.find((x) => x.id === ab.roles[0]);
                  const extra = Math.max(0, ab.users.length - 6);
                  return `<tr>
                    <td>
                      <div class="ch-db-name-row"><span>${roleMeta?.icon || "✨"}</span><div><strong>${_chvEsc(ab.name)}</strong> ${ab.reg === "M-D" ? `<span class="ch-new-pill">Nuevo</span>` : ""} <small class="dd-sub">${_chvEsc(ab.nameEs)}</small><div class="ch-db-desc">${_chvEsc(ab.descEs)}</div></div></div>
                    </td>
                    <td><div class="ch-users-row">${ab.users.slice(0, 6).map((u) => `<button type="button" class="ch-user-icon" data-ch-select-mon="${_chvEsc(u.id)}" title="${_chvEsc(u.name)}"><img data-ch-sp="${_chvEsc(u.id)}" alt="" class="ch-mini-sprite" /></button>`).join("")}${extra ? `<span class="ch-more-pill">+${extra}</span>` : ""}</div></td>
                    <td><div class="ch-usage-cell"><strong>${ab.usage.toFixed(1)}%</strong>${_chvSegBar(Math.min(100, ab.usage * 1.6), 10, ab.usage >= 25 ? "is-ok" : "is-amber")}</div></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function _chvRenderItemsView(ctx) {
  const ch = ctx.ch;
  const f = ch.itFilters || { q: "", cat: "all", types: [], effects: [], vp: "", sort: "usage" };
  const all = ctx.itemsIndex || [];
  const catCounts = { all: all.length, held: 0, berry: 0, mega: 0 };
  const effCounts = new Map();
  const typeCounts = new Map();
  for (const it of all) {
    if (catCounts[it.category] !== undefined) catCounts[it.category]++;
    for (const e of it.effects) effCounts.set(e, (effCounts.get(e) || 0) + 1);
    for (const t of it.types) typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
  }
  const qNorm = String(f.q || "").trim().toLowerCase();
  const filtered = all.filter((it) => {
    if (f.cat !== "all" && it.category !== f.cat) return false;
    if (qNorm && !`${it.name} ${it.nameEs} ${it.descEs}`.toLowerCase().includes(qNorm)) return false;
    if (f.types.length && !f.types.some((t) => it.types.includes(t))) return false;
    if (f.effects.length && !f.effects.every((e) => it.effects.includes(e))) return false;
    if (f.vp && it.vpTag !== f.vp) return false;
    return true;
  });
  filtered.sort((a, b) => {
    if (f.sort === "name") return a.name.localeCompare(b.name);
    if (f.sort === "vp") return a.vp - b.vp || b.usage - a.usage;
    return b.usage - a.usage || a.name.localeCompare(b.name);
  });

  const vpOpts = ["Gratis", "400 VP", "700 VP", "1000 VP", "2000 VP", "Z-A"];
  return `
    ${_chvHorizonBar(rfIcon("items", "rf-ico-lg"), "OBJETOS", "Objetos equipados, bayas, megapiedras y costes en Puntos de Victoria (VP)", _chvDbQuickNav("items"))}
    <div class="ch-db-layout">
      <aside class="ch-panel ch-filter-rail">
        <div class="ch-filter-group">
          <div class="ch-filter-title">TIPO</div>
          <div class="ch-type-filter-grid">
            ${TYPES_ORDER.map((t) => `<button type="button" class="ch-type-fbtn ${f.types.includes(t) ? "active" : ""}" data-ch-it-type="${t}" style="--tc:${TYPE_META[t].color}"><span>${TYPE_META[t].es}</span><small>${typeCounts.get(t) || 0}</small></button>`).join("")}
          </div>
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">EFECTO</div>
          ${CHAMPIONS_ITEM_EFFECTS.map((e) => `<label class="ch-filter-chk"><input type="checkbox" data-ch-it-eff="${e.id}" ${f.effects.includes(e.id) ? "checked" : ""} /><span>${e.icon} ${_chvEsc(e.label)}</span><small>${effCounts.get(e.id) || 0}</small></label>`).join("")}
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">DISPONIBILIDAD (VP)</div>
          <div class="ch-seg-pills">
            <button type="button" class="mini-btn ${!f.vp ? "active" : ""}" data-ch-it-vp="">Todos</button>
            ${vpOpts.map((v) => `<button type="button" class="mini-btn ${f.vp === v ? "active" : ""}" data-ch-it-vp="${v}">${v}</button>`).join("")}
          </div>
        </div>
      </aside>

      <section class="ch-panel">
        <div class="ch-db-toolbar">
          <input type="text" id="ch-it-search" class="text-input ch-input" value="${_chvEsc(f.q || "")}" placeholder="Buscar por nombre, efecto o Pokémon…" autocomplete="off" />
          <div class="ch-seg-pills">
            <button type="button" class="mini-btn ${f.cat === "all" ? "active" : ""}" data-ch-it-cat="all">Todos (${catCounts.all})</button>
            <button type="button" class="mini-btn ${f.cat === "held" ? "active" : ""}" data-ch-it-cat="held">Equip. (${catCounts.held})</button>
            <button type="button" class="mini-btn ${f.cat === "berry" ? "active" : ""}" data-ch-it-cat="berry">Bayas (${catCounts.berry})</button>
            <button type="button" class="mini-btn ${f.cat === "mega" ? "active" : ""}" data-ch-it-cat="mega">Megas (${catCounts.mega})</button>
          </div>
          ${
            (() => {
              const cnt = (f.q ? 1 : 0) + (f.cat && f.cat !== "all" ? 1 : 0) + f.types.length + f.effects.length + (f.vp ? 1 : 0);
              return cnt > 0 ? `<button type="button" class="mini-btn ch-clear-filters-btn" id="btn-ch-it-clear">✕ Limpiar (${cnt})</button>` : "";
            })()
          }
          <select id="ch-it-sort" class="select-input ch-select">
            <option value="usage" ${f.sort === "usage" ? "selected" : ""}>↕ Uso</option>
            <option value="vp" ${f.sort === "vp" ? "selected" : ""}>↕ Coste VP</option>
            <option value="name" ${f.sort === "name" ? "selected" : ""}>↕ Nombre</option>
          </select>
        </div>
        <div class="ch-table-scroll">
          <table class="ch-db-table">
            <thead><tr><th>Objeto</th><th>Llevado por</th><th>Uso</th></tr></thead>
            <tbody>
              ${filtered
                .slice(0, 100)
                .map((it) => {
                  const vpCls = it.vpTag === "Gratis" ? "is-free" : it.vpTag === "Z-A" ? "is-za" : "is-vp";
                  const extra = Math.max(0, it.users.length - 5);
                  return `<tr>
                    <td>
                      <div class="ch-db-name-row">${_chvItemIconHtml(it.id, ctx.itemsById, 28)}<div><strong>${_chvEsc(it.name)}</strong> ${it.reg === "M-D" ? `<span class="ch-new-pill">Nuevo</span>` : ""} <span class="ch-vp-pill ${vpCls}">${_chvEsc(it.vpTag)}</span> <small class="dd-sub">${_chvEsc(it.nameEs)}</small><div class="ch-db-desc">${_chvEsc(it.descEs)}</div></div></div>
                    </td>
                    <td><div class="ch-users-row">${it.users.slice(0, 5).map((u) => `<button type="button" class="ch-user-icon" data-ch-select-mon="${_chvEsc(u.id)}" title="${_chvEsc(u.name)}"><img data-ch-sp="${_chvEsc(u.id)}" alt="" class="ch-mini-sprite" /></button>`).join("")}${extra ? `<span class="ch-more-pill">+${extra}</span>` : ""}</div></td>
                    <td><div class="ch-usage-cell"><strong>${it.usage.toFixed(1)}%</strong>${_chvSegBar(Math.min(100, it.usage * 2), 10, it.usage >= 20 ? "is-amber" : "is-ok")}</div></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function _chvRenderMovesView(ctx) {
  const ch = ctx.ch;
  const f = ch.mvFilters || { q: "", types: [], cat: "", roles: [], mechs: [], sort: "usage" };
  const all = ctx.movesIndex || [];
  const typeCounts = new Map();
  const roleCounts = new Map();
  const mechCounts = new Map();
  for (const mv of all) {
    typeCounts.set(mv.type, (typeCounts.get(mv.type) || 0) + 1);
    for (const r of mv.roles) roleCounts.set(r, (roleCounts.get(r) || 0) + 1);
    for (const mc of mv.mechanics) mechCounts.set(mc, (mechCounts.get(mc) || 0) + 1);
  }

  const qNorm = String(f.q || "").trim().toLowerCase();
  const filtered = all.filter((mv) => {
    if (qNorm && !`${mv.name} ${mv.nameEs} ${mv.descEs}`.toLowerCase().includes(qNorm)) return false;
    if (f.types.length && !f.types.includes(mv.type)) return false;
    if (f.cat && mv.cat !== f.cat) return false;
    if (f.roles.length && !f.roles.every((r) => mv.roles.includes(r))) return false;
    if (f.mechs.length && !f.mechs.every((mc) => mv.mechanics.includes(mc))) return false;
    return true;
  });
  filtered.sort((a, b) => {
    if (f.sort === "power") return b.power - a.power || b.usage - a.usage;
    if (f.sort === "name") return a.name.localeCompare(b.name);
    return b.usage - a.usage || b.power - a.power;
  });

  return `
    ${_chvHorizonBar(rfIcon("moves", "rf-ico-lg"), "MOVIMIENTOS", "Tabla competitiva con roles tácticos, prioridad, mecánicas y uso en Champions", _chvDbQuickNav("moves"))}
    <div class="ch-db-layout">
      <aside class="ch-panel ch-filter-rail">
        <div class="ch-filter-group">
          <div class="ch-filter-title">TIPO</div>
          <div class="ch-type-filter-grid">
            ${TYPES_ORDER.map((t) => `<button type="button" class="ch-type-fbtn ${f.types.includes(t) ? "active" : ""}" data-ch-mv-type="${t}" style="--tc:${TYPE_META[t].color}"><span>${TYPE_META[t].es}</span><small>${typeCounts.get(t) || 0}</small></button>`).join("")}
          </div>
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">CATEGORÍA</div>
          <div class="ch-seg-pills">
            <button type="button" class="mini-btn ${!f.cat ? "active" : ""}" data-ch-mv-cat="">Todas</button>
            <button type="button" class="mini-btn ${f.cat === "Physical" ? "active" : ""}" data-ch-mv-cat="Physical">Físico</button>
            <button type="button" class="mini-btn ${f.cat === "Special" ? "active" : ""}" data-ch-mv-cat="Special">Especial</button>
            <button type="button" class="mini-btn ${f.cat === "Status" ? "active" : ""}" data-ch-mv-cat="Status">Estado</button>
          </div>
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">ROLES</div>
          ${CHAMPIONS_MOVE_ROLES.map((r) => `<label class="ch-filter-chk"><input type="checkbox" data-ch-mv-role="${r.id}" ${f.roles.includes(r.id) ? "checked" : ""} /><span>${r.icon} ${_chvEsc(r.label)}</span><small>${roleCounts.get(r.id) || 0}</small></label>`).join("")}
        </div>
        <div class="ch-filter-group">
          <div class="ch-filter-title">MECÁNICAS</div>
          ${CHAMPIONS_MOVE_MECHANICS.map((mc) => `<label class="ch-filter-chk"><input type="checkbox" data-ch-mv-mech="${mc.id}" ${f.mechs.includes(mc.id) ? "checked" : ""} /><span>${_chvEsc(mc.label)}</span><small>${mechCounts.get(mc.id) || 0}</small></label>`).join("")}
        </div>
      </aside>

      <section class="ch-panel">
        <div class="ch-db-toolbar">
          <input type="text" id="ch-mv-search" class="text-input ch-input" value="${_chvEsc(f.q || "")}" placeholder="Movimiento, efecto o Pokémon…" autocomplete="off" />
          <span class="meta-pill">${filtered.length} movimientos</span>
          ${
            (() => {
              const cnt = (f.q ? 1 : 0) + f.types.length + (f.cat ? 1 : 0) + f.roles.length + f.mechs.length;
              return cnt > 0 ? `<button type="button" class="mini-btn ch-clear-filters-btn" id="btn-ch-mv-clear">✕ Limpiar (${cnt})</button>` : "";
            })()
          }
          <select id="ch-mv-sort" class="select-input ch-select">
            <option value="usage" ${f.sort === "usage" ? "selected" : ""}>↕ Uso</option>
            <option value="power" ${f.sort === "power" ? "selected" : ""}>↕ Potencia</option>
            <option value="name" ${f.sort === "name" ? "selected" : ""}>↕ Nombre</option>
          </select>
        </div>
        <div class="ch-table-scroll">
          <table class="ch-db-table">
            <thead><tr><th>Movimiento</th><th>Uso</th><th>Lo usan</th><th>Efecto</th><th>Pot</th><th>Prec</th><th>PP</th><th>Obj</th><th></th></tr></thead>
            <tbody>
              ${filtered
                .slice(0, 100)
                .map((mv) => `<tr>
                  <td>
                    <div class="ch-mv-title-cell">
                      ${_chvTypeBadge(mv.type, true)}
                      <div><strong>${_chvEsc(mv.name)}</strong> ${mv.prio > 0 ? `<span class="ch-prio-pill">+${mv.prio}</span>` : ""} <small class="dd-sub">${_chvEsc(mv.nameEs)} · ${mv.cat === "Physical" ? "Fís." : mv.cat === "Special" ? "Esp." : "Est."}</small></div>
                    </div>
                  </td>
                  <td><div class="ch-usage-cell"><strong>${mv.usage.toFixed(1)}%</strong>${_chvSegBar(Math.min(100, mv.usage * 1.6), 8, "is-amber")}</div></td>
                  <td><div class="ch-users-row">${mv.users.slice(0, 4).map((u) => `<button type="button" class="ch-user-icon" data-ch-select-mon="${_chvEsc(u.id)}"><img data-ch-sp="${_chvEsc(u.id)}" alt="" class="ch-mini-sprite" /></button>`).join("")}</div></td>
                  <td class="ch-db-desc">${_chvEsc(mv.descEs)}</td>
                  <td>${mv.power ? `<div class="ch-pow-cell"><strong>${mv.power}</strong><span class="ch-usage-bar" style="width:44px"><span class="ch-usage-fill" style="width:${Math.min(100, (mv.power / 150) * 100)}%;background:${TYPE_META[mv.type]?.color || "#38bdf8"}"></span></span></div>` : "—"}</td>
                  <td>${mv.acc === true ? "—" : `${mv.acc}%`}</td>
                  <td>${mv.pp || "—"}</td>
                  <td><span class="ch-target-pill">${_chvEsc(mv.target)}</span></td>
                  <td>${mv.power > 0 && mv.cat !== "Status" ? `<button type="button" class="mini-btn" data-ch-mv-calc="${_chvEsc(mv.id)}" title="Probar en Calculadora 1v1">⚔️</button>` : ""}</td>
                </tr>`)
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function _chvRenderBuilderView(ctx) {
  const ch = ctx.ch;
  const teams = ch.teams || [];
  const activeIdx = Math.max(0, Math.min(teams.length - 1, ch.activeTeamIdx || 0));
  const team = teams[activeIdx] || { id: "default", name: "Mi equipo Champions", mons: [] };
  const activeSlot = Math.max(0, Math.min(5, ch.activeSlotIdx || 0));
  const slotMon = team.mons[activeSlot] || null;
  const pvSp = ctx.byId.get(ch.builderPreviewId || (slotMon ? slotMon.speciesId : "primarina")) || ctx.byId.get("primarina");
  const pvMeta = getChampionsMetaEntry(pvSp?.id);
  const pvDef = pvSp ? computeTypeDefenses(ctx.typeChart, pvSp.types) : {};
  const coverage = computeChampionsTeamCoverage(team.mons, ctx.byId, ctx.typeChart);

  const slotsHtml = Array.from({ length: 6 }, (_, i) => {
    const m = team.mons[i];
    const msp = m ? ctx.byId.get(m.speciesId) : null;
    const isAct = i === activeSlot;
    return `
      <div class="ch-b-slot ${isAct ? "active" : ""} ${m ? "is-filled" : ""}" data-ch-b-slot="${i}">
        <span class="ch-b-slot-num">${i + 1}</span>
        ${m && msp
          ? `<div class="ch-b-slot-ctrls">
               ${i > 0 ? `<button type="button" class="ch-b-slot-swap" data-ch-b-swap="${i}:${i - 1}" title="Mover a la izquierda">◀</button>` : ""}
               ${i < team.mons.length - 1 ? `<button type="button" class="ch-b-slot-swap" data-ch-b-swap="${i}:${i + 1}" title="Mover a la derecha">▶</button>` : ""}
               <button type="button" class="ch-b-slot-del" data-ch-b-del="${i}" title="Quitar">×</button>
             </div>
             <img data-ch-sp="${_chvEsc(msp.id)}" alt="" class="ch-b-slot-sprite" />
             <strong>${_chvEsc(msp.name)}</strong>
             <small>${_chvItemIconHtml(m.item, ctx.itemsById, 14)} ${_chvEsc(NATURES[m.nature]?.es || "")}</small>`
          : `<span class="ch-b-slot-empty">●</span><small>${isAct ? "Añadir Pokémon" : "Vacío"}</small>`}
      </div>
    `;
  }).join("");

  let mainLeftHtml = "";
  if (slotMon && !ch.builderForceAdd) {
    const msp = ctx.byId.get(slotMon.speciesId);
    const stats6 = calcChampionsStats6(msp?.stats, slotMon.sp, slotMon.nature);
    const abChoices = [...new Set([...(msp?.abilities || []).map((a) => a.name), ...(getChampionsMetaEntry(msp?.id)?.abilities || []).map((a) => a.name)])];
    const itemOpts = (ctx.itemsIndex || []).slice(0, 120);
    mainLeftHtml = `
      <div class="ch-panel">
        <div class="ch-panel-head">
          <div style="display:flex;align-items:center;gap:10px">
            <img data-ch-sp="${_chvEsc(msp?.id || "")}" alt="" class="ch-mini-sprite" style="width:48px;height:48px" />
            <div>
              <h3 class="ch-panel-title">${_chvEsc(msp?.displayEs || slotMon.speciesId)} · Ranura ${activeSlot + 1}</h3>
              <div class="ch-roster-types">${(msp?.types || []).map((t) => _chvTypeBadge(t, true)).join("")}</div>
            </div>
          </div>
          <div class="ch-panel-actions">
            <button type="button" class="mini-btn" id="btn-ch-b-slot-calc" title="Probar esta ranura en Calculadora 1v1">⚔️ Probar en Calc.</button>
            <button type="button" class="mini-btn" id="btn-ch-b-replace">${rfIcon("swap", "rf-ico-sm")}<span>Cambiar especie</span></button>
            <button type="button" class="mini-btn" id="btn-ch-b-apply-meta">${rfIcon("star", "rf-ico-sm")}<span>Set de torneo</span></button>
          </div>
        </div>

        <div class="ch-editor-grid">
          <label class="ib-field"><span>Objeto</span>
            <select class="select-input ch-select" id="ch-b-item">
              <option value="">(Ninguno)</option>
              ${slotMon.item && !itemOpts.some((it) => it.id === slotMon.item) ? `<option value="${_chvEsc(slotMon.item)}" selected>${_chvEsc(ctx.itemsById.get(slotMon.item)?.nameEs || slotMon.item)}</option>` : ""}
              ${itemOpts.map((it) => `<option value="${it.id}" ${slotMon.item === it.id ? "selected" : ""}>${_chvEsc(it.nameEs || it.name)} (${it.vpTag})</option>`).join("")}
            </select>
          </label>
          <label class="ib-field"><span>Habilidad</span>
            <select class="select-input ch-select" id="ch-b-ability">
              ${abChoices.map((ab) => `<option value="${_chvEsc(ab)}" ${slotMon.ability === ab ? "selected" : ""}>${_chvEsc(ab)}</option>`).join("")}
            </select>
          </label>
          <label class="ib-field"><span>Naturaleza</span>
            <select class="select-input ch-select" id="ch-b-nature">
              ${NATURES.map((n) => `<option value="${n.id}" ${Number(slotMon.nature) === n.id ? "selected" : ""}>${_chvEsc(n.es)} (${_chvEsc(_chvNatDiffText(n.id))})</option>`).join("")}
            </select>
          </label>
        </div>

        <div class="ch-editor-moves">
          ${[0, 1, 2, 3]
            .map((mi) => {
              const curMid = slotMon.moves?.[mi] || "";
              const quickMoves = (ctx.movesIndex || []).slice(0, 140);
              return `<label class="ib-field"><span>Mov. ${mi + 1}</span>
                <select class="select-input ch-select" data-ch-b-move="${mi}">
                  <option value="">(Vacío)</option>
                  ${curMid && !quickMoves.some((x) => x.id === curMid) ? `<option value="${_chvEsc(curMid)}" selected>${_chvEsc(ctx.movesById.get(curMid)?.nameEs || curMid)}</option>` : ""}
                  ${quickMoves.map((mv) => `<option value="${mv.id}" ${curMid === mv.id ? "selected" : ""}>${_chvEsc(mv.nameEs || mv.name)} (${TYPE_META[mv.type]?.es || mv.type})</option>`).join("")}
                </select></label>`;
            })
            .join("")}
        </div>

        <div class="ch-presets-row" style="margin-top:10px">
          <button type="button" class="mini-btn" data-ch-b-preset="phys_fast">32 Atq/Vel</button>
          <button type="button" class="mini-btn" data-ch-b-preset="spa_fast">32 AtE/Vel</button>
          <button type="button" class="mini-btn" data-ch-b-preset="bulky_phys">32 PS/Def</button>
          <button type="button" class="mini-btn" data-ch-b-preset="bulky_spa">32 PS/DfE</button>
          <button type="button" class="mini-btn" data-ch-b-preset="zero">0 SP</button>
        </div>

        <div class="ch-sp-sliders" style="margin-top:8px">
          ${_CHV_STAT_ROWS.map((r) => {
            const curSp = stats6.sp[r.key];
            return `<div class="ch-sp-row">
              <span class="ch-bstat-lbl" style="color:${r.color}">${r.label}</span>
              <span class="ch-sp-base">${msp?.stats?.[r.key] || 0}</span>
              <input type="range" min="0" max="${CHAMPIONS_MAX_SP}" value="${curSp}" class="ch-sp-range" data-ch-b-sp="${r.key}" />
              <div class="ch-sp-stepper">
                <button type="button" class="ch-step-btn" data-ch-b-sp-step="${r.key}" data-delta="-1">−</button>
                <span>${curSp}</span>
                <button type="button" class="ch-step-btn" data-ch-b-sp-step="${r.key}" data-delta="1">+</button>
              </div>
              <strong class="ch-sp-final">${stats6[r.key]}</strong>
            </div>`;
          }).join("")}
        </div>
        <div class="ch-sp-footer"><span>Quedan <strong>${stats6.spLeft}</strong> de ${CHAMPIONS_TOTAL_SP} SP</span><span>Total Nv. 50: <strong>${stats6.total}</strong></span></div>
      </div>
    `;
  } else {
    const q = String(ch.builderQuery || "").trim().toLowerCase();
    const sortKey = ch.builderSort || "usage";
    const typeF = ch.builderType || "";
    const megaOnly = Boolean(ch.builderMegaOnly);
    const allDex = Boolean(ch.builderAllDex);
    const metaMap = new Map(CHAMPIONS_META_POKEMON.map((m) => [m.id, m]));
    const basePool = allDex
      ? (ctx.pokemon || []).map((sp) => ({ sp, meta: metaMap.get(sp.id) || null }))
      : CHAMPIONS_META_POKEMON.map((m) => ({ sp: ctx.byId.get(m.id), meta: m })).filter((x) => x.sp);
    const rows = basePool
      .filter(({ sp }) => {
        if (!sp) return false;
        if (q && !`${sp.name} ${sp.nameEs} ${sp.displayEs || ""} ${sp.num}`.toLowerCase().includes(q)) return false;
        if (typeF && !sp.types?.includes(typeF)) return false;
        if (megaOnly && sp.formCategory !== "mega") return false;
        return true;
      })
      .map(({ sp, meta }) => ({
        sp,
        meta,
        s50: calcChampionsStats6(sp.stats, {}, 0),
        maxSpe: calcChampionsSpeedBenchmarks(sp.stats?.spe).maxPlus.val,
      }))
      .sort((a, b) => {
        if (sortKey === "spe") {
          return (
            (b.s50.spe - a.s50.spe) ||
            (b.meta?.usage || 0) - (a.meta?.usage || 0) ||
            (b.s50.total - a.s50.total)
          );
        }
        if (["hp", "atk", "def", "spa", "spd"].includes(sortKey)) {
          return (
            (b.s50[sortKey] - a.s50[sortKey]) ||
            (b.meta?.usage || 0) - (a.meta?.usage || 0) ||
            (b.s50.total - a.s50.total)
          );
        }
        if (sortKey === "bst") {
          return (
            (b.s50.total - a.s50.total) ||
            (b.sp.bst || 0) - (a.sp.bst || 0) ||
            (b.meta?.usage || 0) - (a.meta?.usage || 0)
          );
        }
        if (sortKey === "num") {
          return (a.sp.num || 0) - (b.sp.num || 0) || a.sp.name.localeCompare(b.sp.name);
        }
        return (
          (b.meta?.usage || 0) - (a.meta?.usage || 0) ||
          (b.s50.total - a.s50.total) ||
          (a.sp.num || 0) - (b.sp.num || 0)
        );
      });
    const _chvThSort = (col, label) => {
      const act = sortKey === col;
      return `<th class="ch-th-sort ${act ? "is-active" : ""}" data-ch-b-sort-col="${col}" title="Ordenar por ${label} (mayor a menor)">${label}${act ? " ▼" : ""}</th>`;
    };
    mainLeftHtml = `
      <div class="ch-panel">
        <div class="ch-panel-head">
          <h3 class="ch-panel-title">AÑADIR A LA RANURA ${activeSlot + 1} (${rows.length})</h3>
          <div class="ch-panel-actions">
            <select id="ch-b-type" class="select-input ch-select">
              <option value="">Todos los tipos</option>
              ${TYPES_ORDER.map((t) => `<option value="${t}" ${typeF === t ? "selected" : ""}>${TYPE_META[t].es}</option>`).join("")}
            </select>
            <select id="ch-b-sort" class="select-input ch-select">
              <option value="usage" ${sortKey === "usage" ? "selected" : ""}>↕ Uso</option>
              <option value="spe" ${sortKey === "spe" ? "selected" : ""}>↕ Velocidad (Nv. 50)</option>
              <option value="bst" ${sortKey === "bst" ? "selected" : ""}>↕ Total Nv. 50</option>
              <option value="num" ${sortKey === "num" ? "selected" : ""}>↕ N.º Dex</option>
              <option value="hp" ${sortKey === "hp" ? "selected" : ""}>↕ PS</option>
              <option value="atk" ${sortKey === "atk" ? "selected" : ""}>↕ Ataque</option>
              <option value="def" ${sortKey === "def" ? "selected" : ""}>↕ Defensa</option>
              <option value="spa" ${sortKey === "spa" ? "selected" : ""}>↕ At. Esp.</option>
              <option value="spd" ${sortKey === "spd" ? "selected" : ""}>↕ Def. Esp.</option>
            </select>
            <label class="check-inline"><input type="checkbox" id="ch-b-mega" ${megaOnly ? "checked" : ""} /> Megas</label>
            <label class="check-inline"><input type="checkbox" id="ch-b-all-dex" ${allDex ? "checked" : ""} /> Dex completa (1379)</label>
          </div>
        </div>
        <input type="text" id="ch-b-search" class="text-input ch-input" style="margin-bottom:6px" value="${_chvEsc(ch.builderQuery || "")}" placeholder="Buscar Pokémon, Mega o #…" autocomplete="off" />
        <p class="dd-sub" style="margin:0 0 8px">Stats al Nv. 50 sin inversión (0 SP, naturaleza neutra) · Al añadir al equipo se carga su set de torneo.</p>
        <div class="ch-table-scroll" style="max-height:430px">
          <table class="ch-db-table ch-b-table">
            <thead><tr><th>Pokémon</th>${_chvThSort("usage", "Uso")}${_chvThSort("hp", "PS")}${_chvThSort("atk", "ATQ")}${_chvThSort("def", "DEF")}${_chvThSort("spa", "ATE")}${_chvThSort("spd", "DFE")}${_chvThSort("spe", "VEL")}${_chvThSort("bst", "Total")}<th></th></tr></thead>
            <tbody>
              ${rows
                .slice(0, 120)
                .map(({ sp, meta, s50, maxSpe }) => {
                  return `<tr data-ch-b-preview="${_chvEsc(sp.id)}" class="${pvSp?.id === sp.id ? "is-selected" : ""}">
                    <td><div class="ch-mu-opp"><img data-ch-sp="${_chvEsc(sp.id)}" alt="" class="ch-mini-sprite" /><div><strong>${_chvEsc(sp.displayEs || sp.name)}</strong><div class="ch-roster-types">${(sp.types || []).map((t) => _chvTypeBadge(t, true)).join("")}</div></div></div></td>
                    <td>${meta ? `<div class="ch-usage-cell"><strong>${meta.usage.toFixed(1)}%</strong>${_chvSegBar(Math.min(100, meta.usage * 1.6), 8, "is-amber")}</div>` : `<span class="dd-sub">#${sp.num}</span>`}</td>
                    <td style="color:#4ade80">${s50.hp}</td><td style="color:#f87171">${s50.atk}</td><td style="color:#facc15">${s50.def}</td><td style="color:#60a5fa">${s50.spa}</td><td style="color:#a78bfa">${s50.spd}</td><td style="color:#f472b6" title="Base ${sp.stats?.spe ?? 0} · Nv.50 (0 SP): ${s50.spe} · Máx. (+Vel 32 SP): ${maxSpe}">${s50.spe}</td>
                    <td><strong>${s50.total}</strong></td>
                    <td><button type="button" class="mini-btn" data-ch-b-add="${_chvEsc(sp.id)}" title="Añadir a la ranura ${activeSlot + 1}">+</button></td>
                  </tr>`;
                })
                .join("") || `<tr><td colspan="10" class="dd-sub" style="padding:14px">No se encontraron Pokémon con esos filtros.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  const speedRows = team.mons
    .map((m, i) => {
      const sp = ctx.byId.get(m.speciesId);
      if (!sp) return null;
      const st = calcChampionsStats6(sp.stats, m.sp, m.nature);
      const isScarf = String(m.item || "").toLowerCase().replace(/[^a-z0-9]/g, "") === "choicescarf";
      const realSpe = isScarf ? Math.floor(st.spe * 1.5) : st.spe;
      return { slot: i + 1, sp, m, realSpe, rawSpe: st.spe, isScarf, x15: Math.floor(st.spe * 1.5), x2: st.spe * 2 };
    })
    .filter(Boolean)
    .sort((a, b) => b.realSpe - a.realSpe);

  const maxTeamSpe = Math.max(1, ...speedRows.map((r) => r.realSpe));

  return `
    ${_chvHorizonBar(rfIcon("builder", "rf-ico-lg"), "CONSTRUCTOR DE EQUIPOS", "Armado rápido al estilo Pokémon Champions (Nv. 50 · 0–32 / 66 SP)", `
      <div class="ch-panel-actions">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-calc">${rfIcon("calc", "rf-ico-sm")}<span>Calc. 1v1</span></button>
        <button type="button" class="btn btn-primary btn-sm" id="btn-ch-b-arena">${rfIcon("arena", "rf-ico-sm")}<span>Probar en Arena</span></button>
      </div>
    `)}

    <div class="ch-panel" style="margin-bottom:12px">
      <div class="ch-b-topbar">
        <select id="ch-b-team-sel" class="select-input ch-select">
          ${teams.map((t, i) => `<option value="${i}" ${i === activeIdx ? "selected" : ""}>${_chvEsc(t.name)} (${t.mons.length}/6)</option>`).join("")}
        </select>
        <input type="text" id="ch-b-team-name" class="text-input ch-input" style="min-width:210px;max-width:290px" value="${_chvEsc(team.name)}" aria-label="Nombre del equipo" />
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-new">+ Nuevo</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-dup" title="Duplicar equipo">⧉ Duplicar</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-del" title="Eliminar equipo">🗑️ Eliminar</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-import">📥 Importar Showdown</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-export">${rfIcon("copy", "rf-ico-sm")}<span>Exportar Showdown</span></button>
      </div>
      ${
        ch.builderShowImport
          ? `<div class="ch-import-drawer">
              <label class="block-label" for="ch-b-import-txt">Pega un equipo en formato Showdown (.txt) para convertirlo al sistema Champions (0–32 SP):</label>
              <textarea id="ch-b-import-txt" class="pkhex-textarea ch-import-ta" placeholder="Heatran @ Shuca Berry&#10;Ability: Flash Fire&#10;EVs: 4 HP / 252 SpA / 252 Spe&#10;Modest Nature&#10;- Heat Wave&#10;- Earth Power&#10;- Flash Cannon&#10;- Protect"></textarea>
              <div class="ch-panel-actions" style="margin-top:8px">
                <button type="button" class="btn btn-primary btn-sm" id="btn-ch-b-import-apply">Importar en equipo actual</button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-b-import-new">Importar como nuevo equipo</button>
                <button type="button" class="mini-btn" id="btn-ch-b-import-close">Cancelar</button>
              </div>
            </div>`
          : ""
      }
      <div class="ch-builder-slots">${slotsHtml}</div>
    </div>

    <div class="ch-builder-layout">
      ${mainLeftHtml}
      <aside class="ch-panel ch-b-preview">
        <div class="ch-panel-head">
          <h3 class="ch-panel-title">VISTA PREVIA</h3>
          ${pvSp ? `<button type="button" class="btn btn-primary btn-sm" data-ch-b-add="${_chvEsc(pvSp.id)}">+ Añadir a ranura ${activeSlot + 1}</button>` : ""}
        </div>
        ${pvSp ? `
          <div class="ch-b-pv-stage">
            <img data-ch-sp="${_chvEsc(pvSp.id)}" alt="" class="ch-hero-sprite" style="height:120px" />
            <div class="ch-pedestal" aria-hidden="true" style="width:150px"></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px">
            <strong>${_chvEsc(pvSp.displayEs || pvSp.name)}</strong>
            <span class="dd-sub">#${String(pvSp.num).padStart(3, "0")}</span>
          </div>
          <div class="ch-roster-types" style="margin:6px 0">${(pvSp.types || []).map((t) => _chvTypeBadge(t, true)).join("")}</div>
          <div class="dd-sub" style="margin-bottom:8px">Habs: ${(pvMeta?.abilities || pvSp.abilities || []).map((a) => _chvEsc(a.name)).join(" · ")}</div>
          <div class="ch-pv-def-grid">
            ${TYPES_ORDER.map((t) => {
              const m = Number(pvDef[t] ?? 1);
              const cls = m >= 4 ? "is-x4" : m >= 2 ? "is-x2" : m === 0 ? "is-x0" : m < 1 ? "is-x05" : "";
              return `<div class="ch-pv-def-cell ${cls}">${_chvTypeBadge(t, true)}<span>${m === 0.5 ? "½×" : m === 0.25 ? "¼×" : `${m}×`}</span></div>`;
            }).join("")}
          </div>
        ` : ""}
      </aside>
    </div>

    <div class="two-col-grid" style="margin-top:12px">
      <div class="ch-panel">
        <h3 class="ch-panel-title">COBERTURA DEFENSIVA DEL EQUIPO (${team.mons.length}/6)</h3>
        <div class="ch-team-cov-grid">
          ${TYPES_ORDER.map((t) => {
            const c = coverage[t];
            return `<div class="ch-cov-cell">${_chvTypeBadge(t, true)}<div class="ch-cov-nums"><span class="is-w" title="Débiles">${c.weak}</span>/<span class="is-r" title="Resisten/Inmunes">${c.resist + c.immune}</span></div></div>`;
          }).join("")}
        </div>
        <small class="dd-sub">Formato: <strong style="color:#f87171">débiles</strong> / <strong style="color:#4ade80">resisten o inmunes</strong></small>
      </div>

      <div class="ch-panel">
        <h3 class="ch-panel-title">ESCALA DE VELOCIDADES DEL EQUIPO (Nv. 50)</h3>
        ${
          speedRows.length
            ? `<div class="ch-team-speed-list">${speedRows
                .map(
                  (r) => `<div class="ch-team-speed-row">
                    <span class="ch-ts-slot">#${r.slot}</span>
                    <img data-ch-sp="${_chvEsc(r.sp.id)}" alt="" class="ch-mini-sprite" />
                    <div class="ch-ts-info">
                      <strong>${_chvEsc(r.sp.displayEs || r.sp.name)}${r.isScarf ? ` <span class="ch-prio-pill">Scarf</span>` : ""}</strong>
                      <div class="ch-dmg-bar"><span class="ch-dmg-fill is-me" style="width:${Math.min(100, Math.round((r.realSpe / maxTeamSpe) * 100))}%"></span></div>
                    </div>
                    <div class="ch-ts-nums">
                      <strong>${r.realSpe}</strong>
                      <small class="dd-sub">×1.5 ${r.x15} · ×2 ${r.x2}</small>
                    </div>
                  </div>`
                )
                .join("")}</div>`
            : `<p class="card-desc">Añade Pokémon al equipo para comparar sus velocidades efectivas al Nv. 50.</p>`
        }
      </div>
    </div>
  `;
}

function _chvRenderCalcSideForm(side, sp, resolvedSet, metaOpts, teamMons, ctx, moveOpts, moveId) {
  const isAtk = side === "atk";
  const prefix = isAtk ? "atk" : "def";
  const abChoices = [
    ...new Set([
      ...(getChampionsMetaEntry(sp?.id)?.abilities || []).map((a) => a.name),
      ...(sp?.abilities || []).map((a) => a.name),
      resolvedSet.ability || "",
    ].filter(Boolean)),
  ];
  const itemPool = (ctx.itemsIndex || []).slice(0, 120);
  const stages = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
  const presetVal = resolvedSet.preset || "meta";

  return `
    <div class="ch-calc-side">
      <div class="ch-filter-title">${isAtk ? "ATACANTE" : "DEFENSOR"}</div>
      <img data-ch-sp="${_chvEsc(sp?.id || "")}" alt="" class="ch-hero-sprite" style="height:82px" />
      ${
        teamMons.length > 0
          ? `<select id="ch-calc-${prefix}-team" class="select-input ch-select" aria-label="Cargar desde mi equipo">
              <option value="">Cargar de mi equipo…</option>
              ${teamMons.map((tm, idx) => `<option value="${idx}">${idx + 1}. ${_chvEsc(ctx.byId.get(tm.speciesId)?.displayEs || tm.speciesId)}</option>`).join("")}
            </select>`
          : ""
      }
      <select id="ch-calc-${prefix}" class="select-input ch-select">
        ${sp && !metaOpts.some((p) => p.id === sp.id) ? `<option value="${_chvEsc(sp.id)}" selected>${_chvEsc(sp.displayEs || sp.name)}</option>` : ""}
        ${metaOpts.map((p) => `<option value="${p.id}" ${p.id === sp?.id ? "selected" : ""}>${_chvEsc(p.displayEs || p.name)}</option>`).join("")}
      </select>
      ${
        isAtk
          ? `<select id="ch-calc-move" class="select-input ch-select">
              ${moveOpts.map((m) => `<option value="${m.id}" ${m.id === moveId ? "selected" : ""}>${_chvEsc(m.nameEs || m.name)} (${m.power} · ${TYPE_META[m.type]?.es || m.type})</option>`).join("")}
            </select>`
          : ""
      }
      <div class="ch-calc-custom-grid">
        <label class="ch-calc-mini-field"><span>Objeto</span>
          <select id="ch-calc-${prefix}-item" class="select-input ch-select">
            <option value="">(Ninguno)</option>
            ${resolvedSet.item && !itemPool.some((it) => it.id === resolvedSet.item) ? `<option value="${_chvEsc(resolvedSet.item)}" selected>${_chvEsc(ctx.itemsById.get(resolvedSet.item)?.nameEs || resolvedSet.item)}</option>` : ""}
            ${itemPool.map((it) => `<option value="${it.id}" ${resolvedSet.item === it.id ? "selected" : ""}>${_chvEsc(it.nameEs || it.name)}</option>`).join("")}
          </select>
        </label>
        <label class="ch-calc-mini-field"><span>Habilidad</span>
          <select id="ch-calc-${prefix}-ability" class="select-input ch-select">
            ${abChoices.map((ab) => `<option value="${_chvEsc(ab)}" ${resolvedSet.ability === ab ? "selected" : ""}>${_chvEsc(ab)}</option>`).join("")}
          </select>
        </label>
        <label class="ch-calc-mini-field"><span>Naturaleza</span>
          <select id="ch-calc-${prefix}-nature" class="select-input ch-select">
            ${NATURES.map((n) => `<option value="${n.id}" ${Number(resolvedSet.nature) === n.id ? "selected" : ""}>${_chvEsc(n.es)} (${_chvEsc(_chvNatDiffText(n.id))})</option>`).join("")}
          </select>
        </label>
        <label class="ch-calc-mini-field"><span>Boost (${isAtk ? "Atq/AtE" : "Def/DfE"})</span>
          <select id="ch-calc-${prefix}-stage" class="select-input ch-select">
            ${stages.map((st) => `<option value="${st}" ${Number(resolvedSet.stage) === st ? "selected" : ""}>${st > 0 ? `+${st}` : st}</option>`).join("")}
          </select>
        </label>
      </div>
      <label class="ch-calc-mini-field" style="width:100%"><span>Reparto SP (0–32)</span>
        <select id="ch-calc-${prefix}-preset" class="select-input ch-select">
          <option value="meta" ${presetVal === "meta" ? "selected" : ""}>★ Meta oficial</option>
          <option value="phys_fast" ${presetVal === "phys_fast" ? "selected" : ""}>Of. Físico (32 Atq / 32 Vel · Alegre)</option>
          <option value="phys_adamant" ${presetVal === "phys_adamant" ? "selected" : ""}>Of. Físico (32 Atq / 32 Vel · Firme)</option>
          <option value="spa_fast" ${presetVal === "spa_fast" ? "selected" : ""}>Of. Especial (32 AtE / 32 Vel · Miedosa)</option>
          <option value="spa_modest" ${presetVal === "spa_modest" ? "selected" : ""}>Of. Especial (32 AtE / 32 Vel · Modesta)</option>
          <option value="bulky_phys" ${presetVal === "bulky_phys" ? "selected" : ""}>Bulky Físico (32 PS / 32 Def)</option>
          <option value="bulky_spa" ${presetVal === "bulky_spa" ? "selected" : ""}>Bulky Especial (32 PS / 32 DfE)</option>
          <option value="zero" ${presetVal === "zero" ? "selected" : ""}>Sin inversión (0 SP)</option>
          ${presetVal === "custom" ? `<option value="custom" selected>Equipo Constructor (personalizado)</option>` : ""}
        </select>
      </label>
    </div>
  `;
}

function _chvRenderCalcView(ctx) {
  const ch = ctx.ch;
  const cc = ch.calc || { atkId: "heatran", defId: "rillaboom", moveId: "heatwave", doubles: true, weather: "", terrain: "" };
  const atkSp = ctx.byId.get(cc.atkId) || ctx.byId.get("heatran");
  const defSp = ctx.byId.get(cc.defId) || ctx.byId.get("rillaboom");
  const atkMeta = getChampionsMetaEntry(atkSp?.id);
  const defMeta = getChampionsMetaEntry(defSp?.id);
  const atkBasePreset = getChampionsCalcPresetSp(cc.atkPreset && cc.atkPreset !== "custom" ? cc.atkPreset : "meta", atkSp);
  const defBasePreset = getChampionsCalcPresetSp(cc.defPreset && cc.defPreset !== "custom" ? cc.defPreset : "meta", defSp);

  const atkSet = {
    sp: cc.atkSp ? clampChampionsSpMap(cc.atkSp) : atkBasePreset.sp,
    nature: Number.isInteger(cc.atkNature) ? cc.atkNature : atkBasePreset.nature,
    item: cc.atkItem !== null && cc.atkItem !== undefined ? cc.atkItem : (atkMeta?.items?.[0]?.id || ""),
    ability: cc.atkAbility !== null && cc.atkAbility !== undefined ? cc.atkAbility : (atkMeta?.abilities?.[0]?.name || atkSp?.abilities?.[0]?.name || ""),
    stage: Number(cc.atkStage) || 0,
    preset: cc.atkPreset || "meta",
  };
  const defSet = {
    sp: cc.defSp ? clampChampionsSpMap(cc.defSp) : defBasePreset.sp,
    nature: Number.isInteger(cc.defNature) ? cc.defNature : defBasePreset.nature,
    item: cc.defItem !== null && cc.defItem !== undefined ? cc.defItem : (defMeta?.items?.[0]?.id || ""),
    ability: cc.defAbility !== null && cc.defAbility !== undefined ? cc.defAbility : (defMeta?.abilities?.[0]?.name || defSp?.abilities?.[0]?.name || ""),
    stage: Number(cc.defStage) || 0,
    preset: cc.defPreset || "meta",
  };

  const activeTeam = ch.teams?.[ch.activeTeamIdx || 0];
  const teamMons = Array.isArray(activeTeam?.mons) ? activeTeam.mons : [];

  const metaOpts = CHAMPIONS_META_POKEMON.map((m) => ctx.byId.get(m.id)).filter(Boolean);
  const moveMap = new Map();
  for (const m of atkMeta?.moves || []) {
    const mv = ctx.movesById.get(m.id);
    if (mv && mv.power > 0 && mv.cat !== "Status") moveMap.set(mv.id, mv);
  }
  if (cc.moveId && ctx.movesById.get(cc.moveId)?.power > 0) {
    moveMap.set(cc.moveId, ctx.movesById.get(cc.moveId));
  }
  for (const mv of (ctx.movesIndex || []).slice(0, 45)) {
    if (mv.power > 0 && mv.cat !== "Status" && !moveMap.has(mv.id)) moveMap.set(mv.id, mv);
  }
  const allDamaging = [...moveMap.values()];
  const move = ctx.movesById.get(cc.moveId) || allDamaging[0] || ctx.movesById.get("heatwave");

  const res = calcChampionsDamage({
    attacker: atkSp,
    defender: defSp,
    move,
    atkSp: atkSet.sp,
    defSp: defSet.sp,
    atkNature: atkSet.nature,
    defNature: defSet.nature,
    atkItem: atkSet.item,
    defItem: defSet.item,
    atkAbility: atkSet.ability,
    defAbility: defSet.ability,
    atkStage: atkSet.stage,
    defStage: defSet.stage,
    isCrit: Boolean(cc.isCrit),
    helpingHand: Boolean(cc.helpingHand),
    reflect: Boolean(cc.reflect),
    lightScreen: Boolean(cc.lightScreen),
    doubles: cc.doubles !== false,
    weather: cc.weather || "",
    terrain: cc.terrain || "",
    typeChart: ctx.typeChart,
  });

  // Contraataque estimado del defensor
  const defMoves = (defMeta?.moves || [])
    .map((m) => ctx.movesById.get(m.id))
    .filter((m) => m && m.power > 0 && m.cat !== "Status");
  if (defMoves.length === 0) {
    for (const mv of (ctx.movesIndex || []).slice(0, 20)) {
      if (mv.power > 0 && mv.cat !== "Status" && defSp?.types?.includes(mv.type)) {
        defMoves.push(mv);
        if (defMoves.length >= 3) break;
      }
    }
  }
  let counterBest = null;
  for (const dmv of defMoves) {
    const cr = calcChampionsDamage({
      attacker: defSp,
      defender: atkSp,
      move: dmv,
      atkSp: defSet.sp,
      defSp: atkSet.sp,
      atkNature: defSet.nature,
      defNature: atkSet.nature,
      atkItem: defSet.item,
      defItem: atkSet.item,
      atkAbility: defSet.ability,
      defAbility: atkSet.ability,
      atkStage: defSet.stage,
      defStage: atkSet.stage,
      doubles: cc.doubles !== false,
      weather: cc.weather || "",
      terrain: cc.terrain || "",
      typeChart: ctx.typeChart,
    });
    if (!counterBest || cr.maxPct > counterBest.maxPct) {
      counterBest = { ...cr, moveId: dmv.id, moveName: dmv.nameEs || dmv.name };
    }
  }

  const speLabel =
    res.atkSpe > res.defSpe
      ? `⚡ Actúa 1.º: ${atkSp?.displayEs || atkSp?.name} (${res.atkSpe} vs ${res.defSpe})`
      : res.defSpe > res.atkSpe
      ? `⚡ Actúa 1.º: ${defSp?.displayEs || defSp?.name} (${res.defSpe} vs ${res.atkSpe})`
      : `⚡ Empate de velocidad (${res.atkSpe} vs ${res.defSpe})`;
  const speCls = res.atkSpe > res.defSpe ? "is-me" : res.defSpe > res.atkSpe ? "is-opp" : "is-tie";
  const koCls = (k) => (k === "ohko" ? "is-ohko" : k === "twohko" || k === "ohko_roll" ? "is-twohko" : k === "immune" ? "is-imm" : "is-chip");

  return `
    ${_chvHorizonBar(rfIcon("matchups", "rf-ico-lg"), "CALCULADORA 1v1 CHAMPIONS", "Cálculo bidireccional Nv. 50 con 16 rolls, boosts, pantallas, crítico y reparto 0–32 SP")}
    <div class="ch-panel">
      <div class="ch-calc-toggles">
        <button type="button" class="mini-btn ${cc.doubles !== false ? "active" : ""}" data-ch-calc-flag="doubles:1">Dobles (0.75× área)</button>
        <button type="button" class="mini-btn ${cc.doubles === false ? "active" : ""}" data-ch-calc-flag="doubles:0">1v1</button>
        <select id="ch-calc-weather" class="select-input ch-select">
          <option value="" ${!cc.weather ? "selected" : ""}>Sin clima</option>
          <option value="sun" ${cc.weather === "sun" ? "selected" : ""}>☀️ Sol</option>
          <option value="rain" ${cc.weather === "rain" ? "selected" : ""}>🌧️ Lluvia</option>
          <option value="snow" ${cc.weather === "snow" ? "selected" : ""}>❄️ Nieve</option>
        </select>
        <select id="ch-calc-terrain" class="select-input ch-select">
          <option value="" ${!cc.terrain ? "selected" : ""}>Sin campo</option>
          <option value="grassy" ${cc.terrain === "grassy" ? "selected" : ""}>🌿 Hierba</option>
          <option value="electric" ${cc.terrain === "electric" ? "selected" : ""}>⚡ Eléctrico</option>
          <option value="psychic" ${cc.terrain === "psychic" ? "selected" : ""}>🔮 Psíquico</option>
        </select>
        <button type="button" class="mini-btn ${cc.isCrit ? "active" : ""}" data-ch-calc-toggle="isCrit">💥 Crítico</button>
        <button type="button" class="mini-btn ${cc.helpingHand ? "active" : ""}" data-ch-calc-toggle="helpingHand">🤝 Refuerzo</button>
        <button type="button" class="mini-btn ${cc.reflect ? "active" : ""}" data-ch-calc-toggle="reflect">🛡️ Reflejo</button>
        <button type="button" class="mini-btn ${cc.lightScreen ? "active" : ""}" data-ch-calc-toggle="lightScreen">✨ Pant. Luz</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-ch-calc-swap" style="margin-left:auto">⇄ Intercambiar</button>
      </div>

      <div class="ch-calc-grid ch-calc-grid-v2">
        ${_chvRenderCalcSideForm("atk", atkSp, atkSet, metaOpts, teamMons, ctx, allDamaging, move?.id)}

        <div class="ch-calc-result">
          <div class="ch-calc-speed-pill ${speCls}">${_chvEsc(speLabel)}</div>
          <div class="ch-calc-ko ${koCls(res.koKind)}">${_chvEsc(res.koBadge)}</div>
          <div class="ch-calc-pct">${res.minPct}% – ${res.maxPct}%</div>
          <div class="ch-dmg-bar" style="width:100%;height:14px"><span class="ch-dmg-fill is-me" style="width:${Math.min(100, res.maxPct)}%"></span></div>
          <div class="dd-sub">Daño: <strong>${res.minDmg}–${res.maxDmg} / ${res.defHp} PS</strong> · Efectividad ×${res.eff}</div>
          ${res.rolls.length ? `<div class="ch-rolls-box">${res.rolls.map((r) => `<span class="${r >= res.defHp ? "is-ko-roll" : ""}">${r}</span>`).join("")}</div>` : ""}
          ${
            counterBest
              ? `<div class="ch-calc-counter-box">
                  <div class="ch-calc-counter-head">
                    <span>Contraataque de ${_chvEsc(defSp?.displayEs || defSp?.name)}</span>
                    <span class="ch-ko-badge ${koCls(counterBest.koKind)}">${_chvEsc(counterBest.koBadge)}</span>
                  </div>
                  <div class="ch-calc-counter-line">
                    <strong>${_chvEsc(counterBest.moveName)}</strong>
                    <span>${counterBest.minPct}%–${counterBest.maxPct}%</span>
                  </div>
                  <div class="ch-dmg-bar" style="width:100%;height:8px;margin:4px 0 6px"><span class="ch-dmg-fill is-opp" style="width:${Math.min(100, counterBest.maxPct)}%"></span></div>
                  <button type="button" class="mini-btn" id="btn-ch-calc-flip-counter" data-counter-mv="${_chvEsc(counterBest.moveId)}">⇄ Ver detalle de este golpe</button>
                </div>`
              : ""
          }
        </div>

        ${_chvRenderCalcSideForm("def", defSp, defSet, metaOpts, teamMons, ctx, allDamaging, move?.id)}
      </div>
    </div>
  `;
}

export function renderChampionsHub(container, ctx) {
  if (!container) return;
  const view = ctx.ch.subview || "pokemon";
  let html = "";
  if (view === "pokemon") html = _chvRenderPokemonView(ctx);
  else if (view === "abilities") html = _chvRenderAbilitiesView(ctx);
  else if (view === "items") html = _chvRenderItemsView(ctx);
  else if (view === "moves") html = _chvRenderMovesView(ctx);
  else if (view === "builder") html = _chvRenderBuilderView(ctx);
  else if (view === "calc") html = _chvRenderCalcView(ctx);

  container.innerHTML = `<div class="ch-shell">${html}</div>`;

  // Hidratar sprites Pokémon
  container.querySelectorAll("img[data-ch-sp]").forEach((img) => {
    const sp = ctx.byId.get(img.dataset.chSp);
    if (sp && ctx.attachSprite) {
      ctx.attachSprite(img, sp, false, img.dataset.chBig === "1");
    }
  });

  // Fallback limpio para iconos de objeto (especialmente megapiedras Z-A sin PNG en PokeAPI)
  container.querySelectorAll("img[data-ch-item-img]").forEach((img) => {
    const showFallback = () => {
      img.classList.add("hidden");
      const fb = img.parentElement?.querySelector(".ch-item-fallback");
      if (fb) fb.classList.remove("hidden");
    };
    img.addEventListener("error", showFallback, { once: true });
    if (img.complete && img.naturalWidth === 0) {
      showFallback();
    }
  });

  // Navegación interna
  container.querySelectorAll("[data-ch-subview]").forEach((b) =>
    b.addEventListener("click", () => ctx.onSubview?.(b.dataset.chSubview))
  );
  container.querySelectorAll("[data-ch-select-mon]").forEach((b) =>
    b.addEventListener("click", () => ctx.onSelectMon?.(b.dataset.chSelectMon))
  );
  container.querySelectorAll("[data-ch-profile-tab]").forEach((b) =>
    b.addEventListener("click", () => ctx.onProfileTab?.(b.dataset.chProfileTab))
  );

  // Roster & Hero quick-nav
  container.querySelector("#btn-ch-toggle-roster")?.addEventListener("click", () => ctx.onToggleRoster?.());
  container.querySelector("#btn-ch-close-roster")?.addEventListener("click", () => ctx.onToggleRoster?.(false));
  container.querySelector("#btn-ch-prev-mon")?.addEventListener("click", () => ctx.onStepMetaMon?.(-1));
  container.querySelector("#btn-ch-next-mon")?.addEventListener("click", () => ctx.onStepMetaMon?.(1));
  const qInp = container.querySelector("#ch-hero-quicksearch");
  const qDd = container.querySelector("#ch-hero-quickdd");
  if (qInp && qDd && ctx.attachQuickSearch) {
    ctx.attachQuickSearch(qInp, qDd, (picked) => {
      if (picked?.id) ctx.onSelectMon?.(picked.id);
    });
  }
  container.querySelector("#ch-roster-search")?.addEventListener("input", (e) => ctx.onRosterFilter?.({ rosterQuery: e.target.value }, "ch-roster-search"));
  container.querySelector("#ch-roster-type")?.addEventListener("change", (e) => ctx.onRosterFilter?.({ rosterType: e.target.value }));
  container.querySelector("#ch-roster-reg")?.addEventListener("change", (e) => ctx.onRosterFilter?.({ rosterReg: e.target.value }));
  container.querySelector("#ch-roster-sort")?.addEventListener("change", (e) => ctx.onRosterFilter?.({ rosterSort: e.target.value }));
  container.querySelector("#ch-roster-mega")?.addEventListener("change", (e) => ctx.onRosterFilter?.({ rosterMegaOnly: e.target.checked }));
  container.querySelector("#ch-roster-all")?.addEventListener("change", (e) => ctx.onRosterFilter?.({ rosterAllDex: e.target.checked }));

  // Sets & Stats
  container.querySelector("#btn-ch-copy-set")?.addEventListener("click", () => ctx.onCopyCurrentSet?.());
  container.querySelector("#btn-ch-add-builder")?.addEventListener("click", () => ctx.onSendCurrentToBuilder?.());
  container.querySelector("#btn-ch-stats-to-builder")?.addEventListener("click", () => ctx.onSendCurrentToBuilder?.());
  container.querySelector("#btn-ch-open-calc")?.addEventListener("click", () => ctx.onOpenCalcForMon?.());
  container.querySelectorAll("[data-ch-apply-spread]").forEach((b) =>
    b.addEventListener("click", () => {
      try {
        ctx.onApplySpread?.(JSON.parse(b.dataset.chApplySpread));
      } catch {}
    })
  );
  container.querySelectorAll("[data-ch-sp-preset]").forEach((b) =>
    b.addEventListener("click", () => ctx.onApplyStatsPreset?.(b.dataset.chSpPreset))
  );
  container.querySelector("#ch-stats-nature")?.addEventListener("change", (e) => ctx.onChangeNature?.(Number(e.target.value)));
  container.querySelector("#btn-ch-stats-meta")?.addEventListener("click", () => ctx.onApplyStatsPreset?.("meta"));
  container.querySelector("#btn-ch-stats-reset")?.addEventListener("click", () => ctx.onResetSp?.());
  container.querySelectorAll("[data-ch-sp-slider]").forEach((r) =>
    r.addEventListener("input", (e) => ctx.onChangeSp?.(r.dataset.chSpSlider, Number(e.target.value)))
  );
  container.querySelectorAll("[data-ch-sp-step]").forEach((b) =>
    b.addEventListener("click", () => ctx.onStepSp?.(b.dataset.chSpStep, Number(b.dataset.delta)))
  );

  // Matchups & Teams
  container.querySelector("#btn-ch-mu-doubles")?.addEventListener("click", () => ctx.onToggleDoubles?.(true));
  container.querySelector("#btn-ch-mu-singles")?.addEventListener("click", () => ctx.onToggleDoubles?.(false));
  container.querySelectorAll("[data-ch-mu-filter]").forEach((b) =>
    b.addEventListener("click", () => ctx.onMuFilter?.({ muFilter: b.dataset.chMuFilter }))
  );
  container.querySelector("#ch-mu-search")?.addEventListener("input", (e) => ctx.onMuFilter?.({ muQuery: e.target.value }, "ch-mu-search"));
  container.querySelectorAll("[data-ch-calc-vs]").forEach((r) =>
    r.addEventListener("click", () => ctx.onOpenCalcVs?.(r.dataset.chCalcVs))
  );
  container.querySelectorAll("[data-ch-team-filter]").forEach((b) =>
    b.addEventListener("click", () => ctx.onTeamFilter?.(b.dataset.chTeamFilter))
  );
  container.querySelectorAll("[data-ch-import-team]").forEach((b) =>
    b.addEventListener("click", () => ctx.onImportTournamentTeam?.(b.dataset.chImportTeam))
  );

  // Abilities DB
  container.querySelector("#btn-ch-ab-clear")?.addEventListener("click", () => ctx.onAbClearFilters?.());
  container.querySelector("#ch-ab-search")?.addEventListener("input", (e) => ctx.onAbFilter?.({ q: e.target.value }, "ch-ab-search"));
  container.querySelector("#ch-ab-sort")?.addEventListener("change", (e) => ctx.onAbFilter?.({ sort: e.target.value }));
  container.querySelectorAll("[data-ch-ab-role]").forEach((chk) =>
    chk.addEventListener("change", () => ctx.onAbToggleRole?.(chk.dataset.chAbRole))
  );
  container.querySelectorAll("[data-ch-ab-type]").forEach((b) =>
    b.addEventListener("click", () => ctx.onAbToggleType?.(b.dataset.chAbType))
  );
  container.querySelectorAll("[data-ch-ab-mega]").forEach((b) =>
    b.addEventListener("click", () => ctx.onAbFilter?.({ mega: b.dataset.chAbMega }))
  );
  container.querySelectorAll("[data-ch-ab-reg]").forEach((b) =>
    b.addEventListener("click", () => ctx.onAbFilter?.({ reg: b.dataset.chAbReg }))
  );

  // Items DB
  container.querySelector("#btn-ch-it-clear")?.addEventListener("click", () => ctx.onItClearFilters?.());
  container.querySelector("#ch-it-search")?.addEventListener("input", (e) => ctx.onItFilter?.({ q: e.target.value }, "ch-it-search"));
  container.querySelector("#ch-it-sort")?.addEventListener("change", (e) => ctx.onItFilter?.({ sort: e.target.value }));
  container.querySelectorAll("[data-ch-it-cat]").forEach((b) =>
    b.addEventListener("click", () => ctx.onItFilter?.({ cat: b.dataset.chItCat }))
  );
  container.querySelectorAll("[data-ch-it-type]").forEach((b) =>
    b.addEventListener("click", () => ctx.onItToggleType?.(b.dataset.chItType))
  );
  container.querySelectorAll("[data-ch-it-eff]").forEach((chk) =>
    chk.addEventListener("change", () => ctx.onItToggleEffect?.(chk.dataset.chItEff))
  );
  container.querySelectorAll("[data-ch-it-vp]").forEach((b) =>
    b.addEventListener("click", () => ctx.onItFilter?.({ vp: b.dataset.chItVp }))
  );

  // Moves DB
  container.querySelector("#btn-ch-mv-clear")?.addEventListener("click", () => ctx.onMvClearFilters?.());
  container.querySelectorAll("[data-ch-mv-calc]").forEach((b) =>
    b.addEventListener("click", () => ctx.onOpenCalcWithMove?.(b.dataset.chMvCalc))
  );
  container.querySelector("#ch-mv-search")?.addEventListener("input", (e) => ctx.onMvFilter?.({ q: e.target.value }, "ch-mv-search"));
  container.querySelector("#ch-mv-sort")?.addEventListener("change", (e) => ctx.onMvFilter?.({ sort: e.target.value }));
  container.querySelectorAll("[data-ch-mv-type]").forEach((b) =>
    b.addEventListener("click", () => ctx.onMvToggleType?.(b.dataset.chMvType))
  );
  container.querySelectorAll("[data-ch-mv-cat]").forEach((b) =>
    b.addEventListener("click", () => ctx.onMvFilter?.({ cat: b.dataset.chMvCat }))
  );
  container.querySelectorAll("[data-ch-mv-role]").forEach((chk) =>
    chk.addEventListener("change", () => ctx.onMvToggleRole?.(chk.dataset.chMvRole))
  );
  container.querySelectorAll("[data-ch-mv-mech]").forEach((chk) =>
    chk.addEventListener("change", () => ctx.onMvToggleMech?.(chk.dataset.chMvMech))
  );

  // Builder
  container.querySelector("#ch-b-team-sel")?.addEventListener("change", (e) => ctx.onBuilderSelectTeam?.(Number(e.target.value)));
  container.querySelector("#ch-b-team-name")?.addEventListener("input", (e) => ctx.onBuilderRenameTeam?.(e.target.value));
  container.querySelector("#btn-ch-b-new")?.addEventListener("click", () => ctx.onBuilderNewTeam?.());
  container.querySelector("#btn-ch-b-dup")?.addEventListener("click", () => ctx.onBuilderDuplicateTeam?.());
  container.querySelector("#btn-ch-b-del")?.addEventListener("click", () => ctx.onBuilderDeleteTeam?.());
  container.querySelector("#btn-ch-b-import")?.addEventListener("click", () => ctx.onBuilderToggleImport?.());
  container.querySelector("#btn-ch-b-import-close")?.addEventListener("click", () => ctx.onBuilderToggleImport?.(false));
  container.querySelector("#btn-ch-b-import-apply")?.addEventListener("click", () => {
    const txt = container.querySelector("#ch-b-import-txt")?.value || "";
    ctx.onBuilderImportShowdown?.(txt, false);
  });
  container.querySelector("#btn-ch-b-import-new")?.addEventListener("click", () => {
    const txt = container.querySelector("#ch-b-import-txt")?.value || "";
    ctx.onBuilderImportShowdown?.(txt, true);
  });
  container.querySelector("#btn-ch-b-export")?.addEventListener("click", () => ctx.onBuilderExport?.());
  container.querySelector("#btn-ch-b-arena")?.addEventListener("click", () => ctx.onBuilderSendToArena?.());
  container.querySelector("#btn-ch-b-calc")?.addEventListener("click", () => ctx.onSubview?.("calc"));
  container.querySelector("#btn-ch-b-slot-calc")?.addEventListener("click", () => ctx.onBuilderSendSlotToCalc?.());
  container.querySelectorAll("[data-ch-b-slot]").forEach((el) =>
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-ch-b-del]") || e.target.closest("[data-ch-b-swap]")) return;
      ctx.onBuilderSelectSlot?.(Number(el.dataset.chBSlot));
    })
  );
  container.querySelectorAll("[data-ch-b-swap]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const [a, c] = b.dataset.chBSwap.split(":").map(Number);
      ctx.onBuilderSwapSlots?.(a, c);
    })
  );
  container.querySelectorAll("[data-ch-b-del]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      ctx.onBuilderRemoveSlot?.(Number(b.dataset.chBDel));
    })
  );
  container.querySelector("#btn-ch-b-replace")?.addEventListener("click", () => ctx.onBuilderForceAdd?.());
  container.querySelector("#btn-ch-b-apply-meta")?.addEventListener("click", () => ctx.onBuilderApplyMetaSet?.());
  container.querySelector("#ch-b-search")?.addEventListener("input", (e) => ctx.onBuilderSearch?.(e.target.value, "ch-b-search"));
  container.querySelector("#ch-b-type")?.addEventListener("change", (e) => ctx.onBuilderFilter?.({ builderType: e.target.value }));
  container.querySelector("#ch-b-sort")?.addEventListener("change", (e) => ctx.onBuilderSort?.(e.target.value));
  container.querySelectorAll("[data-ch-b-sort-col]").forEach((th) =>
    th.addEventListener("click", () => ctx.onBuilderSort?.(th.dataset.chBSortCol))
  );
  container.querySelector("#ch-b-mega")?.addEventListener("change", (e) => ctx.onBuilderFilter?.({ builderMegaOnly: e.target.checked }));
  container.querySelector("#ch-b-all-dex")?.addEventListener("change", (e) => ctx.onBuilderFilter?.({ builderAllDex: e.target.checked }));
  container.querySelectorAll("[data-ch-b-preview]").forEach((tr) =>
    tr.addEventListener("click", (e) => {
      if (e.target.closest("[data-ch-b-add]")) return;
      ctx.onBuilderPreview?.(tr.dataset.chBPreview);
    })
  );
  container.querySelectorAll("[data-ch-b-add]").forEach((b) =>
    b.addEventListener("click", () => ctx.onBuilderAddMon?.(b.dataset.chBAdd))
  );
  container.querySelector("#ch-b-item")?.addEventListener("change", (e) => ctx.onBuilderEditMon?.({ item: e.target.value }));
  container.querySelector("#ch-b-ability")?.addEventListener("change", (e) => ctx.onBuilderEditMon?.({ ability: e.target.value }));
  container.querySelector("#ch-b-nature")?.addEventListener("change", (e) => ctx.onBuilderEditMon?.({ nature: Number(e.target.value) }));
  container.querySelectorAll("[data-ch-b-move]").forEach((s) =>
    s.addEventListener("change", () => ctx.onBuilderEditMove?.(Number(s.dataset.chBMove), s.value))
  );
  container.querySelectorAll("[data-ch-b-preset]").forEach((b) =>
    b.addEventListener("click", () => ctx.onBuilderApplyPreset?.(b.dataset.chBPreset))
  );
  container.querySelectorAll("[data-ch-b-sp]").forEach((r) =>
    r.addEventListener("input", (e) => ctx.onBuilderEditSp?.(r.dataset.chBSp, Number(e.target.value)))
  );
  container.querySelectorAll("[data-ch-b-sp-step]").forEach((b) =>
    b.addEventListener("click", () => ctx.onBuilderStepSp?.(b.dataset.chBSpStep, Number(b.dataset.delta)))
  );

  // Calc 1v1
  container.querySelectorAll("[data-ch-calc-flag]").forEach((b) =>
    b.addEventListener("click", () => {
      const [k, v] = b.dataset.chCalcFlag.split(":");
      ctx.onCalcChange?.({ [k]: v === "1" });
    })
  );
  container.querySelectorAll("[data-ch-calc-toggle]").forEach((b) =>
    b.addEventListener("click", () => ctx.onCalcToggle?.(b.dataset.chCalcToggle))
  );
  container.querySelector("#btn-ch-calc-swap")?.addEventListener("click", () => ctx.onCalcSwap?.());
  container.querySelector("#btn-ch-calc-flip-counter")?.addEventListener("click", (e) => {
    ctx.onCalcSwap?.(e.currentTarget.dataset.counterMv || "");
  });
  container.querySelector("#ch-calc-weather")?.addEventListener("change", (e) => ctx.onCalcChange?.({ weather: e.target.value }));
  container.querySelector("#ch-calc-terrain")?.addEventListener("change", (e) => ctx.onCalcChange?.({ terrain: e.target.value }));
  container.querySelector("#ch-calc-atk-team")?.addEventListener("change", (e) => {
    if (e.target.value !== "") ctx.onCalcLoadFromTeam?.("atk", Number(e.target.value));
  });
  container.querySelector("#ch-calc-def-team")?.addEventListener("change", (e) => {
    if (e.target.value !== "") ctx.onCalcLoadFromTeam?.("def", Number(e.target.value));
  });
  container.querySelector("#ch-calc-atk")?.addEventListener("change", (e) => ctx.onCalcChange?.({ atkId: e.target.value }));
  container.querySelector("#ch-calc-def")?.addEventListener("change", (e) => ctx.onCalcChange?.({ defId: e.target.value }));
  container.querySelector("#ch-calc-move")?.addEventListener("change", (e) => ctx.onCalcChange?.({ moveId: e.target.value }));
  ["atk", "def"].forEach((pf) => {
    container.querySelector(`#ch-calc-${pf}-item`)?.addEventListener("change", (e) => ctx.onCalcChange?.({ [`${pf}Item`]: e.target.value }));
    container.querySelector(`#ch-calc-${pf}-ability`)?.addEventListener("change", (e) => ctx.onCalcChange?.({ [`${pf}Ability`]: e.target.value }));
    container.querySelector(`#ch-calc-${pf}-nature`)?.addEventListener("change", (e) => ctx.onCalcChange?.({ [`${pf}Nature`]: Number(e.target.value) }));
    container.querySelector(`#ch-calc-${pf}-stage`)?.addEventListener("change", (e) => ctx.onCalcChange?.({ [`${pf}Stage`]: Number(e.target.value) }));
    container.querySelector(`#ch-calc-${pf}-preset`)?.addEventListener("change", (e) => ctx.onCalcSetPreset?.(pf, e.target.value));
  });
}
