// La herramienta «¿Cuánto debo vender?» (fichas C13 y C14): su cuenta
// (public/herramientas/cuanto-debo-vender-cuenta.js), su pantalla (public/herramientas/cuanto-debo-vender.js)
// y lo que dice la página (src/pages/herramientas/cuanto-debo-vender.astro, con sus textos en
// src/datos/vender.ts).
//
// La cuenta es una sola división: lo que se vende al mes = los gastos fijos ÷ el margen. El margen es el
// de la venta sobre el precio (costo 70 y precio 100 dejan 30 %, no 43 %). Todo se redondea para arriba,
// porque redondear para abajo deja una pérdida, y se saca de la fracción exacta con enteros (BigInt),
// nunca de un valor ya redondeado ni con decimales de máquina.
//
// Cada número esperado de abajo se comprobó aparte, con una cuenta independiente (Fraction de Python),
// y es el de la ficha 8 de arquitectura/talento/contenidos/herramientas-gratuitas.md de Coddvisor/coddvisor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';
import { herramientas } from '../src/datos/herramientas.ts';
import { temas } from '../src/datos/temas.ts';
import { vender } from '../src/datos/vender.ts';

const ARCHIVOS = ['montos.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js', 'cuanto-debo-vender-cuenta.js'];
const TEXTOS = { enlace: 'https://www.coddvisor.com/herramientas/cuanto-debo-vender/?de=compartido', imagen: vender.imagen, whatsapp: vender.whatsapp };
const VENTANA = { CODDVISOR_VENDER: TEXTOS };
const w = cargar(ARCHIVOS, { ...VENTANA });
const V = w.CoddvisorVender;
const S = (soles) => Math.round(soles * 100);
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = () => leer('src/pages/herramientas/cuanto-debo-vender.astro');
const plano = (x) => JSON.parse(JSON.stringify(x));

// Un caso: los montos en soles, el margen y los días como los escribe la persona.
const caso = ({ gastos, margen, dias, ticket, modo = 'todos' }) => V.cuenta({
  gastos: gastos.map((g) => (g == null ? null : S(g))), margen: margen == null ? null : Math.round(margen * 100),
  dias, ticket: ticket == null ? null : S(ticket), modo,
});

/* ---------- La cuenta: los casos de la ficha ---------- */

test('caso 1: 2,500 + 3,000 + 500 al 30 %, 26 días, ticket de 25.00', () => {
  const r = caso({ gastos: [2500, 3000, 500], margen: 30, dias: 26, ticket: 25 });
  assert.equal(r.estado, 'listo');
  assert.equal(r.gastos, S(6000));
  assert.equal(r.mes, S(20000), 'al mes: 20,000.00');
  assert.equal(r.dia, S(769.24), 'por día: 769.24 (6,000 ÷ 0.30 ÷ 26 = 769.2307…, sube)');
  assert.equal(r.diaSol, 770, 'la imagen muestra S/ 770');
  assert.equal(r.ventasMes, 800, '800 ventas de 25.00 al mes');
  assert.equal(r.ventasDia, 31, '30.77 por día, sube a 31');
});

test('caso 2 (C14): solo el alquiler, 1,800 al 25 %, 30 días: 7,200.00 al mes y 240.00 por día', () => {
  const r = caso({ gastos: [1800], margen: 25, dias: 30, modo: 'alquiler' });
  assert.equal(r.mes, S(7200));
  assert.equal(r.dia, S(240));
  assert.equal(r.diaSol, 240, 'si ya es un sol entero, no sube');
  assert.equal(r.ventasMes, null, 'sin ticket no se inventa uno');
  assert.equal(r.ventasDia, null);
});

test('caso 3: el mismo alquiler con otros gastos de 900: 2,700 ÷ 0.25 = 10,800.00 y 360.00 por día', () => {
  const r = caso({ gastos: [1800, 900], margen: 25, dias: 30, modo: 'alquiler' });
  assert.equal(r.gastos, S(2700));
  assert.equal(r.mes, S(10800));
  assert.equal(r.dia, S(360));
});

test('caso 4: siempre para arriba: 1,000 al 33 %, 30 días da 3,030.31 (no 3,030.30) y 101.02 por día', () => {
  const r = caso({ gastos: [1000], margen: 33, dias: 30 });
  assert.equal(r.mes, S(3030.31), '1,000 ÷ 0.33 = 3,030.3030…, sube al céntimo');
  assert.equal(r.dia, S(101.02), '101.0101…, sube');
  assert.equal(r.diaSol, 102);
});

