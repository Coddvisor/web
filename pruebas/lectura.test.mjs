// Las lecturas del sitio: las tarjetas del blog y el artículo con su índice (guía de marca,
// versión 6, sección 11 «El sitio: calma y orden»; EX-18 de arquitectura/bases/04-experiencia.md
// en Coddvisor/coddvisor).
//
// - Cada tema del blog tiene su dibujo propio (src/datos/ilustraciones.ts), simple y con los colores
//   de la marca por variable: ningún color escrito a mano.
// - La tarjeta de lectura no lleva caja: dibujo, etiqueta, título y fecha. Tiene un solo enlace, el
//   del título (h3), que la cubre entera; el título se subraya al pasar el puntero o con el foco.
// - El artículo lleva su índice «En esta página» con los h2 del texto: al lado en la computadora y
//   en una barra que se abre en el celular. public/indice.js marca la sección que se lee con
//   aria-current="location", sin animar nada y sin escuchar el desplazamiento.
// - No hay barra de avance de lectura.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const SITIO = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, SITIO), 'utf8');
const { ilustraciones } = await import(new URL('src/datos/ilustraciones.ts', SITIO).href);

// ---------- Un dibujo por tema ----------

const TEMAS = [...leer('src/datos/temas.ts').matchAll(/nombre:\s*'([^']+)',\s*\n\s*id:\s*'([^']+)'/g)]
  .map((m) => ({ nombre: m[1], id: m[2] }));

test('se leen los diez temas del blog', () => {
  assert.equal(TEMAS.length, 10, TEMAS.map((t) => t.id).join(', '));
});

test('cada tema del blog tiene su dibujo', () => {
  assert.deepEqual(TEMAS.filter((t) => typeof ilustraciones[t.id] !== 'string' || !ilustraciones[t.id].trim()).map((t) => t.id), []);
  assert.deepEqual(Object.keys(ilustraciones).filter((id) => !TEMAS.some((t) => t.id === id)), [], 'un dibujo de un tema que no existe');
});

