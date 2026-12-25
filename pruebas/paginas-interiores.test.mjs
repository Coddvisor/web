// Las páginas interiores en calma (guía de marca, versión 6, sección 11; especificación B2): un
// encabezado claro y corto en vez de la franja cobalto de antes, secciones que alternan blanco y gris
// azulado, y como mucho un bloque fuerte, el cierre con el llamado. Lo de todas las páginas (un solo
// bloque fuerte, títulos a 500) lo revisa calma.test.mjs; aquí va lo propio de las interiores.
//
// Cada revisión trae primero un ejemplo, para que se vea qué atrapa y qué deja pasar.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

const INTERIORES = [
  'src/pages/nosotros.astro',
  'src/pages/manifiesto.astro',
  'src/pages/constitucion.astro',
  'src/pages/privacidad.astro',
  'src/pages/pregunta.astro',
  'src/pages/libro-de-reclamaciones.astro',
  'src/pages/404.astro',
  'src/pages/herramientas/aviso-a-un-familiar.astro',
  'src/pages/herramientas/arme-su-aviso.astro',
  'src/pages/herramientas/cv-sin-cuenta.astro',
  'src/pages/herramientas/mensaje-para-pedir-trabajo.astro',
  'src/pages/herramientas/mensajes-de-whatsapp-para-su-negocio.astro',
  'src/pages/herramientas/prepare-su-entrevista.astro',
  'src/pages/herramientas/revise-una-oferta.astro',
  'src/pages/herramientas/cierre-de-caja.astro',
  'src/pages/herramientas/costo-de-un-plato.astro',
  'src/pages/herramientas/cuanto-debo-vender.astro',
  'src/pages/herramientas/compare-dos-ofertas.astro',
  'src/pages/herramientas/costo-real-de-un-integrante.astro',
  'src/pages/herramientas/cuanto-gano-este-mes.astro',
  'src/pages/herramientas/cts.astro',
  'src/pages/herramientas/gratificacion.astro',
  'src/pages/herramientas/igv.astro',
  'src/pages/herramientas/inventario-por-talla-y-color.astro',
  'src/pages/herramientas/precio-y-margen.astro',
  'src/pages/herramientas/vacaciones.astro',
];