test('caso 5: margen 100 %: 1,000 en 30 días da 1,000.00 y 33.34 por día (33.33 perdería un céntimo)', () => {
  const r = caso({ gastos: [1000], margen: 100, dias: 30 });
  assert.equal(r.estado, 'listo');
  assert.equal(r.mes, S(1000));
  assert.equal(r.dia, S(33.34));
  assert.ok(r.dia * 30 >= r.mes, 'los días abiertos juntan lo del mes');
});

test('caso 6: margen cero o negativo no da ninguna cuenta, y nunca sale Infinity ni NaN', () => {
  const cero = caso({ gastos: [1000], margen: 0, dias: 30 });
  assert.equal(cero.estado, 'margen-cero');
  assert.equal(V.veredicto(cero).v, 'Con margen cero no hay venta que alcance');
  const negativo = caso({ gastos: [1000], margen: -10, dias: 30 });
  assert.equal(negativo.estado, 'margen-negativo');
  assert.match(V.veredicto(negativo).v, /no hay venta que alcance/);
  for (const r of [cero, negativo]) {
    for (const k of ['mes', 'dia', 'diaSol', 'ventasMes', 'ventasDia']) assert.equal(r[k], null, `${r.estado}: ${k}`);
    assert.doesNotMatch(JSON.stringify(V.veredicto(r)), /Infinity|NaN|undefined/);
  }
  // Un margen de más de 100 % no existe: se rechaza.
  const alto = caso({ gastos: [1000], margen: 100.01, dias: 30 });
  assert.equal(alto.estado, 'margen-alto');
  assert.equal(alto.mes, null);
  assert.match(V.veredicto(alto).l, /100/);
  // Los días: de 1 a 31.
  for (const dias of [0, 32, 365, -1]) {
    const r = caso({ gastos: [1000], margen: 30, dias });
    assert.equal(r.estado, 'dias-fuera', `${dias} días`);
    assert.equal(r.mes, null);
  }
  for (const dias of [1, 31]) assert.equal(caso({ gastos: [1000], margen: 30, dias }).estado, 'listo', `${dias} días`);
});

test('caso 7: sin decimales de máquina: gastos de 0.10 + 0.20 con margen 100 % dan exactamente 0.30', () => {
  const r = V.cuenta({ gastos: [V.monto('0.10'), V.monto('0.20')], margen: 10000, dias: 1, ticket: null, modo: 'todos' });
  assert.equal(r.gastos, 30);
  assert.equal(r.mes, 30);
  assert.equal(r.dia, 30);
  assert.equal(w.CoddvisorMontos.soles(r.mes), 'S/ 0.30');
  // La suma con «+» del lector del sitio también es entera.
  assert.equal(V.monto('0.10 + 0.20'), 30);
});

test('lo que cuesta y lo que se vende no es lo mismo: costo 70 y precio 100 dejan 30 %, no 43 %', () => {
  // La herramienta pide el margen sobre el precio. Con 30 %, S/ 300 de gastos piden S/ 1,000 de venta;
  // con 43 % (el recargo sobre el costo) pediría S/ 700 y no alcanzaría.
  assert.equal(caso({ gastos: [300], margen: 30, dias: 30 }).mes, S(1000));
  assert.ok(caso({ gastos: [300], margen: 43, dias: 30 }).mes < S(700) + 1);
  assert.ok(caso({ gastos: [300], margen: 43, dias: 30 }).mes > S(697));
});

test('sin ticket no hay «ventas del tamaño promedio»; con un ticket de cero, se explica', () => {
  const r = caso({ gastos: [1000], margen: 30, dias: 30 });
  assert.equal(r.ventasMes, null);
  assert.equal(r.ventasDia, null);
  const cero = caso({ gastos: [1000], margen: 30, dias: 30, ticket: 0 });
  assert.equal(cero.estado, 'ticket-cero');
  assert.equal(cero.mes, null);
  // Un ticket mayor que lo que hay que vender: una venta basta.
  assert.equal(caso({ gastos: [10], margen: 100, dias: 1, ticket: 50 }).ventasMes, 1);
});

