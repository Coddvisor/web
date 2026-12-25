// Los montos de las herramientas gratis (public/herramientas/montos.js): cómo se lee lo escrito, cómo
// se escribe en soles y el número grande que cuenta hasta su valor. Es la única copia: antes cada
// herramienta tenía la suya, y la misma falla apareció tres veces (#135).
//
// Aquí se prueba que siga siendo una sola: que las cuentas usen esas piezas y no otras, que ningún
// archivo de herramientas traiga las huellas de las copias de antes, que cada página cargue montos.js
// antes que lo que lo usa, y que si no llega, la persona lea «No cargó la cuenta», como cuando no llega
// la cuenta misma. La de las huellas es una red, no un juez, como la guardia de valores fijos: una copia
// escrita de otra forma la atrapa la revisión del cambio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { minimas, pensiones, costo, periodos } from '../src/datos/laboral.ts';
import { tasasIgv } from '../src/datos/igv.ts';
import { vender } from '../src/datos/vender.ts';
import { plato } from '../src/datos/costo-de-un-plato.ts';
import { cargar, paginaFalsa } from './pagina-falsa.mjs';

const CARPETA = new URL('../public/herramientas/', import.meta.url);
const PAGINAS = new URL('../src/pages/herramientas/', import.meta.url);
const programa = (archivo) => readFileSync(new URL(archivo, CARPETA), 'utf8');
const programas = readdirSync(CARPETA).filter((a) => a.endsWith('.js'));

// Las cuatro cuentas, tal cual las recibe el navegador: después de montos.js, como en cada página.
const w = cargar(['montos.js', 'igv-cuenta.js', 'laboral.js', 'cuenta-del-dia.js', 'inventario-cuenta.js'], { CODDVISOR_MINIMAS: minimas, CODDVISOR_TASAS_IGV: tasasIgv });
const { CoddvisorMontos: M, CoddvisorIgv: I, CoddvisorLaboral: L, CoddvisorCuentaDelDia: C, CoddvisorInventario: V } = w;

test('la regla de la coma decimal: es de miles solo si la siguen grupos de tres cifras', () => {
  const casos = [
    ['1,500', '1500'], ['1,500.50', '1500.50'], ['15,000.00', '15000.00'], ['1,234,567.89', '1234567.89'],
    ['12,50', '12.50'], ['1500,50', '1500.50'], ['150,00', '150.00'], ['1,5', '1.5'], ['0,01', '0.01'],
    // Cuatro cifras antes de la coma no es una coma de miles: «1,500,500» sí lo sería.
    ['1500,500', '1500.500'], ['118', '118'], ['25.90', '25.90'],
  ];
  for (const [escrito, leido] of casos) assert.equal(M.conPunto(escrito), leido, escrito);
  // El símbolo se quita antes que los espacios, y su punto solo si va pegado a la barra.
  for (const [escrito, leido] of [['S/. 1,500.50', '1,500.50'], ['S/ .50', '.50'], ['  s / 12,50 ', '12,50'], ['−S/ 10', '−S/10'], ['1 500', '1500']]) {
    assert.equal(M.sinSimbolo(escrito), leido, escrito);
  }
  assert.equal(M.centimos('S/ 1,500.50'), 150050);
  assert.equal(M.centimos('1500,50'), 150050);
  assert.equal(M.soles(123450), 'S/ 1,234.50');
  assert.equal(M.numero(4166), '41.66');
  // La forma corta, la de la etiqueta de la asignación familiar: sin decimales solo si son cero.
  for (const [centimos, escrito] of [[12300, 'S/ 123'], [12350, 'S/ 123.50'], [123000, 'S/ 1,230'], [11305, 'S/ 113.05'], [0, 'S/ 0']]) {
    assert.equal(M.solesCortos(centimos), escrito, String(centimos));
  }
});

