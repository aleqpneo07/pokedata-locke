/**
 * Vista Guía de Edición (gimnasios, Level Caps, Alto Mando, Campeón y combates clave).
 */

function _guideEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const _guideTypeEsToEn = {
  Normal: "Normal",
  Fuego: "Fire",
  Agua: "Water",
  "Eléctrico": "Electric",
  Planta: "Grass",
  Hielo: "Ice",
  Lucha: "Fighting",
  Veneno: "Poison",
  Tierra: "Ground",
  Volador: "Flying",
  "Psíquico": "Psychic",
  Bicho: "Bug",
  Roca: "Rock",
  Fantasma: "Ghost",
  "Dragón": "Dragon",
  Siniestro: "Dark",
  Acero: "Steel",
  Hada: "Fairy",
};

function _guideRenderTypePill(typeLabel, renderTypeBadge) {
  const en = _guideTypeEsToEn[typeLabel];
  if (en && renderTypeBadge) return renderTypeBadge(en, true);
  return `<span class="meta-pill">${_guideEsc(typeLabel || "Variado")}</span>`;
}

function _guideEvalTeamVsType(team, gymTypeLabel, cap, byId, movesById, typeChart) {
  if (!Array.isArray(team) || team.length === 0) return "";
  const capNum = Number(cap) || 0;
  const overCap = capNum > 0 ? team.filter((m) => Number(m.level) > capNum).length : 0;
  const underLevel = capNum > 0 ? team.filter((m) => Number(m.level) < capNum - 5).length : 0;
  const gymTypeEn = _guideTypeEsToEn[gymTypeLabel] || "";

  const pills = [];
  if (capNum > 0) {
    if (overCap > 0) {
      pills.push(`<span class="guide-ready-pill is-warn" title="Pokémon que superan el Level Cap">⚠ ${overCap} &gt;Cap</span>`);
    } else if (underLevel === team.length) {
      pills.push(`<span class="guide-ready-pill is-info" title="Todo el equipo está más de 5 niveles por debajo">↓ Nv. bajo</span>`);
    } else {
      pills.push(`<span class="guide-ready-pill is-ok" title="Todo el equipo respeta el Level Cap">✓ ≤Cap</span>`);
    }
  }

  if (gymTypeEn && typeChart && byId) {
    let resistCount = 0;
    let weakCount = 0;
    let seCount = 0;
    for (const mon of team) {
      const sp = byId.get(mon.speciesId);
      if (!sp) continue;
      const effTypes = Array.isArray(mon.customTypes) && mon.customTypes.length > 0 ? mon.customTypes : sp.types || [];
      let defMult = 1;
      for (const dt of effTypes) {
        defMult *= Number(typeChart[gymTypeEn]?.[dt] ?? 1);
      }
      if (defMult <= 0.5) resistCount += 1;
      else if (defMult >= 2) weakCount += 1;

      let hitsSe = effTypes.some((at) => Number(typeChart[at]?.[gymTypeEn] ?? 1) >= 2);
      if (!hitsSe && movesById && Array.isArray(mon.moves)) {
        hitsSe = mon.moves.some((mid) => {
          const mv = movesById.get(mid);
          return mv && mv.power > 0 && mv.cat !== "Status" && Number(typeChart[mv.type]?.[gymTypeEn] ?? 1) >= 2;
        });
      }
      if (hitsSe) seCount += 1;
    }
    pills.push(`<span class="guide-ready-pill is-ok" title="Pokémon que resisten o son inmunes a ${gymTypeLabel}">🛡️ ${resistCount} res.</span>`);
    pills.push(`<span class="guide-ready-pill is-accent" title="Pokémon con STAB o ataque supereficaz vs ${gymTypeLabel}">⚡ ${seCount} efic.</span>`);
    if (weakCount > 0) {
      pills.push(`<span class="guide-ready-pill is-danger" title="Pokémon débiles a ${gymTypeLabel}">⚠ ${weakCount} déb.</span>`);
    }
  }

  return `<div class="guide-readiness-strip">${pills.join("")}</div>`;
}

