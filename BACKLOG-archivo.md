# BACKLOG (archivo) — LinkKeeper

Ítems cerrados, con fecha y commit.

### 1. Fase 1: backend — cerrado 2026-11-29 (db10652, 456f8a5)
- Prueba real en Apps Script (captura del Sheet y registros): 5 links, 3 TikTok
  resumidos por Claude y 2 Reels "Sin procesar". Un TikTok repetido devolvió
  `duplicate: true`. Las 2 filas hechas con el código nuevo traen autor.
- Se usa Claude Haiku 5.5; DeepSeek descartado por precio.
- Sin confirmar en real: resolución de link corto (el registro solo muestra la
  URL final) y `doPost` (la aplicación web aún no se publica).

### 2. Fase 2: frontend básico — cerrado 2026-11-29 (rama `fase-2-frontend`)
- Aplicación web implementada con el `Code.gs` de `fase-5-pulido`.
- Prueba real en el celular (captura y confirmación del usuario): la app
  publicada muestra 6 links de la hoja y al repetir uno responde "Ya lo tenías".
  Con esto quedan confirmados en real `doPost` y el duplicado por la app.
- Una publicación de Instagram salió con título, resumen, cuenta y categoría.
- No probados en real al cerrar: cambiar estado, editar y borrar.
- 2026-11-29: el usuario confirmó que los botones de estado (Probado, Descartar)
  funcionan en el celular. Editar y borrar siguen sin confirmar.

### Observación abierta
- Los 2 Reels de Instagram no dieron texto. Causa sin confirmar. Si se repite,
  evaluar "nota manual y volver a resumir" (Fase 5).
