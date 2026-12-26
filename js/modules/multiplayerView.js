/**
 * Vistas modulares de Sala Multijugador (Fase 3):
 * selector de avatar, rejilla en vivo de jugadores, feed de eventos y tablero de misiones.
 */

function _mpEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _mpEventMeta(type) {
  switch (type) {
    case "death":
      return { icon: "🪦", cls: "is-death", label: "Baja" };
    case "badge":
      return { icon: "🏅", cls: "is-badge", label: "Medalla" };
    case "match":
      return { icon: "⚔️", cls: "is-match", label: "Combate" };
    case "mission":
      return { icon: "🎯", cls: "is-mission", label: "Misión" };
    case "join":
      return { icon: "🟢", cls: "is-join", label: "Sala" };
    case "save":
      return { icon: "💾", cls: "is-join", label: "Auto-Sync" };
    default:
      return { icon: "📢", cls: "is-info", label: "Evento" };
  }
}

function _mpFormatTime(ts) {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return "";
  try {
    return new Date(n).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function renderAvatarPicker(container, selectedId, ctx) {
  if (!container || !ctx) return;
  const { avatars = [], byId, attachSprite, onSelect } = ctx;
  const cur = String(selectedId || "darkrai");

  container.innerHTML = avatars
    .map(
      (av) => `
        <button
          type="button"
          class="avatar-chip ${av.id === cur ? "is-selected" : ""}"
          data-avatar-id="${_mpEsc(av.id)}"
          title="${_mpEsc(av.label)}"
          aria-label="Avatar ${_mpEsc(av.label)}"
          aria-pressed="${av.id === cur ? "true" : "false"}"
        >
          <img data-av-sp="${_mpEsc(av.id)}" alt="${_mpEsc(av.label)}" />
          <span>${_mpEsc(av.label)}</span>
        </button>
      `
    )
    .join("");

  container.querySelectorAll("img[data-av-sp]").forEach((img) => {
    const sp = byId?.get(img.dataset.avSp);
    if (sp && attachSprite) attachSprite(img, sp, false, false);
  });

  container.querySelectorAll("[data-avatar-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onSelect) onSelect(btn.dataset.avatarId);
    });
  });
}

export function renderLivePlayersGrid(container, roomData, ctx) {
  if (!container || !ctx) return;
  const { mySlug, viewingSlug, byId, templates = [], escapeHtml, attachSprite, onViewPlayer, onOpenSpecies } = ctx;
  const esc = escapeHtml || _mpEsc;
  const playersObj = roomData?.players || {};
  const entries = Object.values(playersObj);

  if (entries.length === 0) {
    container.innerHTML = `<p class="card-desc">Esperando a que tu compañero se conecte a la sala…</p>`;
    return;
  }

  container.innerHTML = entries
    .map((pl) => {
      const isMe = pl.slug === mySlug;
      const isViewing = pl.slug === viewingSlug;
      const tr = pl.tracker || {};
      const tpl = templates.find((g) => g.id === tr.gameId);
      const badges = Array.isArray(tr.badges) ? tr.badges.filter(Boolean).length : 0;
      const lives = Math.max(0, Number(tr.lives) || 0);
      const totalLives = Math.max(1, Number(tr.totalLives) || Math.max(10, lives));
      const livesPct = Math.min(100, Math.round((lives / totalLives) * 100));
      const team = Array.isArray(pl.team) ? pl.team : [];
      const gy = Array.isArray(pl.graveyard) ? pl.graveyard : [];
      const lastFallen = gy.length > 0 ? gy[gy.length - 1] : null;
      const lastFallenSp = lastFallen ? byId?.get(lastFallen.speciesId) : null;
      const avId = pl.avatar || "darkrai";
      const updated = _mpFormatTime(pl.updatedAt);

      const miniSlots = Array.from({ length: 6 }, (_, i) => {
        const mon = team[i];
        if (!mon) {
          return `<div class="fb-mini-slot is-empty" title="Hueco vacío">—</div>`;
        }
        const sp = byId?.get(mon.speciesId);
        const nm = mon.nickname || sp?.name || mon.speciesId;
        return `
          <div class="fb-mini-slot is-clickable" data-fb-open-sp="${esc(mon.speciesId)}" title="${esc(nm)} Nv.${Number(mon.level) || 1} — Ver en Pokédex">
            <img data-fb-live-sp="${esc(mon.speciesId)}" alt="${esc(nm)}" />
            <span>Nv.${Number(mon.level) || 1}</span>
          </div>
        `;
      }).join("");

      return `
        <article class="fb-live-card ${isViewing ? "is-viewing" : ""} ${isMe ? "is-me" : ""}">
          <div class="fb-live-head">
            <img class="fb-live-avatar" data-fb-live-sp="${esc(avId)}" alt="" />
            <div class="fb-live-id">
              <div class="fb-live-name-row">
                <strong>${esc(pl.name || pl.slug)}</strong>
                ${isMe ? `<span class="meta-pill fb-me-pill">Tú</span>` : `<span class="fb-online-dot" title="En sala"></span>`}
              </div>
              <div class="dd-sub">${esc(tpl ? tpl.name : "Run en curso")}${updated ? ` · ${updated}` : ""}</div>
            </div>
            <button type="button" class="mini-btn" data-fb-view="${esc(pl.slug)}">
              ${isViewing ? "✓ Viendo" : "👁️ Ver partida"}
            </button>
          </div>

          <div class="fb-live-stats">
            <div class="fb-live-stat-bar">
              <div class="fb-live-stat-line">
                <span>❤️ ${lives}/${totalLives}</span>
                <span>🏅 ${badges}/8</span>
                <span>🪦 ${gy.length}</span>
              </div>
              <div class="dash-bar-track">
                <div class="dash-bar-fill ${livesPct <= 25 ? "is-danger" : livesPct <= 55 ? "is-warn" : "is-ok"}" style="width:${livesPct}%"></div>
              </div>
            </div>
          </div>

          <div class="fb-mini-team">${miniSlots}</div>

          ${
            lastFallen
              ? `<div class="fb-live-death">🪦 Última baja: <strong>${esc(
                  lastFallen.nickname || lastFallenSp?.name || lastFallen.speciesId
                )}</strong>${lastFallen.deathCause ? ` — ${esc(lastFallen.deathCause)}` : ""}</div>`
              : ""
          }
        </article>
      `;
    })
    .join("");

  container.querySelectorAll("img[data-fb-live-sp]").forEach((img) => {
    const sp = byId?.get(img.dataset.fbLiveSp);
    if (sp && attachSprite) attachSprite(img, sp, false, false);
  });

  container.querySelectorAll("[data-fb-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onViewPlayer) onViewPlayer(btn.dataset.fbView);
    });
  });

  container.querySelectorAll("[data-fb-open-sp]").forEach((slot) => {
    slot.addEventListener("click", () => {
      if (onOpenSpecies) onOpenSpecies(slot.dataset.fbOpenSp);
    });
  });
}

