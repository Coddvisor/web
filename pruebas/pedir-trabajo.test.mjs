// La herramienta «Mensaje para pedir trabajo» (/herramientas/mensaje-para-pedir-trabajo/): sus datos
// (src/datos/pedir-trabajo.ts), su cuenta (public/herramientas/pedir-trabajo-cuenta.js), su pantalla
// (public/herramientas/pedir-trabajo.js) y su página.
//
// Lo que se cuida:
// - el mensaje es el de la guía «Cómo pedir trabajo por WhatsApp» de Talento: corto, sin DNI ni dirección;
// - oficio, turno y distrito bastan; el nombre es opcional y nunca sale «undefined»;
// - nada marca el sexo de la persona;
// - lo escrito no se guarda ni se envía: WhatsApp se abre sin número y solo cuando la persona toca.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import { paraElNavegador, oficios, turnos, cuandos, limites } from '../src/datos/pedir-trabajo.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/mensaje-para-pedir-trabajo.astro';
const CUENTA = 'pedir-trabajo-cuenta.js';
const PANTALLA = 'pedir-trabajo.js';
const plano = (x) => JSON.parse(JSON.stringify(x));
const VENTANA = () => ({ CODDVISOR_PEDIR: plano(paraElNavegador) });
const T = cargar([CUENTA], VENTANA()).CoddvisorPedir;
const { estados } = paraElNavegador;
// 10:00 en Lima.
const MANANA = new Date('2026-12-21T15:00:00Z').getTime();
const BASE = { oficio: 'Ayudante de cocina', turno: 'manana', distrito: 'Comas', nombre: 'Rosa Quispe', aviso: 'si', primero: 'no', cuando: '' };
const armar = (cambios = {}, ahora = MANANA) => plano(T.armar({ ...BASE, ...cambios }, ahora));

/* ---------- Los datos ---------- */

test('los oficios sugeridos son los de la guía y ninguno marca el sexo', () => {
  assert.deepEqual([...oficios], ['ayudante de cocina', 'ventas', 'atención de mesas', 'almacén', 'reparto', 'limpieza']);
  assert.ok(turnos.length >= 4 && cuandos.length >= 3);
  const dicho = JSON.stringify(paraElNavegador);
  assert.doesNotMatch(dicho, /\b(vendedor|vendedora|cocinero|cocinera|mozo|moza|interesad[oa]|list[oa] para)\b|\(a\)|o\/a/i);
  assert.doesNotMatch(dicho, /gratis|gratuit|\bsegur[ao]s?\b|confiable|\u00b7/i);
});

/* ---------- La cuenta ---------- */

test('el mensaje base: saludo, nombre, puesto, distrito, turno y la pregunta', () => {
  const r = armar();
  assert.equal(r.estado, 'listo');
  assert.equal(r.mensaje, [
    'Buenos días. Me llamo Rosa Quispe.',
    'Vi su aviso de ayudante de cocina.',
    'Vivo en Comas y puedo trabajar en la mañana.',
    '¿Me indica cómo postular? Gracias.',
  ].join('\n'));
  assert.ok(r.enlace.startsWith('https://wa.me/?text='), 'sin número: la persona elige el chat');
  assert.equal(decodeURIComponent(r.enlace.slice('https://wa.me/?text='.length)), r.mensaje);
  assert.deepEqual(r.avisos, []);
});

test('sin nombre, sin aviso visto, primer trabajo y cuándo puede empezar', () => {
  const r = armar({ nombre: '  ', aviso: 'no', primero: 'si', cuando: 'semana' });
  assert.equal(r.mensaje, [
    'Buenos días.',
    'Quisiera saber si tienen un puesto de ayudante de cocina.',
    'Vivo en Comas y puedo trabajar en la mañana.',
    'Puedo empezar esta semana.',
    'Es mi primer trabajo, pero aprendo rápido y llego puntual.',
    '¿Me indica cómo postular? Gracias.',
  ].join('\n'));
});

test('cada turno escribe su frase', () => {
  for (const t of turnos) assert.ok(armar({ turno: t.id }).mensaje.includes(`puedo trabajar ${t.frase}.`), t.id);
});

test('el saludo sigue la hora de Lima, y de noche o muy temprano aconseja escribir de día', () => {
  const a = (utc) => armar({}, new Date(utc).getTime());
  assert.match(a('2026-12-21T16:59:00Z').mensaje, /^Buenos días\./);
  assert.match(a('2026-12-21T17:00:00Z').mensaje, /^Buenas tardes\./);
  assert.match(a('2026-12-22T00:00:00Z').mensaje, /^Buenas noches\./);
  assert.match(a('2026-12-22T04:30:00Z').mensaje, /^Buenas noches\./);
  assert.equal(a('2026-12-21T15:00:00Z').consejo, '');
  assert.equal(a('2026-12-22T04:30:00Z').consejo, paraElNavegador.consejoHora);
  assert.equal(a('2026-12-21T12:00:00Z').consejo, paraElNavegador.consejoHora);
});

