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

### 6. Versión gratuita para regalar (para después)
- **Estado:** pospuesto el 2026-11-29 por orden del usuario. Sin código. Es un
  proyecto aparte: la versión personal queda como está. Retomar después de la
  prueba de importación de WhatsApp (ítem 4).
- **Qué y por qué:** hoy la instalación (hoja, Apps Script, clave de la API) es
  demasiado pesada para otras personas. La versión para regalar debe tener
  resumen (sin él no aporta), ser gratis y pedir solo instalar la app.
- **Propuesta:** un servidor propio que solo resume (recibe el link, saca el
  texto, devuelve el resumen y no guarda nada). Los links quedan en el celular
  de cada persona. Candidato: Cloudflare (servidor e IA, plan gratuito).
- **Descartado:** plantilla de hoja para copiar (siguen los pasos); modo sin
  resumen (no aporta); servidor que guarda los datos de todos con la clave de
  Claude (lo paga el dueño y responde por datos ajenos).
- **Opciones de IA gratis (búsqueda rápida del 2026-11-29, en parte sitios de
  terceros; confirmar en las páginas oficiales antes de construir):**
  - Cloudflare Workers AI: 10.000 neuronas al día compartidas entre modelos;
    algunos modelos exigen plan pagado.
    https://developers.cloudflare.com/workers-ai/platform/pricing/
    https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/
  - Gemini, plan gratuito (Flash-Lite): Google usa lo enviado y las respuestas
    para mejorar sus productos, con posible revisión humana; el límite diario
    varía según la fuente.
    https://www.scriptbyai.com/gemini-api-free-tier-limits/
    https://aibusinessweekly.net/p/gemini-api-pricing
  - Groq: plan gratuito con límites por modelo y por cuenta.
    https://community.groq.com/t/what-are-the-rate-limits-for-the-groq-api-for-the-free-and-dev-tier-plans/42
- **Limitaciones conocidas:** cupo diario compartido (si se acaba, guardar el
  link y resumir después); abuso del servidor (límites de uso y validación de
  URLs contra SSRF, sin protección total); exportar e importar copia de los
  links; avisar que links y texto del video pasan por el servidor y la IA; el
  plan gratuito puede cambiar. El resumen sale del texto público, no del audio
  ni del video.
- **Sin comprobar:** si TikTok e Instagram responden a un servidor de
  Cloudflare, calidad del resumen en español y cuántos resúmenes alcanzan al día.
- **Primer paso:** prueba pequeña con unos 10 links reales. Si falla, no se
  construye la app.
- **Criterio de cierre:** una persona ajena instala la app, sin configurar nada,
  comparte un link y recibe el resumen, sin costo para ella ni para el dueño.

## Índice de fallos (actualizar al cerrar cada incidente)
| Fecha | Síntoma | Causa confirmada | Ítem/commit |
|---|---|---|---|