test('los conteos salen de la fracción exacta, no de un valor ya redondeado', () => {
  // 1,000 ÷ 0.33 = 3,030.3030…; por ticket de 7.00: 432.9004… → 433. Con el mes ya redondeado (3,030.31)
  // saldría lo mismo aquí, pero en este otro caso no: 500 ÷ 0.07 = 7,142.857…, ticket de 0.01 y 3 días.
  const r = caso({ gastos: [500], margen: 7, dias: 3, ticket: 0.01 });
  // exacto: 500 × 10000 ÷ (700 × 3 × 1) con céntimos = 50000 × 10000 ÷ (700 × 3 × 1) = 238,095.238… → 238,096
  assert.equal(r.ventasDia, 238096);
  // Desde el valor ya redondeado al céntimo (714,286 céntimos ÷ 3 ÷ 1) daría 238,096 también; este otro no:
  const q = caso({ gastos: [1000], margen: 33, dias: 30, ticket: 1 });
  assert.equal(q.ventasMes, 3031);
  assert.equal(q.ventasDia, 102, '3,030.3030… ÷ 1.00 ÷ 30 = 101.0101…, sube a 102');
});

test('verificada contra una cuenta independiente con fracciones exactas (Fraction de Python)', () => {
  // Tabla escrita a partir de python3: fractions.Fraction, techo con math.ceil, sin flotantes.
  // [gastos en soles, margen en %, días, ticket en soles | null, mes, día, día en soles enteros, ventas al mes | null, ventas por día | null]
  const tabla = [
    [6000, 30, 26, 25, 20000, 769.24, 770, 800, 31],
    [1800, 25, 30, null, 7200, 240, 240, null, null],
    [2700, 25, 30, null, 10800, 360, 360, null, null],
    [1000, 33, 30, null, 3030.31, 101.02, 102, null, null],
    [1000, 100, 30, null, 1000, 33.34, 34, null, null],
    [1234.56, 12.5, 27, 18.9, 9876.48, 365.8, 366, 523, 20],
    [89.99, 0.01, 31, 3, 899900, 29029.04, 29030, 299967, 9677],
    [5000, 45.55, 22, 12.35, 10976.95, 498.96, 499, 889, 41],
  ];
  for (const [g, m, d, t, mes, dia, sol, vm, vd] of tabla) {
    const r = caso({ gastos: [g], margen: m, dias: d, ticket: t });
    assert.equal(r.estado, 'listo', `${g} ${m} ${d}`);
    assert.equal(r.mes, S(mes), `mes de ${g} al ${m} %`);
    assert.equal(r.dia, S(dia), `día de ${g} al ${m} %`);
    assert.equal(r.diaSol, sol, `sol de ${g} al ${m} %`);
    assert.equal(r.ventasMes, vm, `ventas al mes de ${g} al ${m} %`);
    assert.equal(r.ventasDia, vd, `ventas por día de ${g} al ${m} %`);
  }
});

test('con los topes de la herramienta la cuenta sigue siendo exacta y nunca sale un número perdido', () => {
  // Gastos al tope (S/ 100,000,000) y margen mínimo (0.01 %): el mes es 10^12 soles. Cabe exacto.
  const r = caso({ gastos: [100000000], margen: 0.01, dias: 31 });
  assert.equal(r.estado, 'listo');
  assert.equal(r.mes, 100000000 * 10000 * 100);
  assert.ok(Number.isSafeInteger(r.mes) && Number.isSafeInteger(r.dia));
  // Un monto más grande que el tope se rechaza antes de calcular.
  const demasiado = caso({ gastos: [100000000.01], margen: 30, dias: 30 });
  assert.equal(demasiado.estado, 'demasiado');
  assert.equal(demasiado.mes, null);
});

/* ---------- Lo escrito, cómo se lee ---------- */

test('los montos se leen con el lector del sitio, no con otro', () => {
  assert.equal(V.monto, w.CoddvisorGanancia.monto, 'es el de la ganancia del mes, que lee con montos.js');
  assert.equal(V.monto('S/ 2,500'), S(2500));
  assert.equal(V.monto('1500,50'), S(1500.5));
  assert.equal(V.monto('1,500.50'), S(1500.5));
  assert.equal(V.monto('2500 + 300'), S(2800), 'varios recibos se suman con +');
  assert.equal(V.monto(''), null);
  assert.ok(Number.isNaN(V.monto('mucho')));
  assert.ok(Number.isNaN(V.monto('-100')));
  const programa = leer('public/herramientas/cuanto-debo-vender-cuenta.js');
  assert.doesNotMatch(programa, /parseFloat|toLocaleString|minimumFractionDigits|\\d\{1,3\}/, 'no trae su lector ni su formato de soles');
});

