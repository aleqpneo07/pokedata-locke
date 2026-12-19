# PokéData Locke

Aplicación web de segunda pantalla y ecosistema completo para **Nuzlocke / Randomlocke** (compatible 100% con **GitHub Pages** y bundle offline `dist/pokedata-locke.html`).

- **Web en vivo:** https://aleqpneo07.github.io/pokedata-locke/
- **Arquitectura:** ES Modules nativos en JavaScript + CSS modular (`css/styles.css`, `css/ecosystem.css`), sin paso de build obligatorio para desplegar en GitHub Pages.

---

## Módulos incluidos

- **Mi Run (Dashboard):** resumen de vidas, medallas, próximo líder con alerta de *Level Cap*, cláusulas activas, KPIs y últimas bajas del Cementerio.
- **Pokédex Rápida (Gen 1–9):** stats oficiales contrastadas, formas alternativas (Mega, Gigamax, Dinamax, regionales), overrides para Randomizer, calculadora de objetos competitivos y comparador.
- **Equipo, PC y Cementerio:** gestión de 6 slots, reservas, bajas con causa/ruta/fecha, matriz de cobertura y exportación a `.txt` (Showdown).
- **Tracker Locke & Guía de Edición:** rutas dinámicas por edición (`data/editions/*.json`, incluyendo *Pokémon Boundless Black 2*), cláusulas, filtro por estado (`Intercambio / Regalo`), líderes, Alto Mando y combates clave.
- **Combate & Arena Showdown:** comprobador de velocidad, calculadora de daño y arena 1v1 con motor `@pkmn/sim` (vs IA y Online).
- **Cartas de Reto:** mazo minimalista de castigos y beneficios con historial.
- **Colegas (Salas Multijugador Live):** avatares de entrenador, vista en vivo de equipos/vidas/medallas de todos los miembros, feed de eventos (`🪦`, `🏅`, `⚔️`, `🎯`), tablero de misiones compartidas, marcador PvP, reglas y ruleta.
- **Lector de `.sav` / `.dsv` & Editor Boundless Black 2:** parsing 100% cliente-side (Gen 3 GBA y Gen 4/5 NDS) con re-sellado SHA-256 `B2DEXEXT`.

---

## Por qué Firebase Realtime Database (REST + SSE)

Se ha elegido **Firebase Realtime Database mediante API REST + `EventSource` (SSE)** frente a Supabase u otros SDKs porque:

1. **Cero dependencias externas y cero build step:** no requiere `npm` ni SDK pesado; funciona igual en GitHub Pages y en el archivo único offline (`file://`).
2. **Plan Spark gratuito suficiente** para grupos de amigos en tiempo real.
3. **Sincronización instantánea** mediante streaming SSE con fallback automático a polling ligero si la conexión se corta.

---

## Modo Híbrido (Offline-First)

Sin configurar ninguna credencial en la nube, **todas las herramientas funcionan al 100% en local** guardando el progreso en `localStorage` y permitiendo copias de seguridad mediante **Exportar / Importar `.json`** desde la pestaña **Colegas**.

---

## Guía rápida: activar Salas Multijugador gratis (1 minuto)

1. Entra en [console.firebase.google.com](https://console.firebase.google.com) y pulsa **Agregar proyecto** (plan gratuito *Spark*).
2. En el menú lateral abre **Compilación → Realtime Database → Crear base de datos**, elige una región cercana (por ejemplo `europe-west1`) y **Modo de prueba**.
3. En la pestaña **Reglas**, pega y publica:

```json
{
  "rules": {
    "rooms": {
      "$roomId": {
        ".read": true,
        ".write": true
      }
    }
  }
}
```

4. Copia la URL de la base de datos (acaba en `.firebasedatabase.app`) y úsala de cualquiera de estas dos formas:
   - **Para todo tu grupo en GitHub Pages:** pégala en `firebaseDatabaseUrl` dentro de [`config/cloud-config.js`](config/cloud-config.js) y publica los cambios.
   - **Por sesión sin tocar código:** pégala directamente en la pestaña **Colegas → URL de Firebase Realtime Database** y pulsa **Conectar a la Sala** (puedes copiar el enlace de invitación `?room=...&db=...` para enviárselo a tus colegas).

---

## Desarrollo local y versión offline

- **Servidor local (ES Modules):**
  ```bash
  python server.py
  ```
- **Regenerar bundle único offline (`dist/pokedata-locke.html`):**
  ```bash
  python bundle_singlefile.py
  ```

---

## Auto-Sincronización con Emulador y PokéData Launcher (`.exe`)

- **Método A — Nativo en el navegador (Chrome / Edge / Brave):** en **💾 Cargar Save**, pulsa **🔄 Vincular archivo .sav en vivo**. Vigila cambios por `lastModified`, tamaño y huella SHA-256, actualiza tu partida en tiempo real y sube los cambios automáticamente a tu sala Firebase si estás conectado.
- **Método B — Script puente local (`tools/sync_watcher.py`):** funciona en Windows, Linux y macOS (sin dependencias obligatorias) e ideal para Firefox/Safari o ejecución en segundo plano. Consulta [`tools/README.md`](tools/README.md) o copia el comando pre-rellenado desde la pestaña **Cargar Save**.
- **Método C — PokéData Launcher (`dist/PokeData-Launcher.exe`):** aplicación de escritorio Windows que lanza tu emulador, sincroniza equipo/medallas/economía bidireccionalmente con Firebase (incluso con la web cerrada), evalúa las 12 misiones autoverificadas e inyecta canjes pendientes en saves de *Pokémon Boundless Black 2* con copia `.bak` y doble sello SHA-256. Al volver a abrir la web, la reconexión automática adopta el progreso más reciente sin sobrescribirlo. Instrucciones de compilación en [`tools/README.md`](tools/README.md).
