// La página de «Aviso a un familiar antes de ir» (/herramientas/aviso-a-un-familiar/): su registro en
// src/datos/herramientas.ts, cómo está armada, la bandera de Talento y la prueba de silencio de la página.
// La cuenta, la pantalla y lo que dicen los datos están en aviso-familiar.test.mjs.
//
// Lo que se cuida aquí:
// - la herramienta está registrada, en un tema que existe, y su página se arma con los datos;
// - la invitación a Talento sale de un solo componente y de la bandera: apagada, no se pinta en ninguna
//   parte; prendida, una sola vez y con «?de=herramienta»;
// - la página no carga nada de otro sitio, no guarda nada y no envía el formulario a ninguna parte;
// - las seis comprobaciones salen en la página, cada una con su fuente en el pie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';
import * as propia from '../src/datos/aviso-familiar.ts';
import { invitacion as invitacionDeTalento } from '../src/talento/enlaces.ts';
import { rotulos } from '../src/datos/talento-guias.ts';
import { herramientas } from '../src/datos/herramientas.ts';
import { temas, ubicar } from '../src/datos/temas.ts';
import { talento } from '../src/datos/talento.ts';

const { paraElNavegador, comprobaciones, fuentes, loQueNoEs } = propia;
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/aviso-a-un-familiar.astro';
const HREF = '/herramientas/aviso-a-un-familiar/';
const plano = (x) => JSON.parse(JSON.stringify(x));
const ARCHIVOS = ['aviso-familiar-cuenta.js', 'aviso-familiar.js'];
const VENTANA = { CODDVISOR_AVISO: plano(paraElNavegador) };
const CAMPOS = { negocio: '', direccion: '', dia: '', hora: '', con: '', enlace: '' };
const abrir = (campos = {}, extra = {}) => paginaFalsa({ archivos: ARCHIVOS, formulario: 'aviso', campos: { ...CAMPOS, ...campos }, ventana: VENTANA, hoy: '2026-12-20T15:00:00Z', ...extra });

/* ---------- La invitación a Talento y su bandera ---------- */

// Una sola invitación en todo el sitio: la del componente de las guías de Talento, con su texto en
// src/datos/talento-guias.ts y su decisión en src/talento/enlaces.ts. Esta herramienta no trae la suya
// (antes tenía otra, con otro texto, y chocaba con la de las guías: defecto de la revisión).
test('la invitación a Talento es la de las guías: con la bandera apagada no hay invitación, prendida lleva ?de=herramienta', () => {
  assert.equal(invitacionDeTalento({ abierto: false, href: 'https://talento.coddvisor.com/' }), null);
  const i = invitacionDeTalento({ abierto: true, href: 'https://talento.coddvisor.com/' });
  assert.equal(i.texto, rotulos.invitacion.texto);
  assert.equal(i.href, 'https://talento.coddvisor.com/?de=herramienta');
  assert.equal(rotulos.invitacion.de, 'herramienta');
});