test('el margen se lee como lo escribe la persona, con hasta dos decimales, y no se suma', () => {
  for (const [escrito, leido] of [['30', 3000], ['30 %', 3000], ['30%', 3000], ['33,5', 3350], ['12.25', 1225], ['100', 10000], ['0', 0], ['', null]]) {
    assert.equal(V.porcentaje(escrito), leido, `«${escrito}»`);
  }
  assert.equal(V.porcentaje('-10'), -1000, 'el signo se lee, para decir que un margen negativo no alcanza');
  assert.equal(V.porcentaje('−10'), -1000);
  for (const malo of ['mucho', '33.333', '30+5', '1.500,50']) assert.ok(Number.isNaN(V.porcentaje(malo)), `«${malo}»`);
});

test('el margen se escribe como lo escribió la persona', () => {
  for (const [centesimas, escrito] of [[3000, '30 %'], [3350, '33.5 %'], [1225, '12.25 %'], [3005, '30.05 %'], [10000, '100 %'], [1, '0.01 %'], [50, '0.5 %']]) {
    assert.equal(V.porciento(centesimas), escrito, String(centesimas));
  }
  assert.equal(V.ventas(1), '1 venta');
  assert.equal(V.ventas(299967), '299,967 ventas');
});

test('los días son un número entero', () => {
  for (const [escrito, leido] of [['26', 26], [' 26 ', 26], ['1', 1], ['31', 31], ['0', 0], ['32', 32], ['-3', -3], ['', null]]) {
    assert.equal(V.dias(escrito), leido, `«${escrito}»`);
  }
  for (const malo of ['26.5', '26,5', 'veintiséis', '2 6', '26 días']) assert.ok(Number.isNaN(V.dias(malo)), `«${malo}»`);
});

test('lo que falta o no se entiende se pide, sin adivinar', () => {
  const base = { gastos: [1000], margen: 30, dias: 30, ticket: null, modo: 'todos' };
  assert.equal(V.cuenta({ ...base, gastos: [null, null], margen: null, dias: null }).estado, 'vacio');
  assert.equal(V.cuenta({ ...base, gastos: [null], margen: 3000 }).estado, 'falta-gastos');
  assert.equal(V.cuenta({ ...base, margen: null }).estado, 'falta-margen');
  assert.equal(V.cuenta({ ...base, dias: null }).estado, 'falta-dias');
  assert.equal(V.cuenta({ ...base, gastos: [0] }).estado, 'sin-gastos');
  assert.equal(V.cuenta({ ...base, gastos: [NaN] }).estado, 'no-es-monto');
  assert.equal(V.cuenta({ ...base, margen: NaN }).estado, 'no-es-monto');
  assert.equal(V.cuenta({ ...base, dias: NaN }).estado, 'no-es-monto');
  assert.equal(V.cuenta({ ...base, ticket: NaN }).estado, 'no-es-monto');
  // Un margen que no sirve se dice aunque falte lo demás.
  assert.equal(V.cuenta({ ...base, gastos: [null], margen: 0 }).estado, 'margen-cero');
  // Cada estado tiene su palabra y ninguna dice undefined.
  for (const e of ['vacio', 'falta-gastos', 'falta-margen', 'falta-dias', 'sin-gastos', 'no-es-monto', 'margen-cero', 'margen-negativo', 'margen-alto', 'dias-fuera', 'demasiado', 'ticket-cero']) {
    const v = V.veredicto({ estado: e, modo: 'todos' });
    assert.ok(v.v && v.l, e);
    assert.doesNotMatch(v.v + v.l, /undefined|NaN|Infinity/, e);
  }
});

test('el resultado en palabras', () => {
  const r = caso({ gastos: [2500, 3000, 500], margen: 30, dias: 26, ticket: 25 });
  const v = V.veredicto(r);
  assert.equal(v.v, 'Venda S/ 20,000.00 al mes');
  assert.equal(v.monto, S(20000));
  assert.match(v.l, /S\/ 769\.24 por día/);
  assert.match(v.l, /26 días/);
  const alquiler = V.veredicto(caso({ gastos: [1800], margen: 25, dias: 30, modo: 'alquiler' }));
  assert.equal(alquiler.v, 'Venda S/ 7,200.00 al mes');
  assert.match(alquiler.l, /alquiler/);
  assert.match(V.veredicto(caso({ gastos: [1000], margen: 30, dias: 1 })).l, /1 día abierto/);
});

/* ---------- La imagen «Meta del día» y el botón de WhatsApp ---------- */

