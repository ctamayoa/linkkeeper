# LinkKeeper — Contexto

App personal (PWA + Google Apps Script + Google Sheets) para guardar, resumir y
ordenar links de TikTok e Instagram. Proyecto nuevo. Stack: HTML, CSS y
JavaScript plano; backend en Apps Script; IA `claude-haiku-5-5`.
Tests: `node --test tests/*.test.js`. Arranque local: configuración `linkkeeper`
de `.claude/launch.json` (`http://localhost:8123`).
**Especificación:** `brief-linkkeeper.md` (alcance, endpoints, seguridad, fases y
pruebas mínimas). Léelo por sección. Detalle de ítems: `BACKLOG.md` (buscar con
grep, no leer entero).

## Tono
Español ecuatoriano, tuteo ("tú/tienes/puedes"), nunca voseo. Sin excepción.

## Ahorro de tokens (obligatorio, siempre)
1. **Caveman activo** en el chat (`full`): frases cortas, sin relleno. Se
   apaga solo para análisis largos o si el usuario lo pide. Código, commits,
   PR y advertencias de seguridad se escriben normal.
2. **Graphify primero:** si existe `graphify-out/`, consulta el grafo
   (`/graphify query ...`) antes de explorar archivos a ciegas.
3. **No leer de más:** `BACKLOG.md` y archivos grandes se buscan con grep o
   por rango; no se re-lee un archivo ya leído ni se re-lee tras un Edit.
4. **Sin subagentes** (proyecto tamaño Mínimo).
5. **Plugin `superpowers` apagado** por defecto en `.claude/settings.json`;
   se enciende solo para trabajo grande/riesgoso, con OK del usuario.
6. **Suite completa una sola vez**, antes del push, y solo si se tocó código
   de producción; si no, tests dirigidos.
7. **Sesión larga:** al cerrar, guardar estado en memoria para retomar tras
   `/clear` sin re-descubrir.

## Memoria y BACKLOG
- **BACKLOG.md:** todo trabajo pendiente es un ítem numerado (título, estado,
  criterio de cierre). Al terminar se mueve a `BACKLOG-archivo.md`. Nada
  importante vive solo en el chat.
- **Memoria** (`~/.claude/projects/<slug>/memory/`): guardar sin que lo pidan
  estado del proyecto, decisiones, feedback del usuario y causas de bugs.
  Una memoria = un hecho, con **Why** y **How to apply**. Índice en `MEMORY.md`.
- "Resuelto" solo con confirmación externa (Sheet real, teléfono, el usuario).
  No afirmar una causa sin evidencia.

## Zonas delicadas (revisar con cuidado, skill `vibesec`)
- `apps-script/Code.gs`: validación de `APP_TOKEN`, clave de Anthropic (solo en
  Script Properties), `delete`, URLs que el script va a buscar (SSRF), texto
  externo escrito al Sheet (inyección de fórmulas) y respuesta de la IA como
  dato no confiable.
- Frontend: texto externo solo con `textContent`, nunca `innerHTML`.
- Ningún error crudo ni traceback al usuario.

## Edición y entorno
- Siempre Edit/Write, nunca `echo >>`/`sed` por comodidad.
- Nunca leer ni commitear `.env`, llaves ni certificados.
- Validar sintaxis tras editar (`node --check` en `.js`; para `Code.gs`, sobre
  una copia `.js` en carpeta temporal).
- Comentarios en español; mismo estilo que el código vecino.
- Textos de la interfaz en español llano.
- Comandos al usuario: uno por bloque, con máquina y carpeta.

## Git
- Rama por ítem. Commitear a menudo en la rama propia.
- **Mergear solo con orden explícita del usuario.** Sin CI por ahora.
- La carpeta está en OneDrive: si git se queja de archivos bloqueados, pausar la
  sincronización.

## Deploy
- Frontend: GitHub Pages (el repo y Pages los crea Carlos).
- Backend: Carlos pega `Code.gs` en Apps Script y **crea una nueva versión de la
  implementación** en cada cambio. Pasos manuales: sección 14 del brief.
- Tras cada cambio, dar pasos exactos: qué subir, dónde, qué verificar y cómo
  revertir.

## Pendiente / conocido
Ver `BACKLOG.md` (abiertos) y `BACKLOG-archivo.md` (cerrados).
