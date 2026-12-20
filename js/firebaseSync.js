/**
 * Real-time multiplayer sync via Firebase Realtime Database (REST + SSE EventSource).
 * Zero external SDK dependencies — works cleanly both on web hosting and in the single-file HTML bundle.
 */

export const FB_CONFIG_STORAGE_KEY = "pokedata_locke_fb_v1";

export function loadFirebaseConfig() {
  try {
    const raw = localStorage.getItem(FB_CONFIG_STORAGE_KEY);
    if (!raw) return { dbUrl: "", roomCode: "", playerName: "", avatar: "darkrai", autoReconnect: false };
    const p = JSON.parse(raw);
    return {
      dbUrl: String(p.dbUrl || ""),
      roomCode: String(p.roomCode || ""),
      playerName: String(p.playerName || ""),
      avatar: String(p.avatar || "darkrai"),
      autoReconnect: Boolean(p.autoReconnect),
    };
  } catch {
    return { dbUrl: "", roomCode: "", playerName: "", avatar: "darkrai", autoReconnect: false };
  }
}

export function saveFirebaseConfig(cfg) {
  try {
    localStorage.setItem(FB_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch (err) {
    console.warn("No se pudo guardar config de Firebase:", err);
  }
}

export function normalizeFirebaseUrl(rawUrl) {
  let u = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) {
    u = `https://${u}`;
  }
  return u;
}

export function normalizeRoomCode(rawCode) {
  return String(rawCode || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

export function makePlayerSlug(name) {
  const s = String(name || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 20);
  return s || "jugador";
}

export function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "LOCKE-";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createFirebaseRoomClient({
  dbUrl,
  roomCode,
  playerName,
  avatar = "darkrai",
  onRoomUpdate,
  onStatusChange,
}) {
  const cleanUrl = normalizeFirebaseUrl(dbUrl);
  const cleanRoom = normalizeRoomCode(roomCode);
  const playerSlug = makePlayerSlug(playerName);
  const playerAvatar = String(avatar || "darkrai");

  if (cleanUrl.includes("console.firebase.google.com")) {
    throw new Error(
      "Has pegado el enlace de la consola web. Copia la URL de la base de datos que aparece dentro de la pestaña 'Datos' (acaba en .firebasedatabase.app o .firebaseio.com)."
    );
  }
  if (!cleanUrl || (!cleanUrl.includes("firebasedatabase.app") && !cleanUrl.includes("firebaseio.com"))) {
    throw new Error(
      "Introduce la URL de tu Firebase Realtime Database (ej. https://tu-app-default-rtdb.europe-west1.firebasedatabase.app)."
    );
  }
  if (!cleanRoom) {
    throw new Error("Introduce un código de sala (ej. LOCKE-4821).");
  }

  let roomData = { players: {}, shared: null, events: {}, economyShared: null, trades: {} };
  let eventSource = null;
  let pollTimer = null;
  let closed = false;
  let pushTimer = null;

  const roomEndpoint = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}.json`;
  const playerEndpoint = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/players/${encodeURIComponent(playerSlug)}.json`;
  const sharedEndpoint = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/shared.json`;

  function emitUpdate() {
    if (!closed && typeof onRoomUpdate === "function") {
      onRoomUpdate(roomData, playerSlug);
    }
  }

  function applyPatch(path, data) {
    if (path === "/" || !path) {
      roomData =
        data && typeof data === "object"
          ? { players: {}, shared: null, events: {}, economyShared: null, trades: {}, ...data }
          : { players: {}, shared: null, events: {}, economyShared: null, trades: {} };
      emitUpdate();
      return;
    }
    const parts = path.split("/").filter(Boolean);
    let cursor = roomData;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (!cursor[k] || typeof cursor[k] !== "object") cursor[k] = {};
      cursor = cursor[k];
    }
    const last = parts[parts.length - 1];
    if (data === null) delete cursor[last];
    else cursor[last] = data;
    emitUpdate();
  }

  async function fetchFullRoom() {
    const res = await fetch(roomEndpoint, { method: "GET", cache: "no-store" });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error("Permiso denegado (401/403). Revisa las reglas de Firebase Realtime Database.");
      }
      throw new Error(`Error HTTP ${res.status} al leer la sala de Firebase.`);
    }
    const json = await res.json();
    roomData =
      json && typeof json === "object"
        ? { players: {}, shared: null, events: {}, economyShared: null, trades: {}, ...json }
        : { players: {}, shared: null, events: {}, economyShared: null, trades: {} };
    emitUpdate();
  }

  async function pushPlayerState(lockeState) {
    const ts = Number(lockeState.localUpdatedAt) || Date.now();
    lockeState.localUpdatedAt = ts;
    const payload = {
      name: playerName.trim() || playerSlug,
      slug: playerSlug,
      avatar: playerAvatar,
      syncSource: "web",
      updatedAt: ts,
      team: lockeState.team || [],
      pc: lockeState.pc || [],
      graveyard: lockeState.graveyard || [],
      tracker: lockeState.tracker || {},
      economy: lockeState.economy || null,
    };
    const res = await fetch(playerEndpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error("Permiso denegado al guardar en Firebase (revisa las reglas).");
      }
      throw new Error(`Error HTTP ${res.status} al sincronizar.`);
    }
    roomData.players = roomData.players || {};
    roomData.players[playerSlug] = payload;
    emitUpdate();
  }

  async function pushSharedSocial(socialState) {
    const payload = {
      updatedAt: Date.now(),
      updatedBy: playerName.trim() || playerSlug,
      players: socialState.players || [],
      matches: socialState.matches || [],
      rules: socialState.rules || [],
      wheelOptions: socialState.wheelOptions || [],
      missions: socialState.missions || [],
    };
    const res = await fetch(sharedEndpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      roomData.shared = payload;
      emitUpdate();
    }
  }

  function schedulePush(lockeState, includeShared = false) {
    if (closed) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(async () => {
      try {
        await pushPlayerState(lockeState);
        if (includeShared && lockeState.social) {
          await pushSharedSocial(lockeState.social);
        }
        onStatusChange?.("connected", `Sincronizado · ${new Date().toLocaleTimeString("es-ES")}`);
      } catch (err) {
        onStatusChange?.("error", err.message);
      }
    }, 500);
  }

  function startStream() {
    if (typeof EventSource !== "undefined") {
      try {
        eventSource = new EventSource(roomEndpoint);
        eventSource.addEventListener("put", (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            applyPatch(msg.path, msg.data);
            onStatusChange?.("connected", `En directo · ${new Date().toLocaleTimeString("es-ES")}`);
          } catch {}
        });
        eventSource.addEventListener("patch", (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.data && typeof msg.data === "object") {
              for (const [k, v] of Object.entries(msg.data)) {
                const subPath = msg.path === "/" ? `/${k}` : `${msg.path}/${k}`;
                applyPatch(subPath, v);
              }
            }
          } catch {}
        });
        eventSource.onerror = () => {
          // Fallback to light polling if SSE drops
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          if (!closed && !pollTimer) {
            pollTimer = setInterval(() => {
              fetchFullRoom().catch(() => {});
            }, 4000);
          }
        };
      } catch {
        pollTimer = setInterval(() => {
          fetchFullRoom().catch(() => {});
        }, 4000);
      }
    } else {
      pollTimer = setInterval(() => {
        fetchFullRoom().catch(() => {});
      }, 4000);
    }
  }

  async function connect(initialLockeState) {
    onStatusChange?.("connecting", "Conectando a Firebase…");
    await fetchFullRoom();
    const remoteMe = roomData?.players?.[playerSlug];
    const remoteTs = Number(remoteMe?.updatedAt) || 0;
    const localTs = Number(initialLockeState?.localUpdatedAt) || 0;
    if (remoteMe && remoteTs > localTs) {
      // Hay un estado más reciente en la nube (p. ej. PokeData Launcher): lo adoptamos sin sobrescribirlo.
      emitUpdate();
      startStream();
      onStatusChange?.("connected", `Sincronizado desde la nube · sala ${cleanRoom}`);
      return { adoptedRemote: true };
    }
    await pushPlayerState(initialLockeState);
    startStream();
    onStatusChange?.("connected", `Conectado a sala ${cleanRoom} como ${playerName}`);
    return { adoptedRemote: false };
  }

  function disconnect() {
    closed = true;
    if (pushTimer) clearTimeout(pushTimer);
    if (pollTimer) clearInterval(pollTimer);
    if (eventSource) eventSource.close();
    eventSource = null;
    pollTimer = null;
    onStatusChange?.("disconnected", "Desconectado de la sala.");
  }

  async function putBattleSubnode(subpath, payload) {
    const cleanSub = subpath ? `/${subpath.replace(/^\/+/, "")}` : "";
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/battle${cleanSub}.json`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al sincronizar batalla.`);
    }
    applyPatch(`/battle${cleanSub}`, payload);
  }

  async function clearBattle() {
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/battle.json`;
    await fetch(url, { method: "DELETE" });
    applyPatch("/battle", null);
  }

  async function pushLastCard(cardEvent) {
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/lastCard.json`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cardEvent),
    });
    if (res.ok) {
      applyPatch("/lastCard", cardEvent);
    }
  }

  async function pushRoomEvent(ev) {
    const id = ev?.id || `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const payload = {
      id,
      type: String(ev?.type || "info"),
      actor: String(ev?.actor || playerName.trim() || playerSlug),
      actorSlug: String(ev?.actorSlug || playerSlug),
      avatar: String(ev?.avatar || playerAvatar),
      text: String(ev?.text || ""),
      detail: String(ev?.detail || ""),
      at: Number(ev?.at) || Date.now(),
    };
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/events/${encodeURIComponent(id)}.json`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      applyPatch(`/events/${id}`, payload);
    }
    return payload;
  }

  async function pushEconomyShared(ecoShared) {
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/economyShared.json`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ecoShared),
    });
    if (res.ok) {
      applyPatch("/economyShared", ecoShared);
    }
  }

  async function putTrade(tradeId, tradeObj) {
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/trades/${encodeURIComponent(tradeId)}.json`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tradeObj),
    });
    if (res.ok) {
      applyPatch(`/trades/${tradeId}`, tradeObj);
    }
  }

  async function patchTradeFields(tradeId, fieldsObj) {
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/trades/${encodeURIComponent(tradeId)}.json`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fieldsObj),
    });
    if (res.ok && fieldsObj && typeof fieldsObj === "object") {
      for (const [k, v] of Object.entries(fieldsObj)) {
        applyPatch(`/trades/${tradeId}/${k}`, v);
      }
    }
    return res.ok;
  }

  async function deleteTrade(tradeId) {
    const url = `${cleanUrl}/rooms/${encodeURIComponent(cleanRoom)}/trades/${encodeURIComponent(tradeId)}.json`;
    await fetch(url, { method: "DELETE" });
    applyPatch(`/trades/${tradeId}`, null);
  }

  return {
    dbUrl: cleanUrl,
    roomCode: cleanRoom,
    playerSlug,
    playerAvatar,
    playerName: playerName.trim() || playerSlug,
    connect,
    disconnect,
    pushPlayerState,
    pushSharedSocial,
    pushRoomEvent,
    pushEconomyShared,
    putTrade,
    patchTradeFields,
    deleteTrade,
    schedulePush,
    fetchFullRoom,
    putBattleSubnode,
    clearBattle,
    pushLastCard,
    getRoomData: () => roomData,
  };
}