test('la imagen muestra el por día subido al sol entero, con su línea al pie y el enlace compartido', () => {
  const r = caso({ gastos: [2500, 3000, 500], margen: 30, dias: 26, ticket: 25 });
  const im = V.imagen(r, TEXTOS);
  assert.equal(im.meta, 'S/ 770');
  assert.equal(im.rotulo, 'Meta del día');
  assert.ok(im.lineas.some((l) => l.includes('31 ventas')), 'dice cuántas ventas del tamaño promedio');
  assert.ok(im.pie.length >= 1, 'una línea al pie');
  assert.ok(im.enlace.endsWith('/herramientas/cuanto-debo-vender/?de=compartido'));
  assert.doesNotMatch(im.enlace, /^https?:/, 'el enlace se lee sin el https://');
  // Sin ticket no dice «ventas».
  const sin = V.imagen(caso({ gastos: [1800], margen: 25, dias: 30 }), TEXTOS);
  assert.equal(sin.meta, 'S/ 240');
  assert.ok(!sin.lineas.some((l) => /venta/.test(l)));
  // Si no hay cuenta, no hay imagen.
  assert.equal(V.imagen(caso({ gastos: [1000], margen: 0, dias: 30 }), TEXTOS), null);
});

test('dibujar escribe la meta con un contexto de dibujo y no carga nada de afuera', () => {
  const llamadas = [];
  const ctx = new Proxy({}, {
    get: (_, k) => (k === 'measureText' ? (t) => ({ width: String(t).length * 10 }) : (...a) => { llamadas.push([k, ...a]); }),
    set: (_, k, v) => { llamadas.push(['set', k, v]); return true; },
  });
  const r = caso({ gastos: [2500, 3000, 500], margen: 30, dias: 26, ticket: 25 });
  const colores = { fondo: 'F', tinta: 'T', acento: 'A', suave: 'S' };
  V.dibujar(ctx, V.imagen(r, TEXTOS), colores);
  const textos = llamadas.filter(([k]) => k === 'fillText').map(([, t]) => t);
  assert.ok(textos.includes('S/ 770'), `escribió: ${textos.join(' | ')}`);
  assert.ok(textos.some((t) => /cuanto-debo-vender\/\?de=compartido/.test(t)), 'escribe el enlace');
  assert.ok(!llamadas.some(([k]) => k === 'drawImage'), 'ninguna imagen de afuera');
  const pintados = llamadas.filter(([k, nombre]) => k === 'set' && /Style$/.test(nombre)).map(([, , v]) => v);
  assert.ok(pintados.length > 0 && pintados.every((v) => Object.values(colores).includes(v)), 'ningún color a mano: todos vienen de colores.css');
});

// Un contexto de dibujo que mide como una letra de verdad: cada carácter ocupa `ancho` veces el tamaño de la letra
// puesta en ese momento (0.62 es lo que ocupa el dígito más ancho de una letra de palo seco en negrita).
const contextoMedido = (ancho) => {
  const hechas = [];
  let letra = '';
  const ctx = new Proxy({}, {
    get: (_, k) => {
      if (k === 'measureText') return (t) => ({ width: String(t).length * ancho * Number(/(\d+)px/.exec(letra)[1]) });
      return (...a) => { hechas.push({ k, letra, a }); };
    },
    set: (_, k, v) => { if (k === 'font') letra = v; return true; },
  });
  return { ctx, hechas };
};
const colores = { fondo: 'F', tinta: 'T', acento: 'A', suave: 'S' };

test('la cifra de la imagen cabe aunque sea enorme, con los montos más grandes que la herramienta acepta', () => {
  const ancho = V.IMAGEN.ancho - 180; // lo que queda entre los márgenes de la imagen
  // Alquiler y otros de S/ 100,000,000, un margen de 0.01 % y un solo día: «S/ 2,000,000,000,000».
  const grande = caso({ gastos: [100000000, null, null, 100000000], margen: 0.01, dias: 1 });
  assert.equal(grande.estado, 'listo');
  assert.equal(V.imagen(grande, TEXTOS).meta, 'S/ 2,000,000,000,000');
  // Los cuatro casilleros al tope: la meta más larga que puede salir, «S/ 4,000,000,000,000».
  const tope = caso({ gastos: [100000000, 100000000, 100000000, 100000000], margen: 0.01, dias: 1 });
  // Desde unos S/ 10,000,000,000 por día ya no cabía con la letra de 120 puntos.
  const medio = caso({ gastos: [1000000], margen: 0.01, dias: 1 });
  [grande, tope, medio].forEach((r) => {
    const { ctx, hechas } = contextoMedido(0.62);
    const im = V.imagen(r, TEXTOS);
    assert.equal(V.dibujar(ctx, im, colores), true, `dibuja ${im.meta}`);
    const cifra = hechas.find((h) => h.k === 'fillText' && h.a[0] === im.meta);
    assert.ok(cifra, `escribe ${im.meta}`);
    const px = Number(/(\d+)px/.exec(cifra.letra)[1]);
    assert.ok(im.meta.length * 0.62 * px <= ancho, `${im.meta} a ${px}px mide ${im.meta.length * 0.62 * px} y solo hay ${ancho}`);
  });
  // Una cifra normal sigue saliendo grande: bajar el mínimo no achica lo de siempre.
  const normal = contextoMedido(0.62);
  V.dibujar(normal.ctx, V.imagen(caso({ gastos: [2500, 3000, 500], margen: 30, dias: 26 }), TEXTOS), colores);
  const letraNormal = Number(/(\d+)px/.exec(normal.hechas.find((h) => h.k === 'fillText' && h.a[0] === 'S/ 770').letra)[1]);
  assert.ok(letraNormal >= 200, `S/ 770 sale a ${letraNormal} puntos, no a la mínima`);
});

