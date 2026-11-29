# BACKLOG — LinkKeeper

Convención: un ítem = un trabajo con criterio de cierre. Al cerrarlo se mueve a
`BACKLOG-archivo.md` con fecha y commit. Buscar con grep. Detalle en
`brief-linkkeeper.md`.

## Abiertos

### 1. Fase 1: backend
- **Estado:** prueba real parcial (2026-11-29): 3 filas en el Sheet (1 TikTok resumido por Claude, 2 Reels "Sin procesar", causa sin confirmar). Faltan 2 TikTok (uno corto) y probar un duplicado. Se usa Claude Haiku 5.5.
- **Qué y por qué:** `apps-script/Code.gs` con `add`, `list`, `update`, `delete`, `config` (y `setup()`). Brief secciones 7-10 y 12.
- **Criterio de cierre:** 5 links reales (3 TikTok, 2 Instagram) dejan fila con título, resumen y categoría, o "Sin procesar" sin romper nada.

### 2. Fase 2: frontend básico
- **Estado:** pendiente
- **Qué y por qué:** lista, búsqueda, filtros, cambio de estado, ajustes. Brief sección 11.
- **Criterio de cierre:** funciona en el móvil con datos reales.

### 3. Fase 3: PWA y Compartir
- **Estado:** pendiente
- **Qué y por qué:** manifest, service worker, iconos, `share_target`.
- **Criterio de cierre:** instalada en Chrome Android, aparece en Compartir de TikTok e Instagram y guarda el link.

### 4. Fase 4: importador de WhatsApp
- **Estado:** pendiente
- **Qué y por qué:** subir el `.txt`, progreso y reanudación.
- **Criterio de cierre:** 50 links procesados sin duplicados.

### 5. Fase 5: pulido
- **Estado:** pendiente
- **Qué y por qué:** `reprocess` para "Sin procesar", mensajes claros, README, cola sin conexión si no quedó antes.
- **Criterio de cierre:** pasan las pruebas mínimas de la sección 15 del brief.

## Índice de fallos (actualizar al cerrar cada incidente)
| Fecha | Síntoma | Causa confirmada | Ítem/commit |
|---|---|---|---|
