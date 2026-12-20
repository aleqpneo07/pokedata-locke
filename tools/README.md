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

## PokéData Launcher (`.exe` de escritorio · WebView2)

[`tools/launcher_app.py`](launcher_app.py) y la interfaz [`tools/launcher_ui/`](launcher_ui/) ofrecen una aplicación de escritorio Windows (**Edge WebView2** vía `pywebview`) con estilo carbón oscuro, tarjetas translúcidas, fondo personalizado, **16 colores de acento + selector libre**, y **7 secciones**:

- **Inicio:** tarjeta *Continuar* (portada cuadrada + `Jugar ahora`), estado de *Tu partida en la web* (`¿Por qué no sube?`, registro y sync manual), acceso directo *Abrir web* y guía rápida.
- **Biblioteca:** cuadrícula de portadas cuadradas agrupadas (*Con sala asignada* / *Otras ROMs*), filtro por plataforma (`GBA`, `DS`, `3DS`, `Switch`) y autodetección de saves.
- **Inventario:** buscador, **7 bolsillos coloreados** (`Objetos`, `Medicinas`, `Poké Balls`, `Batalla`, `Bayas`, `MT y MO`, `Nuzlocke`), selección múltiple e inyección selectiva en saves *Boundless Black 2* (copia `.bak` + doble sello SHA-256 `B2DEXEXT`).
- **Randomizar:** **8 pestañas** de configuración, 4 presets, borrador automático, exportar/importar JSON, *Publicar en la sala* y lanzador CLI de `PokeRandoZX.jar`.
- **Ajustes:** acordeones de *Conexión Firebase*, *Idioma*, *Sonido*, *Actualizaciones*, *Color de acento*, *Fondo*, *Portadas* y *Emuladores*.
- **Licencias** y **Ayuda**.

### Compilar `dist/PokeData-Launcher.exe` (Windows)

```powershell
python -m venv tools/.venv
tools\.venv\Scripts\python.exe -m pip install pyinstaller pillow watchdog pywebview
tools\.venv\Scripts\python.exe tools\build_launcher_exe.py
```

El ejecutable queda en `dist/PokeData-Launcher.exe` (ignorado en Git). Los ajustes, portadas, fondo y logs se guardan en `%LOCALAPPDATA%\PokeDataLocke\Launcher\`.