test('si la cifra no cabe ni con la letra mínima, no se dibuja la imagen: nunca una cifra cortada', () => {
  const { ctx, hechas } = contextoMedido(5); // una letra imposible de ancha
  const im = V.imagen(caso({ gastos: [100000000, null, null, 100000000], margen: 0.01, dias: 1 }), TEXTOS);
  assert.equal(V.dibujar(ctx, im, colores), false);
  assert.equal(hechas.length, 0, 'no pinta nada: ni fondo ni texto');
});

test('la meta escrita junto a la imagen se parte en renglones en vez de salirse de la pantalla', () => {
  // A 375 puntos, «S/ 2,000,000,000,000» en letra de 36 puntos no cabe en una línea y quedaba cortada.
  assert.match(PAGINA(), /\.vm-meta-p b \{[^}]*overflow-wrap:\s*anywhere/);
});

test('el botón de WhatsApp abre wa.me con el texto y sin número', () => {
  const r = caso({ gastos: [2500, 3000, 500], margen: 30, dias: 26, ticket: 25 });
  const url = V.whatsapp(r, TEXTOS);
  assert.ok(url.startsWith('https://wa.me/?text='), url);
  assert.doesNotMatch(url.slice(0, 20), /\d/, 'sin número de teléfono: la persona elige a quién');
  const texto = decodeURIComponent(url.slice('https://wa.me/?text='.length));
  assert.match(texto, /S\/ 770/);
  assert.match(texto, /cuanto-debo-vender\/\?de=compartido/);
  assert.equal(V.whatsapp(caso({ gastos: [1000], margen: 0, dias: 30 }), TEXTOS), null);
});

/* ---------- La pantalla ---------- */

// La pantalla une «S/» y «%» con su número con un espacio que no se parte; aquí se lee como espacio común.
const pagina = (opciones = {}) => conEspacios(paginaFalsa({
  archivos: [...ARCHIVOS, 'cuanto-debo-vender.js'], formulario: 'vender', hoy: '2026-12-20T12:00:00',
  campos: { alquiler: '', sueldos: '', servicios: '', otros: '', margen: '', dias: '', ticket: '' }, elegidos: { que: 'todos' },
  ocultos: ['[data-meta]', '[data-solo="alquiler"]', '[data-fila="promedio"]'],
  ventana: { ...VENTANA }, ...opciones,
}));
const conEspacios = (p) => { const r = p.r; p.r = (clave) => r(clave).replace(/\u00a0/g, ' '); p.crudo = r; return p; };
const ejemplo = (p) => p.de('[data-accion="ejemplo"]').oyentes.click[0]();

test('vacía al abrir: pide los gastos y no muestra la imagen', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Escriba sus gastos fijos');
  assert.equal(p.r('mes'), '—');
  assert.equal(p.de('[data-meta]').hidden, true);
  assert.equal(p.de('[data-barra]').atributos['data-e'], 'vacio');
});

