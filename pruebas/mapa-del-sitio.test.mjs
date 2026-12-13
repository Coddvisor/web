// El mapa del sitio (/sitemap.xml, armado por src/pages/sitemap.xml.ts) le dice a los buscadores qué
// páginas existen. Esta prueba lo compara con las páginas armadas en dist/:
// - cada dirección del mapa es una página que existe, que se deja guardar en los buscadores y cuya
//   dirección oficial (canonical) es esa misma, completa y con barra final;
// - cada página que se deja guardar está en el mapa, y ninguna con «noindex» lo está;
// - cada artículo de src/articulos y cada herramienta de src/datos/herramientas.ts está en el mapa;
// - un artículo que ya terminó (su vence pasó) lleva un <lastmod> igual o posterior a su vence: desde
//   ese día muestra el aviso, y el buscador tiene que volver a leerlo;
// - la página de error lleva «noindex» y no lleva canonical.
// Lee lo que dejó `npm run build`: sin dist/, no corre (npm run verificar arma el sitio antes de
// probar, así que ahí siempre corre).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { herramientas } from '../src/datos/herramientas.ts';
import { yaVencio } from '../src/datos/vence.ts';

const SITIO = 'https://www.coddvisor.com';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const MAPA = join(DIST, 'sitemap.xml');
const sinDist = !existsSync(MAPA) && 'sin dist/sitemap.xml: corra npm run build';

/** Las direcciones <loc> de un mapa del sitio. */
export const direcciones = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);

/** Lo que dice una página a los buscadores: si pide no guardarla y su canonical. */
export function cabeza(html) {
  const robots = /<meta\s+name="robots"\s+content="([^"]*)"/.exec(html)?.[1] ?? '';
  return {
    noindex: /\bnoindex\b/.test(robots),
    canonical: /<link\s+rel="canonical"\s+href="([^"]*)"/.exec(html)?.[1] ?? null,
  };
}

test('ejemplo: así se leen el mapa y la cabeza de una página', () => {
  assert.deepEqual(direcciones('<url><loc>https://x.com/a/</loc></url><url><loc>https://x.com/</loc></url>'), ['https://x.com/a/', 'https://x.com/']);
  assert.deepEqual(cabeza('<meta name="robots" content="noindex, nofollow"><link rel="canonical" href="https://x.com/a/">'),
    { noindex: true, canonical: 'https://x.com/a/' });
  assert.deepEqual(cabeza('<link rel="canonical" href="https://x.com/">'), { noindex: false, canonical: 'https://x.com/' });
});

/** Cada página HTML armada, con su ruta dentro de dist/. */
function paginas(carpeta = DIST, base = '') {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = base + e.name;
    if (e.isDirectory()) return paginas(join(carpeta, e.name), ruta + '/');
    return e.name.endsWith('.html') ? [{ ruta, ...cabeza(readFileSync(join(carpeta, e.name), 'utf8')) }] : [];
  });
}

test('cada dirección del mapa es una página que se deja guardar, con esa misma dirección oficial', { skip: sinDist }, () => {
  const lista = direcciones(readFileSync(MAPA, 'utf8'));
  assert.ok(lista.length > 0, 'el mapa del sitio no tiene direcciones');
  assert.equal(new Set(lista).size, lista.length, 'el mapa repite una dirección');
  for (const loc of lista) {
    assert.ok(loc.startsWith(SITIO + '/') && loc.endsWith('/'), `${loc}: va completa, con ${SITIO} y barra final`);
    const archivo = join(DIST, loc.slice(SITIO.length), 'index.html');
    assert.ok(existsSync(archivo), `${loc} está en el mapa, pero no hay página armada`);
    const { noindex, canonical } = cabeza(readFileSync(archivo, 'utf8'));
    assert.equal(noindex, false, `${loc} pide «noindex» y está en el mapa`);
    assert.equal(canonical, loc, `${loc}: su canonical dice otra dirección`);
  }
});

