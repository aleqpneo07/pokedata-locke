/**
 * Configuración centralizada de nube (Modo Híbrido Offline-First).
 *
 * Si dejas `firebaseDatabaseUrl` vacío, la aplicación funciona al 100% en local
 * (localStorage + exportación/importación .json) sin requerir ningún servidor.
 * También puedes introducir la URL directamente desde la pestaña "Colegas".
 */

export const CLOUD_CONFIG = {
  provider: "firebase-rtdb",
  // Pega aquí la URL de tu Firebase Realtime Database (plan Spark gratuito)
  // Ejemplo: "https://tu-proyecto-default-rtdb.europe-west1.firebasedatabase.app"
  firebaseDatabaseUrl: "",
  // Opcional: código de sala predeterminado para tu grupo (ej. "LOCKE-2026")
  defaultRoomCode: "",
  autoConnectOnLoad: false,
};

function _cloudCfgClean(val) {
  return String(val || "").trim();
}

export function getResolvedCloudDbUrl(savedUrl = "", urlParamDb = "") {
  const fromParam = _cloudCfgClean(urlParamDb);
  if (fromParam) return fromParam;
  const fromSaved = _cloudCfgClean(savedUrl);
  if (fromSaved) return fromSaved;
  return _cloudCfgClean(CLOUD_CONFIG.firebaseDatabaseUrl);
}

export function isCloudConfigured(candidateUrl = "") {
  const u = _cloudCfgClean(candidateUrl || CLOUD_CONFIG.firebaseDatabaseUrl);
  if (!u) return false;
  if (u.includes("tu-proyecto") || u.includes("YOUR_")) return false;
  return u.includes("firebasedatabase.app") || u.includes("firebaseio.com");
}
