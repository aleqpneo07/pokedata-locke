/**
 * Gestión de series al Mejor de 3 (Bo3) / Combate único (Bo1) para Arena Showdown.
 * - Soporta 1v1 Online (Firebase, sincronizado en meta.series + nextReady) y combates locales vs IA.
 * - Contabilización idempotente mediante scoredBattleIds[battleId].
 * - Prefijo interno _as* para compatibilidad con bundle_singlefile.py (IIFE).
 */

const _AS_STORAGE_KEY = "pokedata_arena_series_mode_v1";

function _asEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _asCleanName(name, fallback) {
  const s = String(name ?? "").trim();
  return s || fallback;
}

function _asNormalizeNameKey(name) {
  return String(name ?? "").trim().toLowerCase();
}

export function loadArenaSeriesMode() {
  try {
    const raw = localStorage.getItem(_AS_STORAGE_KEY);
    if (raw === "1") return 1;
    if (raw === "3") return 3;
  } catch {}
  return 3;
}

export function saveArenaSeriesMode(bestOf) {
  const clean = Number(bestOf) === 1 ? "1" : "3";
  try {
    localStorage.setItem(_AS_STORAGE_KEY, clean);
  } catch {}
}

export function createArenaSeries({
  bestOf = 1,
  p1Name = "Jugador 1",
  p2Name = "Rival",
} = {}) {
  const bo = Number(bestOf) === 3 ? 3 : 1;
  return {
    bestOf: bo,
    winsNeeded: bo === 3 ? 2 : 1,
    gameNum: 1,
    p1Name: _asCleanName(p1Name, "Jugador 1"),
    p2Name: _asCleanName(p2Name, "Rival"),
    p1Wins: 0,
    p2Wins: 0,
    history: [],
    scoredBattleIds: {},
    seriesWinnerSide: "",
    seriesWinnerName: "",
  };
}

export function normalizeArenaSeries(raw) {
  if (!raw || typeof raw !== "object") return null;
  const bo = Number(raw.bestOf) === 3 ? 3 : 1;
  const winsNeeded = bo === 3 ? 2 : 1;
  const p1Name = _asCleanName(raw.p1Name, "Jugador 1");
  const p2Name = _asCleanName(raw.p2Name, "Rival");
  const p1Wins = Math.max(0, Math.floor(Number(raw.p1Wins) || 0));
  const p2Wins = Math.max(0, Math.floor(Number(raw.p2Wins) || 0));
  const gameNum = Math.max(1, Math.floor(Number(raw.gameNum) || 1));

  const rawHist = Array.isArray(raw.history)
    ? raw.history
    : raw.history && typeof raw.history === "object"
    ? Object.values(raw.history)
    : [];

  const history = rawHist
    .filter((h) => h && typeof h === "object")
    .map((h) => {
      const side = h.winnerSide === "p1" || h.winnerSide === "p2" ? h.winnerSide : "tie";
      return {
        gameNum: Math.max(1, Math.floor(Number(h.gameNum) || 1)),
        battleId: String(h.battleId || ""),
        winnerSide: side,
        winnerName: side === "tie" ? "Empate" : _asCleanName(h.winnerName, side === "p1" ? p1Name : p2Name),
        isTie: Boolean(h.isTie || side === "tie"),
      };
    })
    .sort((a, b) => a.gameNum - b.gameNum);

  const scoredBattleIds = {};
  if (raw.scoredBattleIds && typeof raw.scoredBattleIds === "object") {
    for (const [k, v] of Object.entries(raw.scoredBattleIds)) {
      if (v) scoredBattleIds[k] = true;
    }
  }

  let seriesWinnerSide =
    raw.seriesWinnerSide === "p1" || raw.seriesWinnerSide === "p2"
      ? raw.seriesWinnerSide
      : "";
  let seriesWinnerName = _asCleanName(raw.seriesWinnerName, "");

  if (!seriesWinnerSide) {
    if (p1Wins >= winsNeeded) {
      seriesWinnerSide = "p1";
      seriesWinnerName = p1Name;
    } else if (p2Wins >= winsNeeded) {
      seriesWinnerSide = "p2";
      seriesWinnerName = p2Name;
    }
  } else if (!seriesWinnerName) {
    seriesWinnerName = seriesWinnerSide === "p1" ? p1Name : p2Name;
  }

  return {
    bestOf: bo,
    winsNeeded,
    gameNum,
    p1Name,
    p2Name,
    p1Wins,
    p2Wins,
    history,
    scoredBattleIds,
    seriesWinnerSide,
    seriesWinnerName,
  };
}