export function renderRoomEventsFeed(container, events, ctx) {
  if (!container || !ctx) return;
  const {
    filter = "all",
    isOnline = false,
    byId,
    escapeHtml,
    attachSprite,
    onFilterChange,
    onClearLocal,
  } = ctx;
  const esc = escapeHtml || _mpEsc;

  const list = Array.isArray(events) ? events : [];
  const filtered = (filter === "all" ? list : list.filter((ev) => ev.type === filter)).slice(0, 35);

  const filterDefs = [
    { id: "all", label: "Todos" },
    { id: "death", label: "🪦 Muertes" },
    { id: "badge", label: "🏅 Medallas" },
    { id: "match", label: "⚔️ Combates" },
    { id: "mission", label: "🎯 Misiones" },
  ];

  const rowsHtml =
    filtered.length === 0
      ? `<p class="card-desc room-feed-empty">Sin eventos${filter === "all" ? " todavía" : " en esta categoría"}. Las muertes, medallas, combates y misiones aparecerán aquí.</p>`
      : filtered
          .map((ev) => {
            const meta = _mpEventMeta(ev.type);
            const avId = ev.avatar || "darkrai";
            const timeStr = _mpFormatTime(ev.at);
            return `
              <div class="room-event-row ${meta.cls}">
                <span class="room-event-icon" aria-hidden="true">${meta.icon}</span>
                <img class="room-event-avatar" data-ev-sp="${esc(avId)}" alt="" />
                <div class="room-event-body">
                  <div class="room-event-line">
                    <strong>${esc(ev.actor || "Entrenador")}</strong>
                    <span>${esc(ev.text || "")}</span>
                  </div>
                  ${ev.detail ? `<div class="dd-sub">${esc(ev.detail)}</div>` : ""}
                </div>
                <span class="room-event-time">${esc(timeStr)}</span>
              </div>
            `;
          })
          .join("");

  container.innerHTML = `
    <div class="room-feed-toolbar">
      <div class="room-feed-filters">
        ${filterDefs
          .map(
            (f) =>
              `<button type="button" class="mini-btn ${filter === f.id ? "active" : ""}" data-ev-filter="${f.id}">${f.label}</button>`
          )
          .join("")}
      </div>
      ${
        !isOnline && list.length > 0
          ? `<button type="button" class="mini-btn" id="btn-events-clear-local" title="Limpiar historial local">🧹 Limpiar local</button>`
          : ""
      }
    </div>
    <div class="room-feed-list">${rowsHtml}</div>
  `;

  container.querySelectorAll("img[data-ev-sp]").forEach((img) => {
    const sp = byId?.get(img.dataset.evSp);
    if (sp && attachSprite) attachSprite(img, sp, false, false);
  });

  container.querySelectorAll("[data-ev-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onFilterChange) onFilterChange(btn.dataset.evFilter);
    });
  });

  container.querySelector("#btn-events-clear-local")?.addEventListener("click", () => {
    if (onClearLocal) onClearLocal();
  });
}