test('cada artículo y cada guía de herramienta cae en un tema con dibujo', () => {
  const nombres = new Map(TEMAS.map((t) => [t.nombre, t.id]));
  const articulos = readdirSync(new URL('src/articulos/', SITIO)).filter((a) => a.endsWith('.md'))
    .map((a) => ({ donde: a, categoria: /^categoria:\s*"([^"]+)"/m.exec(leer('src/articulos/' + a))?.[1] }));
  const guias = [...leer('src/datos/herramientas.ts').matchAll(/categoria:\s*'([^']+)'/g)].map((m) => ({ donde: 'herramientas.ts', categoria: m[1] }));
  assert.ok(articulos.length >= 10 && guias.length >= 5);
  assert.deepEqual([...articulos, ...guias].filter((x) => !ilustraciones[nombres.get(x.categoria)]).map((x) => `${x.donde}: ${x.categoria}`), []);
});

/** Lo que un dibujo no puede llevar: un color escrito a mano, texto, un programa o un enlace. */
export const faltasDelDibujo = (trazos) => [
  ...[...trazos.matchAll(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi)].map((m) => `color a mano ${m[0]}`),
  ...[...trazos.matchAll(/\b(?:stroke|fill|color|stop-color)="([^"]*)"/g)].filter((m) => !/^(currentColor|none|var\(--[a-z0-9-]+\))$/.test(m[1])).map((m) => `color ${m[1]}`),
  ...[...trazos.matchAll(/<([a-zA-Z]+)\b/g)].filter((m) => !/^(path|rect|circle|ellipse|line|polyline|polygon|g)$/.test(m[1])).map((m) => `pieza <${m[1]}>`),
  ...(/\son[a-z]+=|href=|style=/.test(trazos) ? ['atributo no permitido'] : []),
];

test('lo que revisa los dibujos atrapa lo que debe', () => {
  assert.deepEqual(faltasDelDibujo('<path d="M0 0h4" stroke="var(--grafico)"/><circle r="2" fill="currentColor"/>'), []);
  assert.deepEqual(faltasDelDibujo('<path fill="#FF8F1F"/><rect stroke="red"/><text>Hola</text><g style="color:rgb(0,0,0)"/>'),
    ['color a mano #FF8F1F', 'color a mano rgb(', 'color #FF8F1F', 'color red', 'pieza <text>', 'atributo no permitido']);
});

test('los dibujos son simples y toman los colores de la marca por variable', () => {
  for (const [id, trazos] of Object.entries(ilustraciones)) {
    assert.deepEqual(faltasDelDibujo(trazos), [], id);
    assert.ok(trazos.length < 900, `${id}: el dibujo tiene ${trazos.length} caracteres; uno simple cabe en menos de 900`);
  }
});

test('el dibujo es decorativo: el lector de pantalla no lo lee', () => {
  const componente = leer('src/components/Ilustracion.astro');
  assert.match(componente, /<svg\b[^>]*aria-hidden="true"/);
  assert.match(componente, /stroke="currentColor"/);
  assert.doesNotMatch(componente.replace(/\/\/.*$/gm, ''), /#[0-9a-f]{3,8}\b/i);
});

// ---------- La tarjeta de lectura ----------

const CON_TARJETAS = ['src/pages/blog/index.astro', 'src/pages/blog/[slug].astro', 'src/pages/herramientas/index.astro', 'src/pages/index.astro', 'src/pages/rubros/[rubro].astro'];
/** Las tarjetas de lectura de una página: cada <li class="tarjeta-lectura"> con lo que lleva dentro. */
export const tarjetasDe = (texto) => [...texto.matchAll(/<li\b[^>]*class="[^"]*\btarjeta-lectura\b[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
/** Lo que le falta o le sobra a una tarjeta. */
export const faltasDeTarjeta = (tarjeta) => {
  const faltas = [];
  const enlaces = [...tarjeta.matchAll(/<a\b/g)].length;
  if (enlaces !== 1) faltas.push(`${enlaces} enlaces`);
  if (!/<h3\b[^>]*>\s*<a\b[^>]*>[\s\S]*?<\/a>\s*<\/h3>/.test(tarjeta)) faltas.push('el enlace no es el título h3');
  if (!/<Ilustracion\b/.test(tarjeta)) faltas.push('sin dibujo');
  if (!/class="etiqueta"/.test(tarjeta)) faltas.push('sin etiqueta');
  if (/<button\b/.test(tarjeta)) faltas.push('un botón dentro');
  return faltas;
};

test('lo que revisa las tarjetas atrapa lo que debe', () => {
  const buena = '<figure><Ilustracion tema={t} /></figure><span class="etiqueta">Caja</span><h3><a href="/x/">Título</a></h3><p>Fecha</p>';
  assert.deepEqual(faltasDeTarjeta(buena), []);
  assert.deepEqual(faltasDeTarjeta('<a href="/x/"><span class="etiqueta">C</span><h3>T</h3></a><a href="/y/">Ver más</a>'),
    ['2 enlaces', 'el enlace no es el título h3', 'sin dibujo']);
  assert.equal(tarjetasDe('<ul><li class="tarjeta-lectura" data-vence={x}>A</li><li class="otra">B</li></ul>').length, 1);
});

test('cada tarjeta de lectura tiene un solo enlace, en su h3, con su dibujo y su etiqueta', () => {
  // El marcado vive en un solo lugar, TarjetaLectura.astro; las páginas la llaman y no arman otra a mano.
  const componente = leer('src/components/TarjetaLectura.astro');
  const tarjetas = tarjetasDe(componente);
  assert.equal(tarjetas.length, 1, 'TarjetaLectura.astro arma una sola tarjeta');
  assert.deepEqual(faltasDeTarjeta(tarjetas[0]), []);
  assert.match(componente, /<figure class="tarjeta-lectura-dibujo" aria-hidden="true">/);
  assert.match(componente, /class="tarjeta-lectura-fecha"/);
  for (const pagina of CON_TARJETAS) {
    const texto = leer(pagina);
    assert.match(texto, /<TarjetaLectura\b[^>]*\bhref=[^>]*\btitulo=[^>]*\btema=/, `${pagina}: no usa TarjetaLectura`);
    assert.deepEqual(tarjetasDe(texto), [], `${pagina}: arma una tarjeta a mano`);
    assert.doesNotMatch(texto, /class="[^"]*\btarjeta\b(?!-)/, `${pagina}: queda la tarjeta con caja`);
  }
});

test('el título de la tarjeta se subraya al pasar el puntero y con el foco, y el enlace la cubre entera', () => {
  const css = leer('public/estilos.css');
  assert.match(css, /\.tarjeta-lectura h3 a::after\s*\{[^}]*position:absolute/);
  assert.match(css, /\.tarjeta-lectura h3 a:focus-visible,\s*\.tarjeta-lectura:hover h3 a\s*\{[^}]*text-decoration:underline/);
});

// ---------- El artículo y su índice ----------

const ARTICULO = leer('src/pages/blog/[slug].astro');
const INDICE = leer('public/indice.js');

test('el artículo arma su índice «En esta página» con los h2 del texto', () => {
  assert.match(ARTICULO, /getHeadings\(\)/);
  assert.match(ARTICULO, /depth\s*===\s*2/);
  assert.match(ARTICULO, /<nav\b[^>]*class="[^"]*\bguia-indice\b[^"]*"[^>]*aria-label="En esta página"|<nav\b[^>]*aria-label="En esta página"[^>]*class="[^"]*\bguia-indice\b/);
  assert.match(ARTICULO, /href=\{'#' \+ h\.slug\}/, 'cada enlace del índice lleva al id de su h2');
  assert.match(ARTICULO, /<details\b[\s\S]*?<summary\b[\s\S]*?En esta página[\s\S]*?<\/summary>/, 'en el celular, una barra que se abre');
  assert.match(ARTICULO, /position:\s*sticky/, 'en la computadora, el índice acompaña la lectura');
  assert.doesNotMatch(ARTICULO, /aria-live/, 'el nombre de la sección no se anuncia a cada rato');
});

test('el índice funciona sin el programa, y el programa solo va en el artículo', () => {
  assert.match(ARTICULO, /conVersion\(\s*'\/indice\.js'\s*\)/);
  const otras = ['src/layouts/Base.astro', 'src/pages/blog/index.astro', 'src/pages/index.astro', 'src/pages/herramientas/index.astro'];
  assert.deepEqual(otras.filter((p) => /indice\.js/.test(leer(p))), []);
});

test('no hay barra de avance de lectura', () => {
  for (const [donde, texto] of [['[slug].astro', ARTICULO], ['indice.js', INDICE]]) {
    // Una barra de avance sería un <progress>, un role="progressbar" o una clase que la pinte.
    assert.doesNotMatch(texto, /<progress\b|role="progressbar"|class(Name|List)?[=.][^\n]*\b(leido|avance|progreso)\b/i, donde);
  }
  assert.doesNotMatch(INDICE, /['"]scroll['"]/, 'indice.js no escucha el desplazamiento');
  assert.doesNotMatch(INDICE, /requestAnimationFrame|\.animate\(|\.style\./, 'indice.js no anima ni pinta');
});

// Una página falsa con lo justo para correr public/indice.js sin navegador.
function paginaDelIndice(ids = ['uno', 'dos', 'tres']) {
  const oyentes = {};
  const escuchar = (dueno) => (tipo, fn) => { (dueno.oyentes[tipo] ||= []).push(fn); };
  const elemento = (props = {}) => {
    const el = { atributos: {}, oyentes: {}, textContent: '', ...props };
    el.setAttribute = (k, v) => { el.atributos[k] = String(v); };
    el.getAttribute = (k) => (k in el.atributos ? el.atributos[k] : null);
    el.removeAttribute = (k) => { delete el.atributos[k]; };
    el.addEventListener = escuchar(el);
    el.focus = () => { documento.activeElement = el; };
    el.contains = (otro) => otro === el || (el.hijos || []).some((h) => h === otro || (h.contains && h.contains(otro)));
    el.closest = () => null;
    return el;
  };
  const enlaces = ids.flatMap((id) => [0, 1].map(() => elemento({ textContent: 'Sección ' + id, atributos: { href: '#' + id } })));
  enlaces.forEach((a) => { a.closest = (sel) => (/a/.test(sel) ? a : null); });
  const titulos = ids.map((id) => elemento({ id }));
  const resumen = elemento();
  const actual = elemento({ textContent: 'Introducción' });
  const detalles = elemento({ open: false, hijos: [resumen, actual, ...enlaces] });
  detalles.querySelector = (sel) => (sel === 'summary' ? resumen : null);
  const nav = elemento({ hijos: [detalles] });
  nav.querySelectorAll = (sel) => (/a/.test(sel) ? enlaces : []);
  nav.querySelector = (sel) => (/details/.test(sel) ? detalles : /indice-actual/.test(sel) ? actual : null);
  let observador = null;
  const documento = {
    activeElement: null,
    oyentes,
    querySelector: (sel) => (/data-indice\]?$/.test(sel) || sel === '[data-indice]' ? nav : null),
    getElementById: (id) => titulos.find((t) => t.id === id) || null,
    addEventListener: (tipo, fn) => { (oyentes[tipo] ||= []).push(fn); },
  };
  const ventana = {
    document: documento,
    IntersectionObserver: function (fn, opciones) { observador = { fn, opciones, vistos: [] }; this.observe = (el) => observador.vistos.push(el); },
  };
  ventana.window = ventana;
  vm.runInContext(INDICE, vm.createContext(ventana), { filename: 'indice.js' });
  const marcados = () => enlaces.filter((a) => a.atributos['aria-current'] === 'location').map((a) => a.atributos.href);
  const ver = (id, dentro, abajo = false) => observador.fn([{ target: titulos.find((t) => t.id === id), isIntersecting: dentro,
    boundingClientRect: { top: abajo ? 900 : -50 }, rootBounds: { top: 0, bottom: 300 } }]);
  const lanzar = (dueno, tipo, evento) => (dueno.oyentes[tipo] || []).forEach((fn) => fn(evento));
  return { enlaces, titulos, resumen, actual, detalles, documento, observador: () => observador, marcados, ver, lanzar };
}

test('el índice marca la sección que se lee con aria-current="location", y solo una', () => {
  const p = paginaDelIndice();
  assert.deepEqual(p.observador().vistos.map((t) => t.id), ['uno', 'dos', 'tres'], 'observa los h2 del índice');
  p.ver('dos', true);
  assert.deepEqual(p.marcados(), ['#dos', '#dos'], 'se marca en la lista del lado y en la del celular');
  assert.equal(p.actual.textContent, 'Sección dos', 'la barra del celular dice qué sección se lee');
  p.ver('tres', true);
  assert.deepEqual(p.marcados(), ['#tres', '#tres']);
  p.ver('tres', false, true);
  assert.deepEqual(p.marcados(), ['#dos', '#dos'], 'al subir, vuelve a la sección de arriba');
});

test('la barra del celular arranca neutra y vuelve a ella al subir sobre el primer h2', () => {
  // Antes del primer h2 se lee la introducción: la barra no dice la primera sección ni marca nada.
  assert.match(ARTICULO, /<b class="indice-actual" data-indice-actual>Introducción<\/b>/);
  assert.doesNotMatch(ARTICULO, /data-indice-actual>\{indice\[0\]/, 'no arranca con el nombre de la primera sección');
  const p = paginaDelIndice();
  assert.deepEqual(p.marcados(), []);
  assert.equal(p.actual.textContent, 'Introducción');
  p.ver('uno', true);
  assert.deepEqual(p.marcados(), ['#uno', '#uno']);
  assert.equal(p.actual.textContent, 'Sección uno');
  p.ver('uno', false, true);
  assert.deepEqual(p.marcados(), [], 'sobre el primer h2 no se marca ninguna sección');
  assert.equal(p.actual.textContent, 'Introducción', 'y la barra vuelve a su texto neutro');
  p.ver('uno', true);
  assert.deepEqual(p.marcados(), ['#uno', '#uno'], 'al bajar otra vez, se marca de nuevo');
});

test('la barra del celular se cierra al elegir una sección, con Escape y al tocar afuera', () => {
  const p = paginaDelIndice();
  p.detalles.open = true;
  p.lanzar(p.detalles, 'click', { target: p.enlaces[1] });
  assert.equal(p.detalles.open, false, 'al elegir una sección');
  p.detalles.open = true;
  p.documento.activeElement = p.enlaces[1];
  p.lanzar(p.documento, 'keydown', { key: 'Escape' });
  assert.equal(p.detalles.open, false, 'con Escape');
  assert.equal(p.documento.activeElement, p.resumen, 'Escape devuelve el foco a la barra');
  p.detalles.open = true;
  p.lanzar(p.documento, 'click', { target: {} });
  assert.equal(p.detalles.open, false, 'al tocar afuera');
});

test('sin IntersectionObserver, el índice queda como lista de enlaces y nada se rompe', () => {
  const ventana = { document: { querySelector: () => null, addEventListener() {} } };
  ventana.window = ventana;
  assert.doesNotThrow(() => vm.runInContext(INDICE, vm.createContext(ventana), { filename: 'indice.js' }));
});

// ---------- La cabecera que se aparta en las lecturas largas (EX-17; guía v6, secciones 8 y 11) ----------

const SITIO_JS = leer('public/sitio.js');

test('la cabecera se aparta solo en las lecturas: sitio.js lee data-lectura y escucha el desplazamiento sin frenarlo', () => {
  assert.match(ARTICULO, /<article\b[^>]*\bdata-lectura\b/, 'el artículo se marca como lectura larga');
  assert.match(SITIO_JS, /\[data-lectura\]/);
  assert.match(SITIO_JS, /addEventListener\(\s*'scroll'[\s\S]{0,200}passive:\s*true/, 'el oyente del desplazamiento es pasivo');
  assert.match(SITIO_JS, /cab--apartada/);
  assert.match(SITIO_JS, /cab-fuera/);
  assert.doesNotMatch(INDICE, /['"]scroll['"]/, 'indice.js sigue sin escuchar el desplazamiento');
  // La barra del índice sube con la cabecera, con la duración del panel y moviendo, no cambiando el alto.
  assert.match(ARTICULO, /:global\(body\.cab-fuera\) \.guia-indice\s*\{[^}]*transform:translateY\(calc\(-1 \* var\(--cab-h\)\)\)/);
  assert.match(ARTICULO, /\.guia-indice\s*\{[^}]*transition:transform var\(--duracion-panel\)/);
});

/** Una página falsa con lo justo para correr la cabecera de public/sitio.js. */
function paginaConLectura({ lectura = true } = {}) {
  const clases = (inicial = []) => {
    const c = new Set(inicial);
    return { add: (x) => c.add(x), remove: (x) => c.delete(x), toggle: (x, on) => (on ?? !c.has(x)) ? c.add(x) : c.delete(x), contains: (x) => c.has(x) };
  };
  const oyentes = {};
  const cuadros = [];
  const cab = { classList: clases(), dentro: new Set(), getBoundingClientRect: () => ({ height: 72, bottom: 72 }), offsetHeight: 72,
    querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, style: { setProperty() {} } };
  cab.contains = (el) => el === cab || cab.dentro.has(el);
  const raiz = { classList: clases() };
  const body = { classList: clases(), getAttribute: () => '' };
  const document = {
    documentElement: raiz, body, activeElement: body,
    getElementById: () => null, querySelectorAll: () => [],
    querySelector: (sel) => (sel === '[data-cab]' ? cab : sel === '[data-lectura]' ? (lectura ? {} : null) : null),
    addEventListener() {},
  };
  const window = {
    scrollY: 0, location: { hash: '', pathname: '/blog/x/', host: 'www.coddvisor.com' },
    addEventListener: (tipo, fn, opciones) => { (oyentes[tipo] ||= []).push({ fn, opciones }); },
    getComputedStyle: () => ({ display: 'none' }),
    requestAnimationFrame: (fn) => { cuadros.push(fn); return cuadros.length; },
  };
  vm.runInNewContext(SITIO_JS, { window, document, history: {}, sessionStorage: { getItem: () => null, setItem() {} },
    location: window.location, requestAnimationFrame: window.requestAnimationFrame, console });
  const bajarA = (y) => {
    window.scrollY = y;
    (oyentes.scroll || []).forEach((o) => o.fn());
    cuadros.splice(0).forEach((fn) => fn());
  };
  const apartada = () => cab.classList.contains('cab--apartada') && body.classList.contains('cab-fuera');
  const visible = () => !cab.classList.contains('cab--apartada') && !body.classList.contains('cab-fuera');
  return { oyentes, cuadros, cab, raiz, body, document, window, bajarA, apartada, visible };
}

test('al bajar la cabecera se aparta, al subir vuelve, y nunca antes de pasar su altura', () => {
  const p = paginaConLectura();
  assert.equal(p.oyentes.scroll?.length, 1);
  assert.equal(p.oyentes.scroll[0].opciones?.passive, true);
  p.bajarA(40);
  assert.ok(p.visible(), 'sin pasar la altura de la cabecera, se queda');
  p.bajarA(400);
  assert.ok(p.apartada(), 'al bajar se aparta');
  p.bajarA(404);
  assert.ok(p.apartada(), 'un temblor de pocos píxeles no la mueve');
  p.bajarA(380);
  assert.ok(p.visible(), 'al subir vuelve');
  p.bajarA(900);
  assert.ok(p.apartada());
  p.bajarA(0);
  assert.ok(p.visible(), 'arriba del todo, siempre visible');
});

test('un aviso de desplazamiento por cuadro: los demás se juntan', () => {
  const p = paginaConLectura();
  p.window.scrollY = 300;
  (p.oyentes.scroll || []).forEach((o) => o.fn());
  (p.oyentes.scroll || []).forEach((o) => o.fn());
  (p.oyentes.scroll || []).forEach((o) => o.fn());
  assert.equal(p.cuadros.length, 1);
});

test('la cabecera no se aparta con el menú del celular abierto ni con el foco dentro', () => {
  const p = paginaConLectura();
  p.cab.classList.add('abierta');
  p.raiz.classList.add('menu-abierto');
  p.bajarA(600);
  assert.ok(p.visible(), 'con el menú abierto');
  p.cab.classList.remove('abierta');
  p.raiz.classList.remove('menu-abierto');
  const enlace = {};
  p.cab.dentro.add(enlace);
  p.document.activeElement = enlace;
  p.bajarA(1200);
  assert.ok(p.visible(), 'con el foco del teclado dentro de la cabecera');
});

test('fuera de las lecturas, sitio.js no escucha el desplazamiento', () => {
  const p = paginaConLectura({ lectura: false });
  assert.equal(p.oyentes.scroll, undefined);
});

// ---------- La tarjeta que terminó, el título del artículo, sus fondos y sus preguntas ----------

test('«Terminó» lleva su ícono, oculto al lector de pantalla, y su color vive en un solo lugar', () => {
  const tarjeta = leer('src/components/TarjetaLectura.astro');
  assert.match(tarjeta, /<span class="tarjeta-fin"[^>]*>[^<]*<span aria-hidden="true">✕<\/span> Terminó<\/span>/);
  const estiloDelBlog = /<style>([\s\S]*?)<\/style>/.exec(leer('src/pages/blog/index.astro'))?.[1] ?? '';
  assert.doesNotMatch(estiloDelBlog, /\.tarjeta-fin/, 'la regla de .tarjeta-fin vive en estilos.css, no repetida en el blog');
});

test('el título del artículo va en la escala de portada, a peso 500', () => {
  const regla = /\.art-h1\s*\{([^}]*)\}/.exec(ARTICULO)?.[1] ?? '';
  assert.match(regla, /font-size:var\(--letra-portada\)/);
  assert.match(regla, /font-weight:500/);
  assert.equal([...ARTICULO.matchAll(/\.art-h1\s*\{/g)].length, 1, 'un solo tamaño, sin escalones a mano por @media');
});

test('el artículo no pone dos fondos iguales seguidos: portada gris, lectura blanca, cierre gris, «Siga leyendo» blanco', () => {
  // Las preguntas (PreguntasGuia) no pintan fondo ni tienen aire arriba: siguen a la lectura, en su blanco.
  assert.doesNotMatch(leer('src/components/PreguntasGuia.astro'), /\.pq\s*\{[^}]*background/);
  const secciones = [...ARTICULO.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(section|article)\b[^>]*class="([^"]*)"/g)].map((m) => (/\bseccion--alterna\b/.test(m[2]) ? 'gris' : 'blanco'));
  assert.deepEqual(secciones, ['gris', 'blanco', 'gris', 'blanco']);
});

test('las preguntas del artículo: el aviso de datos con su fondo de aviso y su ícono, y el botón de envío secundario', () => {
  const pq = leer('src/components/PreguntasGuia.astro');
  const aviso = /\.pq-aviso-datos\s*\{([^}]*)\}/.exec(pq)?.[1] ?? '';
  assert.match(aviso, /background:var\(--aviso-fondo\)/);
  assert.match(aviso, /color:var\(--(aviso|tinta)\)/);
  assert.doesNotMatch(pq, /--ambar-claro/);
  assert.match(pq, /<p class="pq-aviso-datos"[^>]*role="alert"[^>]*><span aria-hidden="true">▲<\/span> /);
  // «A mí también» es el botón hielo, no uno de solo borde (guía v6, sección 4: nunca un tercer estilo).
  assert.match(/\.pq-tambien\s*\{([^}]*)\}/.exec(pq)?.[1] ?? '', /background:var\(--boton-2\);[^}]*color:var\(--boton-2-texto\)/);
  assert.match(pq, /<button type="submit" class="form-btn">Enviar mi pregunta<\/button>/, 'el envío es .form-btn, el secundario, sin .btn');
});
