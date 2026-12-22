// La página de «Practique su entrevista» (/herramientas/prepare-su-entrevista/): cómo está armada, la
// invitación a Talento y que no saque nada del sitio. La cuenta y la pantalla: entrevista.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { herramientas } from '../src/datos/herramientas.ts';
import { ubicar } from '../src/datos/temas.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/prepare-su-entrevista.astro';
const HREF = '/herramientas/prepare-su-entrevista/';
const yo = herramientas.find((h) => h.href === HREF);

test('registrada en herramientas.ts, en un tema que existe', { skip: !yo && 'falta registrarla en src/datos/herramientas.ts' }, () => {
  assert.equal(yo.nombre, 'Practique su entrevista');
  ubicar(yo.categoria, yo.subtema, 'entrevista');
  assert.equal(herramientas.filter((x) => x.href === HREF).length, 1);
  for (const campo of ['nombre', 'frase', 'guia', 'resumen']) assert.doesNotMatch(yo[campo], /gratis|gratuit|\bseguro\b|confiable/i, campo);
});

test('carga la cuenta antes que la pantalla, todo con «defer», y le pasa sus datos', () => {
  const fuente = leer(PAGINA);
  const programas = [...fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)];
  assert.deepEqual(programas.map((m) => m[1]), ['entrevista-cuenta.js', 'entrevista.js', 'guia.js']);
  for (const m of programas) assert.match(m[0], /\sdefer\b/);
  assert.match(fuente, /define:vars=\{\{ datos: entrevista \}\}[^>]*>window\.CODDVISOR_ENTREVISTA = datos;/);
});

test('el formulario no se envía a ninguna parte, y la página no carga nada de otro sitio ni guarda por su cuenta', () => {
  const fuente = leer(PAGINA);
  const formulario = /<form\b[^>]*id="entrevista"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(formulario, /method="dialog"/);
  assert.match(formulario, /autocomplete="off"/);
  assert.match(formulario, /\sdata-calculadora\b/);
  assert.doesNotMatch(formulario, /\saction=/);
  assert.doesNotMatch(fuente, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(fuente, /@import|url\(\s*['"]?https?:|localStorage|sessionStorage|document\.cookie|fetch\(/);
  assert.doesNotMatch(fuente, /\saccept=|type="file"|getUserMedia/);
});

test('encabezado interior, sin h1 a mano, sin botón ámbar, y «Guardar» con «Borrar» a la vista', () => {
  const fuente = leer(PAGINA);
  assert.match(fuente, /<EncabezadoInterior\b[^>]*\brotulo=/);
  assert.doesNotMatch(fuente, /<h1\b|<CierreFuerte\b|class="btn"|\sdata-wa[\s=>]/);
  for (const a of ['guardar', 'borrar']) {
    assert.match(fuente, new RegExp(`<button[^>]*data-accion="${a}"`), a);
  }
  // Las dos quedan fuera de las tres vistas, así se ven siempre.
  const acciones = fuente.indexOf('<div class="en-acciones"');
  assert.ok(acciones > fuente.indexOf('data-r="hoja"'), 'van después de la última vista');
});

test('cada casillero tiene su etiqueta, y el tope de la nota sale de los datos', () => {
  const fuente = leer(PAGINA);
  const nota = /<textarea\b[^>]*name="nota"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(nota, /maxlength=\{entrevista\.topes\.nota\}/);
  const id = /\bid="([^"]+)"/.exec(nota)?.[1];
  assert.ok(fuente.includes(`for="${id}"`), 'label de la nota');
  assert.ok(fuente.includes('for={`en-${g}`}') && fuente.includes('id={`en-${g}`}'), 'label de cada elección');
  assert.match(fuente, /<legend\b/);
  assert.doesNotMatch(fuente, /<input\b[^>]*type="(text|date|tel|email|number)"/, 'no pide datos de la persona');
});

test('la invitación a Talento es la del sitio, una sola, y la página no enlaza a lo que no existe', () => {
  const fuente = leer(PAGINA);
  assert.equal((fuente.match(/<InvitacionTalento\s*\/>/g) ?? []).length, 1);
  assert.doesNotMatch(fuente, /talento\.coddvisor\.com|datos\/talento'|href="\/talento\//);
  assert.match(fuente, /href="\/herramientas\/aviso-a-un-familiar\/"/);
});

test('la página no dice «gratis», «seguro» ni «confiable», ni usa el punto medio', () => {
  assert.doesNotMatch(leer(PAGINA), /\bsegur[ao]\b|confiable|gratis|gratuit|\u00b7/i);
});

const ARMADA = new URL('../dist/herramientas/prepare-su-entrevista/index.html', import.meta.url);
test('armada: un solo h1 y ningún programa ni imagen de otro sitio', { skip: !existsSync(ARMADA) && 'sin dist/: corra npm run build' }, () => {
  const html = readFileSync(ARMADA, 'utf8');
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  const bajan = [...html.matchAll(/<(?:script|link|img|iframe|source|embed|object|video|audio)\b[^>]*?\b(?:src|href|data)="([^"]+)"[^>]*>/gi)]
    .filter((m) => !/rel="(canonical|alternate)"/.test(m[0])).map((m) => m[1]);
  assert.deepEqual(bajan.filter((d) => /^(?:https?:)?\/\//i.test(d)), []);
});
