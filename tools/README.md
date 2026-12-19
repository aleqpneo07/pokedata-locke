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

Al subir a `/rooms/{SALA}/players/{jugador}.json`, el script hace antes un `GET` para **preservar** tus datos de `tracker` (`lives`, `totalLives`, `clauses`, `routes`, `seedNotes`), actualizando únicamente el equipo, PC, cementerio, medallas y el feed de eventos en vivo (`type: "save"`).
