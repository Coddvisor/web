// La calma del sitio (LEEME.md, «La calma: lo que el sitio no usa»; guía de marca, versión 6;
// EX-17 de arquitectura/bases/04-experiencia.md en Coddvisor/coddvisor). Fondos planos, títulos
// de un solo color, nada que brille, nada que se mueva solo y un solo botón ámbar a la vista.
//
// Lee todo lo que pinta el sitio: las hojas de public/ (también las de las herramientas), los
// bloques <style> y los atributos style de src/, y los programas de public/. Cada revisión trae
// primero un ejemplo, para que se vea qué atrapa y qué deja pasar.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITIO = fileURLToPath(new URL('../', import.meta.url));
const archivos = (carpeta, extension) => readdirSync(path.join(SITIO, carpeta), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && extension.test(e.name))
  .map((e) => path.join(e.parentPath, e.name));
const relativo = (archivo) => path.relative(SITIO, archivo).split(path.sep).join('/');
const leer = (archivo) => readFileSync(archivo, 'utf8');

/** El CSS de cada lugar: una hoja entera, o lo que hay dentro de <style> y de style="…" en una página. */
export function hojasDe(nombre, texto) {
  if (nombre.endsWith('.css')) return [{ donde: nombre, css: texto }];
  const bloques = [...texto.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ donde: `${nombre} <style>`, css: m[1] ?? '' }));
  const enLinea = [...texto.matchAll(/\sstyle="([^"{}]*)"/g)].map((m) => ({ donde: `${nombre} style=""`, css: `[style]{${m[1] ?? ''}}` }));
  return [...bloques, ...enLinea];
}

/** Cada declaración con su selector y las reglas @ que la envuelven (por ejemplo, @media (…)). */
export function declaraciones(css) {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const salida = [];
  const pila = [];
  let i = 0;
  let inicio = 0;
  while (i < sinComentarios.length) {
    const c = sinComentarios[i];
    if (c === '{') {
      pila.push(sinComentarios.slice(inicio, i).trim());
      inicio = i + 1;
    } else if (c === '}' || c === ';') {
      const trozo = sinComentarios.slice(inicio, i).trim();
      const dosPuntos = trozo.indexOf(':');
      if (trozo && dosPuntos > 0 && !trozo.startsWith('@')) {
        const selectores = pila.filter((p) => !p.startsWith('@'));
        salida.push({
          selector: selectores.at(-1) ?? '',
          envoltura: pila.filter((p) => p.startsWith('@')),
          propiedad: trozo.slice(0, dosPuntos).trim().toLowerCase(),
          valor: trozo.slice(dosPuntos + 1).trim(),
        });
      }
      if (c === '}') pila.pop();
      inicio = i + 1;
    }
    i++;
  }
  return salida;
}

const HOJAS = [
  ...archivos('public', /\.css$/).map((a) => ({ donde: relativo(a), css: leer(a) })),
  ...archivos('src', /\.astro$/).flatMap((a) => hojasDe(relativo(a), leer(a))),
];
const TODAS = HOJAS.flatMap(({ donde, css }) => declaraciones(css).map((d) => ({ ...d, donde })));
const PAGINAS = archivos('src', /\.(astro|md)$/).map((a) => ({ donde: relativo(a), texto: leer(a) }));
const PROGRAMAS = archivos('public', /\.js$/).map((a) => ({ donde: relativo(a), texto: leer(a) }));
const mostrar = (d) => `${d.donde}  ${d.selector} { ${d.propiedad}: ${d.valor.slice(0, 70)} }`;

// ---------- Lo que brilla ----------

