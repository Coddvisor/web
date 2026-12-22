// La herramienta «Revise una oferta antes de responder» (/herramientas/revise-una-oferta/): sus datos
// (src/datos/revise-oferta.ts), su cuenta (public/herramientas/revise-oferta-cuenta.js), su pantalla
// (public/herramientas/revise-oferta.js) y su página.
//
// Lo que se cuida:
// - las siete preguntas son las de la guía «Señales de una oferta falsa» de Talento, y cada una dice de qué
//   alerta sale o que es nuestra;
// - nunca dice que una oferta es segura ni buena: sin señales solo dice que no las vimos, y nunca en verde;
// - el mensaje pegado puede traer datos de terceros: no se envía, no se guarda y no se repite en la pantalla;
// - la página no carga nada de otro sitio y solo habla con el contador propio del sitio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import { paraElNavegador, preguntas, fuenteDe, queHacer, enlaceParaPasar } from '../src/datos/revise-oferta.ts';
import { fuentes } from '../src/datos/aviso-familiar.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/revise-una-oferta.astro';
const CUENTA = 'revise-oferta-cuenta.js';
const PANTALLA = 'revise-oferta.js';
const plano = (x) => JSON.parse(JSON.stringify(x));
const VENTANA = () => ({ CODDVISOR_REVISE: plano(paraElNavegador) });
const R = cargar([CUENTA], VENTANA()).CoddvisorRevise;
const { estados } = paraElNavegador;
const ids = preguntas.map((p) => p.id);
const todas = (valor) => Object.fromEntries(ids.map((id) => [id, valor]));
const revisar = (respuestas = {}, mensaje = '') => plano(R.revisar({ respuestas, mensaje }));
const palabras = (mensaje) => revisar({}, mensaje).hallazgos.map((h) => `${h.pregunta}:${h.palabra}`);

/* ---------- Los datos ---------- */

test('son las siete preguntas de la guía de Talento, en su orden', () => {
  assert.deepEqual(ids, ['dinero', 'funciones', 'negocio', 'datos', 'conocido', 'sueldo', 'documentos']);
  assert.match(preguntas[0].texto, /dinero para darle el puesto/);
  assert.match(preguntas[1].texto, /no dice qué haría usted/);
  assert.match(preguntas[6].texto, /documentos originales/);
  for (const p of preguntas) assert.ok(p.texto.startsWith('¿') && p.texto.endsWith('?') && p.corta && p.detalle, p.id);
});

test('cada pregunta dice de qué alerta sale; la del nombre del negocio es nuestra y no se atribuye a nadie', () => {
  const conocidas = new Set(fuentes.map((f) => f.id));
  for (const p of preguntas) for (const id of p.fuentes) assert.ok(conocidas.has(id), `${p.id}: ${id}`);
  assert.equal(fuenteDe(preguntas[0]), 'Alerta oficial: Ministerio de Trabajo, 10 y 11 de diciembre de 2026. Alerta oficial: Autoridad Nacional de Protección de Datos Personales, 28 de mayo de 2025');
  assert.equal(fuenteDe(preguntas[5]), 'Alerta oficial: SUNAFIL, 25 de septiembre de 2026');
  assert.equal(fuenteDe(preguntas[2]), 'Pregunta de Coddvisor');
  assert.deepEqual(preguntas.filter((p) => !p.fuentes.length).map((p) => p.id), ['negocio']);
});

test('nada de lo que dicen los datos afirma que una oferta sea segura, ni usa «gratis»', () => {
  const dicho = JSON.stringify([paraElNavegador.estados, preguntas, queHacer]);
  assert.doesNotMatch(dicho, /\bsegur[ao]s?\b|confiable|gratis|gratuit|\u00b7/i);
  assert.doesNotMatch(dicho, /indecopi/i);
});

test('el mensaje para pasar la herramienta lleva su enlace con ?de=compartido, sin número y sin nada escrito', () => {
  const enlace = enlaceParaPasar('https://www.coddvisor.com/herramientas/revise-una-oferta/');
  assert.ok(enlace.startsWith('https://wa.me/?text='));
  assert.match(decodeURIComponent(enlace), /revise-una-oferta\/\?de=compartido$/);
});

/* ---------- La cuenta ---------- */

test('sin nada respondido ni pegado, espera sin quejarse', () => {
  const r = revisar();
  assert.equal(r.estado, 'vacio');
  assert.equal(r.veredicto, estados.vacio.v);
  assert.deepEqual([r.marcadas, r.hallazgos, r.respondidas, r.nota], [[], [], 0, '']);
});

