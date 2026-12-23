// Fase 0 del plan de tráfico hacia Coddvisor Talento (aprobada por la fundadora el 22-dic-2026): ordenar el
// sitio y arreglar los cortes sin abrir Talento. Lo que esta prueba cuida:
// - /talento/ del sitio existe, junta las seis herramientas y las guías publicadas para quien busca trabajo, y
//   «Arme su aviso» y los cinco artículos para el negocio; dice que Talento está en preparación, sin
//   formulario, sin lista de espera y sin enlace a talento.coddvisor.com; entra al mapa del sitio;
// - el pie la nombra «Guías para buscar trabajo», el tema «Buscar trabajo» del blog la enlaza y la portada
//   lleva la franja «¿Busca trabajo?» hacia /herramientas/#buscar-trabajo, con sus textos en datos;
// - los cinco artículos de contratación enlazan a «Arme su aviso», sin cambiar su cierre;
// - los datos estructurados (JSON-LD) salen de los mismos datos que la página y nunca son JobPosting.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { centro, franjaPortada, enlaceDelBlog } from '../src/datos/buscar-trabajo.ts';
import { herramientas, caminoDeLaBusqueda } from '../src/datos/herramientas.ts';
import { estructurados, organizacion, articulo, migas, tiposProhibidos, comoTexto } from '../src/datos/estructurados.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const sinDist = !existsSync(join(DIST, 'sitemap.xml')) && 'sin dist/: corra npm run build';
const armada = (ruta) => readFileSync(join(DIST, ruta, 'index.html'), 'utf8');
const main = (html) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const SITE = new URL('https://www.coddvisor.com');

// ---------- Los datos ----------

test('los textos de la fase 0 viven en datos y respetan las reglas del sitio', () => {
  const todos = JSON.stringify({ centro, franjaPortada, enlaceDelBlog });
  assert.doesNotMatch(todos, /gratis/i, 'nunca «gratis»: «no le cuesta nada»');
  assert.doesNotMatch(todos, /talento\.coddvisor\.com|lista de espera|avísenos|avíseme/i, 'sin enlace al subdominio ni lista de espera');
  assert.match(franjaPortada.texto, /No le cuesta nada/);
  assert.equal(centro.ruta, '/talento/');
  assert.equal(centro.nombre, 'Guías para buscar trabajo', 'el nombre que eligió la fundadora para el pie');
});

test('el pie nombra /talento/ «Guías para buscar trabajo» desde el dato, junto a «Talento» en desarrollo', () => {
  const nav = leer('src/datos/navegacion.ts');
  assert.equal((nav.match(/\{ texto: centro\.nombre, href: centro\.ruta \}/g) ?? []).length, 1, 'una sola entrada, desde src/datos/buscar-trabajo.ts');
  assert.ok(nav.indexOf('centro.nombre') < nav.indexOf('entradaDelPie(talento)'), 'en el grupo «Coddvisor», antes de Talento');
  assert.doesNotMatch(nav.replace(/^\s*\/\/.*$/gm, ''), /talento\.coddvisor\.com|Guías para buscar trabajo/, 'sin dirección ni texto escritos a mano');
});

test('cada artículo de contratación existe y enlaza a «Arme su aviso», sin cambiar su cierre', () => {
  assert.equal(centro.articulosParaContratar.length, 5);
  for (const href of centro.articulosParaContratar) {
    const md = leer(`src/articulos/${href.split('/')[2]}.md`);
    assert.match(md, /\]\(\/herramientas\/arme-su-aviso\/\)/, `${href} no enlaza a «Arme su aviso»`);
    assert.match(md, /\ncierre: "[^"]*Coddvisor está empezando y busca a los primeros negocios/, `${href}: el cierre sigue siendo el de «Quiero probarlo»`);
  }
  assert.ok(herramientas.some((h) => h.href === centro.herramientaDelNegocio));
});

// ---------- Los datos estructurados ----------

test('los datos estructurados nunca son JobPosting, y no se pueden cerrar antes con «</script>»', () => {
  assert.deepEqual(tiposProhibidos, ['JobPosting']);
  assert.throws(() => estructurados(SITE, [{ '@type': 'JobPosting', title: 'Vendedora' }]), /JobPosting/);
  const doc = estructurados(SITE, [organizacion(SITE), migas(SITE, [{ nombre: 'Blog', ruta: '/blog/' }])]);
  assert.equal(doc['@context'], 'https://schema.org');
  assert.deepEqual(doc['@graph'][1].itemListElement.map((x) => [x.position, x.item]), [[1, 'https://www.coddvisor.com/'], [2, 'https://www.coddvisor.com/blog/']]);
  const texto = comoTexto({ a: '</script><b>' });
  assert.doesNotMatch(texto, /</);
  assert.deepEqual(JSON.parse(texto), { a: '</script><b>' });
  const art = articulo(SITE, { titulo: 'T', descripcion: 'D', ruta: '/blog/x/', publicada: '2026-12-21' });
  assert.equal(art.dateModified, '2026-12-21', 'sin otra fecha, la de publicación');
});

const ldDe = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const tipos = (html) => ldDe(html).flatMap((d) => d['@graph'].map((n) => n['@type']));