test('con la hoja vacía espera; si falta algo, dice qué casillero revisar', () => {
  const vacia = plano(T.armar({ aviso: 'si', primero: 'no' }, MANANA));
  assert.equal(vacia.estado, 'vacio');
  assert.equal(vacia.mensaje, null);
  const falta = armar({ turno: '', distrito: ' ' });
  assert.equal(falta.estado, 'falta');
  assert.deepEqual(falta.faltan, ['turno', 'distrito']);
  assert.equal(falta.linea, 'Para armar el mensaje, falta el turno y el distrito.');
  assert.equal(falta.enlace, null);
});

test('el puesto con mayúscula inicial se escribe en minúscula, pero una sigla se respeta', () => {
  assert.match(armar({ oficio: 'Limpieza' }).mensaje, /aviso de limpieza\./);
  assert.match(armar({ oficio: 'TI y soporte' }).mensaje, /aviso de TI y soporte\./);
});

test('lo escrito sale tal cual, en una línea y con su tope', () => {
  const r = armar({ distrito: 'San\nMartín   de Porres', nombre: '$& <b>{oficio}</b>' });
  assert.match(r.mensaje, /Vivo en San Martín de Porres y/);
  assert.ok(r.mensaje.includes('Me llamo $& <b>{oficio}</b>.'));
  const largo = armar({ nombre: 'a'.repeat(500), distrito: 'd'.repeat(500), oficio: 'o'.repeat(500) });
  assert.ok(largo.mensaje.length < limites.nombre + limites.distrito + limites.oficio + 200);
});

test('avisa si parece que escribió su DNI o su dirección, sin impedir el mensaje', () => {
  const dni = armar({ nombre: 'Rosa 45 678 912' });
  assert.equal(dni.estado, 'listo');
  assert.deepEqual(dni.avisos, [paraElNavegador.avisos.numero]);
  for (const distrito of ['Jr. Lima 123, Comas', 'Av Túpac Amaru', 'Mz B lote 4', 'calle Los Pinos']) {
    assert.deepEqual(armar({ distrito }).avisos, [paraElNavegador.avisos.direccion], distrito);
  }
  for (const distrito of ['Comas', '26 de Octubre', 'La Victoria', 'San Juan de Lurigancho']) assert.deepEqual(armar({ distrito }).avisos, [], distrito);
});

test('sin sus datos la cuenta no se registra', () => {
  assert.equal(cargar([CUENTA], {}).CoddvisorPedir, undefined);
});

/* ---------- La pantalla ---------- */

const CAMPOS = { oficio: '', turno: '', distrito: '', nombre: '', cuando: '' };
const abrir = (campos = {}, extra = {}) => paginaFalsa({
  archivos: [CUENTA, PANTALLA], formulario: 'pedir', campos: { ...CAMPOS, ...campos }, elegidos: { aviso: 'si', primero: 'no' },
  ventana: VENTANA(), hoy: '2026-12-21T15:00:00Z', ...extra,
});

test('la pantalla abre sin botón de enviar; con los datos muestra el mensaje y su enlace', () => {
  const p = abrir();
  assert.equal(p.r('veredicto'), estados.vacio.v);
  assert.equal(p.de('[data-enviar]').hidden, true);
  assert.equal(p.de('[data-copiar]').disabled, true);
  p.escribir({ oficio: 'ventas', turno: 'tarde', distrito: 'Ate' });
  assert.equal(p.r('veredicto'), estados.listo.v);
  assert.match(p.r('mensaje'), /aviso de ventas\.\nVivo en Ate y puedo trabajar en la tarde\./);
  assert.equal(p.de('[data-enviar]').hidden, false);
  assert.ok(p.de('[data-enviar]').getAttribute('href').startsWith('https://wa.me/?text='));
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'mensaje-para-pedir-trabajo.astro'), []);
});

test('el botón copia el mensaje que se ve', async () => {
  const p = abrir({ oficio: 'reparto', turno: 'noche', distrito: 'Breña' });
  assert.equal(await p.copiar(), p.r('mensaje'));
});

