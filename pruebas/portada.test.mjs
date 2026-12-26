// La portada, «Cómo funciona» y las páginas por rubro en calma (guía de marca, versión 6, secciones 4
// y 11; especificación B2): una portada clara partida en dos, secciones que alternan blanco y gris
// azulado sin dos iguales seguidas, un solo bloque fuerte (el contacto) y las maquetas que dicen su
// estado con algo más que el color. Lo de todas las páginas (un bloque fuerte, un ámbar, títulos a 500)
// lo revisa calma.test.mjs; aquí va lo propio de estas páginas y de sus componentes.
//
// Cada revisión trae primero un ejemplo, para que se vea qué atrapa y qué deja pasar.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

// ---------- Las bandas de una página ----------

const COMPONENTES = ['Problemas', 'Recorrido', 'Flujo', 'Modulos', 'Conectado', 'Caminos', 'EncabezadoInterior', 'CierreFuerte'];

/** El fondo de una sección por sus clases: «alterna», «seccion» o null si no es una sección de la calma. */
export function fondoDe(etiqueta) {
  const clases = /\bclass(?::list)?=(?:"([^"]*)"|\{([\s\S]*?)\}\s*(?=[a-z-]+=|>))/.exec(etiqueta);
  const texto = (clases?.[1] ?? clases?.[2] ?? '');
  // Una clase que depende de un atributo (class:list={{ 'seccion--alterna': alterna }}) se decide por el
  // atributo de quien usa el componente: eso lo resuelve bandas().
  if (/'seccion--alterna'\s*:/.test(texto)) return 'condicional';
  if (/(^|[\s'"])seccion--alterna([\s'"]|$)/.test(texto)) return 'alterna';
  if (/(^|[\s'"])seccion([\s'"]|$)/.test(texto)) return 'seccion';
  return null;
}

/** Las bandas de una página en orden: cada <section> suya y la raíz de cada componente que usa. */
export function bandas(texto, componentes = {}) {
  const patron = new RegExp(`<section\\b[^>]*>|<(${Object.keys(componentes).join('|') || 'NADA'})\\b[^>]*?/?>`, 'g');
  return [...texto.matchAll(patron)].map((m) => {
    const nombre = m[1];
    if (!nombre) return { donde: m[0].slice(0, 70), fondo: fondoDe(m[0]) };
    const raiz = /<section\b[^>]*>/.exec(componentes[nombre] ?? '')?.[0] ?? '';
    let fondo = fondoDe(raiz);
    if (fondo === 'condicional') fondo = /\salterna(\s|\/|>|=\{true\})/.test(m[0]) ? 'alterna' : 'seccion';
    return { donde: `<${nombre}>`, fondo };
  });
}

/** Lo que no cumple el orden de los fondos: una banda sin fondo de la calma o dos iguales seguidas. */
export function faltasDeOrden(lista) {
  const salida = lista.filter((b) => !b.fondo).map((b) => `${b.donde}: no es .seccion ni .seccion--alterna`);
  lista.forEach((b, i) => {
    if (i > 0 && b.fondo && b.fondo === lista[i - 1].fondo) salida.push(`${lista[i - 1].donde} y ${b.donde}: dos bandas ${b.fondo} seguidas`);
  });
  return salida;
}

test('lo que revisa el orden de las bandas atrapa lo que debe', () => {
  const bien = '<section class="seccion portada-partida" id="inicio"><section class="seccion seccion--alterna"><Flujo /><section class="seccion">';
  const comp = { Flujo: '<section class="seccion seccion--alterna flujo">', Caminos: "<section class:list={['seccion', 'tres-caminos', { 'seccion--alterna': alterna }]}>" };
  assert.deepEqual(bandas(bien, comp).map((b) => b.fondo), ['seccion', 'alterna', 'alterna', 'seccion']);
  assert.equal(faltasDeOrden(bandas(bien, comp)).length, 1);
  assert.deepEqual(bandas('<Caminos alterna /><Caminos titulo={x} />', comp).map((b) => b.fondo), ['alterna', 'seccion']);
  assert.deepEqual(faltasDeOrden(bandas('<section class="portada">', comp)), ['<section class="portada">: no es .seccion ni .seccion--alterna']);
});

const componentes = Object.fromEntries(COMPONENTES.map((c) => [c, leer(`src/components/${c}.astro`)]));
const PAGINAS = ['src/pages/index.astro', 'src/pages/como-funciona.astro', 'src/pages/rubros/[rubro].astro'];

test('cada página alterna blanco y gris azulado, sin dos bandas iguales seguidas', () => {
  const faltas = PAGINAS.flatMap((p) => faltasDeOrden(bandas(leer(p), componentes)).map((f) => `${p}: ${f}`));
  assert.deepEqual(faltas, []);
});

test('ninguna de estas páginas usa la franja cobalto de antes', () => {
  const viejas = ['portada', 'portada--interior', 'portada--rubro', 'rubros', 'etapa', 'contacto', 'dato', 'producto', 'problemas', 'preguntas', 'herr-portada'];
  const faltas = PAGINAS.flatMap((p) => [...leer(p).matchAll(/<section\b[^>]*\bclass="([^"]*)"/g)]
    .flatMap((m) => (m[1] ?? '').split(/\s+/).filter((c) => viejas.includes(c)).map((c) => `${p}: <section class="${c}">`)));
  assert.deepEqual(faltas, []);
});

// ---------- La portada ----------

const portada = leer('src/pages/index.astro');
/** El marcado de una sección por su id, hasta la sección que sigue. */
const seccion = (texto, id) => {
  const inicio = texto.search(new RegExp(`<section\\b[^>]*\\bid="${id}"`));
  assert.ok(inicio >= 0, `falta la sección #${id}`);
  const fin = texto.indexOf('<section', inicio + 8);
  return texto.slice(inicio, fin < 0 ? undefined : fin);
};

test('la portada tiene un solo bloque fuerte, el contacto, con su texto en el tema oscuro', () => {
  assert.equal((portada.match(/\bclass(?::list)?=["{][^"}]*\bbloque-fuerte\b(?!-)/g) ?? []).length, 1);
  const contacto = seccion(portada, 'contacto');
  assert.match(contacto, /class="bloque-fuerte"/);
  assert.match(contacto, /data-tema="oscuro"/);
  // Adentro no van píldoras ni el botón hielo.
  assert.doesNotMatch(contacto, /\b(pill|pill--hielo|etiqueta|chip)\b/);
});

test('la portada abre clara y partida en dos: el texto con los tres caminos a un lado y la maqueta al otro', () => {
  const inicio = seccion(portada, 'inicio');
  assert.match(inicio, /<section class="seccion portada-partida"/);
  assert.match(inicio, /<h1\b/);
  assert.match(inicio, /class="btn" href=\{llamado\.href\}/);
  assert.match(inicio, /class="btn-2" href=\{caminos\.funciona\.href\}/);
  assert.match(inicio, /href=\{caminos\.herramienta\.href\}/);
  assert.match(inicio, /class="panel"/);
  assert.match(inicio, /<Telefono\b/);
  assert.match(inicio, /Maqueta con datos inventados; no es una captura\./);
  assert.doesNotMatch(inicio, /franja-sello/, 'la guía no pone la franja sobre el título de la portada');
});

test('la portada no dice un avance que no sale de ningún dato', () => {
  assert.doesNotMatch(portada, /Camino a la prueba/);
  assert.doesNotMatch(portada, /avanceDeLaEtapa|etapa-barra|etapa-avance/);
});

test('las herramientas de la portada son tarjetas de lectura: dibujo, etiqueta, título con su enlace y fecha', () => {
  const herr = seccion(portada, 'herramientas');
  assert.match(herr, /class="lecturas"/);
  // El dibujo, la etiqueta, el título con su enlace y la fecha los arma TarjetaLectura (lo revisa
  // lectura.test.mjs); aquí, que la portada le pase el enlace, el tema y la fecha de cada herramienta.
  assert.match(herr, /<TarjetaLectura href=\{h\.href\} titulo=\{h\.nombre\} tema=\{h\.categoria\}[^>]*publicada=\{h\.publicada\}/);
  assert.doesNotMatch(herr, /tarjeta-ir|class="tarjeta"/);
});

// ---------- Los componentes de «Cómo funciona» ----------

test('el flujo de cada sol pide sus colores por nombre: ningún color escrito a mano', () => {
  const flujo = leer('src/components/Flujo.astro');
  assert.deepEqual(flujo.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], []);
  const queda = /\{\s*id:\s*'queda'[^}]*\}/.exec(flujo)?.[0] ?? '';
  assert.ok(queda, 'falta el destino «queda»');
  assert.doesNotMatch(queda, /correcto|error|aviso/, '«Queda para el negocio» no es un estado: no va en verde');
});

test('en «Lo que estamos construyendo», un estado no se dice solo con el color', () => {
  const modulos = leer('src/components/Modulos.astro');
  // «Al día» lleva su ✓, como «Cuadra» y «Lista».
  assert.match(modulos, /<p class="mini-resul">[\s\S]*?<b[^>]*>\s*<i\b[^>]*set:html=\{ok\}[^>]*><\/i>\s*Al día<\/b>/);
  // La talla que subió al piso lleva su flecha, no solo el fondo verde.
  assert.match(modulos, /<span class="subio">\d+\s*<i\b[^>]*set:html=\{sube\}/);
});

/** Las variables de color de un :root, siguiendo los var() hasta un hex. */
function colores() {
  const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');
  const raiz = (css) => {
    const abre = css.indexOf('{', css.indexOf(':root'));
    return Object.fromEntries([...css.slice(abre + 1, css.indexOf('}', abre)).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  };
  const vars = { ...raiz(sinComentarios(leer('public/estilos.css'))), ...raiz(sinComentarios(leer('public/colores.css'))) };
  const hex = (nombre) => {
    const v = vars[nombre] ?? '';
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(v);
    return ref ? hex(ref[1]) : v;
  };
  return hex;
}
function contraste(a, b) {
  const luz = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('en el mapa de las sedes, el «S/» de cada sede se lee (4,5 a 1)', () => {
  const css = /<style>([\s\S]*?)<\/style>/.exec(leer('src/components/Conectado.astro'))?.[1] ?? '';
  const hex = colores();
  const reglas = [...css.matchAll(/(\.mapa-chip[\w-]*\s+i)\s*\{([^}]*)\}/g)];
  assert.ok(reglas.length > 0, 'faltan las reglas del «S/»');
  const fondoBase = /background:var\((--[a-z0-9-]+)\)/.exec(reglas[0][2])?.[1];
  const textoBase = /(?:^|;|\s)color:var\((--[a-z0-9-]+)\)/.exec(reglas[0][2])?.[1];
  const malas = reglas.map(([, selector, cuerpo]) => {
    const fondo = /background:var\((--[a-z0-9-]+)\)/.exec(cuerpo)?.[1] ?? fondoBase;
    const texto = /(?:^|;|\s)color:var\((--[a-z0-9-]+)\)/.exec(cuerpo)?.[1] ?? textoBase;
    const c = contraste(hex(fondo), hex(texto));
    return c >= 4.5 ? null : `${selector}: ${texto} sobre ${fondo} da ${c.toFixed(2)} a 1`;
  }).filter(Boolean);
  assert.deepEqual(malas, []);
});

test('el teléfono vive en fondos claros: su rótulo y sus botones usan los papeles del claro', () => {
  const tel = leer('src/components/Telefono.astro');
  assert.doesNotMatch(tel, /sobreOscuro\s*=\s*true/);
  // Sus botones y su rótulo viven en un solo lugar, piezas.css; si el componente vuelve a traer
  // estilos propios, tampoco pueden usar los papeles del oscuro.
  const propio = /<style>([\s\S]*?)<\/style>/.exec(tel)?.[1] ?? '';
  const piezas = leer('public/piezas.css').split('\n').filter((l) => /\.tel-(mando|marca)\b|\.tel-caja \.maqueta-rot/.test(l)).join('\n');
  assert.match(piezas, /^\.tel-mando\s*\{/m);
  assert.match(piezas, /^\.tel-marca\s*\{/m);
  assert.doesNotMatch(propio + piezas, /texto-claro|cobalto-profundo|celeste-claro|color:var\(--fondo\)/);
});

// ---------- El contacto, la cifra y las puertas ----------

test('el bloque fuerte del contacto lleva solo el texto y las vías: el formulario va en su propia sección clara', () => {
  const contacto = seccion(portada, 'contacto');
  assert.doesNotMatch(contacto, /<form\b|class="fichas"|btn-2--claro/);
  const formulario = /<section\b[^>]*>(?=[\s\S]*?data-form="contacto")/.exec(portada.slice(portada.indexOf('id="contacto"')));
  assert.ok(formulario, 'falta la sección del formulario');
  assert.match(formulario[0], /class="seccion seccion--alterna"/);
});

test('la cifra dice el dato con su fuente y no infiere más de lo que dice', () => {
  const cifra = /<p class="cifra-tx">([\s\S]*?)<\/p>/.exec(portada)?.[1] ?? '';
  assert.doesNotMatch(cifra, /no saben cómo les va/);
  assert.match(cifra, /ningún registro de sus cuentas\.<sup class="ref"><a href="#fuente-1"/);
  assert.match(cifra, /Sin registro, es difícil saber cómo les va\./);
});

test('la cifra y las puertas crecen por la escala de letras, a peso 500', () => {
  const css = /<style>([\s\S]*?)<\/style>/.exec(portada)?.[1] ?? '';
  const reglas = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [(m[1] ?? '').trim(), m[2] ?? '']);
  const de = (clase) => reglas.filter(([s]) => new RegExp(`\\.${clase}\\b(?![-\\w])(?!\\s+span)`).test(s)).map(([, cuerpo]) => cuerpo);
  for (const clase of ['cifra-num', 'cifra-tx', 'puerta-nombre']) {
    const cuerpos = de(clase);
    assert.ok(cuerpos.length > 0, `falta .${clase}`);
    const tamanos = cuerpos.flatMap((c) => [...c.matchAll(/font-size:([^;]+)/g)].map((m) => (m[1] ?? '').trim()));
    assert.ok(tamanos.length > 0 && tamanos.every((t) => /^var\(--letra-[a-z0-9-]+\)$/.test(t)), `.${clase}: ${tamanos.join(', ')}`);
    assert.ok(cuerpos.some((c) => /font-weight:500/.test(c)) && !cuerpos.some((c) => /font-weight:(?!500)/.test(c)), `.${clase} va a peso 500`);
  }
  assert.ok(de('cifra-num').every((c) => !/font-size/.test(c) || /var\(--letra-portada\)/.test(c)), 'la cifra llega como máximo a --letra-portada');
  assert.ok(de('cifra-tx').concat(de('puerta-nombre')).every((c) => !/font-size/.test(c) || /var\(--letra-titulo-[23]\)/.test(c)));
});

// ---------- Los gráficos: el ámbar puro no va sobre claro ----------

test('en el flujo de cada sol, ninguna parte se pinta de ámbar puro ni con un tono de texto o de borde oscuro', () => {
  const flujo = leer('src/components/Flujo.astro');
  const tonos = [...flujo.matchAll(/tono:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.ok(tonos.length >= 8);
  assert.deepEqual(tonos.filter((t) => ['ambar', 'texto-2', 'texto-3', 'borde-oscuro'].includes(t ?? '')), []);
  // Cada relleno llega a 3 a 1 sobre el fondo de su sección.
  const hex = colores();
  const bajos = [...new Set(tonos)].map((t) => [t, contraste(hex(`--${t}`), hex('--superficie'))]).filter(([, c]) => c < 3)
    .map(([t, c]) => `--${t}: ${c.toFixed(2)} a 1`);
  assert.deepEqual(bajos, []);
});

test('la barra de la primera columna de Modulos y el hilo de la sede Norte no usan el ámbar puro', () => {
  assert.doesNotMatch(leer('src/components/Modulos.astro'), /\.mini-col--primera i\s*\{[^}]*var\(--ambar\)/);
  assert.doesNotMatch(leer('public/estilos.css'), /\.hilo--norte\s*\{[^}]*var\(--ambar\)/);
});
