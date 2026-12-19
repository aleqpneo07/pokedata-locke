/**
 * Servicio de Auto-Sincronización nativa con emulador (Método A: File System Access API).
 * Vigila cambios por lastModified + tamaño + huella SHA-256 del contenido
 * para evitar lecturas redundantes o a mitad de escritura.
 */

function _asvcFallbackHashHex(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    h1 ^= b;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (b + (i & 0xff)) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return (
    h1.toString(16).padStart(8, "0") +
    h2.toString(16).padStart(8, "0") +
    (bytes.length >>> 0).toString(16).padStart(8, "0")
  );
}

export function isFileSystemAccessSupported() {
  return (
    typeof window !== "undefined" &&
    typeof window.showOpenFilePicker === "function"
  );
}

export async function computeBufferFingerprintHex(arrayBuffer) {
  try {
    if (
      typeof crypto !== "undefined" &&
      crypto.subtle &&
      typeof crypto.subtle.digest === "function"
    ) {
      const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
      const out = new Uint8Array(digest);
      let hex = "";
      for (let i = 0; i < out.length; i++) {
        hex += out[i].toString(16).padStart(2, "0");
      }
      return hex;
    }
  } catch {
    // Fallback determinista en file:// o contextos sin WebCrypto
  }
  return _asvcFallbackHashHex(arrayBuffer);
}

export function createAutoSyncController({
  intervalMs = 2000,
  onFileChanged,
  onStateChange,
} = {}) {
  let handle = null;
  let timer = null;
  let inFlight = false;
  let lastMod = 0;
  let lastSize = -1;
  let lastHash = "";
  let fileName = "";
  let lastSyncAt = 0;
  let syncCount = 0;
  let status = isFileSystemAccessSupported() ? "disconnected" : "unsupported";
  let lastMessage = "";
  let currentIntervalMs = Math.max(1000, Math.min(15000, Number(intervalMs) || 2000));

  function snapshot() {
    return {
      status,
      message: lastMessage,
      fileName,
      lastHash,
      lastSyncAt,
      syncCount,
      intervalMs: currentIntervalMs,
      supported: isFileSystemAccessSupported(),
    };
  }

  function emit(nextStatus, message = "") {
    status = nextStatus;
    lastMessage = message;
    if (typeof onStateChange === "function") {
      onStateChange(snapshot());
    }
  }

  async function checkNow(force = false) {
    if (!handle || inFlight) return false;
    inFlight = true;
    try {
      const file = await handle.getFile();
      if (!force && file.lastModified === lastMod && file.size === lastSize) {
        return false;
      }

      const buffer = await file.arrayBuffer();
      const hash = await computeBufferFingerprintHex(buffer);
      lastMod = file.lastModified;
      lastSize = file.size;
      fileName = file.name;

      if (!force && hash === lastHash) {
        return false;
      }

      lastHash = hash;
      lastSyncAt = Date.now();
      syncCount += 1;
      const isInitial = syncCount === 1;

      if (typeof onFileChanged === "function") {
        await onFileChanged({
          buffer,
          fileName: file.name,
          hash,
          lastModified: file.lastModified,
          size: file.size,
          isInitial,
        });
      }

      emit(
        "synced",
        `Sincronizado (${file.name}) · ${new Date(lastSyncAt).toLocaleTimeString("es-ES")}`
      );
      return true;
    } catch (err) {
      // No detenemos el timer: el emulador puede bloquear brevemente el archivo al guardar
      emit("error", `Error leyendo el archivo: ${err?.message || err}`);
      return false;
    } finally {
      inFlight = false;
    }
  }

  function startTimer() {
    if (timer) clearInterval(timer);
    if (!handle) return;
    timer = setInterval(() => {
      checkNow(false);
    }, currentIntervalMs);
  }

  async function pickAndStart() {
    if (!isFileSystemAccessSupported()) {
      emit(
        "unsupported",
        "Tu navegador no soporta File System Access API. Usa Chrome/Edge/Brave o el script puente tools/sync_watcher.py."
      );
      return false;
    }
    try {
      const [picked] = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: "Pokémon Save (.sav / .dsv / .srm)",
            accept: { "application/octet-stream": [".sav", ".dsv", ".srm"] },
          },
        ],
      });
      if (!picked) return false;
      handle = picked;
      lastMod = 0;
      lastSize = -1;
      lastHash = "";
      syncCount = 0;
      fileName = picked.name || "";
      emit("watching", `Vigilando ${fileName || "archivo"}…`);
      await checkNow(true);
      startTimer();
      return true;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return false;
      }
      emit("error", `Error vinculando archivo: ${err?.message || err}`);
      return false;
    }
  }

  function setIntervalMs(ms) {
    currentIntervalMs = Math.max(1000, Math.min(15000, Number(ms) || 2000));
    if (handle && timer) {
      startTimer();
      emit(status, lastMessage);
    }
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    handle = null;
    lastMod = 0;
    lastSize = -1;
    lastHash = "";
    fileName = "";
    syncCount = 0;
    lastSyncAt = 0;
    emit(
      isFileSystemAccessSupported() ? "disconnected" : "unsupported",
      isFileSystemAccessSupported()
        ? "Auto-sync detenido."
        : "Tu navegador no soporta File System Access API."
    );
  }

  return {
    pickAndStart,
    checkNow,
    setIntervalMs,
    stop,
    getStatus: snapshot,
  };
}