export function recordArenaSeriesGame(series, { battleId, winnerName = "", winnerSide = "" } = {}) {
  const norm = normalizeArenaSeries(series);
  if (!norm) {
    return { series: null, changed: false, seriesEnded: false, isTie: false, winnerSide: "" };
  }
  const bid = String(battleId || "").trim();
  if (!bid || norm.scoredBattleIds[bid] || norm.seriesWinnerSide) {
    return {
      series: norm,
      changed: false,
      seriesEnded: Boolean(norm.seriesWinnerSide),
      isTie: false,
      winnerSide: norm.seriesWinnerSide,
    };
  }

  const wNorm = _asNormalizeNameKey(winnerName);
  const p1Norm = _asNormalizeNameKey(norm.p1Name);
  const p2Norm = _asNormalizeNameKey(norm.p2Name);

  let resolvedSide = "";
  if (winnerSide === "p1" || winnerSide === "p2" || winnerSide === "tie") {
    resolvedSide = winnerSide;
  } else if (!wNorm || wNorm === "tie" || wNorm === "empate") {
    resolvedSide = "tie";
  } else if (wNorm === p1Norm && wNorm !== p2Norm) {
    resolvedSide = "p1";
  } else if (wNorm === p2Norm && wNorm !== p1Norm) {
    resolvedSide = "p2";
  } else if (wNorm.includes(p1Norm) && !wNorm.includes(p2Norm)) {
    resolvedSide = "p1";
  } else if (wNorm.includes(p2Norm) && !wNorm.includes(p1Norm)) {
    resolvedSide = "p2";
  } else {
    resolvedSide = "tie";
  }

  const isTie = resolvedSide === "tie";
  const nextP1Wins = norm.p1Wins + (resolvedSide === "p1" ? 1 : 0);
  const nextP2Wins = norm.p2Wins + (resolvedSide === "p2" ? 1 : 0);
  const resolvedWinnerName = isTie
    ? "Empate"
    : resolvedSide === "p1"
    ? norm.p1Name
    : norm.p2Name;

  const nextHistory = [
    ...norm.history,
    {
      gameNum: norm.gameNum,
      battleId: bid,
      winnerSide: resolvedSide,
      winnerName: resolvedWinnerName,
      isTie,
    },
  ];
  const nextScored = { ...norm.scoredBattleIds, [bid]: true };

  let seriesWinnerSide = "";
  let seriesWinnerName = "";
  if (nextP1Wins >= norm.winsNeeded) {
    seriesWinnerSide = "p1";
    seriesWinnerName = norm.p1Name;
  } else if (nextP2Wins >= norm.winsNeeded) {
    seriesWinnerSide = "p2";
    seriesWinnerName = norm.p2Name;
  }

  const nextSeries = {
    ...norm,
    p1Wins: nextP1Wins,
    p2Wins: nextP2Wins,
    history: nextHistory,
    scoredBattleIds: nextScored,
    seriesWinnerSide,
    seriesWinnerName,
  };

  return {
    series: nextSeries,
    changed: true,
    seriesEnded: Boolean(seriesWinnerSide),
    isTie,
    winnerSide: resolvedSide,
  };
}

function _asRenderPips(wins, needed) {
  const arr = [];
  for (let i = 0; i < needed; i++) {
    arr.push(`<span class="ps-series-pip ${i < wins ? "is-won" : ""}" aria-hidden="true"></span>`);
  }
  return arr.join("");
}