test('un «sí» ya es una señal; varios se cuentan y se nombran', () => {
  const uno = revisar({ dinero: 'si' });
  assert.equal(uno.estado, 'alerta');
  assert.equal(uno.veredicto, '1 señal de alerta');
  assert.match(uno.linea, /No pague y no envíe nada/);
  assert.deepEqual(uno.marcadas, ['dinero']);
  const tres = revisar({ ...todas('no'), dinero: 'si', sueldo: 'si', documentos: 'si' });
  assert.equal(tres.veredicto, '3 señales de alerta');
  assert.deepEqual(tres.marcadas, ['dinero', 'sueldo', 'documentos']);
});

test('con las siete en «no» solo dice que no vimos las señales, nunca que la oferta sea buena', () => {
  const r = revisar(todas('no'));
  assert.equal(r.estado, 'sin');
  assert.equal(r.veredicto, 'No vimos estas señales');
  assert.match(r.linea, /no quiere decir que la oferta sea buena/i);
});

test('mientras falten preguntas no hay resultado tranquilizador: dice cuántas quedan', () => {
  const r = revisar({ dinero: 'no', funciones: 'no' });
  assert.equal(r.estado, 'faltan');
  assert.match(r.linea, /Quedan 5 preguntas/);
  const casi = revisar({ ...todas('no'), documentos: '' });
  assert.match(casi.linea, /Queda 1 pregunta por responder/);
  assert.equal(revisar({ dinero: 'quizás' }).respondidas, 0, 'un valor que no es sí ni no, no cuenta');
});

test('en el mensaje pegado encuentra las palabras de la guía, sin importar tildes ni mayúsculas', () => {
  assert.deepEqual(palabras('Para reservar su turno haga un DEPOSITO de 50 soles'), ['dinero:depósito']);
  assert.deepEqual(palabras('Trabajo fácil, solo con   celular. Personal para varias\náreas.'), ['funciones:trabajo fácil', 'funciones:solo con celular', 'funciones:varias áreas']);
  assert.deepEqual(palabras('Envíe foto de su DNI. No necesita experiencia.'), ['datos:DNI', 'sueldo:no necesita experiencia']);
  assert.deepEqual(palabras('Puesto sin experiencia'), ['sueldo:sin experiencia']);
  assert.ok(palabras('Debe dejar sus documentos originales y pagar el alojamiento').includes('documentos:documentos originales'));
  assert.ok(palabras('Los cursos y uniformes se pagan antes').includes('dinero:curso'), 'también en plural');
});

test('busca palabras enteras: no salta por un pedazo de otra palabra', () => {
  assert.deepEqual(palabras('Concurso interno. Se atiende en la plinia. Cursillo.'), []);
  assert.deepEqual(palabras('Se necesita cocinero para Comas, de lunes a sábado.'), []);
});

test('halla plurales en -es, «yapéame» y las letras en negrita de las redes', () => {
  assert.deepEqual(palabras('Pago de inscripciones S/50'), ['dinero:inscripción']);
  assert.deepEqual(palabras('Las inversiones se devuelven'), ['dinero:inversión']);
  assert.deepEqual(palabras('Yapéame 50 soles'), ['dinero:yapéame']);
  assert.deepEqual(palabras('𝗗𝗲𝗽𝗼𝘀𝗶𝘁𝗮 50 por 𝗬𝗮𝗽𝗲'), ['dinero:deposita', 'dinero:Yape']);
});

test('con las siete ya contestadas en «no», no se le pide que las conteste', () => {
  const mensaje = 'Trabajo fácil desde casa, deposite 50 soles por inscripción';
  const contestadas = revisar(todas('no'), mensaje);
  assert.equal(contestadas.linea, estados.mirar.contestadas);
  assert.doesNotMatch(contestadas.linea, /conteste/);
  assert.equal(revisar({}, mensaje).linea, estados.mirar.l);
});

test('lo atribuido al Ministerio de Trabajo dice «una de las principales», y los ejemplos se dicen nuestros', () => {
  assert.match(preguntas[0].detalle, /una de las principales señales/);
  assert.doesNotMatch(JSON.stringify(preguntas) + leer(PAGINA), /la señal principal/i);
  for (const id of ['funciones', 'datos']) assert.match(preguntas.find((p) => p.id === id).detalle, /ejemplos nuestros/, id);
});