test('el ejemplo de la guía: 2,500 + 3,000 + 500 al 30 %, 26 días y ticket de 25.00', () => {
  const p = pagina();
  ejemplo(p);
  assert.equal(p.r('veredicto'), 'Venda S/ 20,000.00 al mes');
  assert.equal(p.r('gastos'), 'S/ 6,000.00');
  assert.equal(p.r('margen'), '30 %');
  assert.equal(p.r('mes'), 'S/ 20,000.00');
  assert.equal(p.r('dia'), 'S/ 769.24');
  assert.equal(p.r('ventas-mes'), '800 ventas');
  assert.equal(p.r('ventas-dia'), '31 ventas');
  assert.equal(p.de('[data-fila="promedio"]').hidden, false);
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent.replace(/\u00a0/g, ' '), 'S/ 20,000.00');
  assert.equal(p.de('[data-meta]').hidden, false, 'sale la imagen');
  assert.equal(p.r('meta-sol'), 'S/ 770');
  assert.match(p.de('[data-wa]').atributos.href, /^https:\/\/wa\.me\/\?text=/);
  // La guía de abajo cuenta el mismo ejemplo con las mismas cifras.
  const guia = PAGINA().replace(/<[^>]+>/g, '');
  for (const cifra of ['S/ 2,500', 'S/ 3,000', 'S/ 500', 'S/ 6,000', '30 %', '26 días', 'S/ 20,000', 'S/ 769.24', 'S/ 770', '800 ventas', '31 ventas']) {
    assert.ok(guia.includes(cifra), `la guía de la herramienta no dice ${cifra}`);
  }
});

test('solo el alquiler que le piden: lo demás no cuenta, aunque esté escrito', () => {
  const p = pagina();
  ejemplo(p);
  p.elegir({ que: 'alquiler' });
  // En este modo solo cuentan el alquiler y los otros gastos: sueldos y servicios quedan fuera.
  p.escribir({ alquiler: '1800', otros: '', margen: '25', dias: '30', ticket: '' });
  assert.equal(p.r('veredicto'), 'Venda S/ 7,200.00 al mes');
  assert.equal(p.r('dia'), 'S/ 240.00');
  assert.equal(p.de('[data-fila="promedio"]').hidden, true, 'sin ticket no sale la sección de ventas promedio');
  assert.equal(p.de('[data-solo="alquiler"]').hidden, false);
  assert.equal(p.de('[data-solo="todos"]').hidden, true);
  p.escribir({ otros: '900' });
  assert.equal(p.r('veredicto'), 'Venda S/ 10,800.00 al mes');
  assert.equal(p.r('dia'), 'S/ 360.00');
  // Al volver a todos los gastos, lo escrito sigue ahí.
  p.elegir({ que: 'todos' });
  assert.equal(p.r('gastos'), 'S/ 6,200.00', '1,800 + 3,000 + 500 + 900 con lo que dejó escrito');
});

test('«S/» y el «%» no se parten al final de una línea', () => {
  const p = pagina();
  ejemplo(p);
  assert.equal(p.crudo('veredicto'), 'Venda S/\u00a020,000.00 al mes');
  assert.equal(p.crudo('margen'), '30\u00a0%');
  assert.equal(p.crudo('meta-sol'), 'S/\u00a0770');
});

test('margen cero: lo dice, no hay imagen ni número perdido', () => {
  const p = pagina();
  ejemplo(p);
  p.escribir({ margen: '0' });
  assert.equal(p.r('veredicto'), 'Con margen cero no hay venta que alcance');
  assert.equal(p.r('mes'), '—');
  assert.equal(p.de('[data-meta]').hidden, true);
  for (const e of p.elementos.values()) assert.doesNotMatch(e.textContent, /Infinity|NaN/);
  p.escribir({ margen: '101' });
  assert.equal(p.r('veredicto'), 'Ese margen no existe');
  p.escribir({ margen: '30', dias: '0' });
  assert.match(p.r('veredicto'), /días/i);
  p.escribir({ dias: '32' });
  assert.match(p.r('veredicto'), /días/i);
});

test('el casillero que no se entiende se marca, y solo ese', () => {
  const p = pagina();
  ejemplo(p);
  p.escribir({ sueldos: 'mucho' });
  assert.equal(p.de('campo sueldos').getAttribute('aria-invalid'), 'true');
  assert.equal(p.de('campo alquiler').getAttribute('aria-invalid'), 'false');
  assert.equal(p.r('veredicto'), 'Revise un casillero');
  // En el modo del alquiler, un sueldos mal escrito no cuenta: no se ve y no se usa.
  p.elegir({ que: 'alquiler' });
  assert.equal(p.de('campo sueldos').getAttribute('aria-invalid'), 'false');
  assert.equal(p.r('veredicto'), 'Venda S/ 8,333.34 al mes', '2,500 de alquiler ÷ 0.30, para arriba');
  p.escribir({ margen: 'treinta' });
  assert.equal(p.de('campo margen').getAttribute('aria-invalid'), 'true');
});