test('el IGV, las laborales y el inventario usan las piezas de montos.js, no una copia', () => {
  // La misma función, no una igual: si alguien la cambia en montos.js, cambia en todas.
  for (const [nombre, pieza, de] of [
    ['I.centimos', I.centimos, M.centimos], ['L.centimos', L.centimos, M.centimos],
    ['I.numero', I.numero, M.numero], ['L.numero', L.numero, M.numero],
    ['I.soles', I.soles, M.soles], ['L.soles', L.soles, M.soles], ['V.soles', V.soles, M.soles],
    ['L.solesCortos', L.solesCortos, M.solesCortos],
    ['L.contar', L.contar, M.contar], ['L.escribir', L.escribir, M.escribir],
  ]) assert.equal(pieza, de, `${nombre} debe ser la de montos.js`);
  // El cierre de caja y el inventario deciden lo suyo (el signo, el vacío, lo estricto), con la misma coma.
  for (const [escrito, centimos] of [['1,500', 150000], ['12,50', 1250], ['1,234.50', 123450], ['0,01', 1]]) {
    assert.equal(M.centimos(escrito), centimos, `montos.js: ${escrito}`);
    assert.equal(C.centimos(escrito), centimos, `cierre de caja: ${escrito}`);
    assert.equal(V.centimos(escrito), centimos, `inventario: ${escrito}`);
  }
  assert.equal(C.soles(-1050), '− S/ 10.50', 'el cierre pone «− S/» a lo negativo');
});

