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
- **Estado:** código listo en rama `fase-4-importador`, probado en navegador de PC con 50 links inventados y backend simulado (corte, pausa y continuación). Publicado el 2026-11-29. Falta probar con un chat exportado real: empezar con uno pequeño (cada link nuevo con texto gasta saldo), exportar sin archivos y guardar en Drive o Archivos; captura de "Links encontrados / Ya guardados / Por importar" antes de empezar; pausar y continuar; captura de "Importación terminada"; repetir el mismo archivo y ver "Por importar: 0".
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
- **Lo que más frena hoy:** Apps Script y sacar una clave de Claude con saldo.
- **Alternativas evaluadas, no elegidas para el regalo:**
  - Plantilla de hoja para copiar: menos pasos, pero siguen la autorización de
    Google, la implementación y probablemente una computadora. Serviría solo
    para pocos amigos que quieran hacerlos.
  - Modo sin resumen, todo en el celular: el usuario lo rechazó (queda como una
    lista de links). Datos del video sin servidor: sin comprobar.
  - Servidor propio que guarda los datos de todos, con la clave de Claude: lo
    más cómodo, pero paga el dueño y necesita cuentas, datos separados por
    persona, límites por persona, tope de gasto, protección contra abusos,
    política de privacidad y borrado de datos. Si se retoma: empezar con pocos
    invitados y calcular el costo con el gasto real de la consola de Anthropic.
- **Antes de invertir más:** usar la versión personal un par de semanas, ver
  cuántas veces el resumen resulta útil y revisar el gasto en la consola.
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

### 7. Reintento automático del resumen
- **Estado:** aprobado y hecho el 2026-12-05 en rama `item-10-nota`. Causa ya
  confirmada (ítem 10): Instagram manda a iniciar sesión a ratos. Al abrir la
  app o tocar Actualizar se reintentan solos los Instagram y TikTok "Sin
  procesar": hasta 5 por vez, 10 min entre intentos, máximo 6 por link.
  Facebook no se reintenta. 40 pruebas en Node y navegador con datos
  simulados. No cambia `Code.gs`. Falta publicar y confirmar en el celular.
- **Qué y por qué:** si Instagram falla seguido al primer intento, que la app
  reintente sola.
- **Criterio de cierre:** decidir con más casos reales; si se hace, un Reel que
  falle la primera vez sale resumido sin tocar nada.

### 8. Probar editar y borrar en el celular
- **Estado:** pendiente. Los botones de estado ya están confirmados; editar y
  borrar, no.
- **Qué y por qué:** tocar el texto de una ficha, cambiar título, categoría,
  etiquetas o notas; borrar una ficha de prueba (pide confirmación).
- **Criterio de cierre:** el cambio y el borrado se ven en la app y en la hoja.

### 9. Calificación con estrellas y ranking (idea)
- **Estado:** anotada el 2026-11-29. Sin código; no construir sin orden del
  usuario. Sugerencia: terminar antes la prueba de WhatsApp (ítem 4).
- **Qué y por qué:** ordenar los links de mejor a peor.
- **Propuesta:** 1 a 5 estrellas puestas por el usuario, desde la ficha, con un
  toque (tocar la misma estrella la borra). Se puede calificar cualquier ficha.
  Orden a elegir: "Más recientes" (actual) o "Mejor calificados"; sin estrellas
  al final y en empate primero la más nueva. Combina con los filtros. La IA no
  califica: solo lee el título o la descripción. El estado no cambia.
- **Técnico:** columna nueva en la hoja; `update` en `Code.gs` acepta solo un
  entero de 0 a 5; revisar cómo se agrega la columna a una hoja ya creada;
  pegar `Code.gs` y crear una nueva versión de la implementación.
- **Criterio de cierre:** en el celular se califica, la hoja guarda el valor y
  "Mejor calificados" ordena bien.

### 10. Links que quedan "Sin procesar" seguido (Facebook y otros)
- **Estado:** reportado el 2026-12-05 por el usuario, con captura: un link de
  Facebook (`facebook.com/share/r/...`) quedó "Sin procesar" como red "Otra".
  Dice que le pasa seguido, con Facebook y también con Instagram. Causa sin
  confirmar.
- **Lo que dice el código:** solo TikTok (oEmbed) e Instagram tienen lectura
  propia. Para otras redes solo se lee `og:title`/`og:description` de la página.
  Si no hay texto, no se llama a la IA y queda "Sin procesar". Hipótesis sin
  confirmar: Facebook pide iniciar sesión a Google y no entrega texto; su
  oEmbed exige token de app.
- **Evidencia 2026-12-05 (desde la PC, no desde Google):** el link de Facebook
  de la captura, pedido como navegador de celular sin sesión, responde 400
  "Error Facebook", sin `og:title` ni descripción. Instagram sin probar con un
  link real (falta uno que haya fallado). Pedirlo haciéndose pasar por el
  robot de vista previa de Facebook fue bloqueado: no se usa.
- **Causa confirmada 2026-12-05 (`diagnosticar()` en Apps Script, registro
  del usuario):** 3 de 4 Reels responden 302 a `/accounts/login/` y el
  servidor recibe la página "Iniciar sesión • Instagram", sin descripción. El
  otro Reel (Dfkd3L2pZaJ) respondió 200 con descripción: en Instagram el
  bloqueo es intermitente. Facebook: 302 a `/login/`, sin texto.
- **Camino legítimo a evaluar:** oEmbed oficial de Meta (Instagram y Facebook),
  que exige una app de Meta y un token de acceso. Sin confirmar si se puede
  para uso personal ni con qué requisitos.
- **El usuario dijo:** lo manual sirve de poco; quiere saber la causa y que se
  procese solo.
- **Opciones:** (a) "Resumir con mi nota": el usuario escribe o pega de qué
  trata y la IA resume eso (sirve para cualquier red); (b) avisar al guardar
  que esa red no se puede resumir sola; (c) reintento automático (ítem 7).
- **Decisión 2026-12-05:** el usuario eligió (a). Hecho en rama
  `item-10-nota`: en la ficha "Sin procesar", botón "Resumir con mis notas";
  `reprocess` acepta `nota` (texto, máx. 5000), no pide la página, guarda la
  nota aunque la IA falle y la envía a la IA como dato. 36 pruebas en Node y
  navegador con datos simulados. Falta publicar (Code.gs nueva versión + Pages)
  y probar en el celular.
- **Criterio de cierre:** un link sin texto se puede resumir desde la app sin
  ir a la hoja (confirmado en el celular).

## Índice de fallos (actualizar al cerrar cada incidente)
| Fecha | Síntoma | Causa confirmada | Ítem/commit |
|---|---|---|---|
| 2026-12-05 | Reels de Instagram y links de Facebook quedan "Sin procesar" | Instagram (a veces) y Facebook (siempre) mandan al servidor de Google a iniciar sesión; no hay texto que resumir | Ítem 10, dec0a0e |