export function renderArenaSeriesBarHtml(
  series,
  { amGuest = false, gameEnded = false, canConcedeGame = false } = {}
) {
  const norm = normalizeArenaSeries(series);
  if (!norm || norm.bestOf !== 3) return "";

  const myName = amGuest ? norm.p2Name : norm.p1Name;
  const oppName = amGuest ? norm.p1Name : norm.p2Name;
  const myWins = amGuest ? norm.p2Wins : norm.p1Wins;
  const oppWins = amGuest ? norm.p1Wins : norm.p2Wins;
  const mySideKey = amGuest ? "p2" : "p1";

  const isTiebreaker = !norm.seriesWinnerSide && norm.p1Wins === 1 && norm.p2Wins === 1;
  let headlineHtml = "";
  if (norm.seriesWinnerSide) {
    headlineHtml = `🏆 CAMPEÓN DE LA SERIE: <strong>${_asEsc(norm.seriesWinnerName)}</strong> (${myWins}–${oppWins})`;
  } else if (isTiebreaker) {
    headlineHtml = `🔥 DESEMPATE (1–1) · Combate ${norm.gameNum}`;
  } else {
    headlineHtml = `🏆 Mejor de 3 · Combate ${norm.gameNum}`;
  }

  const historyChips = norm.history
    .map((h) => {
      const cls = h.isTie ? "is-tie" : h.winnerSide === mySideKey ? "is-me" : "is-opp";
      const label = h.isTie ? "Empate" : h.winnerName;
      return `<span class="ps-series-chip ${cls}" title="Combate ${h.gameNum}: ${_asEsc(label)}">J${h.gameNum}: ${_asEsc(label)}</span>`;
    })
    .join("");

  const concedeBtn =
    !gameEnded && !norm.seriesWinnerSide && canConcedeGame
      ? `<button type="button" class="btn btn-sm ps-series-concede-btn" id="btn-arena-concede-game" title="Conceder solo el combate actual y pasar al siguiente de la serie">🏳️ Conceder Combate ${norm.gameNum}</button>`
      : "";

  return `
    <div class="ps-series-top">
      <div class="ps-series-player is-me">
        <span class="ps-series-name" title="${_asEsc(myName)}">${_asEsc(myName)}</span>
        <span class="ps-series-pips">${_asRenderPips(myWins, norm.winsNeeded)}</span>
        <span class="ps-series-score">${myWins}</span>
      </div>

      <div class="ps-series-center">
        <div class="ps-series-headline ${isTiebreaker ? "is-tiebreak" : ""} ${norm.seriesWinnerSide ? "is-done" : ""}">${headlineHtml}</div>
        ${historyChips ? `<div class="ps-series-chips">${historyChips}</div>` : ""}
      </div>

      <div class="ps-series-player is-opp">
        <span class="ps-series-score">${oppWins}</span>
        <span class="ps-series-pips">${_asRenderPips(oppWins, norm.winsNeeded)}</span>
        <span class="ps-series-name" title="${_asEsc(oppName)}">${_asEsc(oppName)}</span>
      </div>
    </div>
    ${concedeBtn ? `<div class="ps-series-actions">${concedeBtn}</div>` : ""}
  `;
}