test('ningún otro archivo de herramientas trae las huellas de las copias de antes', () => {
  // La huella de cada pieza en el texto del programa, escrita como estaban las copias o parecido:
  // - la coma: «{1,3}(,\d{3})», también con «(?:» o con «[0-9]»;
  // - los soles: las dos cifras decimales de toLocaleString (una fecha con toLocaleString no es copia);
  // - el número que contaba hasta su valor: su ficha (WeakMap), su reloj, su curva y sus 450 milésimas.
  //   Ya no existe en ningún archivo, tampoco en montos.js: la cifra se escribe de una vez (la calma).
  const huellas = [
    ['la regla del «S/» de delante', /\^(?:\\s\*)?s(?:\\s\*)?\\\//],
    ['la regla de la coma decimal', /\{1,3\}\((?:\?:)?,(?:\\d|\[0-9\])\{3\}\)/],
    ['el formato de soles', /minimumFractionDigits/],
  ];
  const cuentaAnimada = /performance\.now\(|new WeakMap|Math\.pow\(1 - |\/ 450\b/;
  for (const archivo of programas.filter((a) => a !== 'montos.js')) {
    for (const [pieza, huella] of huellas) {
      assert.doesNotMatch(programa(archivo), huella, `${archivo} parece traer su propia copia: ${pieza}. Use la de montos.js.`);
    }
  }
  // Y montos.js sí las tiene: si cambia su forma de escribirlas, esta prueba se ajusta, no se queda sin revisar nada.
  for (const [pieza, huella] of huellas) assert.match(programa('montos.js'), huella, `montos.js: ${pieza}`);
  for (const archivo of programas) assert.doesNotMatch(programa(archivo), cuentaAnimada, `${archivo}: el número grande no cuenta hasta su valor`);
});

test('cada página carga montos.js antes que todo programa que lo usa, y los dos con «defer»', () => {
  const usan = new Set(programas.filter((a) => a !== 'montos.js' && /CoddvisorMontos/.test(programa(a))));
  for (const cuenta of ['igv-cuenta.js', 'laboral.js', 'cuenta-del-dia.js', 'inventario-cuenta.js', 'cuanto-gano-cuenta.js']) assert.ok(usan.has(cuenta), cuenta);
  const revisadas = [];
  // Todas las páginas, también las de una subcarpeta.
  for (const pagina of readdirSync(PAGINAS, { recursive: true }).filter((a) => String(a).endsWith('.astro'))) {
    const html = readFileSync(new URL(String(pagina), PAGINAS), 'utf8');
    // Los programas de la página, en su orden. Con «defer», el navegador los corre en ese orden después de
    // leer la página. Con «async» o sin «defer», el orden ya no está asegurado: montos.js podría llegar tarde.
    const programasDe = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => {
      const archivo = m[0].match(/\/herramientas\/([\w-]+\.js)/);
      return archivo && { archivo: archivo[1], defer: /\sdefer\b/.test(m[0]) && !/\sasync\b/.test(m[0]) };
    }).filter(Boolean);
    const orden = programasDe.map((x) => x.archivo);
    const primero = orden.findIndex((a) => usan.has(a));
    if (primero < 0) continue;
    revisadas.push(String(pagina));
    const montos = orden.indexOf('montos.js');
    assert.ok(montos >= 0 && montos < primero, `${pagina} debe cargar montos.js antes que ${orden[primero]}. Hoy: ${orden.join(', ')}`);
    for (const x of programasDe.filter((y) => y.archivo === 'montos.js' || usan.has(y.archivo))) {
      assert.ok(x.defer, `${pagina}: ${x.archivo} debe llevar «defer» y no «async», para que corra en su orden`);
    }
  }
  assert.ok(revisadas.length >= 7, `las siete herramientas: ${revisadas.join(', ')}`);
});

// Lo mínimo para abrir cada herramienta en la página falsa: sus programas en el orden de la página, su
// formulario, el nombre con que se registra su cuenta y dónde dice que no cargó. La gratificación y la
// CTS llevan además su período, que la página les pasa (window.CODDVISOR_PERIODO): sin él tampoco abren.
const NO_CARGO = 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.';
const HERRAMIENTAS = [
  { nombre: 'IGV', archivos: ['montos.js', 'igv-cuenta.js', 'igv.js'], formulario: 'igv', cuenta: 'CoddvisorIgv', dice: ['frase', NO_CARGO] },
  { nombre: 'gratificación', archivos: ['montos.js', 'laboral.js', 'gratificacion.js'], formulario: 'grati', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO], periodo: periodos.gratificacion },
  { nombre: 'vacaciones', archivos: ['montos.js', 'laboral.js', 'vacaciones.js'], formulario: 'vaca', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO] },
  { nombre: 'CTS', archivos: ['montos.js', 'laboral.js', 'cts.js'], formulario: 'cts', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO], periodo: periodos.cts },
  { nombre: 'costo real', archivos: ['montos.js', 'laboral.js', 'costo-real.js'], formulario: 'costo', cuenta: 'CoddvisorLaboral', dice: ['frase', NO_CARGO] },
  { nombre: 'cierre de caja', archivos: ['montos.js', 'cuenta-del-dia.js', 'cierre-de-caja.js'], formulario: 'cierre', cuenta: 'CoddvisorCuentaDelDia', dice: ['veredicto', 'No cargó la cuenta'] },
  { nombre: 'inventario', archivos: ['montos.js', 'inventario-cuenta.js', 'inventario.js'], formulario: 'inventario', cuenta: 'CoddvisorInventario', dice: ['veredicto', 'No cargó la cuenta'] },
  // La ganancia del mes toma el lector y los soles de la cuenta del día: sin montos.js, ninguna de las dos se registra.
  { nombre: 'ganancia del mes', archivos: ['montos.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js', 'cuanto-gano.js'], formulario: 'gano', cuenta: 'CoddvisorGanancia', dice: ['veredicto', 'No cargó la cuenta'] },
  // El precio toma el lector de la ganancia del mes y el IGV de su calculadora: sin montos.js, ninguna se registra.
  { nombre: 'precio y margen', archivos: ['montos.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js', 'igv-cuenta.js', 'precio-y-margen-cuenta.js', 'precio-y-margen.js'], formulario: 'precio', cuenta: 'CoddvisorPrecio', dice: ['veredicto', 'No cargó la cuenta'] },
  // ¿Cuánto debo vender? toma el lector de la ganancia del mes; la página le deja sus textos en CODDVISOR_VENDER.
  { nombre: 'cuánto debo vender', archivos: ['montos.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js', 'cuanto-debo-vender-cuenta.js', 'cuanto-debo-vender.js'], formulario: 'vender', cuenta: 'CoddvisorVender', dice: ['veredicto', 'No cargó la cuenta'], ventana: { CODDVISOR_VENDER: { enlace: 'https://www.coddvisor.com/herramientas/cuanto-debo-vender/?de=compartido', imagen: vender.imagen, whatsapp: vender.whatsapp } } },
  // El costo de un plato lee y escribe los montos con montos.js; la página le deja sus unidades y topes en CODDVISOR_PLATO.
  { nombre: 'costo de un plato', archivos: ['montos.js', 'costo-de-un-plato-cuenta.js', 'costo-de-un-plato.js'], formulario: 'plato', cuenta: 'CoddvisorPlato', dice: ['veredicto', 'No cargó la cuenta'], ventana: { CODDVISOR_PLATO: plato } },
];
const abrir = (h, archivos) => paginaFalsa({ archivos, formulario: h.formulario, hoy: '2026-11-28T10:00:00',
  ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_TASAS_IGV: tasasIgv, CODDVISOR_COSTO: { pensiones, costo }, ...(h.periodo ? { CODDVISOR_PERIODO: h.periodo } : {}), ...(h.ventana || {}) } });