test('armado: la portada dice quién es Coddvisor y el sitio; un artículo, sus migas y su artículo con su mismo título', { skip: sinDist }, () => {
  assert.deepEqual(tipos(armada('')), ['Organization', 'WebSite']);
  const html = armada('blog/cartel-se-necesita-personal');
  const md = leer('src/articulos/cartel-se-necesita-personal.md');
  const titulo = /\ntitulo: "([^"]+)"/.exec(md)[1];
  const [doc] = ldDe(html);
  const art = doc['@graph'].find((n) => n['@type'] === 'Article');
  assert.equal(art.headline, titulo);
  assert.equal(art.url, 'https://www.coddvisor.com/blog/cartel-se-necesita-personal/');
  assert.match(html, new RegExp(`<h1[^>]*>${titulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`), 'el mismo título que se ve');
  assert.deepEqual(tipos(html), ['BreadcrumbList', 'Article']);
});

const paginasHtml = (carpeta, base = '') => readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? paginasHtml(join(carpeta, e.name), base + e.name + '/') : e.name.endsWith('.html') ? [base + e.name] : []);

test('armado: ninguna página publica JobPosting, y una página con «noindex» no lleva datos estructurados', { skip: sinDist }, () => {
  for (const archivo of paginasHtml(DIST)) {
    const html = readFileSync(join(DIST, archivo), 'utf8');
    assert.doesNotMatch(html, /"@type":\s*"JobPosting"/, archivo);
    assert.ok(!tipos(html).includes('JobPosting'), archivo);
    if (/<meta name="robots" content="noindex/.test(html)) assert.equal(ldDe(html).length, 0, archivo);
  }
});

// ---------- /talento/ del sitio ----------

test('armado: /talento/ junta las herramientas y las guías de quien busca trabajo y lo del negocio, sin enlace al subdominio', { skip: sinDist }, () => {
  const html = armada('talento');
  const contenido = main(html);
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1);
  assert.doesNotMatch(html, /<meta name="robots"/, 'se deja guardar en los buscadores');
  // Las seis, en el orden de la búsqueda.
  const posiciones = caminoDeLaBusqueda.map((p) => contenido.indexOf(`href="${p.href}"`));
  assert.ok(posiciones.every((x) => x > 0), 'falta una herramienta');
  assert.deepEqual([...posiciones].sort((a, b) => a - b), posiciones, 'en el orden de la búsqueda');
  // Para el negocio: «Arme su aviso» primero y los cinco artículos.
  const negocio = contenido.slice(contenido.indexOf('id="negocio"'));
  assert.ok(negocio.indexOf(`href="${centro.herramientaDelNegocio}"`) > 0);
  for (const a of centro.articulosParaContratar) assert.ok(negocio.includes(`href="${a}"`), a);
  // Talento, en preparación: dicho, sin formulario, sin lista de espera y sin enlace.
  assert.ok(contenido.includes(centro.enPreparacion.texto));
  const prep = contenido.slice(contenido.indexOf('id="preparacion-t"'));
  assert.match(prep, /^id="preparacion-t"[^>]*>Coddvisor Talento<\/h2>\s*<p[^>]*><span class="menu-etq"[^>]*>En desarrollo<\/span><\/p>/);
  assert.doesNotMatch(contenido, /<form\b|<input\b|type="email"/);
  assert.doesNotMatch(html, /talento\.coddvisor\.com/);
  // Sin guías publicadas, una línea simple y ningún enlace a /talento/guias/.
  if (!existsSync(join(DIST, 'talento', 'guias'))) {
    assert.ok(contenido.includes(centro.busca.sinGuias));
    assert.doesNotMatch(contenido, /href="\/talento\/guias\//);
  }
  assert.deepEqual(tipos(html), ['BreadcrumbList']);
  // En el mapa del sitio.
  assert.match(readFileSync(join(DIST, 'sitemap.xml'), 'utf8'), /<loc>https:\/\/www\.coddvisor\.com\/talento\/<\/loc>/);
});

test('armado: el pie de cada página lleva a /talento/ como «Guías para buscar trabajo»', { skip: sinDist }, () => {
  const html = armada('');
  const pieHtml = html.slice(html.indexOf('<footer'));
  assert.ok(pieHtml.includes(`<a href="${centro.ruta}">${centro.nombre}</a>`));
});

test('armado: el tema «Buscar trabajo» del blog enlaza a /talento/', { skip: sinDist }, () => {
  const html = armada('blog');
  const tema = html.slice(html.indexOf('id="trabajo"'));
  const seccion = tema.slice(0, tema.indexOf('</section>'));
  assert.ok(seccion.includes(`href="${centro.ruta}"`), 'el enlace va dentro del tema');
  assert.ok(seccion.includes(enlaceDelBlog.texto));
});

test('armado: la portada lleva la franja «¿Busca trabajo?» hacia /herramientas/#buscar-trabajo, sin Talento', { skip: sinDist }, () => {
  const html = main(armada(''));
  const franja = html.slice(html.indexOf('class="busca-trabajo"'));
  assert.ok(franja.includes(franjaPortada.titulo) && franja.includes(franjaPortada.texto));
  assert.match(franja, /href="\/herramientas\/#buscar-trabajo"/);
  const herramientas = armada('herramientas');
  assert.match(herramientas, /<section[^>]*id="buscar-trabajo"/, 'el ancla existe');
  assert.match(herramientas, /<nav class="blog-temas"[\s\S]*?href="#buscar-trabajo"/, 'y su salto, arriba');
  assert.doesNotMatch(html, /talento\.coddvisor\.com/);
});