test('un enlace en el mensaje se avisa sin repetirlo', () => {
  for (const m of ['Registre sus datos en https://ejemplo.pe/x?id=1', 'entre a www.ejemplo.pe', 'llene bit.ly/abc123', 'forms.gle/abc']) {
    const r = revisar({}, m);
    assert.deepEqual(r.hallazgos.map((h) => [h.pregunta, h.palabra]), [['datos', 'un enlace']], m);
    assert.doesNotMatch(JSON.stringify(r), /ejemplo\.pe|abc123/);
  }
});

test('nada de lo pegado vuelve en el resultado: ni nombres ni números de otras personas', () => {
  const r = revisar({}, 'Hola, soy Juana Pérez, mi número es 987654321. Deposite a la cuenta 191-123.');
  assert.doesNotMatch(JSON.stringify(r), /Juana|Pérez|987654321|191-123/);
});

test('las palabras de alerta sin ningún «sí» piden mirar, aunque las siete digan «no»', () => {
  const r = revisar(todas('no'), 'Pague la inscripción por Yape');
  assert.equal(r.estado, 'mirar');
  assert.equal(r.veredicto, estados.mirar.v);
  assert.equal(r.hallazgos.length, 2);
  assert.equal(r.nota, estados.conPalabras);
});

test('si el mensaje no trae esas palabras, lo dice sin tranquilizar y sigue pidiendo las preguntas', () => {
  const r = revisar({}, 'Buenos días, venga mañana a las 9.');
  assert.equal(r.estado, 'faltan');
  assert.equal(r.nota, estados.sinPalabras);
  assert.match(r.nota, /no quiere decir que la oferta sea buena/i);
});

test('un mensaje larguísimo o raro no rompe la cuenta', () => {
  assert.equal(revisar({}, 'a '.repeat(200000)).estado, 'faltan');
  assert.equal(revisar({}, null).estado, 'vacio');
  assert.equal(plano(R.revisar()).estado, 'vacio');
});

test('sin sus datos la cuenta no se registra', () => {
  assert.equal(cargar([CUENTA], {}).CoddvisorRevise, undefined);
});

/* ---------- La pantalla ---------- */

const abrir = (elegidos = {}, mensaje = '', extra = {}) => paginaFalsa({
  archivos: [CUENTA, PANTALLA], formulario: 'revise', campos: { mensaje }, elegidos: { ...elegidos }, ventana: VENTANA(), ...extra,
});
const radios = (respuestas) => Object.fromEntries(Object.entries(respuestas).map(([k, v]) => [`p-${k}`, v]));

test('la pantalla abre esperando, sin la lista de qué hacer ni la barra del celular', () => {
  const p = abrir();
  assert.equal(p.r('veredicto'), estados.vacio.v);
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'vacio');
  assert.equal(p.de('[data-r="quehacer"]').hidden, true);
  assert.equal(p.de('[data-barra]').classList.contains('ve'), false);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'revise-una-oferta.astro', { name: ids.map((i) => `p-${i}`) }), []);
});

test('la pantalla muestra las señales marcadas, qué hacer y la barra del celular', () => {
  const p = abrir(radios({ dinero: 'si', documentos: 'si' }));
  assert.equal(p.r('veredicto'), '2 señales de alerta');
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'alerta');
  assert.match(p.r('marcadas'), /Le piden dinero/);
  assert.equal(p.de('[data-r="quehacer"]').hidden, false);
  assert.equal(p.de('[data-barra]').classList.contains('ve'), true);
  assert.equal(p.r('barra'), '2 señales de alerta');
});

test('la pantalla dice qué palabra vio y a qué pregunta corresponde', () => {
  const p = abrir();
  p.escribir({ mensaje: 'Haga su depósito' });
  assert.match(p.r('hallazgos'), /«depósito»: mire la pregunta 1/);
  assert.equal(p.r('nota'), estados.conPalabras);
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'mirar');
});

