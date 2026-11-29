# BACKLOG — LinkKeeper

Convención: un ítem = un trabajo con criterio de cierre. Al cerrarlo se mueve a
`BACKLOG-archivo.md` con fecha y commit. Buscar con grep. Detalle en
`brief-linkkeeper.md`.

## Abiertos

### 3. Fase 3: PWA y Compartir
- **Estado:** código listo en rama `fase-3-pwa` (incluye la cola sin conexión), probado en navegador de PC con datos simulados. Publicado el 2026-11-29. En el celular: instalada (captura) y Compartir funciona (TikTok según el usuario; un Reel de Instagram llegó y se guardó, con captura). Antes de cerrar, confirmar que el link de TikTok quedó guardado: el conteo pasó de 6 a 7 con el Reel incluido. Falta también probar sin conexión.
- **Qué y por qué:** manifest, service worker, iconos, `share_target`.
- **Criterio de cierre:** instalada en Chrome Android, aparece en Compartir de TikTok e Instagram y guarda el link.

### 4. Fase 4: importador de WhatsApp
- **Estado:** código listo en rama `fase-4-importador`, probado en navegador de PC con 50 links inventados y backend simulado (corte, pausa y continuación). Publicado el 2026-11-29. Falta probar con un chat exportado real.
- **Qué y por qué:** subir el `.txt`, progreso y reanudación.
- **Criterio de cierre:** 50 links procesados sin duplicados.

### 5. Fase 5: pulido
- **Estado:** código listo en rama `fase-5-pulido` (`reprocess`, mensajes, README), 35 pruebas en Node y navegador con datos simulados. Publicado el 2026-11-29, con el `Code.gs` nuevo ya implementado. En real: un Reel quedó "Sin procesar" al compartirlo y "Reintentar resumen" funcionó al primer toque (confirmado por el usuario); causa del primer fallo sin confirmar. Falta verificar en real las pruebas de la sección 15 (link corto, Reel, duplicado, sin internet, descripción con instrucciones, token incorrecto).
- **Qué y por qué:** `reprocess` para "Sin procesar", mensajes claros, README, cola sin conexión si no quedó antes.
- **Criterio de cierre:** pasan las pruebas mínimas de la sección 15 del brief.

## Índice de fallos (actualizar al cerrar cada incidente)
| Fecha | Síntoma | Causa confirmada | Ítem/commit |
|---|---|---|---|