export function renderEditionGuideView(container, guide, ctx) {
  if (!container || !guide || !ctx) return;
  const {
    templates,
    activeGameId,
    viewedGameId,
    badges,
    team,
    byId,
    movesById,
    typeChart,
    guideFilter = "all",
    guideQuery = "",
    escapeHtml,
    renderTypeBadge,
    onSelectEdition,
    onApplyEdition,
    onToggleBadge,
    onGuideFilter,
    onGuideQuery,
  } = ctx;
  const esc = escapeHtml || _guideEsc;
  const isSameAsRun = activeGameId === viewedGameId;
  const earnedArr = isSameAsRun && Array.isArray(badges) ? badges : [];

  const optionsHtml = templates
    .map(
      (t) =>
        `<option value="${esc(t.id)}" ${t.id === viewedGameId ? "selected" : ""}>${esc(t.name)}</option>`
    )
    .join("");

  const gyms = Array.isArray(guide.gyms) ? guide.gyms : [];
  const nextGymIdx = isSameAsRun ? gyms.findIndex((g, idx) => !earnedArr[Number.isInteger(g.index) ? g.index : idx]) : -1;
  const doneCount = gyms.filter((g, idx) => Boolean(earnedArr[Number.isInteger(g.index) ? g.index : idx])).length;
  const pendingCount = Math.max(0, gyms.length - doneCount);
  const qNorm = String(guideQuery || "").trim().toLowerCase();

  const filteredGyms = gyms
    .map((g, idx) => ({ g, i: Number.isInteger(g.index) ? g.index : idx, isNext: idx === nextGymIdx }))
    .filter(({ g, i }) => {
      const done = Boolean(earnedArr[i]);
      if (guideFilter === "pending" && done) return false;
      if (guideFilter === "done" && !done) return false;
      if (qNorm) {
        const hay = `${g.leader || ""} ${g.badge || ""} ${g.city || ""} ${g.type || ""} ${g.tips || ""}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

  const gymsHtml = filteredGyms.length
    ? filteredGyms
        .map(({ g, i, isNext }) => {
          const done = Boolean(earnedArr[i]);
          const readinessHtml = isSameAsRun
            ? _guideEvalTeamVsType(team, g.type, g.cap, byId, movesById, typeChart)
            : "";
          return `
            <article class="guide-gym-card ${done ? "is-done" : ""} ${isNext ? "is-next-target" : ""}">
              <div class="guide-gym-head">
                <div>
                  <span class="guide-gym-step">Gimnasio ${i + 1} · Medalla ${esc(g.badge)}${isNext ? ` <span class="guide-next-pill">🎯 Próximo</span>` : ""}</span>
                  <h3 class="guide-gym-leader">${esc(g.leader)}</h3>
                </div>
                <span class="meta-pill guide-cap-pill">Cap ${Number(g.cap) || "—"}</span>
              </div>
              <div class="guide-gym-meta">
                <span>📍 ${esc(g.city || "—")}</span>
                ${g.teamSize ? `<span>👥 ${Number(g.teamSize)} Pokémon</span>` : ""}
                ${_guideRenderTypePill(g.type, renderTypeBadge)}
              </div>
              ${readinessHtml}
              <p class="guide-gym-tips">${esc(g.tips || "")}</p>
              <div class="guide-gym-foot">
                <button
                  type="button"
                  class="mini-btn guide-toggle-btn ${done ? "is-done" : ""}"
                  data-guide-badge-idx="${i}"
                  ${isSameAsRun ? "" : 'title="Aplica esta edición a Mi Run para marcar medallas"'}
                >
                  ${done ? "🏅 Superado" : "○ Pendiente"}
                </button>
              </div>
            </article>
          `;
        })
        .join("")
    : `<p class="card-desc">No hay gimnasios que coincidan con el filtro actual.</p>`;

  const league = guide.league || {};
  const eliteFour = Array.isArray(league.eliteFour) ? league.eliteFour : [];
  const champ = league.champion || null;

  const leagueHtml =
    eliteFour.length > 0 || champ
      ? `
        <section class="card section-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🏆 Liga Pokémon</h2>
              <p class="card-desc">Alto Mando y combate final por el campeonato</p>
            </div>
            ${league.cap ? `<span class="meta-pill guide-cap-pill">Cap Liga ${Number(league.cap)}</span>` : ""}
          </div>
          <div class="guide-league-grid">
            ${eliteFour
              .map(
                (e4) => `
                  <article class="guide-e4-card">
                    <div class="guide-gym-head">
                      <strong>${esc(e4.name)}</strong>
                      ${_guideRenderTypePill(e4.type, renderTypeBadge)}
                    </div>
                    ${isSameAsRun ? _guideEvalTeamVsType(team, e4.type, league.cap, byId, movesById, typeChart) : ""}
                    <p class="guide-gym-tips">${esc(e4.tips || "")}</p>
                  </article>
                `
              )
              .join("")}
            ${
              champ
                ? `
                  <article class="guide-e4-card is-champion">
                    <div class="guide-gym-head">
                      <strong>👑 ${esc(champ.name)}</strong>
                      ${_guideRenderTypePill(champ.type, renderTypeBadge)}
                    </div>
                    ${isSameAsRun ? _guideEvalTeamVsType(team, champ.type, league.cap, byId, movesById, typeChart) : ""}
                    <p class="guide-gym-tips">${esc(champ.tips || "")}</p>
                  </article>
                `
                : ""
            }
          </div>
        </section>
      `
      : "";

  const keyBattles = Array.isArray(guide.keyBattles) ? guide.keyBattles : [];
  const keyHtml =
    keyBattles.length > 0
      ? `
        <section class="card section-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">⚔️ Combates Clave y Picos de Dificultad</h2>
              <p class="card-desc">Encuentros importantes fuera de los gimnasios para evitar sorpresas</p>
            </div>
          </div>
          <div class="guide-keys-list">
            ${keyBattles
              .map(
                (kb) => `
                  <div class="guide-key-row">
                    <div>
                      <strong>${esc(kb.name)}</strong>
                      <div class="dd-sub">📍 ${esc(kb.location || "—")}</div>
                      <p class="guide-gym-tips">${esc(kb.note || "")}</p>
                    </div>
                    ${kb.cap ? `<span class="meta-pill">Cap ${Number(kb.cap)}</span>` : ""}
                  </div>
                `
              )
              .join("")}
          </div>
        </section>
      `
      : "";

  container.innerHTML = `
    <section class="card section-card">
      <div class="guide-top-bar">
        <div>
          <div class="dash-kicker">Guía de Edición</div>
          <h1 class="dash-title">${esc(guide.name || viewedGameId)}</h1>
          <div class="guide-meta-pills">
            ${guide.region ? `<span class="meta-pill">🗺️ ${esc(guide.region)}</span>` : ""}
            ${guide.platform ? `<span class="meta-pill">🎮 ${esc(guide.platform)}</span>` : ""}
            <span class="meta-pill ${isSameAsRun ? "guide-active-pill" : ""}">
              ${isSameAsRun ? "✓ Edición activa en Mi Run" : "Vista previa de otra edición"}
            </span>
          </div>
        </div>
        <div class="guide-controls">
          <div class="ib-field">
            <label for="guide-edition-select">Consultar edición</label>
            <select id="guide-edition-select" class="select-input">${optionsHtml}</select>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-guide-apply" ${isSameAsRun ? "disabled" : ""}>
            ${isSameAsRun ? "✓ Aplicada en Mi Run" : "✅ Aplicar a Mi Run"}
          </button>
        </div>
      </div>
      ${guide.notes ? `<div class="guide-note-banner">ℹ️ ${esc(guide.notes)}</div>` : ""}
    </section>

    <section class="card section-card">
      <div class="card-header">
        <div>
          <h2 class="card-title">🏅 Gimnasios y Level Caps</h2>
          <p class="card-desc">${isSameAsRun ? "Evaluación en vivo de tu equipo activo vs. cada líder. Marca medallas para sincronizar con Tracker y Mi Run." : "Aplica esta edición a Mi Run para vincular el progreso de medallas y el análisis de tu equipo."}</p>
        </div>
        <div class="guide-filter-bar">
          <button type="button" class="mini-btn ${guideFilter === "all" ? "active" : ""}" data-guide-filter="all">Todos (${gyms.length})</button>
          <button type="button" class="mini-btn ${guideFilter === "pending" ? "active" : ""}" data-guide-filter="pending">Pendientes (${pendingCount})</button>
          <button type="button" class="mini-btn ${guideFilter === "done" ? "active" : ""}" data-guide-filter="done">Superados (${doneCount})</button>
          <input type="text" id="guide-search" class="text-input guide-search-input" value="${esc(guideQuery)}" placeholder="Buscar líder, ciudad o tipo…" autocomplete="off" />
        </div>
      </div>
      <div class="guide-gyms-grid">${gymsHtml}</div>
    </section>

    ${leagueHtml}
    ${keyHtml}
  `;

  container.querySelector("#guide-edition-select")?.addEventListener("change", (e) => {
    if (onSelectEdition) onSelectEdition(e.target.value);
  });

  container.querySelector("#btn-guide-apply")?.addEventListener("click", () => {
    if (onApplyEdition) onApplyEdition(viewedGameId);
  });

  container.querySelectorAll("[data-guide-badge-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onToggleBadge) onToggleBadge(Number(btn.dataset.guideBadgeIdx));
    });
  });

  container.querySelectorAll("[data-guide-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onGuideFilter) onGuideFilter(btn.dataset.guideFilter);
    });
  });

  container.querySelector("#guide-search")?.addEventListener("input", (e) => {
    if (onGuideQuery) onGuideQuery(e.target.value);
  });
}