export const brillos = (decls) => decls.filter((d) =>
  /^(-webkit-)?backdrop-filter$/.test(d.propiedad)
  || (/^(-webkit-)?filter$/.test(d.propiedad) && /blur\(/.test(d.valor))
  || /radial-gradient\(|conic-gradient\(/.test(d.valor)
  || d.propiedad === 'text-shadow' && d.valor !== 'none'
  || (/linear-gradient\(/.test(d.valor) && d.propiedad !== '--franja'));

/** Una sombra hacia adentro sin desenfoque es una línea: «inset 0 -4px 0 color» o «inset 0 0 0 1px color».
    Con desenfoque (el tercer largo distinto de 0) ya es un resplandor. */
export const lineaHaciaAdentro = (sombra) => {
  const partes = sombra.trim().replace(/var\([^)]*\)|rgba?\([^)]*\)|color-mix\((?:[^()]|\([^)]*\))*\)/g, 'COLOR').split(/\s+/);
  if (partes[0] !== 'inset') return false;
  const largos = partes.slice(1).filter((t) => /^-?[\d.]+(px|em|rem)?$/.test(t));
  return largos.length >= 2 && (largos.length < 3 || /^0(px)?$/.test(largos[2]));
};
const enPartes = (valor) => valor.split(/,(?![^(]*\))/).map((t) => t.trim());

export const sombrasDeMas = (decls) => decls.filter((d) =>
  d.propiedad === 'box-shadow'
  && !/^(none|var\(--sombra-menu\))$/.test(d.valor)
  && !enPartes(d.valor).every(lineaHaciaAdentro)
  // El foco puede marcarse con un anillo; :focus-within no, porque rodea un grupo entero en reposo.
  && !/:focus-visible|:focus(?![-\w])/.test(d.selector));

test('lo que revisa la calma atrapa lo que debe', () => {
  const muestra = declaraciones(`
    .a{backdrop-filter:blur(8px)} .b{filter:blur(2px)} .c{background:radial-gradient(#fff,#000)}
    .d{text-shadow:0 1px 0 #000} :root{--franja:linear-gradient(90deg,red,blue)} .e{background:linear-gradient(red,blue)}
    .f{box-shadow:0 8px 24px #0003} .g{box-shadow:inset 0 -4px 0 var(--ambar-tostado)} .h:focus-visible{box-shadow:0 0 0 3px blue}
    .i{box-shadow:var(--sombra-menu)} .j{filter:grayscale(1)}
    .k{box-shadow:inset 0 0 12px var(--cobalto)} .l{box-shadow:inset 0 0 0 1px currentColor} .m:focus-within{box-shadow:0 0 0 3px blue}
    .n{box-shadow:inset 4px 0 0 var(--tinta), inset 0 0 0 1px rgb(255 255 255 / .18)} .o{box-shadow:inset 0 -2px 6px 0 var(--borde)}`);
  assert.deepEqual(brillos(muestra).map((d) => d.selector), ['.a', '.b', '.c', '.d', '.e']);
  assert.deepEqual(sombrasDeMas(muestra).map((d) => d.selector), ['.f', '.k', '.m:focus-within', '.o']);
});

test('se revisan las hojas del sitio de verdad', () => {
  assert.ok(HOJAS.some((h) => h.donde === 'public/estilos.css'), 'no se leyó estilos.css');
  assert.ok(HOJAS.some((h) => h.donde.startsWith('public/herramientas/')), 'no se leyeron las hojas de las herramientas');
  assert.ok(TODAS.length > 1000, `solo se leyeron ${TODAS.length} declaraciones`);
});

test('nada brilla: ni vidrio, ni desenfoque, ni resplandor, ni degradado salvo la franja', () => {
  assert.deepEqual(brillos(TODAS).map(mostrar), []);
});

test('ninguna sombra en reposo: solo una línea hacia adentro, el menú que flota o el foco', () => {
  assert.deepEqual(sombrasDeMas(TODAS).map(mostrar), []);
});

// ---------- Lo que se mueve ----------

// Un tiempo con nombre, con o sin el valor de respaldo: var(--duracion-panel) o var(--duracion-panel, 200ms).
const DURACION = /var\(--duracion-[a-z-]+(?:\s*,\s*[\d.]+m?s)?\)/;
export const movimientosDeMas = (decls) => decls.filter((d) => /^(transition|animation)(-[a-z-]+)?$/.test(d.propiedad) && d.valor !== 'none').filter((d) => {
  const sinMovimientoReducido = d.envoltura.some((e) => /prefers-reduced-motion\s*:\s*no-preference/.test(e));
  if (!sinMovimientoReducido) return true;
  if (/^transition(-property)?$/.test(d.propiedad)) {
    const props = d.valor.split(',').map((t) => t.trim().split(/\s+/)[0]);
    if (!props.every((p) => p === 'transform' || p === 'opacity')) return true;
  }
  if (/^(transition|animation)$/.test(d.propiedad) && !DURACION.test(d.valor)) return true;
  if (/^(transition|animation)-duration$/.test(d.propiedad) && !new RegExp(`^${DURACION.source}$`).test(d.valor)) return true;
  return false;
});

test('lo que revisa el movimiento atrapa lo que debe', () => {
  const muestra = declaraciones(`
    .a{transition:color .2s}
    @media (prefers-reduced-motion: no-preference){
      .b{transition:transform var(--duracion-panel) var(--curva-salida)}
      .c{transition:background-color var(--duracion-puntero)}
      .d{transition:opacity 300ms}
      .e{animation:abre var(--duracion-panel) var(--curva-salida)}
      .g{animation:abre var(--duracion-panel, 200ms) var(--curva-salida, ease-out)}
    }
    .f{transition:none}`);
  assert.deepEqual(movimientosDeMas(muestra).map((d) => d.selector), ['.a', '.c', '.d']);
});

test('todo movimiento respeta «reducir movimiento», usa los tiempos con nombre y solo mueve posición u opacidad', () => {
  assert.deepEqual(movimientosDeMas(TODAS).map(mostrar), []);
});

test('nada se repite sin fin: ningún bucle', () => {
  const enHojas = TODAS.filter((d) => /\binfinite\b/.test(d.valor)).map(mostrar);
  const enProgramas = PROGRAMAS.filter((p) => /\binfinite\b|Infinity\s*,\s*\}|iterations\s*:\s*Infinity/.test(p.texto)).map((p) => p.donde);
  assert.deepEqual([...enHojas, ...enProgramas], []);
});

// ---------- Lo que ya no existe ----------