test('cada página que se deja guardar está en el mapa; ninguna con «noindex»', { skip: sinDist }, () => {
  const enElMapa = new Set(direcciones(readFileSync(MAPA, 'utf8')));
  const todas = paginas();
  const faltan = todas.filter((p) => !p.noindex && p.canonical && !enElMapa.has(p.canonical)).map((p) => p.ruta);
  assert.deepEqual(faltan, [], 'estas páginas se dejan guardar pero no están en el mapa');
  const sinCanonical = todas.filter((p) => !p.noindex && !p.canonical).map((p) => p.ruta);
  assert.deepEqual(sinCanonical, [], 'estas páginas se dejan guardar pero no dicen su canonical');
  const conNoindex = todas.filter((p) => p.noindex && p.canonical && enElMapa.has(p.canonical)).map((p) => p.ruta);
  assert.deepEqual(conNoindex, [], 'estas páginas piden «noindex» y están en el mapa');
});

test('cada artículo y cada herramienta pública está en el mapa', { skip: sinDist }, () => {
  const enElMapa = new Set(direcciones(readFileSync(MAPA, 'utf8')));
  const articulos = readdirSync(new URL('../src/articulos/', import.meta.url)).filter((n) => n.endsWith('.md'))
    .map((n) => `${SITIO}/blog/${n.replace(/\.md$/, '')}/`);
  const deHerramientas = herramientas.map((h) => SITIO + h.href);
  const faltan = [...articulos, ...deHerramientas].filter((d) => !enElMapa.has(d));
  assert.deepEqual(faltan, []);
});

/** La fecha <lastmod> de cada dirección del mapa. */
export const fechas = (xml) => new Map([...xml.matchAll(/<loc>([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g)].map((m) => [m[1], m[2]]));

test('ejemplo: así se lee la fecha de cada dirección', () => {
  assert.deepEqual([...fechas('<url><loc>https://x.com/a/</loc><lastmod>2026-12-31</lastmod></url><url><loc>https://x.com/</loc></url>')],
    [['https://x.com/a/', '2026-12-31'], ['https://x.com/', undefined]]);
});

test('un artículo que ya terminó lleva en el mapa una fecha igual o posterior a su fin', { skip: sinDist }, () => {
  const delMapa = fechas(readFileSync(MAPA, 'utf8'));
  const carpeta = new URL('../src/articulos/', import.meta.url);
  for (const n of readdirSync(carpeta).filter((x) => x.endsWith('.md'))) {
    const vence = /^vence:\s*"?(\d{4}-\d{2}-\d{2})"?\s*$/m.exec(readFileSync(new URL(n, carpeta), 'utf8'))?.[1];
    if (!yaVencio(vence)) continue;
    const loc = `${SITIO}/blog/${n.replace(/\.md$/, '')}/`;
    const lastmod = delMapa.get(loc);
    assert.ok(lastmod && lastmod >= vence, `${loc} terminó el ${vence}, pero el mapa dice que cambió el ${lastmod}`);
  }
});

test('lo que no se guarda en los buscadores no está en el mapa', { skip: sinDist }, () => {
  const lista = direcciones(readFileSync(MAPA, 'utf8'));
  for (const fuera of ['/equipo/', '/pregunta/', '/404/']) {
    assert.ok(!lista.some((d) => d.startsWith(SITIO + fuera)), `${fuera} no va en el mapa`);
  }
});

test('la página de error pide «noindex» y no dice canonical', { skip: sinDist }, () => {
  const { noindex, canonical } = cabeza(readFileSync(join(DIST, '404.html'), 'utf8'));
  assert.equal(noindex, true);
  assert.equal(canonical, null);
});

test('robots.txt les da a los buscadores la dirección del mapa', () => {
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.ok(robots.split(/\r?\n/).includes(`Sitemap: ${SITIO}/sitemap.xml`));
});