export function renderMissionsBoard(container, missions, ctx) {
  if (!container || !ctx) return;
  const {
    filter = "all",
    isOnline = false,
    players = [],
    escapeHtml,
    onFilterChange,
    onAddMission,
    onToggleMission,
    onDeleteMission,
  } = ctx;
  const esc = escapeHtml || _mpEsc;

  const list = Array.isArray(missions) ? missions : [];
  const doneCount = list.filter((m) => m.done).length;
  const totalPoints = list.reduce((acc, m) => acc + (m.done ? Number(m.points) || 0 : 0), 0);

  const filtered = list.filter((m) => {
    if (filter === "pending") return !m.done;
    if (filter === "done") return Boolean(m.done);
    if (filter === "group") return m.scope === "group";
    if (filter === "individual") return m.scope === "individual";
    return true;
  });

  const filterDefs = [
    { id: "all", label: "Todas" },
    { id: "pending", label: "Pendientes" },
    { id: "done", label: "Hechas" },
    { id: "group", label: "Grupales" },
    { id: "individual", label: "Individuales" },
  ];

  const datalistOpts = (Array.isArray(players) ? players : [])
    .map((p) => `<option value="${esc(p.name || p)}"></option>`)
    .join("");

  const rowsHtml =
    filtered.length === 0
      ? `<p class="card-desc room-feed-empty">No hay misiones en este filtro.</p>`
      : filtered
          .map((m) => {
            const pts = Number(m.points) || 0;
            const scopeLabel = m.scope === "individual" ? "👤 Individual" : "👥 Grupal";
            return `
              <div class="mission-row ${m.done ? "is-done" : ""}">
                <label class="mission-check-wrap">
                  <input type="checkbox" data-ms-toggle="${esc(m.id)}" ${m.done ? "checked" : ""} />
                  <div class="mission-body">
                    <div class="mission-title">${esc(m.title)}</div>
                    <div class="mission-meta">
                      <span class="mission-scope-pill">${scopeLabel}</span>
                      ${m.assignee ? `<span class="meta-pill">→ ${esc(m.assignee)}</span>` : ""}
                      ${m.done && m.completedBy ? `<span class="dd-sub">✓ ${esc(m.completedBy)}</span>` : ""}
                    </div>
                  </div>
                </label>
                <div class="mission-right">
                  ${pts > 0 ? `<span class="mission-pts-pill">+${pts} pts</span>` : ""}
                  <button type="button" class="mini-btn" data-ms-del="${esc(m.id)}" title="Eliminar misión">✕</button>
                </div>
              </div>
            `;
          })
          .join("");

  container.innerHTML = `
    <div class="missions-top-bar">
      <div class="missions-summary">
        <span class="meta-pill">✅ ${doneCount}/${list.length} completadas</span>
        <span class="meta-pill mission-pts-pill">⭐ ${totalPoints} pts</span>
      </div>
      <span class="meta-pill ${isOnline ? "guide-active-pill" : ""}">
        ${isOnline ? "🟢 Sincronizado en sala" : "💾 Modo local"}
      </span>
    </div>

    <div class="missions-form">
      <input type="text" id="mission-title-input" class="text-input" placeholder="Nuevo reto o misión…" />
      <select id="mission-scope-select" class="select-input" aria-label="Tipo de misión">
        <option value="group">Grupal</option>
        <option value="individual">Individual</option>
      </select>
      <input type="text" id="mission-assignee-input" class="text-input" list="mission-players-datalist" placeholder="Asignado (opc.)" />
      <datalist id="mission-players-datalist">${datalistOpts}</datalist>
      <input type="number" id="mission-points-input" class="text-input" value="10" min="0" max="999" title="Puntos opcionales" aria-label="Puntos" />
      <button type="button" class="btn btn-primary btn-sm" id="btn-mission-add">+ Misión</button>
    </div>

    <div class="room-feed-filters" style="margin-bottom:10px">
      ${filterDefs
        .map(
          (f) =>
            `<button type="button" class="mini-btn ${filter === f.id ? "active" : ""}" data-ms-filter="${f.id}">${f.label}</button>`
        )
        .join("")}
    </div>

    <div class="missions-list">${rowsHtml}</div>
  `;

  const submitMission = () => {
    const titleEl = container.querySelector("#mission-title-input");
    const scopeEl = container.querySelector("#mission-scope-select");
    const assigneeEl = container.querySelector("#mission-assignee-input");
    const ptsEl = container.querySelector("#mission-points-input");
    const title = titleEl?.value.trim() || "";
    if (!title) return;
    if (onAddMission) {
      onAddMission({
        title,
        scope: scopeEl?.value || "group",
        assignee: assigneeEl?.value.trim() || "",
        points: Math.max(0, Math.min(999, Number(ptsEl?.value) || 0)),
      });
    }
  };

  container.querySelector("#btn-mission-add")?.addEventListener("click", submitMission);
  container.querySelector("#mission-title-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitMission();
    }
  });

  container.querySelectorAll("[data-ms-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onFilterChange) onFilterChange(btn.dataset.msFilter);
    });
  });

  container.querySelectorAll("[data-ms-toggle]").forEach((chk) => {
    chk.addEventListener("change", () => {
      if (onToggleMission) onToggleMission(chk.dataset.msToggle);
    });
  });

  container.querySelectorAll("[data-ms-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (onDeleteMission) onDeleteMission(btn.dataset.msDel);
    });
  });
}