test('no quedan las piezas del movimiento de antes: la capa fluida, los efectos, el brillo ni lo que aparece al bajar', () => {
  const RESTOS = /\bclass="[^"]*\b(fluido|brillo|az|cel)\b|\bdata-aparece\b|\bdata-tono\b|fluido\.(js|css)|efectos\.(js|css)/;
  const quedan = [...PAGINAS, ...PROGRAMAS].flatMap(({ donde, texto }) =>
    texto.split('\n').map((linea, i) => ({ donde: `${donde}:${i + 1}`, linea })).filter(({ linea }) => RESTOS.test(linea)))
    .map(({ donde, linea }) => `${donde}  ${linea.trim().slice(0, 90)}`);
  assert.deepEqual(quedan, []);
  const archivosQueSalen = ['public/fluido.css', 'public/fluido.js', 'public/efectos.css', 'public/efectos.js'];
  // contador.js se queda: no anima nada, cuenta las visitas en la base (pruebas/contador.test.mjs).
  const existentes = archivos('public', /\.(css|js)$/).map(relativo);
  assert.deepEqual(archivosQueSalen.filter((a) => existentes.includes(a)), []);
  const selectores = TODAS.filter((d) => /\.(brillo|fluido|osc|dock)\b|\[data-aparece\]/.test(d.selector)).map(mostrar);
  assert.deepEqual(selectores, []);
});

// ---------- Los títulos ----------

export const titulosEnDosColores = (texto) => [...texto.matchAll(/<(h[12])\b[^>]*>([\s\S]*?)<\/\1>/g)]
  .filter((m) => /<(em|span|strong|b|i|mark)\b/.test(m[2] ?? '')).map((m) => m[0].replace(/\s+/g, ' ').slice(0, 90));

test('ningún título grande va en dos colores', () => {
  assert.deepEqual(titulosEnDosColores('<h1>Sepa <em>cómo le va</em></h1><h2>Bien</h2><h2>Con <span class="x">color</span></h2>'),
    ['<h1>Sepa <em>cómo le va</em></h1>', '<h2>Con <span class="x">color</span></h2>']);
  assert.deepEqual(PAGINAS.flatMap(({ donde, texto }) => titulosEnDosColores(texto).map((t) => `${donde}  ${t}`)), []);
});

test('los títulos grandes van a peso 500', () => {
  const pesos = TODAS.filter((d) => d.propiedad === 'font-weight' && /(^|[\s,>])h[12]\s*($|,)/.test(d.selector) && d.valor !== '500').map(mostrar);
  assert.deepEqual(pesos, []);
});

