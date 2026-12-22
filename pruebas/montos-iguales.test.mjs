// Los tres lectores de montos de las herramientas gratis leen igual: L.centimos (laboral.js, las
// laborales), I.centimos (igv-cuenta.js) y C.centimos (cuenta-del-dia.js, el cierre de caja).
//
// Por qué: la falla de «S/. 1,500.50», que se leía como S/ 0.10, nació de una diferencia entre copias.
// El cierre de caja ya aceptaba el «S/.» y las otras dos no. Desde montos.js, L.centimos e I.centimos
// son la misma pieza (M.centimos), y C.centimos lee con las mismas reglas más el signo y el vacío del
// cierre. Esta prueba sigue exigiendo que los lectores digan lo mismo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimas, pensiones, costo, periodos } from '../src/datos/laboral.ts';
import { cargar, paginaFalsa } from './pagina-falsa.mjs';
import { tasasIgv } from '../src/datos/igv.ts';
import { vender } from '../src/datos/vender.ts';

// igv-cuenta.js recibe sus tasas de la página (src/datos/igv.ts): sin ellas no se registra.
const w = cargar(['montos.js', 'laboral.js', 'igv-cuenta.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js',
  'precio-y-margen-cuenta.js', 'cuanto-debo-vender-cuenta.js'], { CODDVISOR_TASAS_IGV: tasasIgv, CODDVISOR_VENDER: { imagen: vender.imagen } });
const M = w.CoddvisorMontos, L = w.CoddvisorLaboral, I = w.CoddvisorIgv, C = w.CoddvisorCuentaDelDia;
const G = w.CoddvisorGanancia, P = w.CoddvisorPrecio, V = w.CoddvisorVender;

// [lo que escribe la persona, los céntimos que son]
const MONTOS = [
  ['1500', 150000], ['1500.00', 150000], ['1500,50', 150050], ['1,500.50', 150050], ['1,500', 150000],
  ['15,000.00', 1500000], ['12,50', 1250], ['12.5', 1250], ['150,00', 15000], ['0.10', 10],
  ['S/ 12.50', 1250], ['S/12.50', 1250], ['s/ 12,50', 1250], ['S/. 1,500.50', 150050], ['S/.1500.50', 150050],
  ['s/. 12,50', 1250], ['S /. 1500', 150000], ['S/ .50', 50], ['S/. .50', 50], ['  S/ 12,50 ', 1250],
  [' 25.90 ', 2590], ['1.15', 115],
];

test('los tres lectores leen cada monto igual, y bien', () => {
  for (const [texto, centimos] of MONTOS) {
    assert.equal(L.centimos(texto), centimos, `laborales: «${texto}»`);
    assert.equal(I.centimos(texto), centimos, `IGV: «${texto}»`);
    assert.equal(C.centimos(texto), centimos, `cierre de caja: «${texto}»`);
  }
});

// En el Perú, la coma separa los miles y el punto, los decimales. Quien escribe «1.500» quiere decir
// mil quinientos: un punto seguido de grupos de tres cifras, con parte entera que no empieza en 0, es
// de miles. Antes se leía S/ 1.50, sin avisar.
const CON_PUNTO_DE_MILES = [
  ['1.500', 150000], ['1.500,50', 150050], ['S/ 2.300', 230000], ['S/. 1.500,5', 150050], ['15.000', 1500000],
  ['1.500.000', 150000000], ['1.234.567,89', 123456789], ['1 500', 150000], ['1,500.', 150000],
];
// Lo que no cambia: el punto y la coma decimales, y un cero delante nunca es un grupo de miles.
const SIN_CAMBIO = [['1.50', 150], ['1,50', 150], ['1,500.50', 150050], ['0.125', 13], ['1500.500', 150050], ['1500.', 150000], ['.5', 50]];
// Lo que no se entiende: nunca una cifra a medias.
const NO_SE_ENTIENDE = ['1,500 soles', "1'500.00", 'S/.. 1500', '1,500,50', '1.500.50', '1.50.000', '1,500.500,5', '1500-', '12 + 3 x', 'mil', '-50'];

test('el punto de miles se lee como miles, en los tres lectores', () => {
  for (const [texto, centimos] of [...CON_PUNTO_DE_MILES, ...SIN_CAMBIO]) {
    assert.equal(L.centimos(texto), centimos, `laborales: «${texto}»`);
    assert.equal(I.centimos(texto), centimos, `IGV: «${texto}»`);
    assert.equal(C.centimos(texto), centimos, `cierre de caja: «${texto}»`);
    assert.equal(G.monto(texto), centimos, `ganancia, precio y cuánto vender: «${texto}»`);
  }
});