test('la pantalla no guarda ni envía nada, ni al escribir ni al volver', () => {
  const guardado = guardadoFalso();
  const espias = [];
  const espia = (nombre) => function () { espias.push(nombre); };
  const p = abrir(radios(todas('si')), '', {
    guardado,
    globales: { fetch: espia('fetch'), XMLHttpRequest: espia('xhr'), Image: espia('imagen'), WebSocket: espia('ws'), navigator: { sendBeacon: espia('beacon') } },
    ventana: { ...VENTANA(), open: espia('open') },
  });
  p.escribir({ mensaje: 'Soy Juana, deposite a 987654321' });
  assert.deepEqual(espias, []);
  assert.deepEqual(guardado.datos, {});
  for (const a of [CUENTA, PANTALLA]) {
    assert.doesNotMatch(leer(`public/herramientas/${a}`).replace(/\/\*[\s\S]*?\*\//g, ''), /localStorage|sessionStorage|cookie|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|indexedDB|history\./, a);
  }
});

test('«Empezar de nuevo» vacía el mensaje y las respuestas', () => {
  const elegidos = radios({ dinero: 'si' });
  const p = paginaFalsa({ archivos: [CUENTA, PANTALLA], formulario: 'revise', campos: { mensaje: 'depósito' }, elegidos, ventana: VENTANA() });
  const reset = p.form.reset;
  p.form.reset = () => { reset(); for (const k of Object.keys(elegidos)) delete elegidos[k]; };
  p.de('[data-accion="borrar"]').oyentes.click[0]();
  assert.equal(p.form.elements.mensaje.value, '');
  assert.equal(p.r('veredicto'), estados.vacio.v);
});

test('sin la cuenta, la pantalla lo dice', () => {
  const p = paginaFalsa({ archivos: [PANTALLA], formulario: 'revise', campos: { mensaje: '' } });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
});

/* ---------- La página ---------- */

test('la página arma la hoja con los datos, con una etiqueta para cada casillero y sin enviar a ninguna parte', () => {
  const fuente = leer(PAGINA);
  const formulario = /<form\b[^>]*id="revise"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(formulario, /method="dialog"/);
  assert.match(formulario, /autocomplete="off"/);
  assert.match(formulario, /\sdata-calculadora\b/);
  assert.doesNotMatch(formulario, /\saction=/);
  const texto = /<textarea\b[^>]*>/.exec(fuente)?.[0] ?? '';
  // El corrector del navegador puede mandar lo escrito a otro servidor: va apagado.
  for (const atributo of [/name="mensaje"/, /spellcheck="false"/, /autocomplete="off"/, /autocorrect="off"/, /maxlength=\{limites\.mensaje\}/, /id="ro-mensaje"/]) assert.match(texto, atributo);
  assert.match(fuente, /for="ro-mensaje"/);
  assert.match(fuente, /<fieldset[^>]*class="ro-preg"[\s\S]*?<legend>/);
  assert.match(fuente, /role="status" aria-live="polite"/);
  assert.match(fuente, /define:vars=\{\{ datos: paraElNavegador \}\}[^>]*>window\.CODDVISOR_REVISE = datos;/);
  const programas = [...fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)];
  assert.deepEqual(programas.map((m) => m[1]), [CUENTA, PANTALLA, 'guia.js']);
  for (const m of programas) assert.match(m[0], /\sdefer\b/);
  assert.match(fuente, /<InvitacionTalento\s*\/>/);
});

test('la página no carga nada de otro sitio, no usa el punto medio ni tutea, y sus estilos van en calma', () => {
  const fuente = leer(PAGINA);
  assert.doesNotMatch(fuente, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(fuente, /@import|url\(\s*['"]?https?:|localStorage|sessionStorage|document\.cookie|fetch\(/);
  for (const a of [PAGINA, 'src/datos/revise-oferta.ts', `public/herramientas/${CUENTA}`, `public/herramientas/${PANTALLA}`]) {
    assert.doesNotMatch(leer(a), /\u00b7|&middot;/, a);
    assert.doesNotMatch(leer(a), /(?<![\p{L}\p{N}_-])(tú|contigo|tienes|puedes|quieres|necesitas|debes|sabes|estás|eres)(?![\p{L}\p{N}_-])/iu, a);
  }
  assert.doesNotMatch(fuente, /\bsegur[ao]s?\b|confiable|gratis|gratuit/i);
  const css = /<style>([\s\S]*?)<\/style>/.exec(fuente)?.[1] ?? '';
  assert.doesNotMatch(css, /box-shadow|gradient|\bvw\b|transition|animation|var\(--cobalto\)[^;]*;\s*background|background:var\(--cobalto\)|--correcto/);
  assert.equal((fuente.match(/<h1\b/g) ?? []).length, 0, 'el h1 lo pone <EncabezadoInterior>');
  assert.match(fuente, /<EncabezadoInterior\b[^>]*\brotulo=/);
  assert.equal((fuente.match(/<CierreFuerte\b|class="btn"/g) ?? []).length, 0);
});

test('compartir la herramienta no cuenta como contacto a Coddvisor ni toma el WhatsApp del sitio', () => {
  const boton = /<a\b[^>]*\bdata-pasar\b[^>]*>/.exec(leer(PAGINA))?.[0] ?? '';
  assert.match(boton, /\sdata-sin-contacto\b/);
  assert.match(boton, /rel="noopener noreferrer"/);
  assert.doesNotMatch(leer(PAGINA), /\sdata-wa[\s=>]/);
});
