// Las figuras de los artículos del blog (LEEME, «Las figuras de los artículos», 23-dic-2026).
// Cada <figure> de un artículo lleva su <figcaption>, una sola clase de figura y solo clases «fig-»
// que public/figuras.css conoce. Va escrita sin líneas en blanco (si no, el markdown la parte), sin
// títulos adentro (el índice sale de los ## del artículo) y hay a lo más tres por artículo. La plantilla
// del artículo carga la hoja.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const SITIO = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, SITIO), 'utf8');

const hoja = leer('public/figuras.css').replace(/\/\*[\s\S]*?\*\//g, '');
const CONOCIDAS = new Set([...hoja.matchAll(/\.(fig-[a-z0-9-]+)/g)].map((m) => m[1]));
const FIGURAS = ['fig-cifra', 'fig-barras', 'fig-pasos', 'fig-compara', 'fig-lista', 'fig-reparto'];

const articulos = readdirSync(new URL('src/articulos/', SITIO)).filter((n) => n.endsWith('.md'))
  .map((n) => ({ nombre: n, texto: leer('src/articulos/' + n) }));
const figuras = articulos.flatMap(({ nombre, texto }) =>
  [...texto.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map((m, i) => ({ donde: `${nombre}, figura ${i + 1}`, html: m[0] })));

test('la hoja conoce las seis figuras', () => {
  for (const f of FIGURAS) assert.ok(CONOCIDAS.has(f), f);
});

test('la plantilla del artículo carga figuras.css', () => {
  assert.match(leer('src/pages/blog/[slug].astro'), /<link slot="cabeza" rel="stylesheet" href=\{conVersion\('\/figuras\.css'\)\}>/);
});

test('hay figuras que revisar', () => {
  assert.ok(figuras.length > 0, 'ningún artículo tiene figuras: la prueba no revisa nada');
});

test('cada figura lleva su figcaption con texto', () => {
  const sinPie = figuras.filter((f) => !/<figcaption\b[^>]*>\s*\S[\s\S]*?<\/figcaption>/.test(f.html)).map((f) => f.donde);
  assert.deepEqual(sinPie, []);
});

test('cada figura tiene una sola clase de figura', () => {
  const mal = figuras.filter((f) => {
    const clases = (f.html.match(/^<figure\b[^>]*\bclass="([^"]*)"/) || [])[1]?.split(/\s+/) ?? [];
    return clases.length !== 1 || !FIGURAS.includes(clases[0]);
  }).map((f) => f.donde);
  assert.deepEqual(mal, []);
});

test('dentro de una figura solo hay clases fig- que figuras.css conoce', () => {
  const desconocidas = figuras.flatMap((f) => [...f.html.matchAll(/\bclass="([^"]*)"/g)]
    .flatMap((m) => m[1].split(/\s+/).filter(Boolean))
    .filter((c) => !c.startsWith('fig-') || !CONOCIDAS.has(c))
    .map((c) => `${f.donde}: ${c}`));
  assert.deepEqual(desconocidas, []);
});

test('fuera de una figura, ningún artículo usa una clase fig-', () => {
  const sueltas = articulos.flatMap(({ nombre, texto }) => [...texto.replace(/<figure\b[\s\S]*?<\/figure>/g, '')
    .matchAll(/\bclass="[^"]*\bfig-[^"]*"/g)].map((m) => `${nombre}: ${m[0]}`));
  assert.deepEqual(sueltas, []);
});

test('una figura no lleva líneas en blanco ni títulos', () => {
  const mal = figuras.filter((f) => /\n[ \t]*\n/.test(f.html) || /<h[1-6]\b|^#{1,6} /m.test(f.html)).map((f) => f.donde);
  assert.deepEqual(mal, []);
});

test('a lo más tres figuras por artículo', () => {
  const muchas = articulos.filter(({ texto }) => (texto.match(/<figure\b/g) || []).length > 3).map((a) => a.nombre);
  assert.deepEqual(muchas, []);
});