test('esta herramienta no define su propia invitación a Talento: los datos no la traen y la página usa el componente de las guías', () => {
  assert.equal(propia.invitacion, undefined, 'aviso-familiar.ts no exporta `invitacion`');
  assert.equal(propia.invitacionTalento, undefined, 'aviso-familiar.ts no exporta `invitacionTalento`');
  const fuente = leer(PAGINA);
  assert.equal((fuente.match(/<InvitacionTalento\b/g) ?? []).length, 1, 'una sola invitación en la página');
  assert.match(fuente, /<InvitacionTalento\s*\/>/, 'sin propiedades: el componente lee su bandera y su texto');
  assert.doesNotMatch(fuente, /datos\/talento'/, 'la página no importa la bandera: la lee el componente');
  for (const dura of ['Busque avisos', 'Postule', 'talento.coddvisor.com', 'de=herramienta']) assert.ok(!fuente.includes(dura), `la página trae «${dura}» escrito`);
});

test('el archivo de la bandera trae lo que el sitio espera', () => {
  assert.equal(typeof talento.abierto, 'boolean');
  assert.match(talento.href, /^https:\/\/talento\.coddvisor\.com\/$/);
});

const ARMADA = new URL('../dist/herramientas/aviso-a-un-familiar/index.html', import.meta.url);
const sinDist = !existsSync(ARMADA) && 'sin dist/: corra npm run build';
const principal = (html) => /<main\b[^>]*>([\s\S]*)<\/main>/.exec(html)?.[1] ?? '';

test('la página armada sigue la bandera: apagada, no hay invitación en ninguna parte; prendida, una sola', { skip: sinDist }, () => {
  const html = readFileSync(ARMADA, 'utf8');
  const veces = (html.match(new RegExp(rotulos.invitacion.texto.slice(0, 30), 'g')) ?? []).length;
  const enlaces = (html.match(/https:\/\/talento\.coddvisor\.com\/\?de=herramienta/g) ?? []).length;
  if (talento.abierto) {
    assert.equal(veces, 1);
    assert.equal(enlaces, 1);
  } else {
    assert.equal(veces, 0, 'con la bandera apagada la invitación no se pinta');
    assert.equal(enlaces, 0);
    assert.ok(!html.includes(rotulos.invitacion.enlace), 'tampoco el texto de su enlace');
    assert.ok(!/href="https:\/\/talento\.coddvisor\.com/.test(principal(html)), 'ni un enlace a Talento en la herramienta');
  }
});

/* ---------- Registro y página ---------- */

const yo = () => herramientas.find((h) => h.href === HREF);

test('la herramienta está en src/datos/herramientas.ts, con su tema, y su página existe', () => {
  const h = yo();
  assert.ok(h, 'falta el registro en herramientas.ts');
  assert.equal(h.nombre, 'Aviso a un familiar antes de ir');
  assert.equal(ubicar(h.categoria, h.subtema, 'aviso-familiar').nombre, h.categoria);
  assert.ok(temas.some((t) => t.nombre === h.categoria));
  assert.match(h.publicada, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(existsSync(new URL(`../${PAGINA}`, import.meta.url)));
  assert.equal(herramientas.filter((x) => x.href === HREF).length, 1);
  for (const campo of ['nombre', 'frase', 'guia', 'resumen']) assert.doesNotMatch(h[campo], /gratis|gratuit|\bseguro\b|confiable/i, campo);
  assert.equal(h.verificada, undefined, 'no es una fórmula legal: no lleva fecha de verificación contra una norma');
});

test('la página arma su hoja con los datos, carga la cuenta antes que la pantalla y no saca nada del sitio', () => {
  const fuente = leer(PAGINA);
  assert.match(fuente, /import \{[^}]*paraElNavegador[^}]*\} from '\.\.\/\.\.\/datos\/aviso-familiar'/);
  assert.match(fuente, /define:vars=\{\{ aviso: paraElNavegador \}\}[^>]*>window\.CODDVISOR_AVISO = aviso;/);
  const programas = [...fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)].map((m) => m[1]);
  assert.deepEqual(programas, ['aviso-familiar-cuenta.js', 'aviso-familiar.js', 'guia.js']);
  for (const m of fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/[\w-]+\.js'\)\}[^>]*>/g)) assert.match(m[0], /\sdefer\b/, m[0]);
  // El formulario no se envía a ninguna parte: sin «action», método «dialog» y «novalidate».
  const formulario = /<form\b[^>]*id="aviso"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.ok(formulario, 'falta el formulario #aviso');
  assert.doesNotMatch(formulario, /\saction=/);
  assert.match(formulario, /method="dialog"/);
  assert.match(formulario, /\sdata-calculadora\b/);
  assert.match(formulario, /autocomplete="off"/);
  assert.equal((fuente.match(/<form\b/g) ?? []).length, 1);
  assert.equal((fuente.match(/<h1\b/g) ?? []).length, 0, 'el h1 lo pone <EncabezadoInterior>');
  assert.equal((fuente.match(/<CierreFuerte\b/g) ?? []).length, 0, 'no lleva el cierre de Coddvisor: la única invitación es la de Talento');
});

test('cada campo de la página tiene su etiqueta, su máximo sale de los datos y ninguno guarda nada', () => {
  const fuente = leer(PAGINA);
  for (const nombre of ['negocio', 'direccion', 'dia', 'hora', 'con', 'enlace']) {
    const campo = new RegExp(`<input\\b[^>]*\\bname="${nombre}"[^>]*>`).exec(fuente)?.[0];
    assert.ok(campo, `falta el campo ${nombre}`);
    const id = /\bid="([^"]+)"/.exec(campo)?.[1];
    assert.ok(id && fuente.includes(`for="${id}"`), `${nombre}: su <label for="${id}">`);
    assert.match(campo, /autocomplete="off"/, nombre);
  }
  assert.match(fuente.match(/<input\b[^>]*name="dia"[^>]*>/)[0], /type="date"/);
  assert.match(fuente.match(/<input\b[^>]*name="hora"[^>]*>/)[0], /type="time"/);
  // El campo «enlace» es el del aviso: su tope es `limites.aviso` (`limites.enlace` es el del mensaje entero).
  for (const [nombre, limite] of [['negocio', 'negocio'], ['direccion', 'direccion'], ['con', 'con'], ['enlace', 'aviso']]) {
    assert.match(fuente.match(new RegExp(`<input\\b[^>]*name="${nombre}"[^>]*>`))[0], new RegExp(`maxlength=\\{limites\\.${limite}\\}`), `${nombre}: maxlength de los datos`);
  }
});

