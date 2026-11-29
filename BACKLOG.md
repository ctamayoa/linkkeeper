# BACKLOG — LinkKeeper

Convención: un ítem = un trabajo con criterio de cierre. Al cerrarlo se mueve a
`BACKLOG-archivo.md` con fecha y commit. Buscar con grep. Detalle en
`brief-linkkeeper.md`.

## Abiertos

### 2. Fase 2: frontend básico
- **Estado:** código listo (rama `fase-2-frontend`), probado en navegador a 375 px con datos simulados. Pantallas publicadas en https://ctamayoa.github.io/linkkeeper/. Falta publicar el backend como aplicación web y probar en el celular. Incluye ya "Pegar link" y "Borrar".
- **Qué y por qué:** lista, búsqueda, filtros, cambio de estado, ajustes. Brief sección 11.
- **Criterio de cierre:** funciona en el móvil con datos reales.

### 3. Fase 3: PWA y Compartir
- **Estado:** código listo en rama `fase-3-pwa` (incluye la cola sin conexión), probado en navegador de PC con datos simulados. Sin publicar. Falta probar instalación y Compartir en el teléfono, después de probar la Fase 2.
- **Qué y por qué:** manifest, service worker, iconos, `share_target`.
- **Criterio de cierre:** instalada en Chrome Android, aparece en Compartir de TikTok e Instagram y guarda el link.

### 4. Fase 4: importador de WhatsApp
- **Estado:** código listo en rama `fase-4-importador`, probado en navegador de PC con 50 links inventados y backend simulado (corte, pausa y continuación). Sin publicar. Falta probar con un chat exportado real.
- **Qué y por qué:** subir el `.txt`, progreso y reanudación.
- **Criterio de cierre:** 50 links procesados sin duplicados.

### 5. Fase 5: pulido
- **Estado:** código listo en rama `fase-5-pulido` (`reprocess`, mensajes, README), 35 pruebas en Node y navegador con datos simulados. Sin publicar. Requiere pegar el `Code.gs` nuevo. Falta verificar en real las pruebas de la sección 15 (link corto, Reel, duplicado, sin internet, descripción con instrucciones, token incorrecto).
- **Qué y por qué:** `reprocess` para "Sin procesar", mensajes claros, README, cola sin conexión si no quedó antes.
- **Criterio de cierre:** pasan las pruebas mínimas de la sección 15 del brief.

## Índice de fallos (actualizar al cerrar cada incidente)
| Fecha | Síntoma | Causa confirmada | Ítem/commit |
|---|---|---|---|