// Lo que pintó la página, elemento por elemento, y lo que guardó en el navegador.
const pintado = (p) => ({
  elementos: Object.fromEntries([...p.elementos].map(([k, e]) => [k, [e.textContent, e.innerHTML, e.hidden, e.disabled,
    e.checked, e.value, JSON.stringify(e.style), JSON.stringify(e.atributos), [...e.clases].sort().join(' ')]])),
  guardado: JSON.stringify(p.guardado.datos),
});

test('si montos.js no llega, cada herramienta dice «No cargó la cuenta», igual que si no llega su cuenta', () => {
  for (const h of HERRAMIENTAS) {
    const [, archivo] = h.archivos;
    const sinMontos = abrir(h, h.archivos.filter((a) => a !== 'montos.js'));
    assert.equal(sinMontos.r(h.dice[0]), h.dice[1], `${h.nombre} sin montos.js`);
    assert.equal(sinMontos.window[h.cuenta], undefined, `${h.nombre}: sin montos.js, ${archivo} no se registra, ni a medias`);
    assert.deepEqual(pintado(sinMontos), pintado(abrir(h, h.archivos.filter((a) => a !== archivo))), `${h.nombre}: lo mismo que sin ${archivo}`);
    // Con montos.js, la misma página abre, registra su cuenta y no dice que no cargó: lo de arriba no pasa por casualidad.
    const con = abrir(h, h.archivos);
    assert.equal(typeof con.window[h.cuenta], 'object', `${h.nombre} con montos.js`);
    assert.notEqual(con.r(h.dice[0]), h.dice[1], `${h.nombre} con montos.js`);
  }
});

test('el número grande escribe con la forma que le dan, de una vez, y un texto lo reemplaza', () => {
  // La calma (guía de marca, versión 6): el número no cuenta hasta su valor. Aunque la persona no haya
  // pedido menos movimiento (animar: true), la cifra a la vista es la final desde el primer cuadro.
  const p = paginaFalsa({ archivos: ['montos.js', 'cuenta-del-dia.js'], formulario: 'prueba', animar: true });
  const { CoddvisorMontos: m, CoddvisorCuentaDelDia: cierre } = p.window;
  const grande = p.de('[data-r="grande"]');
  m.contar(grande, 0);
  assert.equal(grande.textContent, 'S/ 0.00');
  // El cierre de caja escribe con su forma: lo negativo lleva «− S/».
  m.contar(grande, -1050, cierre.soles);
  assert.equal(grande.textContent, '− S/ 10.50', 'sin esperar ningún cuadro');
  m.contar(grande, 500000);
  assert.equal(grande.textContent, 'S/ 5,000.00');
  // Un texto toma el número, y nada que haya quedado pendiente escribe encima.
  m.escribir(grande, '—');
  p.avanzar(1000);
  assert.equal(grande.textContent, '—');
});