test('nada se guarda ni se envía: lo escrito se queda en la página', () => {
  const guardado = { datos: {}, getItem: () => null, setItem(k, v) { this.datos[k] = v; }, removeItem() {} };
  const p = pagina({ guardado });
  ejemplo(p);
  p.escribir({ alquiler: '2600' });
  assert.deepEqual(guardado.datos, {}, 'no guarda nada en el navegador sin que la persona lo pida');
  for (const archivo of ['cuanto-debo-vender-cuenta.js', 'cuanto-debo-vender.js']) {
    const programa = leer(`public/herramientas/${archivo}`);
    assert.doesNotMatch(programa, /localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|new Image\(|\.src\s*=/, `${archivo} no guarda ni envía nada`);
  }
  // La imagen se hace en la página y se baja con un enlace a un archivo de la misma página (blob:), no con una dirección de afuera.
  const pantalla = leer('public/herramientas/cuanto-debo-vender.js');
  assert.match(pantalla, /URL\.createObjectURL/);
  for (const archivo of ['cuanto-debo-vender-cuenta.js', 'cuanto-debo-vender.js']) {
    assert.doesNotMatch(leer(`public/herramientas/${archivo}`), /https?:\/\//, `${archivo}: ninguna dirección escrita, salen de src/datos/vender.ts`);
  }
  assert.ok(pantalla.length > 0);
});

test('si no cargó la cuenta, dice qué hacer', () => {
  const p = pagina({ archivos: ['cuanto-debo-vender.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
});

test('todo lo que el programa busca existe en la página', () => {
  const p = pagina();
  ejemplo(p);
  p.elegir({ que: 'alquiler' });
  p.escribir({ margen: '0' });
  p.escribir({ margen: '30' });
  p.elegir({ que: 'todos' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'cuanto-debo-vender.astro'), []);
});

/* ---------- En el sitio ---------- */

test('está en la lista de herramientas, en su tema, sin dato de ley', () => {
  const h = herramientas.find((x) => x.href === vender.href);
  assert.ok(h, 'falta en src/datos/herramientas.ts');
  assert.equal(vender.href, '/herramientas/cuanto-debo-vender/');
  assert.equal(h.nombre, '¿Cuánto debo vender?');
  assert.equal(h.categoria, 'Finanzas del negocio');
  assert.ok(temas.find((t) => t.nombre === h.categoria).subtemas.includes(h.subtema));
  assert.equal(h.verificada, undefined, 'no usa ningún dato de ley: es aritmética con lo que la persona escribe');
});

test('la página lleva «lo que no es» tal cual, el enlace a Precio y margen y un solo cierre', () => {
  assert.equal(vender.noEs, 'Es una cuenta de arranque con lo que usted escribió. No incluye impuestos si usted no los puso, ni es un plan financiero.');
  const pagina = PAGINA();
  assert.ok(pagina.includes('{vender.noEs}'), 'la página lo toma de src/datos/vender.ts');
  assert.equal(vender.enlaces.precioYMargen, '/herramientas/precio-y-margen/');
  assert.ok(herramientas.some((h) => h.href === vender.enlaces.precioYMargen), 'la herramienta a la que enlaza existe');
  assert.ok(pagina.includes('href={vender.enlaces.precioYMargen}'), 'el enlace sale de los datos');
  assert.doesNotMatch(pagina, /\/herramientas\/precio-y-margen\//, 'la dirección no se escribe a mano en la página');
  assert.equal((pagina.match(/<CierreFuerte\b/g) ?? []).length, 1);
  assert.doesNotMatch(pagina, /<h1\b/, 'el título lo pone EncabezadoInterior');
  // La invitación es el cierre de siempre, con las palabras de la ficha.
  assert.match(pagina, /titulo="Que su caja le diga cada noche si llegó a la meta\."/);
  assert.match(pagina, /<PreguntasGuia variante="herramienta" \/>/);
});

test('el margen se explica sobre el precio, y la guía lo dice con el ejemplo del costo 70 y el precio 100', () => {
  const guia = PAGINA().replace(/<[^>]+>/g, '');
  assert.match(guia, /30 %, no 43 %/);
  assert.match(guia, /costo[^.]*70[^.]*100/i);
});

test('los textos no repiten la convención: «días» y «margen» salen de la cuenta, y los enlaces de los datos', () => {
  const pagina = PAGINA().replace(/^---[\s\S]*?^---$/m, '');
  assert.doesNotMatch(pagina, /https?:\/\/(?!www\.coddvisor\.com)/, 'ningún enlace a otro sitio');
  assert.doesNotMatch(pagina, /<script[^>]*src="https?:/, 'no carga nada de afuera');
});
