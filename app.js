// LinkKeeper: interfaz. Todo texto externo se muestra con textContent.
'use strict';

const CLAVE_URL = 'linkkeeper.url';
const CLAVE_TOKEN = 'linkkeeper.token';
const CLAVE_COLA = 'linkkeeper.cola';
const CLAVE_IMPORTAR = 'linkkeeper.importar';
const CLAVE_CUENTA = 'linkkeeper.importar.cuenta';
const CLAVE_REINTENTOS = 'linkkeeper.reintentos';
const MAX_REINTENTOS = 6;
const MAX_REINTENTOS_POR_VEZ = 5;
const ESPERA_REINTENTO = 10 * 60 * 1000;
const MAX_ARCHIVO = 20 * 1024 * 1024;
const NOMBRES_RED = { tiktok: 'TikTok', instagram: 'Instagram', otra: 'Otra' };
const TIEMPO_MAXIMO_MS = 90000;

const MENSAJES = {
  sin_ajustes: 'Primero completa los Ajustes.',
  unauthorized: 'Tu clave de acceso no es correcta. Revísala en Ajustes.',
  invalid_url: 'Eso no parece un link válido.',
  not_found: 'Ese link ya no existe. Toca Actualizar.',
  busy: 'El servicio está ocupado. Intenta de nuevo en un momento.',
  sin_conexion: 'No se pudo conectar. Revisa tu internet y la dirección en Ajustes.',
  bad_request: 'Tu Google no entendió el pedido. Puede que falte actualizar el código en Apps Script.',
  server_error: 'Algo falló en tu Google. Intenta de nuevo en un momento.',
};

/* ---------- Lógica sin pantalla (se prueba en Node) ---------- */

function mensajeDeError(codigo) {
  return MENSAJES[codigo] || MENSAJES.server_error;
}

/** Solo se acepta la dirección de una aplicación web de Apps Script: el token no viaja a otro sitio. */
function urlBackendValida(url) {
  return /^https:\/\/script\.google\.com\/(a\/(macros\/)?[\w.-]+\/|macros\/)s\/[\w-]+\/exec$/.test(url);
}

function linkSeguro(url) {
  return /^https?:\/\//i.test(String(url || '')) ? String(url) : '';
}

