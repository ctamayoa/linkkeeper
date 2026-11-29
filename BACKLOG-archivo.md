# BACKLOG (archivo) — LinkKeeper

Ítems cerrados, con fecha y commit.

### 1. Fase 1: backend — cerrado 2026-11-29 (db10652, 456f8a5)
- Prueba real en Apps Script (captura del Sheet y registros): 5 links, 3 TikTok
  resumidos por Claude y 2 Reels "Sin procesar". Un TikTok repetido devolvió
  `duplicate: true`. Las 2 filas hechas con el código nuevo traen autor.
- Se usa Claude Haiku 5.5; DeepSeek descartado por precio.
- Sin confirmar en real: resolución de link corto (el registro solo muestra la
  URL final) y `doPost` (la aplicación web aún no se publica).

### Observación abierta
- Los 2 Reels de Instagram no dieron texto. Causa sin confirmar. Si se repite,
  evaluar "nota manual y volver a resumir" (Fase 5).