test('la pantalla marca el casillero que falta y no guarda ni envía nada', () => {
  const guardado = guardadoFalso();
  const espias = [];
  const espia = (nombre) => function () { espias.push(nombre); };
  const p = abrir({}, {
    guardado,
    globales: { fetch: espia('fetch'), XMLHttpRequest: espia('xhr'), Image: espia('imagen'), WebSocket: espia('ws'), navigator: { sendBeacon: espia('beacon') } },
    ventana: { ...VENTANA(), open: espia('open') },
  });
  p.escribir({ oficio: 'almacén', nombre: 'Rosa' });
  assert.equal(p.form.elements.distrito.getAttribute('aria-invalid'), 'true');
  assert.equal(p.form.elements.oficio.getAttribute('aria-invalid'), 'false');
  p.escribir({ turno: 'tarde', distrito: 'Lince' });
  assert.deepEqual(espias, []);
  assert.deepEqual(guardado.datos, {});
  for (const a of [CUENTA, PANTALLA]) {
    assert.doesNotMatch(leer(`public/herramientas/${a}`).replace(/\/\*[\s\S]*?\*\//g, ''), /localStorage|sessionStorage|cookie|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|indexedDB|history\./, a);
  }
});

test('sin la cuenta, la pantalla lo dice', () => {
  const p = paginaFalsa({ archivos: [PANTALLA], formulario: 'pedir', campos: CAMPOS });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
});

/* ---------- La página ---------- */

test('la página arma su hoja con los datos, con su etiqueta en cada casillero y sin enviar a ninguna parte', () => {
  const fuente = leer(PAGINA);
  const formulario = /<form\b[^>]*id="pedir"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(formulario, /method="dialog"/);
  assert.match(formulario, /autocomplete="off"/);
  assert.match(formulario, /\sdata-calculadora\b/);
  assert.doesNotMatch(formulario, /\saction=/);
  for (const nombre of ['oficio', 'turno', 'distrito', 'nombre', 'cuando']) {
    const campo = new RegExp(`<(input|select)\\b[^>]*\\bname="${nombre}"[^>]*>`).exec(fuente)?.[0];
    assert.ok(campo, `falta el campo ${nombre}`);
    const id = /\bid="([^"]+)"/.exec(campo)?.[1];
    assert.ok(id && fuente.includes(`for="${id}"`), `${nombre}: su <label for="${id}">`);
  }
  for (const nombre of ['oficio', 'distrito', 'nombre']) {
    const campo = new RegExp(`<input\\b[^>]*name="${nombre}"[^>]*>`).exec(fuente)[0];
    assert.match(campo, new RegExp(`maxlength=\\{limites\\.${nombre}\\}`));
    assert.match(campo, /spellcheck="false"/);
  }
  // Nada de lo que no se pide: ni DNI, ni edad, ni foto, ni estado civil, ni sexo, ni teléfono.
  assert.doesNotMatch(fuente, /name="(dni|edad|nacimiento|foto|sexo|civil|telefono|correo|direccion)"/);
  assert.match(fuente, /define:vars=\{\{ datos: paraElNavegador \}\}[^>]*>window\.CODDVISOR_PEDIR = datos;/);
  const programas = [...fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)];
  assert.deepEqual(programas.map((m) => m[1]), [CUENTA, PANTALLA, 'guia.js']);
  for (const m of programas) assert.match(m[0], /\sdefer\b/);
  assert.match(fuente, /<InvitacionTalento\s*\/>/);
});

test('la página no carga nada de otro sitio, no usa el punto medio ni tutea, y sus estilos van en calma', () => {
  const fuente = leer(PAGINA);
  assert.doesNotMatch(fuente, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(fuente, /@import|url\(\s*['"]?https?:|localStorage|sessionStorage|document\.cookie|fetch\(/);
  for (const a of [PAGINA, 'src/datos/pedir-trabajo.ts', `public/herramientas/${CUENTA}`, `public/herramientas/${PANTALLA}`]) {
    assert.doesNotMatch(leer(a), /\u00b7|&middot;/, a);
    assert.doesNotMatch(leer(a), /(?<![\p{L}\p{N}_-])(tú|contigo|tienes|puedes|quieres|necesitas|debes|sabes|estás|eres)(?![\p{L}\p{N}_-])/iu, a);
  }
  assert.doesNotMatch(fuente, /\bsegur[ao]s?\b|confiable|gratis|gratuit/i);
  const css = /<style>([\s\S]*?)<\/style>/.exec(fuente)?.[1] ?? '';
  assert.doesNotMatch(css, /box-shadow|gradient|\bvw\b|transition|animation|background:var\(--cobalto\)/);
  assert.equal((fuente.match(/<h1\b/g) ?? []).length, 0, 'el h1 lo pone <EncabezadoInterior>');
  assert.match(fuente, /<EncabezadoInterior\b[^>]*\brotulo=/);
  assert.equal((fuente.match(/<CierreFuerte\b|class="btn"/g) ?? []).length, 0);
});

test('el botón de WhatsApp no cuenta como contacto a Coddvisor ni toma el WhatsApp del sitio', () => {
  const boton = /<a\b[^>]*\bdata-enviar\b[^>]*>/.exec(leer(PAGINA))?.[0] ?? '';
  assert.match(boton, /\sdata-sin-contacto\b/);
  assert.match(boton, /rel="noopener noreferrer"/);
  assert.doesNotMatch(leer(PAGINA), /\sdata-wa[\s=>]/);
});