test('lo que no se entiende no da una cifra equivocada: se pide corregir', () => {
  for (const texto of NO_SE_ENTIENDE) {
    assert.equal(M.dinero(M.sinSimbolo(texto)), null, `«${texto}»`);
    assert.equal(L.centimos(texto), 0, `laborales: «${texto}»`);
    assert.equal(I.centimos(texto), 0, `IGV: «${texto}»`);
    assert.equal(M.ilegible(texto), true, `laborales e IGV avisan: «${texto}»`);
    // En el cierre, el signo de delante se lee aparte: «-50» sí se entiende allí.
    if (texto !== '-50') assert.ok(Number.isNaN(C.centimos(texto)), `cierre de caja: «${texto}»`);
    assert.ok(Number.isNaN(G.monto(texto)), `ganancia: «${texto}»`);
  }
  for (const texto of ['', '  ', 'S/', 'S/.', '0', '1.500']) assert.equal(M.ilegible(texto), false, `«${texto}»`);
});

test('un porcentaje no es dinero: el punto sigue siendo decimal', () => {
  assert.equal(P.porcentaje('33.333'), 3333);
  assert.equal(P.porcentaje('1.500 %'), 150);
  assert.equal(P.porcentaje('22,5'), 2250);
  assert.ok(Number.isNaN(V.porcentaje('33.333')));
});

test('el cierre de caja pide revisar un monto que no se entiende, sin dar un resultado', () => {
  const r = C.cuenta({ abrio: 10000, ventas: 5000, salio: C.centimos('20 soles'), hay: 15000, entro: null,
    yape: null, plin: null, transf: null, devolvio: null, entroCel: null, ventasCel: null, tarjeta: null, fio: null });
  assert.equal(r.venta, null);
  assert.equal(r.cajon.diferencia, null);
  assert.equal(C.veredicto(r).v, 'Revise un monto');
  assert.match(C.veredicto(r).l, /Salió del cajón/);
  assert.equal(C.veredictoCelular(r), null);
  assert.equal(C.pista(r), null);
});

const pagina = (archivos, formulario, campos, extra = {}) => paginaFalsa({ archivos, formulario, campos, hoy: '2026-11-28T10:00:00',
  ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_TASAS_IGV: tasasIgv, CODDVISOR_COSTO: { pensiones, costo } }, ...extra });

test('el IGV y las laborales dicen qué monto revisar, y no calculan con un 0 en su lugar', () => {
  const casos = [
    ['IGV', ['montos.js', 'igv-cuenta.js', 'igv.js'], 'igv', { monto: '1,500 soles' }, 'igv', {}],
    ['gratificación', ['montos.js', 'laboral.js', 'gratificacion.js'], 'grati', { sueldo: '1500', extras: '300 soles' }, 'total', { periodo: 'gratificacion' }],
    ['CTS', ['montos.js', 'laboral.js', 'cts.js'], 'cts', { sueldo: '1500', extras: '300 soles', horas4: true }, 'cts', { periodo: 'cts' }],
    ['vacaciones', ['montos.js', 'laboral.js', 'vacaciones.js'], 'vaca', { sueldo: '1,500 soles', horas4: true }, 'total', {}],
    ['costo real', ['montos.js', 'laboral.js', 'costo-real.js'], 'costo', { sueldo: '1500', extras: '300 soles' }, 'costo', {}],
  ];
  for (const [nombre, archivos, formulario, campos, grande, { periodo }] of casos) {
    const p = pagina(archivos, formulario, campos, periodo
      ? { ventana: { CODDVISOR_MINIMAS: minimas, CODDVISOR_PERIODO: periodos[periodo] } } : {});
    assert.match(p.r('frase'), /No se entiende/, nombre);
    assert.doesNotMatch(p.r(grande), /[1-9]/, `${nombre}: no muestra una cifra`);
  }
});

test('lo que no es un monto: 0 en las laborales y el IGV; en el cierre, vacío es null', () => {
  for (const texto of ['', '   ', 'abc', 'S/', 'S/.']) {
    assert.equal(L.centimos(texto), 0, `laborales: «${texto}»`);
    assert.equal(I.centimos(texto), 0, `IGV: «${texto}»`);
  }
  // En el cierre de caja, un casillero vacío no es lo mismo que uno con 0 (cuenta-del-dia.js).
  assert.equal(C.centimos(''), null);
  assert.equal(C.centimos('S/'), null);
  assert.ok(Number.isNaN(C.centimos('abc')), 'lo que no se entiende no cuenta como 0');
});


test('una coma con más de tres cifras no se lee como céntimos: se pide corregir', () => {
  for (const texto of ['1,5000', '12,5000', '1500,000']) assert.equal(M.dinero(texto), null, `«${texto}»`);
  assert.equal(M.dinero('1,500.'), '1500');
});