export function renderArenaSeriesEndPanelHtml(
  series,
  { amGuest = false, isOnline = false, myReady = false, oppReady = false, lastWinner = "" } = {}
) {
  const norm = normalizeArenaSeries(series);
  if (!norm || norm.bestOf !== 3) return "";

  const myName = amGuest ? norm.p2Name : norm.p1Name;
  const oppName = amGuest ? norm.p1Name : norm.p2Name;
  const myWins = amGuest ? norm.p2Wins : norm.p1Wins;
  const oppWins = amGuest ? norm.p1Wins : norm.p2Wins;
  const isTiebreakerNext = !norm.seriesWinnerSide && norm.p1Wins === 1 && norm.p2Wins === 1;
  const nextGameNum = norm.gameNum + 1;

  if (norm.seriesWinnerSide) {
    const iWon = (amGuest && norm.seriesWinnerSide === "p2") || (!amGuest && norm.seriesWinnerSide === "p1");
    const summaryText = norm.history
      .map((h) => `J${h.gameNum}: ${h.isTie ? "Empate" : h.winnerName}`)
      .join(" · ");

    const btnsHtml = isOnline
      ? amGuest
        ? `<span class="ps-series-hint">El anfitrión puede iniciar la revancha.</span>
           <button type="button" class="btn btn-ghost btn-sm" id="btn-arena-close-series">Cerrar serie</button>`
        : `<button type="button" class="btn btn-primary btn-sm" id="btn-arena-rematch-series">🔄 Nueva Serie Bo3</button>
           <button type="button" class="btn btn-ghost btn-sm" id="btn-arena-close-series">Cerrar serie</button>`
      : `<button type="button" class="btn btn-primary btn-sm" id="btn-arena-rematch-series">🔄 Nueva Serie Bo3</button>
         <button type="button" class="btn btn-ghost btn-sm" id="btn-arena-close-series">Cerrar serie</button>`;

    return `
      <div class="ps-series-end-head ${iWon ? "is-win" : "is-loss"}">
        <div class="ps-series-end-title">🏆 ¡${_asEsc(norm.seriesWinnerName)} gana la serie (${myWins}–${oppWins})!</div>
        ${summaryText ? `<div class="ps-series-end-sub">${_asEsc(summaryText)}</div>` : ""}
      </div>
      <div class="ps-series-end-btns">${btnsHtml}</div>
    `;
  }

  const lastW = String(lastWinner || "").trim();
  const isLastTie = !lastW || _asNormalizeNameKey(lastW) === "tie" || _asNormalizeNameKey(lastW) === "empate";
  const lastLine = isLastTie
    ? `Combate ${norm.gameNum} empatado — no suma punto.`
    : `Ganador del Combate ${norm.gameNum}: ${lastW}.`;

  const titleHtml = isTiebreakerNext
    ? `🔥 ¡EMPATE 1–1! Combate ${nextGameNum} de desempate`
    : `Fin del Combate ${norm.gameNum} — Marcador ${myWins}–${oppWins}`;

  if (isOnline) {
    const readyRow = `
      <div class="ps-series-ready-row">
        <span class="ps-series-ready-pill ${myReady ? "is-ready" : ""}">${_asEsc(myName)}: ${myReady ? "✅ Listo" : "⏳ Pendiente"}</span>
        <span class="ps-series-ready-pill ${oppReady ? "is-ready" : ""}">${_asEsc(oppName)}: ${oppReady ? "✅ Listo" : "⏳ Esperando…"}</span>
      </div>
    `;
    const btnLabel = myReady
      ? "⏳ Esperando al rival…"
      : isTiebreakerNext
      ? `🔥 Listo para el Desempate (C${nextGameNum})`
      : `✅ Listo para Combate ${nextGameNum}`;

    return `
      <div class="ps-series-end-head ${isTiebreakerNext ? "is-tiebreak" : ""}">
        <div class="ps-series-end-title">${titleHtml}</div>
        <div class="ps-series-end-sub">${_asEsc(lastLine)}</div>
        ${readyRow}
      </div>
      <div class="ps-series-end-btns">
        <button type="button" class="btn ${myReady ? "btn-ghost" : "btn-primary"} btn-sm" id="btn-arena-next-game" ${myReady ? "disabled" : ""}>${btnLabel}</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-arena-close-series">Cerrar serie</button>
      </div>
    `;
  }

  return `
    <div class="ps-series-end-head ${isTiebreakerNext ? "is-tiebreak" : ""}">
      <div class="ps-series-end-title">${titleHtml}</div>
      <div class="ps-series-end-sub">${_asEsc(lastLine)}</div>
    </div>
    <div class="ps-series-end-btns">
      <button type="button" class="btn btn-primary btn-sm" id="btn-arena-next-game">${
        isTiebreakerNext
          ? `🔥 Jugar Desempate (Combate ${nextGameNum})`
          : `▶️ Jugar Combate ${nextGameNum}`
      }</button>
      <button type="button" class="btn btn-ghost btn-sm" id="btn-arena-close-series">Cerrar serie</button>
    </div>
  `;
}
