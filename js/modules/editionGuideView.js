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

export function renderEditionGuideView(container, guide, ctx) {
  if (!container || !guide || !ctx) return;
  const {
    templates,
    activeGameId,
    viewedGameId,
    badges,
    escapeHtml,
    renderTypeBadge,
    onSelectEdition,
    onApplyEdition,
    onToggleBadge,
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
  const gymsHtml = gyms
    .map((g, idx) => {
      const i = Number.isInteger(g.index) ? g.index : idx;
      const done = Boolean(earnedArr[i]);
      return `
        <article class="guide-gym-card ${done ? "is-done" : ""}">
          <div class="guide-gym-head">
            <div>
              <span class="guide-gym-step">Gimnasio ${i + 1} · Medalla ${esc(g.badge)}</span>
              <h3 class="guide-gym-leader">${esc(g.leader)}</h3>
            </div>
            <span class="meta-pill guide-cap-pill">Cap ${Number(g.cap) || "—"}</span>
          </div>
          <div class="guide-gym-meta">
            <span>📍 ${esc(g.city || "—")}</span>
            ${g.teamSize ? `<span>👥 ${Number(g.teamSize)} Pokémon</span>` : ""}
            ${_guideRenderTypePill(g.type, renderTypeBadge)}
          </div>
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
    .join("");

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
          <p class="card-desc">${isSameAsRun ? "Marca cada líder como superado para sincronizarlo automáticamente con tu Tracker y Dashboard." : "Aplica esta edición a Mi Run para vincular el progreso de medallas."}</p>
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
}
