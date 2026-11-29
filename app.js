// LinkKeeper: interfaz. Todo texto externo se muestra con textContent.
'use strict';

const CLAVE_URL = 'linkkeeper.url';
const CLAVE_TOKEN = 'linkkeeper.token';
const CLAVE_COLA = 'linkkeeper.cola';
const NOMBRES_RED = { tiktok: 'TikTok', instagram: 'Instagram', otra: 'Otra' };
const TIEMPO_MAXIMO_MS = 90000;

const MENSAJES = {
  sin_ajustes: 'Primero completa los Ajustes.',
  unauthorized: 'Tu clave de acceso no es correcta. Revísala en Ajustes.',
  invalid_url: 'Eso no parece un link válido.',
  not_found: 'Ese link ya no existe. Toca Actualizar.',
  busy: 'El servicio está ocupado. Intenta de nuevo en un momento.',
  sin_conexion: 'No se pudo conectar. Revisa tu internet y la dirección en Ajustes.',
  server_error: 'Algo falló al guardar los datos. Intenta de nuevo.',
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
function leerCola(almacen) {
  try {
    const cola = JSON.parse(almacen.getItem(CLAVE_COLA) || '[]');
    return Array.isArray(cola) ? cola.filter((u) => typeof u === 'string' && u) : [];
  } catch (err) {
    return [];
  }
}

function encolar(almacen, url) {
  const cola = leerCola(almacen);
  if (!cola.includes(url)) almacen.setItem(CLAVE_COLA, JSON.stringify([...cola, url]));
}

function desencolar(almacen, url) {
  almacen.setItem(CLAVE_COLA, JSON.stringify(leerCola(almacen).filter((u) => u !== url)));
}

/**
 * Envía los links en orden. Si uno falla se detiene y los conserva; solo se
 * descarta el que el backend declara inválido. Devuelve el error que la detuvo.
 */
async function vaciarCola(almacen, enviar, alResultado) {
  let url = leerCola(almacen)[0];
  while (url) {
    try {
      const r = await enviar(url);
      desencolar(almacen, url);
      alResultado(r, '');
    } catch (err) {
      if (err.message !== 'invalid_url') return err.message;
      desencolar(almacen, url);
      alResultado(null, err.message);
    }
    url = leerCola(almacen)[0];
  }
  return '';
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
  let categorias = [];
  let idAbierto = '';
  let idNuevo = '';
  let guardando = false;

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

  function avisar(texto, mal = false) {
    const aviso = $('aviso');
    aviso.textContent = texto;
    aviso.classList.toggle('mal', mal);
    aviso.hidden = !texto;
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
    if (!filas.length) $('conteo').textContent = 'Todavía no hay links.';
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
  window.addEventListener('online', enviarPendientes);
  $('btn-ajustes').addEventListener('click', abrirAjustes);
  $('btn-pegar').addEventListener('click', pegar);
  $('form-ajustes').addEventListener('submit', guardarAjustes);
  $('form-detalle').addEventListener('submit', guardarDetalle);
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
  };
}
