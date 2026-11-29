# LinkKeeper

App personal para guardar links de TikTok e Instagram desde el celular, con un
resumen hecho por IA, y ordenarlos por tema y estado.

- **App:** página instalable en Android (HTML, CSS y JavaScript sin librerías).
- **Datos:** una hoja de Google Sheets propia.
- **Servidor:** Google Apps Script, dentro de esa hoja.
- **Resúmenes:** API de Claude (`claude-haiku-5-5`). Tiene costo según el uso.

Cada persona usa su propia hoja, su propia clave de la API y su propia clave de
acceso.

## Instalación

La parte de Google se hace una sola vez, en una computadora.

1. Crea una hoja de Google Sheets nueva.
2. En la hoja, abre **Extensiones > Apps Script**. Pega el contenido de
   `apps-script/Code.gs`.
3. En **Configuración del proyecto**, activa "Mostrar el archivo de manifiesto
   appsscript.json". En el editor, reemplaza `appsscript.json` por el de
   `apps-script/`.
4. En **Configuración del proyecto > Propiedades del script**, agrega:
   - `ANTHROPIC_API_KEY`: tu clave de la API de Claude.
   - `APP_TOKEN`: una clave de acceso inventada por ti, larga y al azar
     (mínimo 24 caracteres).
5. En el editor, ejecuta la función `setup` y acepta los permisos. Crea las
   pestañas `Links` y `Config`.
6. **Implementar > Nueva implementación > Aplicación web**. Ejecutar como: **Yo**.
   Acceso: **Cualquier usuario**. Copia la dirección que termina en `/exec`.
7. Publica esta carpeta con GitHub Pages (o usa la página que ya tengas
   publicada).

En el celular:

1. Abre la dirección de la página en Chrome.
2. En **Ajustes**, pega la dirección `/exec` y tu clave de acceso.
3. En el menú de Chrome, elige **Instalar app** o **Agregar a pantalla de
   inicio**.

## Uso

- **Guardar:** en TikTok o Instagram toca **Compartir > LinkKeeper**. También
  sirve **Pegar link** dentro de la app.
- **Sin internet:** el link queda en el celular y se envía al abrir la app, al
  volver la conexión o al tocar **Actualizar**.
- **Ordenar:** busca, filtra, marca como probado o descartado. Toca una ficha
  para editar título, categoría, etiquetas y notas.
- **Sin procesar:** si no hubo resumen, toca **Reintentar resumen**. Algunas
  publicaciones no entregan texto; en ese caso ponles título a mano.
- **Importar de WhatsApp:** en tu chat, **⋮ > Más > Exportar chat > Sin
  archivos**. Luego, en la app, **Ajustes > Importar de WhatsApp**. El archivo
  no se sube: solo se envían los links. Si se corta, toca **Continuar**.
- **Categorías:** se editan en la columna A de la pestaña `Config`.

## Actualizar

- **Cambió `Code.gs`:** pégalo en Apps Script, guarda y entra a **Implementar >
  Administrar implementaciones > editar (lápiz) > Versión: Nueva versión >
  Implementar**. La dirección `/exec` se mantiene. Una "Nueva implementación"
  crea otra dirección.
- **Cambió la página:** se actualiza al publicar en la rama que usa GitHub
  Pages. Cierra y vuelve a abrir la app.
- **Revertir:** en Apps Script, elige la versión anterior en la misma pantalla.
  En la página, usa `git revert` y publica.

## Seguridad

- La clave de la API vive solo en las Propiedades del script. No la pongas en el
  código, en la app ni en el repositorio.
- La dirección `/exec` acepta pedidos de cualquiera, por eso cada uno necesita
  la clave de acceso. Si se filtra, cambia `APP_TOKEN` y actualiza los Ajustes
  de la app. Para apagar el servidor, archiva la implementación.
- La dirección y la clave de acceso se guardan en el navegador del celular. No
  las compartas ni publiques capturas donde se vean.
- Tus links viven en tu hoja de Google. El título o la descripción pública de
  cada video se envía a la API de Claude para resumirlo.
- No subas al repositorio el chat exportado de WhatsApp.

## Desarrollo

Pruebas (Node.js, sin dependencias):

```
node --test tests/*.test.js
```

Para verla en la computadora:

```
python -m http.server 8123 --bind 127.0.0.1
```

La especificación completa está en `brief-linkkeeper.md`.
