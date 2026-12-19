# Puente Local Python (`tools/sync_watcher.py`)

Alternativa opcional al Auto-Sync del navegador (útil en **Firefox/Safari** o para dejarlo corriendo en segundo plano en tu PC mientras juegas en DeSmuME, melonDS o mGBA).

## Requisitos

- **Python 3.9 o superior** (funciona solo con la librería estándar).
- Opcional: instalar `watchdog` para detectar cambios mediante eventos del sistema operativo:
  ```bash
  pip install -r tools/requirements.txt
  ```

## Probar lectura sin subir nada (`--dry-run`)

```powershell
python tools/sync_watcher.py --save "C:\ruta\a\tu\partida.dsv" --gy-box 8 --once --dry-run
```

## Ejecutar en vivo conectado a tu sala Firebase

**Windows (PowerShell):**
```powershell
python tools/sync_watcher.py `
  --save "C:\ruta\a\tu\partida.dsv" `
  --db "https://tu-proyecto-default-rtdb.europe-west1.firebasedatabase.app" `
  --room "LOCKE-4821" `
  --player "Ale" `
  --avatar "infernape" `
  --gy-box 8
```

**Linux / macOS:**
```bash
python3 tools/sync_watcher.py \
  --save "/ruta/a/tu/partida.dsv" \
  --db "https://tu-proyecto-default-rtdb.europe-west1.firebasedatabase.app" \
  --room "LOCKE-4821" \
  --player "Ale" \
  --avatar "infernape" \
  --gy-box 8
```

> **Consejo:** también puedes copiar el comando ya pre-rellenado desde la pestaña **💾 Cargar Save → Método B** dentro de la propia web.
> Si configuras `firebaseDatabaseUrl` y `defaultRoomCode` en `config/cloud-config.js`, el script los lee automáticamente y no hace falta pasar `--db` ni `--room`.

## Qué conserva automáticamente

Al subir a `/rooms/{SALA}/players/{jugador}.json`, el script hace antes un `GET` para **preservar** tus datos de `tracker` (`lives`, `totalLives`, `clauses`, `routes`, `seedNotes`) y tu **`economy`** (`coins`, `tokens`, `inventory`, `autoMissionsClaimed`, `dailyChallenge`, etc.), otorgando además recompensas automáticas por medallas nuevas (`rewardedBadges`, `cleanStreakCount`). Marca `syncSource: "launcher"` para que la web adopte el progreso más reciente al abrirse.

---

## PokéData Launcher (`.exe` de escritorio)

[`tools/launcher_app.py`](launcher_app.py) ofrece una interfaz gráfica de escritorio (Dark/Light) con:

- **Biblioteca de juegos** con autodetección de `.sav`/`.dsv` y Auto-Sync en segundo plano.
- **Canjes / Inventario**: lee tu inventario de Firebase e inyecta objetos pendientes con `bb2ItemId` en saves de *Pokémon Boundless Black 2* (crea copia `.bak` y re-sella CRC-16 + doble SHA-256 `B2DEXEXT`).
- **12 Misiones autoverificadas** evaluadas sobre tu estado sincronizado en la nube.
- **Emuladores** (detección local y enlaces oficiales a mGBA, melonDS, DeSmuME, Azahar, Ryujinx) y lanzador CLI para **Universal Randomizer (JAR)**.

### Compilar `dist/PokeData-Launcher.exe` (Windows)

```powershell
python -m venv tools/.venv
tools\.venv\Scripts\python.exe -m pip install pyinstaller pillow watchdog
tools\.venv\Scripts\python.exe tools\build_launcher_exe.py
```

El ejecutable queda en `dist/PokeData-Launcher.exe` (ignorado en Git para no inflar el repositorio). Los ajustes y logs locales se guardan en `%LOCALAPPDATA%\PokeDataLocke\Launcher\`.