/** Primer link dentro de un texto (TikTok e Instagram suelen añadir frases). */
function extraerLink(texto) {
  const m = String(texto || '').match(/https?:\/\/[^\s<>"'`]+/i);
  return m ? m[0] : '';
}

/** Link que llega desde el menú Compartir; puede venir en title, text o url. */
function linkCompartido(consulta) {
  const p = new URLSearchParams(consulta);
  return extraerLink(['title', 'text', 'url'].map((k) => p.get(k) || '').join(' '));
}

/* Cola de links por enviar: se guarda antes de enviar para no perder ninguno. */
function leerCola(almacen, clave = CLAVE_COLA) {
  try {
    const cola = JSON.parse(almacen.getItem(clave) || '[]');
    return Array.isArray(cola) ? cola.filter((u) => typeof u === 'string' && u) : [];
  } catch (err) {
    return [];
  }
}

function encolar(almacen, url) {
  const cola = leerCola(almacen);
  if (!cola.includes(url)) almacen.setItem(CLAVE_COLA, JSON.stringify([...cola, url]));
}

function desencolar(almacen, url, clave = CLAVE_COLA) {
  almacen.setItem(clave, JSON.stringify(leerCola(almacen, clave).filter((u) => u !== url)));
}

/**
 * Envía los links en orden. Si uno falla se detiene y los conserva; solo se
 * descarta el que el backend declara inválido. Devuelve el error que la detuvo.
 */
async function vaciarCola(almacen, enviar, alResultado, clave = CLAVE_COLA) {
  let url = leerCola(almacen, clave)[0];
  while (url) {
    try {
      const r = await enviar(url);
      desencolar(almacen, url, clave);
      alResultado(r, '');
    } catch (err) {
      if (err.message !== 'invalid_url') return err.message;
      desencolar(almacen, url, clave);
      alResultado(null, err.message);
    }
    url = leerCola(almacen, clave)[0];
  }
  return '';
}

/* Importador del chat de WhatsApp. */

/** Identifica un link sin la consulta, para no repetirlo. '' si no es de estas redes. */
function claveLink(url) {
  let u;
  try {
    u = new URL(url);
  } catch (err) {
    return '';
  }
  const host = u.hostname.replace(/^(www|m)\./, '');
  const ruta = u.pathname.replace(/\/+$/, '');
  const esRed = /(^|\.)(tiktok\.com|instagram\.com)$/.test(host) || host === 'instagr.am';
  return esRed && ruta ? host + ruta : '';
}

/** Todos los links de TikTok e Instagram de un chat, sin repetidos y en su orden. */
function linksDelChat(texto) {
  const unicos = new Map();
  const hallados = String(texto || '').match(/https?:\/\/[^\s<>"'`​-‏‪-‮]+/gi) || [];
  for (const hallado of hallados) {
    // Se quita la puntuación pegada. El guion bajo se respeta: es parte de algunos links.
    const url = hallado.replace(/[.,;:!?)\]}*~]+$/, '');
    const clave = claveLink(url);
    if (clave && !unicos.has(clave)) unicos.set(clave, url);
  }
  return [...unicos.values()];
}

/** Deja guardados los links que faltan. Solo se guardan los links, nunca el chat. */
function prepararImportacion(almacen, links, filas) {
  const tengo = new Set(filas.map((f) => claveLink(f.url)).filter(Boolean));
  const faltan = links.filter((u) => !tengo.has(claveLink(u)));
  almacen.setItem(CLAVE_IMPORTAR, JSON.stringify(faltan));
  almacen.setItem(CLAVE_CUENTA, JSON.stringify({
    total: faltan.length, nuevos: 0, repetidos: 0, sinProcesar: 0, invalidos: 0,
  }));
  return { encontrados: links.length, yaGuardados: links.length - faltan.length, faltan: faltan.length };
}

function leerImportacion(almacen) {
  const pendientes = leerCola(almacen, CLAVE_IMPORTAR).length;
  let cuenta = {};
  try {
    cuenta = JSON.parse(almacen.getItem(CLAVE_CUENTA) || '{}') || {};
  } catch (err) {
    cuenta = {};
  }
  const n = (v) => (Number.isFinite(v) ? v : 0);
  return {
    pendientes,
    total: Math.max(n(cuenta.total), pendientes),
    nuevos: n(cuenta.nuevos),
    repetidos: n(cuenta.repetidos),
    sinProcesar: n(cuenta.sinProcesar),
    invalidos: n(cuenta.invalidos),
  };
}

/** Envía lo pendiente de uno en uno. Si se corta, lo que falta queda guardado. */
function importar(almacen, enviar, alAvance) {
  return vaciarCola(almacen, enviar, (r) => {
    const { pendientes, ...cuenta } = leerImportacion(almacen);
    if (!r) cuenta.invalidos += 1;
    else if (r.duplicate) cuenta.repetidos += 1;
    else {
      cuenta.nuevos += 1;
      if (r.row.titulo === 'Sin procesar') cuenta.sinProcesar += 1;
    }
    almacen.setItem(CLAVE_CUENTA, JSON.stringify(cuenta));
    alAvance(r, leerImportacion(almacen));
  }, CLAVE_IMPORTAR);
}

/*
 * Reintento automático: Instagram a veces manda a iniciar sesión al servidor y
 * el link queda "Sin procesar". Al cargar la lista se reintentan solos, con
 * espera entre intentos y un máximo por link. Facebook siempre pide sesión,
 * así que no se reintenta.
 */
function leerReintentos(almacen) {
  try {
    const r = JSON.parse(almacen.getItem(CLAVE_REINTENTOS) || '{}');
    return r && typeof r === 'object' ? r : {};
  } catch (err) {
    return {};
  }
}

/** Devuelve los id a reintentar ahora (los más nuevos primero). */
function elegirReintentos(filas, almacen, ahora) {
  const candidatas = filas.filter((f) => f.titulo === 'Sin procesar' &&
    (f.plataforma === 'instagram' || f.plataforma === 'tiktok'));
  const previo = leerReintentos(almacen);
  // Se olvidan los links que ya se resumieron o se borraron.
  const registro = {};
  candidatas.forEach((f) => { if (previo[f.id]) registro[f.id] = previo[f.id]; });
  almacen.setItem(CLAVE_REINTENTOS, JSON.stringify(registro));
  return candidatas
    .filter((f) => {
      const r = registro[f.id];
      return !r || (r.n < MAX_REINTENTOS && ahora - r.t >= ESPERA_REINTENTO);
    })
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
    .slice(0, MAX_REINTENTOS_POR_VEZ)
    .map((f) => f.id);
}

function anotarReintento(almacen, id, ahora) {
  const registro = leerReintentos(almacen);
  registro[id] = { n: ((registro[id] && registro[id].n) || 0) + 1, t: ahora };
  almacen.setItem(CLAVE_REINTENTOS, JSON.stringify(registro));
}

function textoAvance(e) {
  const partes = [`${e.total - e.pendientes} de ${e.total}`, `nuevos: ${e.nuevos}`];
  if (e.repetidos) partes.push(`repetidos: ${e.repetidos}`);
  if (e.sinProcesar) partes.push(`sin resumen: ${e.sinProcesar}`);
  if (e.invalidos) partes.push(`no válidos: ${e.invalidos}`);
  return partes.join(' · ');
}

function sinTildes(texto) {
  return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Filtra y ordena: lo más nuevo primero. Cada palabra buscada debe aparecer. */
function filtrar(filas, filtros) {
  const palabras = sinTildes(filtros.texto).split(/\s+/).filter(Boolean);
  return filas.filter((f) => {
    if (filtros.estado && f.estado !== filtros.estado) return false;
    if (filtros.categoria && f.categoria !== filtros.categoria) return false;
    if (filtros.plataforma && f.plataforma !== filtros.plataforma) return false;
    const donde = sinTildes([f.titulo, f.resumen, f.etiquetas, f.autor].join(' '));
    return palabras.every((p) => donde.includes(p));
  }).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

function fechaCorta(iso) {
  const f = new Date(iso);
  return Number.isNaN(f.getTime()) ? '' : f.toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ---------- Pantalla ---------- */

function iniciar() {
  const $ = (id) => document.getElementById(id);
  let filas = [];
  let cargado = false;
  let categorias = [];
  let idAbierto = '';
  let idNuevo = '';
  let guardando = false;
  let importando = false;
  let pausar = false;
  let reintentando = false;

  function ajustes() {
    return { url: localStorage.getItem(CLAVE_URL) || '', token: localStorage.getItem(CLAVE_TOKEN) || '' };
  }

  async function llamar(action, datos = {}) {
    const { url, token } = ajustes();
    if (!urlBackendValida(url) || !token) throw new Error('sin_ajustes');
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);
    let respuesta;
    try {
      // text/plain evita la consulta previa de CORS, que Apps Script no admite.
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...datos, action, token }),
        credentials: 'omit',
        signal: control.signal,
      });
      respuesta = await r.json();
    } catch (err) {
      console.error(err);
      throw new Error('sin_conexion');
    } finally {
      clearTimeout(reloj);
    }
    if (!respuesta || !respuesta.ok) throw new Error((respuesta && respuesta.error) || 'server_error');
    return respuesta;
  }

  let temporizadorAviso = 0;

  /** Aviso flotante. Se oculta solo, salvo los de espera ("…"); tocarlo lo cierra. */
  function avisar(texto, mal = false) {
    const aviso = $('aviso');
    aviso.textContent = texto;
    aviso.classList.toggle('mal', mal);
    aviso.hidden = !texto;
    clearTimeout(temporizadorAviso);
    if (texto && !texto.endsWith('…')) {
      temporizadorAviso = setTimeout(() => { aviso.hidden = true; }, mal ? 10000 : 5000);
    }
  }

  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function boton(texto, alTocar, clase = '') {
    const b = crear('button', `boton ${clase}`.trim(), texto);
    b.type = 'button';
    b.addEventListener('click', () => alTocar(b));
    return b;
  }

  function tarjeta(f) {
    const li = crear('li', f.id === idNuevo ? 'tarjeta nueva' : 'tarjeta');

    const cuerpo = crear('button', 'cuerpo');
    cuerpo.type = 'button';
    cuerpo.addEventListener('click', () => abrirDetalle(f.id));
    // Sin procesar: se muestra el link para poder reconocerlo.
    const titulo = f.titulo === 'Sin procesar' ? `Sin procesar: ${f.url}` : f.titulo;
    cuerpo.append(crear('span', 'titulo', titulo));
    const meta = [NOMBRES_RED[f.plataforma] || 'Otra', f.autor, f.categoria, fechaCorta(f.fecha)];
    cuerpo.append(crear('span', 'meta', meta.filter(Boolean).join(' · ')));
    if (f.resumen) cuerpo.append(crear('span', 'resumen', f.resumen));
    if (f.etiquetas) {
      const lista = f.etiquetas.split(',').map((e) => `#${e.trim()}`).join('  ');
      cuerpo.append(crear('span', 'etiquetas', lista));
    }
    li.append(cuerpo);

    const acciones = crear('div', 'acciones');
    const destino = linkSeguro(f.url);
    if (destino) {
      const abrir = crear('a', 'boton principal', 'Abrir');
      abrir.href = destino;
      abrir.target = '_blank';
      abrir.rel = 'noopener noreferrer';
      acciones.append(abrir);
    }
    if (f.titulo === 'Sin procesar') acciones.append(boton('Reintentar resumen', (b) => reintentar(f.id, b)));
    if (f.estado !== 'probado') acciones.append(boton('Probado', (b) => cambiarEstado(f.id, 'probado', b)));
    if (f.estado !== 'descartado') acciones.append(boton('Descartar', (b) => cambiarEstado(f.id, 'descartado', b)));
    if (f.estado !== 'pendiente') acciones.append(boton('Pendiente', (b) => cambiarEstado(f.id, 'pendiente', b)));
    li.append(acciones);
    return li;
  }

  function pintar() {
    const visibles = filtrar(filas, {
      texto: $('buscar').value,
      estado: $('filtro-estado').value,
      categoria: $('filtro-categoria').value,
      plataforma: $('filtro-plataforma').value,
    });
    $('lista').replaceChildren(...visibles.map(tarjeta));
    // Si la lista no se pudo cargar, no se afirma que esté vacía.
    if (!filas.length) $('conteo').textContent = cargado ? 'Todavía no hay links.' : '';
    else if (!visibles.length) $('conteo').textContent = 'Nada coincide con la búsqueda y los filtros.';
    else $('conteo').textContent = visibles.length === 1 ? '1 link' : `${visibles.length} links`;
  }

  function llenarCategorias() {
    const filtro = $('filtro-categoria');
    const elegida = filtro.value;
    filtro.replaceChildren(new Option('Categorías', ''), ...categorias.map((c) => new Option(c, c)));
    filtro.value = categorias.includes(elegida) ? elegida : '';
  }

  function reemplazar(fila) {
    const i = filas.findIndex((f) => f.id === fila.id);
    if (i === -1) filas.push(fila);
    else filas[i] = fila;
  }

  async function cargar(conservarAviso = false) {
    if (!ajustes().token) {
      abrirAjustes();
      return;
    }
    $('btn-actualizar').disabled = true;
    if (!conservarAviso) avisar('Cargando…');
    try {
      const [lista, config] = await Promise.all([llamar('list'), llamar('config')]);
      filas = lista.rows;
      cargado = true;
      categorias = config.categorias;
      llenarCategorias();
      if (!conservarAviso) avisar('');
    } catch (err) {
      avisar(mensajeDeError(err.message), true);
    } finally {
      $('btn-actualizar').disabled = false;
      pintar();
    }
  }

  async function cambiarEstado(id, estado, origen) {
    origen.disabled = true;
    try {
      const r = await llamar('update', { id, estado });
      reemplazar(r.row);
      avisar('');
      pintar();
    } catch (err) {
      origen.disabled = false;
      avisar(mensajeDeError(err.message), true);
    }
  }

  async function reintentar(id, origen) {
    origen.disabled = true;
    avisar('Resumiendo… puede tardar unos segundos.');
    try {
      const r = await llamar('reprocess', { id });
      reemplazar(r.row);
      if (r.resumido) avisar('Resumen listo.');
      else if (r.row.titulo !== 'Sin procesar') avisar('Ese link ya tenía título.');
      else avisar('Todavía no se pudo resumir. Tócalo y escribe en Notas de qué trata para resumirlo con tus palabras.', true);
      pintar();
    } catch (err) {
      origen.disabled = false;
      avisar(mensajeDeError(err.message), true);
    }
  }

  function mostrarGuardado(r) {
    reemplazar(r.row);
    idNuevo = r.row.id;
    // Se quitan los filtros para que la ficha quede a la vista.
    $('buscar').value = '';
    $('filtro-categoria').value = '';
    $('filtro-plataforma').value = '';
    $('filtro-estado').value = r.row.estado;
    avisar(r.duplicate ? 'Ya lo tenías.' : 'Guardado.');
    pintar();
    const nueva = document.querySelector('.tarjeta.nueva');
    if (nueva) nueva.scrollIntoView({ block: 'center' });
  }

  async function enviarPendientes() {
    // Si ya hay un envío en marcha, él mismo tomará los links recién agregados.
    if (guardando || !leerCola(localStorage).length) return;
    guardando = true;
    avisar('Guardando…');
    const error = await vaciarCola(localStorage, (url) => llamar('add', { url }), (r, codigo) => {
      if (r) mostrarGuardado(r);
      else avisar(mensajeDeError(codigo), true);
    });
    guardando = false;
    if (error) {
      const n = leerCola(localStorage).length;
      const cuantos = n === 1 ? 'Hay 1 link sin enviar' : `Hay ${n} links sin enviar`;
      avisar(`${mensajeDeError(error)} ${cuantos} en este dispositivo; toca Actualizar para reintentar.`, true);
    }
  }

  function guardarLink(texto) {
    const url = extraerLink(texto);
    if (!url) {
      avisar(MENSAJES.invalid_url, true);
      return;
    }
    encolar(localStorage, url);
    enviarPendientes();
  }

  /** Envía lo pendiente y después refresca la lista sin borrar el resultado. */
  async function sincronizar() {
    const habiaPendientes = leerCola(localStorage).length > 0;
    await enviarPendientes();
    await cargar(habiaPendientes);
    reintentarSolos();
  }

  /** En segundo plano: reintenta los "Sin procesar" sin que el usuario toque nada. */
  async function reintentarSolos() {
    if (reintentando || !cargado) return;
    reintentando = true;
    let resumidos = 0;
    try {
      for (const id of elegirReintentos(filas, localStorage, Date.now())) {
        anotarReintento(localStorage, id, Date.now());
        let r;
        try {
          r = await llamar('reprocess', { id });
        } catch (err) {
          // Sin internet o servidor caído: se intenta en la próxima carga.
          console.warn(err);
          break;
        }
        if (r.resumido) {
          reemplazar(r.row);
          resumidos += 1;
          pintar();
        }
      }
    } finally {
      reintentando = false;
    }
    if (resumidos) {
      avisar(resumidos === 1
        ? 'Se resumió solo 1 link que estaba sin procesar.'
        : `Se resumieron solos ${resumidos} links que estaban sin procesar.`);
    }
  }

  async function pegar() {
    try {
      const texto = await navigator.clipboard.readText();
      if (extraerLink(texto)) {
        guardarLink(texto);
        return;
      }
    } catch (err) {
      console.warn(err);
    }
    // Sin permiso o sin link copiado: se pega a mano.
    $('pegar-url').value = '';
    $('dlg-pegar').showModal();
  }

  function pintarImportacion(mensaje) {
    const e = leerImportacion(localStorage);
    $('importar-barra').hidden = !e.total;
    $('importar-barra').max = e.total || 1;
    $('importar-barra').value = e.total - e.pendientes;
    if (mensaje !== undefined) $('importar-estado').textContent = mensaje;
    $('btn-importar-seguir').hidden = importando || !e.pendientes;
    $('btn-importar-seguir').textContent = e.pendientes < e.total ? 'Continuar' : 'Empezar';
    $('btn-importar-pausar').hidden = !importando;
    $('importar-archivo').disabled = importando;
  }

  function abrirImportar() {
    $('dlg-ajustes').close();
    $('importar-archivo').value = '';
    const e = leerImportacion(localStorage);
    let mensaje;
    if (!importando) mensaje = e.pendientes ? `Falta terminar: ${textoAvance(e)}` : '';
    pintarImportacion(mensaje);
    $('dlg-importar').showModal();
  }

  async function elegirArchivo() {
    const archivo = $('importar-archivo').files[0];
    if (!archivo || importando) return;
    if (archivo.size > MAX_ARCHIVO) {
      pintarImportacion('El archivo es demasiado grande. Exporta el chat sin archivos.');
      return;
    }
    let links;
    try {
      links = linksDelChat(await archivo.text());
    } catch (err) {
      console.error(err);
      pintarImportacion('No se pudo leer el archivo. Intenta elegirlo otra vez.');
      return;
    }
    if (!links.length) {
      pintarImportacion('No encontré links de TikTok ni de Instagram. Revisa que sea el archivo .txt del chat.');
      return;
    }
    const r = prepararImportacion(localStorage, links, filas);
    pintarImportacion(`Links encontrados: ${r.encontrados}. Ya guardados: ${r.yaGuardados}. Por importar: ${r.faltan}.`);
  }

  async function seguirImportacion() {
    pausar = false;
    // Si se pausó hace un momento, el envío en curso sigue vivo y continúa solo.
    if (importando) return;
    importando = true;
    pintarImportacion(`Importando… ${textoAvance(leerImportacion(localStorage))}`);
    const error = await importar(localStorage, async (url) => {
      if (pausar) throw new Error('pausa');
      return llamar('add', { url });
    }, (r, e) => {
      if (r) {
        reemplazar(r.row);
        pintar();
      }
      pintarImportacion(`Importando… ${textoAvance(e)}`);
    });
    importando = false;
    const resumen = textoAvance(leerImportacion(localStorage));
    if (!error) pintarImportacion(`Importación terminada: ${resumen}`);
    else if (error === 'pausa') pintarImportacion(`En pausa: ${resumen}`);
    else pintarImportacion(`${mensajeDeError(error)} Lo que falta quedó guardado. ${resumen}`);
  }

  function abrirDetalle(id) {
    const f = filas.find((x) => x.id === id);
    if (!f) return;
    idAbierto = id;
    const opciones = categorias.includes(f.categoria) ? categorias : [f.categoria, ...categorias];
    $('detalle-categoria').replaceChildren(...opciones.map((c) => new Option(c, c)));
    $('detalle-categoria').value = f.categoria;
    $('detalle-resumen').textContent = f.resumen;
    $('detalle-titulo').value = f.titulo;
    $('detalle-etiquetas').value = f.etiquetas;
    $('detalle-notas').value = f.notas;
    // Sin resumen (aunque ya tenga título puesto a mano) se puede resumir con la nota.
    $('detalle-nota-ia').hidden = Boolean(f.resumen);
    $('detalle-error').hidden = true;
    $('dlg-detalle').showModal();
  }

  function errorEn(id, texto) {
    $(id).textContent = texto;
    $(id).hidden = false;
  }

  async function enviarDetalle(accion, datos) {
    const botones = $('dlg-detalle').querySelectorAll('button');
    botones.forEach((b) => { b.disabled = true; });
    try {
      const r = await llamar(accion, { id: idAbierto, ...datos });
      if (accion === 'delete') filas = filas.filter((f) => f.id !== r.id);
      else reemplazar(r.row);
      $('dlg-detalle').close();
      avisar(accion === 'delete' ? 'Link borrado.' : 'Cambios guardados.');
      pintar();
    } catch (err) {
      errorEn('detalle-error', mensajeDeError(err.message));
    } finally {
      botones.forEach((b) => { b.disabled = false; });
    }
  }

  function guardarDetalle(evento) {
    evento.preventDefault();
    const f = filas.find((x) => x.id === idAbierto);
    const datos = {
      titulo: $('detalle-titulo').value,
      etiquetas: $('detalle-etiquetas').value,
      notas: $('detalle-notas').value,
    };
    // La categoría solo se envía si cambió: una antigua puede ya no estar en la lista.
    if (!f || $('detalle-categoria').value !== f.categoria) datos.categoria = $('detalle-categoria').value;
    enviarDetalle('update', datos);
  }

  /** Resume con lo que el usuario escribió en Notas, para links sin texto. */
  async function resumirConNota() {
    const nota = $('detalle-notas').value.trim();
    if (!nota) {
      errorEn('detalle-error', 'Primero escribe en Notas de qué trata el video.');
      return;
    }
    const botones = $('dlg-detalle').querySelectorAll('button');
    botones.forEach((b) => { b.disabled = true; });
    $('detalle-error').hidden = true;
    avisar('Resumiendo… puede tardar unos segundos.');
    try {
      // Un título escrito y aún sin guardar se guarda antes, para no perderlo.
      const f = filas.find((x) => x.id === idAbierto);
      const titulo = $('detalle-titulo').value.trim();
      if (f && titulo && titulo !== f.titulo) reemplazar((await llamar('update', { id: idAbierto, titulo })).row);
      const r = await llamar('reprocess', { id: idAbierto, nota });
      reemplazar(r.row);
      pintar();
      if (r.resumido) {
        $('dlg-detalle').close();
        avisar('Resumen listo.');
      } else {
        avisar('');
        errorEn('detalle-error', 'Tu nota quedó guardada, pero no se pudo resumir. Prueba otra vez en un momento.');
      }
    } catch (err) {
      avisar('');
      errorEn('detalle-error', mensajeDeError(err.message));
    } finally {
      botones.forEach((b) => { b.disabled = false; });
    }
  }

  function abrirAjustes() {
    const { url, token } = ajustes();
    $('ajuste-url').value = url;
    $('ajuste-token').value = token;
    $('ajuste-error').hidden = true;
    if (!$('dlg-ajustes').open) $('dlg-ajustes').showModal();
  }

  function guardarAjustes(evento) {
    evento.preventDefault();
    const url = $('ajuste-url').value.trim();
    const token = $('ajuste-token').value.trim();
    if (!urlBackendValida(url)) {
      errorEn('ajuste-error', 'La dirección debe empezar con https://script.google.com y terminar en /exec.');
      return;
    }
    if (!token) {
      errorEn('ajuste-error', 'Falta tu clave de acceso.');
      return;
    }
    localStorage.setItem(CLAVE_URL, url);
    localStorage.setItem(CLAVE_TOKEN, token);
    $('dlg-ajustes').close();
    sincronizar();
  }

  $('buscar').addEventListener('input', pintar);
  ['filtro-estado', 'filtro-categoria', 'filtro-plataforma'].forEach((id) => $(id).addEventListener('change', pintar));
  $('btn-actualizar').addEventListener('click', sincronizar);
  $('aviso').addEventListener('click', () => avisar(''));
  window.addEventListener('online', enviarPendientes);
  $('btn-ajustes').addEventListener('click', abrirAjustes);
  $('btn-pegar').addEventListener('click', pegar);
  $('btn-importar').addEventListener('click', abrirImportar);
  $('importar-archivo').addEventListener('change', elegirArchivo);
  $('btn-importar-seguir').addEventListener('click', seguirImportacion);
  $('btn-importar-pausar').addEventListener('click', () => { pausar = true; });
  // Cerrar la ventana (también con el botón Atrás) pausa la importación.
  $('dlg-importar').addEventListener('close', () => { pausar = true; });
  $('form-ajustes').addEventListener('submit', guardarAjustes);
  $('form-detalle').addEventListener('submit', guardarDetalle);
  $('btn-resumir-nota').addEventListener('click', resumirConNota);
  $('form-pegar').addEventListener('submit', (evento) => {
    evento.preventDefault();
    $('dlg-pegar').close();
    guardarLink($('pegar-url').value);
  });
  $('btn-borrar').addEventListener('click', () => {
    if (window.confirm('¿Borrar este link? No se puede deshacer desde la app.')) enviarDetalle('delete', {});
  });
  document.querySelectorAll('[data-cerrar]').forEach((b) => {
    b.addEventListener('click', () => b.closest('dialog').close());
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn(err));
  }

  const compartido = linkCompartido(window.location.search);
  if (compartido) encolar(localStorage, compartido);
  // Se limpia la dirección para que recargar no repita el envío.
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname);

  pintar();
  sincronizar();
}

if (typeof document !== 'undefined') iniciar();
if (typeof module !== 'undefined') {
  module.exports = {
    mensajeDeError, urlBackendValida, linkSeguro, extraerLink, filtrar,
    linkCompartido, leerCola, encolar, desencolar, vaciarCola,
    linksDelChat, prepararImportacion, leerImportacion, importar, textoAvance,
    elegirReintentos, anotarReintento,
  };
}
