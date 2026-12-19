/**
 * Vista Dashboard / Mi Run (resumen ejecutivo del Nuzlocke/Randomlocke).
 */

function _dashEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _dashLifeTone(pct) {
  if (pct <= 25) return "is-danger";
  if (pct <= 55) return "is-warn";
  return "is-ok";
}

export function renderDashboardView(container, ctx) {
  if (!container || !ctx) return;
  const { locke, byId, templates, escapeHtml, renderTypeBadge, attachSprite, getItemLabel, onNavigate } = ctx;
  const esc = escapeHtml || _dashEsc;
  const tr = locke.tracker || {};
  const tpl =
    templates.find((g) => g.id === tr.gameId) ||
    templates.find((g) => g.id === "emerald") ||
    templates[0];

  const totalLives = Math.max(1, Number(tr.totalLives) || Math.max(10, Number(tr.lives) || 10));
  const lives = Math.max(0, Number(tr.lives) || 0);
  const livesPct = Math.min(100, Math.round((lives / totalLives) * 100));
  const lifeTone = _dashLifeTone(livesPct);

  const badges = Array.isArray(tr.badges) ? tr.badges : [];
  const badgesEarned = badges.filter(Boolean).length;
  const badgesPct = Math.round((badgesEarned / 8) * 100);
  const nextBadgeIdx = badges.findIndex((b) => !b);
  const nextBadge = nextBadgeIdx !== -1 ? tpl.badges[nextBadgeIdx] : null;
  const levelCap = Number(tr.levelCap) || (nextBadge ? nextBadge.cap : 50);

  const team = Array.isArray(locke.team) ? locke.team : [];
  const pc = Array.isArray(locke.pc) ? locke.pc : [];
  const graveyard = Array.isArray(locke.graveyard) ? locke.graveyard : [];
  const routes = Array.isArray(tr.routes) ? tr.routes : [];

  const overCapMons = team.filter((m) => Number(m.level) > levelCap);
  const capturedRoutes = routes.filter((r) => r.status === "captured").length;
  const giftRoutes = routes.filter((r) => r.status === "gift").length;
  const failedRoutes = routes.filter((r) => r.status === "failed" || r.status === "dead").length;
  const resolvedRoutes = routes.filter((r) => r.status && r.status !== "pending").length;
  const lastFallen = graveyard.length > 0 ? graveyard[graveyard.length - 1] : null;
  const lastFallenSp = lastFallen ? byId.get(lastFallen.speciesId) : null;

  const clauses = tr.clauses || {};
  const clauseDefs = [
    { key: "dupes", label: "Cláusula Duplicados" },
    { key: "shiny", label: "Cláusula Shiny" },
    { key: "setMode", label: "Modo Fijo (Set)" },
    { key: "strictCap", label: "Level Cap estricto" },
  ];

  const slotsHtml = Array.from({ length: 6 }, (_, i) => {
    const mon = team[i];
    if (!mon) {
      return `
        <button type="button" class="dash-slot dash-slot-empty" data-dash-nav="team">
          <span class="dash-slot-plus">+</span>
          <span>Hueco ${i + 1} vacío</span>
          <small>Añadir o cargar .sav</small>
        </button>
      `;
    }
    const sp = byId.get(mon.speciesId);
    const dispName = mon.nickname || sp?.name || mon.speciesId;
    const effTypes = Array.isArray(mon.customTypes) && mon.customTypes.length > 0
      ? mon.customTypes
      : sp?.types || [];
    const isOver = Number(mon.level) > levelCap;
    const itemLabel = mon.item && mon.item !== "none" && getItemLabel ? getItemLabel(mon.item) : "";
    return `
      <div class="dash-slot dash-slot-filled ${isOver ? "is-overcap" : ""}" data-dash-open-sp="${esc(mon.speciesId)}" title="Ver en Pokédex">
        <div class="dash-slot-top">
          <span class="dash-lvl-pill ${isOver ? "is-overcap" : ""}">Nv.${Number(mon.level) || 1}${isOver ? " ⚠" : ""}</span>
          ${mon.isShiny ? `<span class="dash-shiny-dot" title="Variocolor">✨</span>` : ""}
        </div>
        <div class="dash-slot-sprite-wrap">
          <img data-dash-sp="${esc(mon.speciesId)}" data-dash-shiny="${mon.isShiny ? "1" : "0"}" alt="${esc(dispName)}" class="dash-slot-sprite" />
        </div>
        <strong class="dash-slot-name">${esc(dispName)}</strong>
        ${mon.nickname && sp ? `<small class="dash-slot-sub">${esc(sp.name)}</small>` : ""}
        <div class="dash-slot-types">${effTypes.map((t) => renderTypeBadge(t, true)).join("")}</div>
        ${itemLabel ? `<div class="dash-slot-meta">🎒 ${esc(itemLabel)}</div>` : `<div class="dash-slot-meta dash-muted">${esc(mon.ability || mon.customAbility || "—")}</div>`}
      </div>
    `;
  }).join("");

  const recentGy = graveyard.slice(-3).reverse();
  const gyHtml = recentGy.length
    ? recentGy
        .map((m) => {
          const sp = byId.get(m.speciesId);
          const name = m.nickname ? `${m.nickname} (${sp?.name || m.speciesId})` : sp?.name || m.speciesId;
          const details = [m.deathRoute || m.route, m.deathDate].filter(Boolean).join(" · ");
          return `
            <div class="dash-gy-row">
              <img data-dash-sp="${esc(m.speciesId)}" data-dash-shiny="${m.isShiny ? "1" : "0"}" alt="" class="dash-gy-sprite" />
              <div class="dash-gy-info">
                <strong>${esc(name)} <span class="dd-sub">Nv.${Number(m.level) || 1}</span></strong>
                <div class="gy-death-note">${esc(m.deathCause || "Sin causa registrada")}${details ? ` — ${esc(details)}` : ""}</div>
              </div>
            </div>
          `;
        })
        .join("")
    : `<p class="card-desc">¡Sin bajas registradas todavía! Sigue así.</p>`;

  container.innerHTML = `
    <section class="card dash-hero">
      <div class="dash-hero-main">
        <div>
          <div class="dash-kicker">Resumen de la Run</div>
          <h1 class="dash-title">${esc(tpl.name)}</h1>
          <div class="dash-clauses-row">
            ${clauseDefs
              .map(
                (c) =>
                  `<span class="dash-clause-pill ${clauses[c.key] ? "is-on" : ""}">${clauses[c.key] ? "✓" : "○"} ${esc(c.label)}</span>`
              )
              .join("")}
          </div>
        </div>
        <div class="dash-quick-actions">
          <button type="button" class="btn btn-primary btn-sm" data-dash-nav="save">💾 Cargar Save</button>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="tracker">🗺️ Tracker</button>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="guide">📖 Guía</button>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="team">🎒 Equipo &amp; PC</button>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="arena">🏟️ Arena</button>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="social">🎲 Colegas</button>
        </div>
      </div>

      ${
        overCapMons.length > 0
          ? `<div class="dash-cap-warning">
              ⚠️ <strong>Alerta Level Cap (${levelCap}):</strong>
              ${overCapMons.map((m) => `${esc(m.nickname || byId.get(m.speciesId)?.name || m.speciesId)} (Nv.${m.level})`).join(", ")}
              supera${overCapMons.length === 1 ? "" : "n"} el límite actual.
            </div>`
          : ""
      }

      <div class="dash-progress-grid">
        <div class="dash-prog-card">
          <div class="dash-prog-head">
            <span>❤️ Vidas restantes</span>
            <strong>${lives} / ${totalLives}</strong>
          </div>
          <div class="dash-bar-track">
            <div class="dash-bar-fill ${lifeTone}" style="width:${livesPct}%"></div>
          </div>
          <small class="card-desc">${livesPct}% de margen restante${clauses.strictCap ? " · Cap estricto activo" : ""}</small>
        </div>

        <div class="dash-prog-card">
          <div class="dash-prog-head">
            <span>🏅 Medallas de Gimnasio</span>
            <strong>${badgesEarned} / 8</strong>
          </div>
          <div class="dash-bar-track">
            <div class="dash-bar-fill is-accent" style="width:${badgesPct}%"></div>
          </div>
          <div class="dash-badge-pips">
            ${tpl.badges
              .map(
                (b, idx) =>
                  `<span class="dash-badge-pip ${badges[idx] ? "is-earned" : ""}" title="${esc(b.name)} — ${esc(b.leader)} (Cap ${b.cap})">${badges[idx] ? "🏅" : idx + 1}</span>`
              )
              .join("")}
          </div>
        </div>

        <div class="dash-prog-card dash-next-card">
          <div class="dash-prog-head">
            <span>🎯 Próximo objetivo</span>
            <span class="meta-pill">Cap ${levelCap}</span>
          </div>
          ${
            nextBadge
              ? `<div class="dash-next-title">${esc(nextBadge.leader)}</div>
                 <small class="card-desc">Medalla ${esc(nextBadge.name)} · Nivel recomendado máx. ${nextBadge.cap}</small>`
              : `<div class="dash-next-title">🏆 Liga Pokémon</div>
                 <small class="card-desc">¡Todas las medallas conseguidas! Prepara tu equipo final.</small>`
          }
          <button type="button" class="mini-btn dash-next-btn" data-dash-nav="guide">Ver estrategia en la Guía →</button>
        </div>
      </div>
    </section>

    <section class="dash-kpi-grid">
      <div class="card dash-kpi-card">
        <span class="dash-kpi-label">Equipo Activo</span>
        <strong class="dash-kpi-val">${team.length} / 6</strong>
        <small class="card-desc">${team.length === 6 ? "Equipo completo" : `${6 - team.length} hueco(s) libres`}</small>
      </div>
      <div class="card dash-kpi-card">
        <span class="dash-kpi-label">Reservas en PC</span>
        <strong class="dash-kpi-val">${pc.length}</strong>
        <small class="card-desc">Disponibles para rotaciones</small>
      </div>
      <div class="card dash-kpi-card">
        <span class="dash-kpi-label">Cementerio (Bajas)</span>
        <strong class="dash-kpi-val ${graveyard.length > 0 ? "is-danger-text" : ""}">${graveyard.length}</strong>
        <small class="card-desc">${
          lastFallen
            ? `Última: ${esc(lastFallen.nickname || lastFallenSp?.name || lastFallen.speciesId)}${lastFallen.deathCause ? ` (${esc(lastFallen.deathCause)})` : ""}`
            : "Sin pérdidas aún"
        }</small>
      </div>
      <div class="card dash-kpi-card">
        <span class="dash-kpi-label">Rutas exploradas</span>
        <strong class="dash-kpi-val">${resolvedRoutes} / ${routes.length}</strong>
        <small class="card-desc">${capturedRoutes} capt. · ${giftRoutes} reg./int. · ${failedRoutes} fall./baja</small>
      </div>
    </section>

    <section class="card section-card">
      <div class="card-header">
        <div>
          <h2 class="card-title">🎒 Tu Equipo Activo (${team.length}/6)</h2>
          <p class="card-desc">Haz clic en cualquier Pokémon para abrir su ficha completa en la Pokédex</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="team">Gestionar Equipo &amp; PC →</button>
      </div>
      <div class="dash-team-grid">${slotsHtml}</div>
    </section>

    <div class="two-col-grid">
      <section class="card section-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🪦 Últimas bajas registradas</h2>
            <p class="card-desc">Registro reciente del Cementerio con causa, ruta y fecha</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="team">Ver todo</button>
        </div>
        <div class="dash-gy-list">${gyHtml}</div>
      </section>

      <section class="card section-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📝 Notas rápidas de la Seed</h2>
            <p class="card-desc">Sincronizadas con el Bloc del Tracker</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="tracker">Editar notas</button>
        </div>
        <div class="dash-notes-box">${
          tr.seedNotes && tr.seedNotes.trim()
            ? esc(tr.seedNotes).replace(/\n/g, "<br/>")
            : `<span class="card-desc">Todavía no has escrito notas de la seed. Añádelas desde el Tracker Locke.</span>`
        }</div>
      </section>
    </div>
  `;

  container.querySelectorAll("img[data-dash-sp]").forEach((img) => {
    const sp = byId.get(img.dataset.dashSp);
    if (sp && attachSprite) attachSprite(img, sp, img.dataset.dashShiny === "1", false);
  });

  container.querySelectorAll("[data-dash-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onNavigate) onNavigate(btn.dataset.dashNav);
    });
  });

  container.querySelectorAll("[data-dash-open-sp]").forEach((card) => {
    card.addEventListener("click", () => {
      if (ctx.onOpenSpecies) ctx.onOpenSpecies(card.dataset.dashOpenSp);
    });
  });
}