/** Las clases de un marcado, cada una una vez. */
const clases = (texto) => new Set([...texto.matchAll(/\bclass="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(/\s+/)).filter(Boolean));

/** Lo que una página interior no cumple todavía. */
export function faltas(texto) {
  const salida = [];
  const usadas = clases(texto);
  for (const vieja of ['portada', 'portada--interior', 'contacto', 'contacto-in', 'portada-baj', 'contacto-baj']) {
    if (usadas.has(vieja)) salida.push(`usa .${vieja}, de la franja cobalto de antes`);
  }
  if (!/<EncabezadoInterior\b[^>]*\brotulo=/.test(texto)) salida.push('no abre con <EncabezadoInterior>');
  if (/<h1\b/.test(texto)) salida.push('escribe su <h1> a mano: lo pone <EncabezadoInterior>');
  const cierres = (texto.match(/<CierreFuerte\b/g) ?? []).length;
  if (cierres > 1) salida.push(`tiene ${cierres} cierres fuertes`);
  if (usadas.has('bloque-fuerte')) salida.push('arma su bloque fuerte a mano: lo pone <CierreFuerte>');
  return salida;
}

test('lo que revisa las páginas interiores atrapa lo que debe', () => {
  const vieja = '<section class="portada portada--interior"><h1 class="portada-t">A</h1></section><section class="contacto"></section>';
  assert.deepEqual(faltas(vieja), [
    'usa .portada, de la franja cobalto de antes',
    'usa .portada--interior, de la franja cobalto de antes',
    'usa .contacto, de la franja cobalto de antes',
    'no abre con <EncabezadoInterior>',
    'escribe su <h1> a mano: lo pone <EncabezadoInterior>',
  ]);
  const nueva = '<EncabezadoInterior rotulo="Nosotros" titulo="A" id="a"><p class="bajada">B</p></EncabezadoInterior><section class="seccion seccion--alterna"></section><CierreFuerte id="c" titulo="C" texto="D" />';
  assert.deepEqual(faltas(nueva), []);
  assert.deepEqual(faltas(`${nueva}<CierreFuerte id="e" titulo="E" texto="F" />`), ['tiene 2 cierres fuertes']);
});

test('cada página interior abre con su encabezado claro y cierra, si acaso, con un solo bloque fuerte', () => {
  assert.deepEqual(INTERIORES.flatMap((p) => faltas(leer(p)).map((f) => `${p}: ${f}`)), []);
});

test('el encabezado interior es claro, corto y con su título por escalones', () => {
  const comp = leer('src/components/EncabezadoInterior.astro');
  assert.match(comp, /<section\b[^>]*class:list=\{\[\s*'seccion'/, 'es una .seccion: blanca, o gris azulada con «alterna»');
  assert.match(comp, /<h1 class="encabezado-t" id=\{id\}>/);
  assert.doesNotMatch(comp, /background:\s*var\(--(cobalto|bloque-fuerte)/, 'no se pinta de cobalto');
  // El título interior: 34, 40 y 48 (especificación, --letra-titulo-1), por @media y nunca con clamp().
  // Los escalones viven en un solo lugar, el :root de estilos.css; el encabezado los toma.
  assert.match(comp, /\.encabezado-t\s*\{[^}]*font-size:var\(--letra-titulo-1\)/);
  const css = leer('public/estilos.css');
  assert.match(css, /^:root\s*\{[^}]*--letra-titulo-1:34px;/m);
  assert.match(css, /^@media \(min-width:48rem\)\s*\{\s*:root\s*\{[^}]*--letra-titulo-1:40px;/m);
  assert.match(css, /^@media \(min-width:75rem\)\s*\{\s*:root\s*\{[^}]*--letra-titulo-1:48px;/m);
  assert.doesNotMatch(comp, /clamp\(/);
});

/** Lo que hay dentro de cada <div class="bloque-fuerte…">, hasta su </div>, contando los <div> de adentro. */
export function bloquesFuertes(texto) {
  const bloques = [];
  for (const m of texto.matchAll(/<div\b[^>]*\bclass="[^"]*\bbloque-fuerte\b[^"]*"[^>]*>/g)) {
    const etiquetas = /<div\b[^>]*>|<\/div>/g;
    etiquetas.lastIndex = (m.index ?? 0) + m[0].length;
    let hondo = 1;
    let fin = texto.length;
    for (let e; (e = etiquetas.exec(texto));) {
      hondo += e[0] === '</div>' ? -1 : 1;
      if (hondo === 0) { fin = e.index; break; }
    }
    bloques.push(texto.slice((m.index ?? 0) + m[0].length, fin));
  }
  return bloques;
}

/** Lo que no va dentro de un bloque fuerte: píldoras, el botón hielo (.form-btn y .btn-2--claro), el azul real. */
export function faltasDelBloque(bloque) {
  const usadas = clases(bloque);
  return [
    ...['pill', 'pill--hielo', 'pill--wa', 'btn-2--claro', 'form-btn', 'portada', 'contacto'].filter((c) => usadas.has(c)).map((c) => `lleva .${c}`),
    ...[...bloque.matchAll(/var\(--(?:azul-real|hielo|boton-2)[\w-]*\)/g)].map((m) => `usa ${m[0]}`),
  ];
}

test('lo que revisa los bloques fuertes atrapa lo que debe', () => {
  const pagina = '<div class="bloque-fuerte"><div data-tema="oscuro"><a class="btn">A</a><div><a class="pill pill--hielo">B</a></div></div></div><a class="pill">fuera</a>';
  assert.equal(bloquesFuertes(pagina).length, 1);
  assert.doesNotMatch(bloquesFuertes(pagina)[0], /fuera/, 'el bloque termina en su </div>');
  assert.deepEqual(faltasDelBloque(bloquesFuertes(pagina)[0]), ['lleva .pill', 'lleva .pill--hielo']);
  assert.deepEqual(faltasDelBloque('<button class="form-btn" style="color:var(--azul-real)">X</button>'), ['lleva .form-btn', 'usa var(--azul-real)']);
  assert.deepEqual(faltasDelBloque('<a class="btn">A</a><a class="btn-2">B</a>'), []);
});

test('el cierre fuerte lleva su contenido en el tema oscuro, sin píldoras ni botón hielo', () => {
  const comp = leer('src/components/CierreFuerte.astro');
  assert.match(comp, /<div class="bloque-fuerte">\s*<div class="cierre-in" data-tema="oscuro">/);
  assert.match(comp, /<a class="btn" href=\{llamado\.href\}>\{llamado\.texto\}<\/a>/, 'el único botón ámbar es el llamado');
  assert.deepEqual(bloquesFuertes(comp).flatMap(faltasDelBloque), []);
});

test('ningún bloque fuerte del sitio lleva píldoras ni botón hielo: tampoco el cierre del artículo ni el de la portada', () => {
  const astro = (carpeta) => readdirSync(new URL(`../${carpeta}`, import.meta.url), { recursive: true })
    .map(String).filter((a) => a.endsWith('.astro')).map((a) => `${carpeta}${a}`);
  const archivos = [...astro('src/pages/'), ...astro('src/components/')];
  const conBloque = archivos.filter((a) => bloquesFuertes(leer(a)).length > 0);
  assert.ok(conBloque.includes('src/pages/blog/[slug].astro') && conBloque.includes('src/components/CierreFuerte.astro'), conBloque.join(', '));
  assert.deepEqual(conBloque.flatMap((a) => bloquesFuertes(leer(a)).flatMap(faltasDelBloque).map((f) => `${a}: ${f}`)), []);
});