/** Las clases que se usan en un título grande (<h1> o <h2>) de las páginas. */
export const clasesDeTitulos = (texto) => new Set([...texto.matchAll(/<h[12]\b[^>]*\bclass="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(/\s+/)).filter(Boolean));
/** Si la última parte de un selector (lo que pinta) lleva una de estas clases. */
const pintaA = (selector, clases) => selector.split(/,(?![^(]*\))/).some((s) => {
  const ultima = s.trim().split(/\s+|>|\+|~/).filter(Boolean).at(-1) ?? '';
  return [...ultima.matchAll(/\.([\w-]+)/g)].some((m) => clases.has(m[1]));
});
// Las clases de título que ya existían, por si una página deja de usarlas un tiempo.
const TITULOS_CONOCIDOS = ['titular', 'titular--xl', 'titular--l', 'titular--gigante', 'titular--contacto', 'portada-t', 'interior-t', 'art-t', 'guia-t', 'tema-t', 'guia-sec-t'];
export const titulosFueraDeEscala = (decls, clases) => decls.filter((d) => pintaA(d.selector, clases) || /(^|[\s,>])h[12]\s*($|,)/.test(d.selector)).filter((d) =>
  (d.propiedad === 'font-weight' && d.valor !== '500')
  || (d.propiedad === 'font' && /^\d{3}\b/.test(d.valor) && !/^500\b/.test(d.valor))
  || (/^font(-size)?$/.test(d.propiedad) && /\d(vw|vi|vmin|vmax|cqi|cqw)\b/.test(d.valor)));

test('lo que revisa los títulos atrapa lo que debe', () => {
  const clases = clasesDeTitulos('<h1 class="portada-t interior-t">A</h1><h2 class="titular">B</h2><h3 class="nota">C</h3>');
  assert.deepEqual([...clases], ['portada-t', 'interior-t', 'titular']);
  const muestra = declaraciones(`
    .titular{font-size:clamp(36px, 3.4vw + 14px, 60px);font-weight:500}
    .portada-t{font-weight:700} .a .interior-t{font:600 40px/1 x} .nota{font-weight:700}
    .titular{font-size:var(--letra-titulo-2)} h2{font-size:4vw} .tarjeta h3{font-weight:600}`);
  assert.deepEqual(titulosFueraDeEscala(muestra, clases).map((d) => `${d.selector} ${d.propiedad}`),
    ['.titular font-size', '.portada-t font-weight', '.a .interior-t font', 'h2 font-size']);
});

test('los títulos con clase también van a peso 500 y crecen por escalones, nunca con el ancho de la ventana', () => {
  const clases = new Set([...TITULOS_CONOCIDOS, ...PAGINAS.flatMap(({ texto }) => [...clasesDeTitulos(texto)])]);
  clases.delete('oculto');
  assert.deepEqual(titulosFueraDeEscala(TODAS, clases).map(mostrar), []);
});

// ---------- La franja, las barras y los colores de estado ----------

/** Las reglas que pintan con la franja: cada una debe ser una línea delgada (4 px o menos). */
export const franjasAnchas = (decls) => {
  const reglas = new Map();
  for (const d of decls) {
    const clave = `${d.donde}|${d.envoltura.join('|')}|${d.selector}`;
    if (!reglas.has(clave)) reglas.set(clave, []);
    reglas.get(clave).push(d);
  }
  return [...reglas.values()].filter((r) => r.some((d) => d.propiedad !== '--franja' && /var\(--franja\)/.test(d.valor))).filter((r) => {
    const alto = r.find((d) => /^(height|block-size|border(-top|-bottom)?-width)$/.test(d.propiedad))
      ?? r.find((d) => /^border(-image)?(-top|-bottom)?$/.test(d.propiedad) && /var\(--franja\)/.test(d.valor));
    const px = alto ? /(^|\s)(\d+(?:\.\d+)?)px\b/.exec(alto.valor) : null;
    return !px || Number(px[2]) > 4;
  }).map((r) => r[0]);
};

test('lo que revisa la franja atrapa lo que debe', () => {
  const muestra = declaraciones(`
    :root{--franja:linear-gradient(red,blue)} .a::before{height:4px;background:var(--franja)}
    .b{height:16px;background:var(--franja)} .c span{height:100%;background:var(--franja)} .d{width:168px;height:3px;background:var(--franja)}`);
  assert.deepEqual(franjasAnchas(muestra).map((d) => d.selector), ['.b', '.c span']);
});

test('la franja de siete tonos es solo una línea delgada: nunca el relleno de una barra', () => {
  assert.deepEqual(franjasAnchas(TODAS).map(mostrar), []);
});

export const barrasDeEstado = (decls) => decls.filter((d) => /barra|pista|medidor/.test(d.selector)
  && /^background(-color)?$/.test(d.propiedad) && /var\(--(correcto|error|aviso)\)/.test(d.valor));

test('un color de estado no rellena una barra: el estado va con su fondo claro, su texto y su ícono', () => {
  assert.deepEqual(barrasDeEstado(declaraciones('.res-barra[data-e="ok"]{background:var(--correcto)} .x-barra{background:var(--correcto-fondo)} .ico{background:var(--error)}')).map((d) => d.selector),
    ['.res-barra[data-e="ok"]']);
  assert.deepEqual(barrasDeEstado(TODAS).map(mostrar), []);
});

// ---------- Lo que se mueve desde un programa ----------

/** Las líneas de un programa que animan: el.animate(), un cuadro tras otro (requestAnimationFrame) o
    una transición escrita desde el programa. Se deja pasar la que lleva, en su línea o en la de arriba,
    un comentario que dice por qué no anima («no anima»). */
export const programasQueAniman = (programas) => programas.flatMap(({ donde, texto }) => {
  const lineas = texto.split('\n');
  return lineas.map((linea, i) => ({ donde: `${donde}:${i + 1}`, linea, antes: lineas[i - 1] ?? '' }))
    .filter(({ linea }) => /\.animate\(|requestAnimationFrame\s*\(|\.style\.(transition|animation)\b|setProperty\(\s*['"](transition|animation)/.test(linea.replace(/\/\/.*$|\/\*.*?\*\//g, '')))
    .filter(({ linea, antes }) => !/no anima/i.test(`${antes}\n${linea}`))
    .map(({ donde: d, linea }) => `${d}  ${linea.trim().slice(0, 90)}`);
});

test('lo que revisa los programas atrapa lo que debe', () => {
  const muestra = [{ donde: 'x.js', texto: [
    "el.animate([{ opacity: 0 }], 200);",
    "requestAnimationFrame(paso);",
    "// No anima: junta los avisos del desplazamiento en uno por cuadro.",
    "addEventListener('scroll', function () { requestAnimationFrame(marcar); });",
    "caja.style.transition = 'transform .2s';",
    "el.textContent = escribe(c); // requestAnimationFrame no se usa",
  ].join('\n') }];
  assert.deepEqual(programasQueAniman(muestra).map((l) => l.split('  ')[0]), ['x.js:1', 'x.js:2', 'x.js:5']);
});

test('ningún programa anima: las cifras se escriben de una vez y nada se mueve solo', () => {
  assert.deepEqual(programasQueAniman(PROGRAMAS), []);
});

// ---------- Un bloque fuerte por página y un solo botón ámbar ----------

/** El texto de una página con el de los componentes y moldes que usa, uno dentro de otro. */
export function conSusPiezas(archivo, vistos = new Set()) {
  if (vistos.has(archivo)) return '';
  vistos.add(archivo);
  const texto = leer(archivo);
  const piezas = [...texto.matchAll(/^import\s+\w+\s+from\s+['"](\.[^'"]+\.astro)['"]/gm)].map((m) => path.resolve(path.dirname(archivo), m[1] ?? ''));
  return [texto, ...piezas.map((p) => conSusPiezas(p, vistos))].join('\n');
}
/** Los elementos de un marcado con sus clases: «<section class="a b">» → { etiqueta: 'section', clases: ['a', 'b'] }. */
export const elementos = (texto) => [...texto.matchAll(/<([a-z][\w-]*)\b([^>]*?)\bclass(?::list)?=(?:"([^"]*)"|\{([^}]*)\})/g)]
  .map((m) => ({ etiqueta: m[1] ?? '', clases: (m[3] ?? (m[4] ?? '').replace(/[^\w-]+/g, ' ')).split(/\s+/).filter(Boolean) }));
/** Las clases que, solas, pintan un fondo con estos colores (por ejemplo, el cobalto). */
const clasesQuePintan = (decls, colores) => new Set(decls
  .filter((d) => /^background(-color)?$/.test(d.propiedad) && new RegExp(`^var\\(--(${colores})\\)$`).test(d.valor) && d.envoltura.length === 0)
  .flatMap((d) => d.selector.split(',').map((s) => s.trim())).filter((s) => /^\.[\w-]+$/.test(s)).map((s) => s.slice(1)));

const OSCURAS = clasesQuePintan(TODAS.filter((d) => d.donde.startsWith('public/')), 'cobalto|cobalto-2|cobalto-profundo|bloque-fuerte');
const AMBARES = clasesQuePintan(TODAS.filter((d) => d.donde.startsWith('public/')), 'ambar|boton');
const PAGINAS_ARMADAS = archivos('src/pages', /\.astro$/).map((a) => ({ donde: relativo(a), texto: conSusPiezas(a) }));

/** Las franjas de color fuerte de una página: lo que lleva .bloque-fuerte, y toda sección o cabecera
    pintada de cobalto. Una maqueta o un dibujo (un <div> chico) no cuenta. */
export const bloquesFuertes = (texto, oscuras) => elementos(texto)
  .filter((e) => e.clases.includes('bloque-fuerte') || (/^(section|header|footer|aside)$/.test(e.etiqueta) && e.clases.some((c) => oscuras.has(c))));
/** Los botones y enlaces llenos de ámbar. El del menú del celular y el «Ir al contenido» no cuentan: uno
    se ve solo con el menú abierto y el otro solo al llegar con el tabulador. */
export const botonesAmbar = (texto, ambares) => elementos(texto)
  .filter((e) => /^(a|button)$/.test(e.etiqueta) && e.clases.some((c) => ambares.has(c)) && !e.clases.some((c) => c === 'menu-llamado' || c === 'saltar'));

test('lo que cuenta los bloques y los botones atrapa lo que debe', () => {
  const marcado = '<header class="cab"></header><section class="portada"></section><div class="bloque-fuerte"><div data-tema="oscuro"></div></div><div class="tel-codigo"></div><section class="seccion"></section>';
  assert.deepEqual(bloquesFuertes(marcado, new Set(['portada', 'tel-codigo'])).map((e) => e.clases[0]), ['portada', 'bloque-fuerte']);
  const botones = '<a class="btn" href="/">A</a><a class="btn menu-llamado" href="/">B</a><button class={`btn ${x}`}>C</button><span class="btn">D</span><a class="btn-2">E</a>';
  assert.equal(botonesAmbar(botones, new Set(['btn'])).length, 2);
  assert.ok(OSCURAS.has('bloque-fuerte'), 'estilos.css debe pintar .bloque-fuerte');
  assert.ok(AMBARES.has('btn'), 'estilos.css debe pintar .btn de ámbar');
  assert.ok(PAGINAS_ARMADAS.some((p) => p.donde === 'src/pages/index.astro'));
});

test('cada página tiene un solo bloque de color fuerte, y es .bloque-fuerte', () => {
  const demas = PAGINAS_ARMADAS.flatMap(({ donde, texto }) => {
    const bloques = bloquesFuertes(texto, OSCURAS);
    return [
      ...(bloques.length > 1 ? [`${donde}: ${bloques.length} bloques fuertes (${bloques.map((b) => `${b.etiqueta}.${b.clases.join('.')}`).join(', ')})`] : []),
      ...bloques.filter((b) => !b.clases.includes('bloque-fuerte')).map((b) => `${donde}: ${b.etiqueta}.${b.clases.join('.')} pinta su cobalto sin ser .bloque-fuerte`),
    ];
  });
  assert.deepEqual(demas, []);
});

test('la cabecera es blanca: no es un bloque fuerte', () => {
  const cabecera = leer(path.join(SITIO, 'src/components/Cabecera.astro'));
  assert.deepEqual(bloquesFuertes(cabecera, OSCURAS), []);
});

test('en la portada hay un solo botón ámbar a la vista', () => {
  const portada = PAGINAS_ARMADAS.find((p) => p.donde === 'src/pages/index.astro');
  const botones = botonesAmbar(portada?.texto ?? '', AMBARES);
  assert.ok(botones.length <= 1, `hay ${botones.length}: ${botones.map((b) => b.clases.join('.')).join(', ')}`);
});

// ---------- Dentro del bloque fuerte, solo texto, vías de contacto y un botón ámbar ----------
// Guía de marca, versión 6, sección 4: el cobalto lleva el texto, las vías de contacto y, si hace falta,
// un solo .btn ámbar. Un formulario con fichas, una píldora o el botón hielo van en una sección clara.

/** Los dibujos de marca que pintan cobalto sin ser un bloque: el gato, la escena del error, el teléfono y el logo. */
const DIBUJO_DE_MARCA = /^(nos-gato-vis|escena-gato|tel|logo)(-|$)/;
/** Las clases que pintan un fondo cobalto en cualquier hoja: las de public/ y las <style> de páginas y componentes. */
const OSCURAS_EN_TODO = new Set([...clasesQuePintan(TODAS, 'cobalto|cobalto-profundo|bloque-fuerte')].filter((c) => !DIBUJO_DE_MARCA.test(c)));

/** Como bloquesFuertes, pero también cuenta un <div>, un <form> o un <p> pintado de cobalto (una caja
    de texto sobre cobalto, como el total de un dibujo, es otra mancha fuerte aunque sea chica). */
export const bloquesFuertesYCajas = (texto, oscuras) => [
  ...bloquesFuertes(texto, oscuras),
  ...elementos(texto).filter((e) => /^(div|form|p)$/.test(e.etiqueta) && !e.clases.includes('bloque-fuerte') && e.clases.some((c) => oscuras.has(c))),
];

/** El marcado de cada elemento con la clase bloque-fuerte, hasta su cierre (cuenta las etiquetas iguales anidadas). */
export function interioresFuertes(texto) {
  const salida = [];
  for (const m of texto.matchAll(/<([a-z][\w-]*)\b[^>]*\bclass(?::list)?=(?:"[^"]*\bbloque-fuerte\b(?!-)[^"]*"|\{[^}]*\bbloque-fuerte\b(?!-)[^}]*\})[^>]*>/g)) {
    const etiqueta = m[1];
    const patron = new RegExp(`<${etiqueta}\\b[^>]*>|</${etiqueta}>`, 'g');
    patron.lastIndex = (m.index ?? 0) + m[0].length;
    let nivel = 1;
    let fin = texto.length;
    for (let t = patron.exec(texto); t; t = patron.exec(texto)) {
      nivel += t[0].startsWith('</') ? -1 : 1;
      if (nivel === 0) { fin = t.index; break; }
    }
    salida.push(texto.slice((m.index ?? 0) + m[0].length, fin));
  }
  return salida;
}

/** Con los componentes que se usan adentro: <Cosa … /> trae el texto de Cosa.astro. */
function conComponentes(interior, archivo) {
  const imports = Object.fromEntries([...leer(archivo).matchAll(/^import\s+(\w+)\s+from\s+['"](\.[^'"]+\.astro)['"]/gm)]
    .map((m) => [m[1], path.resolve(path.dirname(archivo), m[2] ?? '')]));
  const usados = [...interior.matchAll(/<([A-Z]\w*)\b/g)].map((m) => imports[m[1] ?? '']).filter(Boolean);
  return [interior, ...usados.map((p) => conSusPiezas(p))].join('\n');
}

/** Las clases cuyo estilo pide --hielo o --boton-2. */
const CLASES_HIELO = new Set(TODAS.filter((d) => /var\(--(hielo|boton-2)\)/.test(d.valor))
  .flatMap((d) => d.selector.split(/,(?![^(]*\))/).map((s) => s.trim().split(/\s+|>|\+|~/).filter(Boolean).at(-1) ?? ''))
  .flatMap((s) => [...s.matchAll(/\.([\w-]+)/g)].map((m) => m[1])));

/** Lo que no va dentro de un bloque fuerte: fichas, píldoras, el botón hielo o algo pintado con --hielo o --boton-2. */
export const ajenosAlBloque = (interior, hielo = CLASES_HIELO) => [
  ...elementos(interior).flatMap((e) => e.clases.filter((c) => c === 'fichas' || c === 'btn-2--claro' || /^pill(--|$)/.test(c) || hielo.has(c)).map((c) => `${e.etiqueta}.${c}`)),
  ...[...interior.matchAll(/var\(--(hielo|boton-2)\)/g)].map((m) => m[0]),
];

test('lo que revisa el interior del bloque fuerte atrapa lo que debe', () => {
  const marcado = '<section class="seccion"><div class="bloque-fuerte"><div data-tema="oscuro"><div><p>Hola</p></div><a class="btn">Sí</a></div>'
    + '<form class="form"><div class="fichas"></div><button class="btn-2 btn-2--claro">C</button></form><span class="pill pill--hielo">x</span><i style="background:var(--hielo)"></i></div>'
    + '<div class="fichas">afuera</div></section>';
  const interiores = interioresFuertes(marcado);
  assert.equal(interiores.length, 1);
  assert.doesNotMatch(interiores[0] ?? '', /afuera/);
  assert.deepEqual(ajenosAlBloque(interiores[0] ?? '', new Set(['pill--hielo'])),
    ['div.fichas', 'button.btn-2--claro', 'span.pill', 'span.pill--hielo', 'var(--hielo)']);
  const cajas = bloquesFuertesYCajas('<div class="mapa-total"></div><form class="x"></form><p class="y"></p><div class="otra"></div><section class="bloque-fuerte"></section>', new Set(['mapa-total', 'x', 'y']));
  assert.deepEqual(cajas.map((e) => `${e.etiqueta}.${e.clases[0]}`), ['section.bloque-fuerte', 'div.mapa-total', 'form.x', 'p.y']);
  assert.ok(!OSCURAS_EN_TODO.has('nos-gato-vis') && !OSCURAS_EN_TODO.has('escena-gato'), 'los dibujos de marca no cuentan');
});

test('dentro de todo bloque fuerte no hay fichas, píldoras, el botón hielo ni el hielo', () => {
  const archivosAstro = archivos('src', /\.astro$/);
  const faltas = archivosAstro.flatMap((a) => interioresFuertes(leer(a))
    .flatMap((interior) => ajenosAlBloque(conComponentes(interior, a)).map((f) => `${relativo(a)}: ${f}`)));
  assert.deepEqual(faltas, []);
});

test('cada página tiene un solo bloque de color fuerte, contando las cajas cobalto de sus componentes', () => {
  const demas = PAGINAS_ARMADAS.flatMap(({ donde, texto }) => {
    const bloques = bloquesFuertesYCajas(texto, OSCURAS_EN_TODO);
    return [
      ...(bloques.length > 1 ? [`${donde}: ${bloques.length} bloques fuertes (${bloques.map((b) => `${b.etiqueta}.${b.clases.join('.')}`).join(', ')})`] : []),
      ...bloques.filter((b) => !b.clases.includes('bloque-fuerte')).map((b) => `${donde}: ${b.etiqueta}.${b.clases.join('.')} pinta su cobalto sin ser .bloque-fuerte`),
    ];
  });
  assert.deepEqual(demas, []);
});

/** Las pantallas de una página: lo que se ve al llegar y, aparte, cada elemento que nace con `hidden` y
    el programa muestra en lugar de lo demás (la hoja guardada del libro, su respaldo). La guía pide un
    solo ámbar por pantalla (sección 4, EX-10): cada pantalla se cuenta sola, y la que se ve al llegar
    no incluye lo escondido. Un elemento escondido dentro de otro escondido cuenta con el de afuera. */
export function pantallas(texto) {
  const escondidos = [];
  for (const m of texto.matchAll(/<([a-z][\w-]*)\b[^>]*\shidden(?=[\s>/])[^>]*>/g)) {
    const inicio = m.index ?? 0;
    if (escondidos.some((e) => inicio >= e.inicio && inicio < e.fin)) continue;
    const patron = new RegExp(`<${m[1]}\\b[^>]*>|</${m[1]}>`, 'g');
    patron.lastIndex = inicio + m[0].length;
    let nivel = 1;
    let fin = texto.length;
    for (let t = patron.exec(texto); t; t = patron.exec(texto)) {
      nivel += t[0].startsWith('</') ? -1 : 1;
      if (nivel === 0) { fin = t.index + t[0].length; break; }
    }
    escondidos.push({ inicio, fin });
  }
  let alLlegar = '';
  let desde = 0;
  for (const e of escondidos) { alLlegar += texto.slice(desde, e.inicio); desde = e.fin; }
  alLlegar += texto.slice(desde);
  return [alLlegar, ...escondidos.map((e) => texto.slice(e.inicio, e.fin))];
}

test('lo que separa las pantallas de una página atrapa lo que debe', () => {
  const marcado = '<form><button class="btn">A</button></form>'
    + '<section class="hoja" hidden><div><a class="btn">B</a></div><div hidden><a class="btn">C</a></div></section>'
    + '<section data-x hidden><a class="btn">D</a></section><a class="btn" data-hidden="no">E</a>';
  const cuantos = pantallas(marcado).map((t) => botonesAmbar(t, new Set(['btn'])).length);
  assert.deepEqual(cuantos, [2, 2, 1], 'al llegar se ven A y E; la hoja lleva B y C; la otra, D');
  assert.deepEqual(pantallas('<p>sin nada escondido</p>'), ['<p>sin nada escondido</p>']);
});

test('en cada página armada hay un solo botón ámbar a la vista, en cada una de sus pantallas', () => {
  const faltas = PAGINAS_ARMADAS.flatMap(({ donde, texto }) => pantallas(texto)
    .map((t, i) => [i === 0 ? donde : `${donde} (pantalla escondida ${i})`, botonesAmbar(t, AMBARES)]))
    .filter(([, botones]) => botones.length > 1)
    .map(([donde, botones]) => `${donde}: ${botones.length} (${botones.map((b) => b.clases.join('.')).join(', ')})`);
  assert.deepEqual(faltas, []);
});

test('el envío de un formulario es ámbar o hielo, nunca los dos a la vez', () => {
  const mezclas = PAGINAS_ARMADAS.flatMap(({ donde, texto }) => elementos(texto)
    .filter((e) => e.clases.includes('form-btn') && e.clases.some((c) => AMBARES.has(c)))
    .map((e) => `${donde}: ${e.etiqueta}.${e.clases.join('.')}`));
  assert.deepEqual(mezclas, []);
});

// ---------- Ni el estado ni el ámbar como adorno; los controles se ven y se tocan ----------

const ESTILOS_CSS = leer(path.join(SITIO, 'public/estilos.css')).replace(/\/\*[\s\S]*?\*\//g, '');
/** El cuerpo de la primera regla cuyo selector es exactamente este (fuera de @media). */
const regla = (selector) => {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${escapado}\\s*\\{([^}]*)\\}`).exec(ESTILOS_CSS)?.[1] ?? '';
};

test('una cita es neutra: ni el color ni el triángulo de un aviso', () => {
  const cita = regla('.art-cuerpo blockquote');
  assert.ok(cita, 'falta la cita del artículo');
  assert.doesNotMatch(cita, /--aviso/);
  assert.match(cita, /background:var\(--(superficie|hielo)\)/);
  assert.match(cita, /border-left:[^;]*var\(--borde-control\)/);
  assert.doesNotMatch(ESTILOS_CSS, /\.art-cuerpo blockquote[^{]*\{[^}]*content:\s*"▲/);
});

test('la tarjeta que se acabó dice su estado con el color de error a peso 500 (el texto lleva su ícono)', () => {
  const fin = regla('.tarjeta-fin');
  assert.match(fin, /color:var\(--error\)/);
  assert.match(fin, /font-weight:500/);
});

test('el ámbar no adorna: ni el fondo de un dato, ni el aro de una foto, ni el filete de una cita', () => {
  assert.doesNotMatch(regla('.rpaso:first-child .rpaso-dato'), /--ambar/);
  assert.doesNotMatch(regla('.persona img'), /outline:[^;]*var\(--ambar\)/);
  assert.doesNotMatch(regla('.guia-cuerpo--texto blockquote'), /border-left:[^;]*var\(--ambar\)/);
  assert.doesNotMatch(regla('.hilo--norte'), /var\(--ambar\)/);
});

test('el enlace del aviso de arriba se toca (24 px de alto) y las fichas muestran su borde de control', () => {
  const enlace = regla('.aviso a');
  assert.match(enlace, /display:inline-flex/);
  assert.match(enlace, /align-items:center/);
  assert.match(enlace, /min-height:24px/);
  assert.match(regla('.fichas'), /border:[^;]*var\(--borde-control\)/);
});

test('la cabecera se aparta en las lecturas largas (EX-17), sin moverse con «reducir movimiento»', () => {
  const cab = TODAS.filter((d) => d.donde === 'public/estilos.css' && d.selector === '.cab');
  assert.ok(cab.some((d) => d.propiedad === 'transition' && /^transform var\(--duracion-panel\) var\(--curva-salida\)$/.test(d.valor) && d.envoltura.some((e) => /no-preference/.test(e))),
    'la transición de .cab va dentro de @media (prefers-reduced-motion: no-preference)');
  assert.match(regla('.cab--apartada'), /transform:translateY\(-100%\)/);
  // La barra del índice sube con ella: lo pone src/pages/blog/[slug].astro con body.cab-fuera, en su propio <style>.
});

// Guía v6, sección 4: un botón lleno ámbar y un segundo en hielo. «Nunca un tercer estilo: ni solo
// borde, ni degradado, ni sombra». Dentro del bloque cobalto el segundo camino es un enlace de texto.
test('el botón secundario es hielo lleno, nunca de solo borde', () => {
  const b2 = regla('.btn-2');
  assert.match(b2, /background:var\(--boton-2\)/);
  assert.match(b2, /color:var\(--boton-2-texto\)/);
  assert.doesNotMatch(b2, /background:transparent/);
  const fuentes = [...archivos('src', /\.astro$/)].map((a) => ({ a: relativo(a), t: leer(a) }));
  for (const { a, t } of fuentes) {
    for (const m of t.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) {
      assert.doesNotMatch(m[1], /\.btn-2\s*\{[^}]*background:var\(--tarjeta\)/, `${a}: no convierte el hielo en tarjeta con borde`);
    }
  }
  assert.doesNotMatch(leer(path.join(SITIO, 'src/components/CierreFuerte.astro')), /class="btn-2/, 'en el bloque cobalto el segundo camino es un enlace');
});

test('los subtítulos de la escala van a peso 500', () => {
  for (const archivo of [...archivos('src', /\.astro$/), path.join(SITIO, 'public/estilos.css')]) {
    for (const { css } of hojasDe(relativo(archivo), leer(archivo))) {
      for (const m of css.matchAll(/([^{}]+)\{([^}]*font-size:var\(--letra-(?:titulo-[23]|portada)\)[^}]*)\}/g)) {
        assert.doesNotMatch(m[2], /font-weight:[6-9]00/, `${relativo(archivo)} ${m[1].trim()}: un título de la escala va a 500`);
      }
    }
  }
});

test('el ámbar puro no marca datos sobre claro: los puntos del mapa van tostados', () => {
  assert.doesNotMatch(leer(path.join(SITIO, 'src/components/Conectado.astro')), /\.mapa-punto\s*\{[^}]*fill:var\(--ambar\)/);
});

test('el aviso del panel del equipo dice su estado con un ícono, no con un punto ámbar', () => {
  const css = leer(path.join(SITIO, 'public/equipo/equipo.css'));
  assert.doesNotMatch(css, /\.eq-aviso-punto\s*\{[^}]*background:var\(--ambar\)/);
  assert.match(css, /\.eq-aviso-punto::before\s*\{[^}]*content:/);
});