test('la pantalla, al abrir con la hoja vacía, espera los datos sin quejarse', () => {
  const p = abrir();
  assert.equal(p.r('veredicto'), paraElNavegador.estados.vacio.v);
  assert.equal(p.r('linea'), paraElNavegador.estados.vacio.l);
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'vacio');
  assert.equal(p.r('mensaje'), '');
  assert.equal(p.de('[data-enviar]').hidden, true, 'sin mensaje no hay botón de enviar');
  assert.equal(p.de('[data-enviar]').getAttribute('href'), null);
  assert.equal(p.de('[data-copiar]').disabled, true);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'aviso-a-un-familiar.astro'), []);
});

test('prueba de silencio: la página no carga nada de otro sitio y solo habla con su propio contador', () => {
  const fuente = leer(PAGINA);
  // Nada que el navegador baje solo desde fuera: ni programas, ni hojas, ni imágenes, ni marcos, ni fuentes.
  assert.doesNotMatch(fuente, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(fuente, /@import|url\(\s*['"]?https?:/);
  assert.doesNotMatch(fuente, /<form\b[^>]*\baction=/);
  assert.doesNotMatch(fuente, /localStorage|sessionStorage|document\.cookie|fetch\(/);
});

test('prueba de silencio: la página armada solo baja de su propio sitio, y sus enlaces de afuera son los de las fuentes', { skip: sinDist }, () => {
  const html = readFileSync(ARMADA, 'utf8');
  // Todo lo que el navegador baja solo (programas, hojas, imágenes, marcos) es del propio sitio.
  const bajan = [...html.matchAll(/<(?:script|link|img|iframe|source|embed|object|video|audio)\b[^>]*?\b(?:src|href|data)="([^"]+)"[^>]*>/gi)]
    .filter((m) => !/<a\b/i.test(m[0]) && !/rel="(canonical|alternate)"/.test(m[0])).map((m) => m[1]);
  assert.ok(bajan.length > 5, 'se leyeron los programas y las hojas de la página');
  const ajenos = bajan.filter((d) => /^(?:https?:)?\/\//i.test(d));
  assert.deepEqual(ajenos, [], 'ningún programa, hoja, imagen ni marco viene de otro sitio');
  // Los enlaces hacia fuera del <main> son del molde del sitio; dentro del <main>, solo las fuentes y WhatsApp (que arma el programa).
  const afuera = [...principal(html).matchAll(/<a\b[^>]*\bhref="(https?:[^"]+)"/g)].map((m) => m[1]);
  const permitidos = new Set(fuentes.map((f) => f.url).concat(talento.abierto ? [`${talento.href}?de=herramienta`] : []));
  assert.deepEqual(afuera.filter((d) => !permitidos.has(d)), [], 'los enlaces hacia otros sitios son los de las alertas');
  // Las alertas se leen en su propio enlace: cada fuente, una vez.
  for (const f of fuentes) assert.equal(afuera.filter((d) => d === f.url).length, 1, f.url);
  // El formulario no tiene dirección de envío.
  assert.doesNotMatch(/<form\b[^>]*>/.exec(html)?.[0] ?? '', /\saction=/);
});

test('la página armada tiene un solo h1, su guía y las seis comprobaciones con sus fuentes en el pie', { skip: sinDist }, () => {
  const html = readFileSync(ARMADA, 'utf8');
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.match(html, /<h1[^>]*>Aviso a un familiar antes de ir\.?<\/h1>/);
  const enPagina = principal(html);
  assert.equal((enPagina.match(/data-comprobacion=/g) ?? []).length, 6);
  for (const c of comprobaciones) assert.ok(enPagina.replace(/&nbsp;/g, ' ').includes(c.texto.replace(/«/g, '«')) || enPagina.includes(c.texto.split('«')[0]), c.id);
  assert.ok(enPagina.includes(loQueNoEs));
  assert.ok(enPagina.includes('id="guia-t"'));
  for (const f of fuentes) assert.ok(enPagina.includes(`href="${f.url}"`), f.url);
});

test('la página no dice «seguro», «confiable» ni «gratis»', () => {
  assert.doesNotMatch(leer(PAGINA), /\bseguro\b|\bsegura\b|confiable|gratis|gratuit/i);
});

test('el botón de enviar no lleva el gancho [data-wa] del sitio: sitio.js le pondría el WhatsApp de Coddvisor', () => {
  const sitio = leer('public/sitio.js');
  assert.match(sitio, /querySelectorAll\('\[data-wa\]'\)/, 'el gancho del sitio sigue siendo [data-wa]');
  assert.doesNotMatch(leer(PAGINA), /\sdata-wa[\s=>]/, 'la página usa data-enviar');
  assert.doesNotMatch(leer('public/herramientas/aviso-familiar.js'), /data-wa\b/);
});

/* ---------- Lo que el contador del sitio cuenta aquí (y lo que la página dice que cuenta) ---------- */

test('la respuesta de «¿Alguien ve lo que escribo?» dice lo que el contador sí cuenta, y nada más', () => {
  const fuente = leer(PAGINA);
  const respuesta = /<summary>¿Alguien ve lo que escribo\?[\s\S]*?<\/summary>\s*<p>([^<]+)<\/p>/.exec(fuente)?.[1] ?? '';
  assert.ok(respuesta, 'falta la pregunta');
  // public/contador.js suma la visita, el tiempo a la vista y que se escribió algo (data-calculadora), nunca el contenido.
  assert.match(respuesta, /abren la página/);
  assert.match(respuesta, /cuánto tiempo/);
  assert.match(respuesta, /escribieron algo/);
  assert.match(respuesta, /Nunca recibimos lo que (?:usted )?escrib/);
  // Ya no promete «solo» contar los toques del botón: no es lo que se cuenta.
  assert.doesNotMatch(respuesta, /solo sumamos|tocan el botón/);
});

test('el botón «Enviar a mi familiar» no cuenta como contacto a Coddvisor en el panel', () => {
  const enviar = /<a\b[^>]*\bdata-enviar\b[^>]*>/.exec(leer(PAGINA))?.[0] ?? '';
  assert.ok(enviar, 'falta el botón de enviar');
  assert.match(enviar, /\sdata-sin-contacto\b/);
});
