// La herramienta «Costo de un plato»: su cuenta (public/herramientas/costo-de-un-plato-cuenta.js) y su
// pantalla (public/herramientas/costo-de-un-plato.js).
//
// La cuenta, de la ficha del editor:
//   precio por unidad base   = lo que pagó ÷ lo que compró (g pasa a kg y ml a l)
//   lo que hay que comprar   = lo que usa ÷ (1 − merma)
//   costo del ingrediente    = precio por unidad base × lo que hay que comprar
//   costo por porción        = suma ÷ porciones + otros gastos por porción
//   parte del precio         = costo por porción ÷ precio de venta
// Con fracciones exactas y un solo redondeo, al mostrar. Sin cifras de ley ni de mercado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import { herramientas } from '../src/datos/herramientas.ts';
import { temas } from '../src/datos/temas.ts';
import { plato } from '../src/datos/costo-de-un-plato.ts';

const ARCHIVOS = ['montos.js', 'costo-de-un-plato-cuenta.js'];
const VENTANA = { CODDVISOR_PLATO: plato };
const w = cargar(ARCHIVOS, { ...VENTANA });
const P = w.CoddvisorPlato;
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = () => leer('src/pages/herramientas/costo-de-un-plato.astro');
const plano = (x) => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? String(v) : v)));

// Un ingrediente como lo escribe la persona.
const ing = (d) => P.ingrediente({ nombre: '', compra: '', uc: 'kg', pago: '', usa: '', uu: 'kg', merma: '', ...d });
// Un ingrediente que cuesta justo esos soles: compró 1 unidad a ese precio y la usa entera.
const deSoles = (soles) => ({ compra: '1', uc: 'unidad', pago: String(soles), usa: '1', uu: 'unidad', merma: '' });
const receta = (d) => P.receta({ plato: '', porciones: '', otros: '', precio: '', ingredientes: [], ...d });

/* ---------- Los casos de la ficha ---------- */

test('caso 1: el pollo de 2 kg a S/ 20 que usa 0,5 kg con 25 % de merma cuesta S/ 6.67', () => {
  const r = ing({ compra: '2', uc: 'kg', pago: '20', usa: '0,5', uu: 'kg', merma: '25' });
  assert.equal(r.estado, 'listo');
  assert.equal(r.centimos, 667);
  // Exacto: S/ 10 el kg × 0.5 ÷ 0.75 = 20/3 soles. Redondeado solo al mostrar.
  assert.deepEqual(plano(r.exacto), { n: '2000', d: '3' });
  assert.equal(P.soles(r.exacto), 'S/ 6.67');
  assert.equal(r.porBase, 'S/ 10.00 el kg');
  assert.equal(r.comprar, '0.667 kg', 'hay que comprar 667 g para usar 500 g');
});

test('caso 2: el arroz de 1 kg a S/ 4 que usa 200 g sin merma cuesta S/ 0.80', () => {
  const r = ing({ compra: '1', uc: 'kg', pago: '4', usa: '200', uu: 'g', merma: '0' });
  assert.equal(r.estado, 'listo');
  assert.equal(r.centimos, 80);
  // Sin merma escrita es lo mismo que 0 %.
  assert.equal(ing({ compra: '1', uc: 'kg', pago: '4', usa: '200', uu: 'g' }).centimos, 80);
});

test('caso 3: 4 porciones con S/ 20 de insumos y S/ 0.50 de otros gastos: S/ 5.50 por porción', () => {
  const r = receta({ porciones: '4', otros: '0.50', ingredientes: [deSoles(12), deSoles(8)] });
  assert.equal(r.estado, 'listo');
  assert.equal(r.suma, 2000);
  assert.equal(r.insumos, 500);
  assert.equal(r.otros, 50);
  assert.equal(r.porcion, 550);
  assert.equal(r.parte, null, 'sin precio de venta no hay parte del precio');
  assert.equal(P.veredicto(r).v, 'Cada plato le cuesta S/ 5.50');
});

test('caso 4: con precio de S/ 12, el 45.8 % se va en costo y le quedan S/ 6.50', () => {
  const r = receta({ porciones: '4', otros: '0.50', precio: '12', ingredientes: [deSoles(12), deSoles(8)] });
  assert.equal(r.parte, 458);
  assert.equal(r.queda, 650);
  const v = P.veredicto(r);
  assert.equal(v.e, 'cuadra');
  assert.equal(v.v, 'Cada plato le cuesta S/ 5.50');
  assert.equal(v.l, 'Es el 45.8 % de su precio. Le quedan S/ 6.50 por plato para el local, el personal y su ganancia.');
});

test('caso 5: con merma de 100 % o lo comprado en cero no calcula, y lo dice', () => {
  for (const merma of ['100', '95', '90,5']) {
    const r = ing({ compra: '1', pago: '10', usa: '1', merma });
    assert.equal(r.estado, 'merma-alta', merma);
    assert.equal(r.centimos, null);
    assert.equal(P.mensaje(r), 'La merma va de 0 a 90 %. Con 100 % no quedaría nada para la receta.');
  }
  assert.equal(ing({ compra: '1', pago: '10', usa: '1', merma: '90' }).estado, 'listo', '90 % sí se puede');
  const cero = ing({ compra: '0', pago: '10', usa: '1' });
  assert.equal(cero.estado, 'compra-cero');
  assert.equal(P.mensaje(cero), 'Lo que compró no puede ser cero: escriba cuánto compró.');
  // En la receta, el ingrediente con problema se nombra y no se suma nada a medias.
  const r = receta({ porciones: '4', ingredientes: [deSoles(12), { nombre: 'Pollo', compra: '2', uc: 'kg', pago: '20', usa: '1', uu: 'kg', merma: '100' }] });
  assert.equal(r.estado, 'revise-ingrediente');
  assert.equal(r.porcion, null);
  assert.deepEqual(plano(P.veredicto(r)), { e: 'sobra', v: 'Revise un ingrediente', monto: null,
    l: 'Pollo: la merma va de 0 a 90 %. Con 100 % no quedaría nada para la receta.' });
  const sinNombre = receta({ porciones: '4', ingredientes: [deSoles(12), { compra: '0', uc: 'kg', pago: '5', usa: '1', uu: 'kg' }] });
  assert.match(P.veredicto(sinNombre).l, /^El ingrediente 2: lo que compró no puede ser cero/);
});

test('caso 6: las unidades se pasan bien entre kg y g, y entre l y ml', () => {
  // Compró en g y usa en kg: 500 g a S/ 5 son S/ 10 el kg; 0.25 kg cuestan S/ 2.50.
  assert.equal(ing({ compra: '500', uc: 'g', pago: '5', usa: '0.25', uu: 'kg' }).centimos, 250);
  // Compró en kg y usa en g: es el caso del arroz.
  assert.equal(ing({ compra: '1', uc: 'kg', pago: '4', usa: '200', uu: 'g' }).centimos, 80);
  // El aceite: 1 l a S/ 6, usa 250 ml: S/ 1.50. Y comprado en ml: 900 ml a S/ 9, usa 0,1 l: S/ 1.00.
  assert.equal(ing({ compra: '1', uc: 'l', pago: '6', usa: '250', uu: 'ml' }).centimos, 150);
  assert.equal(ing({ compra: '900', uc: 'ml', pago: '9', usa: '0,1', uu: 'l' }).centimos, 100);
  assert.equal(ing({ compra: '900', uc: 'ml', pago: '9', usa: '0,1', uu: 'l' }).porBase, 'S/ 10.00 el l');
  // Por unidad: 30 huevos a S/ 15, usa 4: S/ 2.00.
  assert.equal(ing({ compra: '30', uc: 'unidad', pago: '15', usa: '4', uu: 'unidad' }).centimos, 200);
  // Lo que no se puede pasar se dice, sin adivinar.
  const r = ing({ compra: '1', uc: 'kg', pago: '6', usa: '250', uu: 'ml' });
  assert.equal(r.estado, 'unidades');
  assert.equal(P.mensaje(r), 'Compró en kg y usa en ml, que no se pasan de una a otra. Use unidades de peso (kg o g) en las dos.');
});

/* ---------- La cuenta exacta ---------- */

test('el redondeo es solo al mostrar: tres tercios de sol suman S/ 1.00, no S/ 0.99', () => {
  const tercio = { compra: '3', uc: 'unidad', pago: '1', usa: '1', uu: 'unidad' };
  assert.equal(ing(tercio).centimos, 33);
  const r = receta({ porciones: '1', ingredientes: [tercio, tercio, tercio] });
  assert.equal(r.suma, 100);
  assert.equal(r.porcion, 100);
});

test('lo que queda se saca del costo que se muestra: los dos suman el precio', () => {
  // S/ 1 entre 3 porciones es 0.333…; se muestra S/ 0.33 y queda S/ 0.67 de S/ 1.00.
  const r = receta({ porciones: '3', precio: '1', ingredientes: [deSoles(1)] });
  assert.equal(r.porcion, 33);
  assert.equal(r.queda, 67);
  assert.equal(r.porcion + r.queda, 100);
  assert.equal(r.parte, 333);
});

test('si el plato cuesta más que su precio, dice cuánto pierde', () => {
  const r = receta({ porciones: '1', precio: '5', ingredientes: [deSoles(6)] });
  assert.equal(r.queda, -100);
  assert.deepEqual(plano(P.veredicto(r)), { e: 'sobra', v: 'Pierde S/ 1.00 por plato', monto: -100,
    l: 'Cada plato le cuesta S/ 6.00 y lo vende a S/ 5.00. Suba el precio o revise la receta.' });
  assert.equal(P.veredicto(receta({ porciones: '1', precio: '6', ingredientes: [deSoles(6)] })).e, 'venta', 'si no le queda nada');
});

test('lo que falta o no es un número se pide, sin adivinar', () => {
  assert.equal(receta({}).estado, 'vacio');
  assert.equal(P.veredicto(receta({})).v, 'Agregue un ingrediente');
  // Una fila vacía no cuenta, ni para bien ni para mal.
  assert.equal(receta({ porciones: '4', ingredientes: [{}] }).estado, 'sin-ingredientes');
  assert.equal(receta({ ingredientes: [deSoles(5)] }).estado, 'falta-porciones');
  assert.equal(P.veredicto(receta({ ingredientes: [deSoles(5)] })).v, 'Faltan las porciones');
  for (const porciones of ['0', '2.5', 'cuatro', '1001']) {
    assert.equal(receta({ porciones, ingredientes: [deSoles(5)] }).estado, 'porciones-mal', porciones);
  }
  assert.equal(receta({ porciones: '4', otros: 'poco', ingredientes: [deSoles(5)] }).estado, 'revise-monto');
  assert.equal(P.veredicto(receta({ porciones: '4', otros: 'poco', ingredientes: [deSoles(5)] })).l,
    'No se entiende «Otros gastos por porción». Escríbalo solo con números, como 0.50.');
  assert.equal(receta({ porciones: '4', precio: '0', ingredientes: [deSoles(5)] }).estado, 'revise-monto');
  for (const [d, estado] of [
    [{ pago: '10', usa: '1' }, 'falta-compra'], [{ compra: '1', usa: '1' }, 'falta-pago'], [{ compra: '1', pago: '10' }, 'falta-usa'],
    [{ compra: 'dos', pago: '10', usa: '1' }, 'no-es-numero'], [{ compra: '1', pago: '10', usa: '1', merma: '-5' }, 'no-es-numero'],
    [{ compra: '1', pago: 'mucho', usa: '1' }, 'no-es-numero'], [{ compra: '1', pago: '10', usa: '1', uc: 'taza' }, 'unidades'],
    [{ compra: '100001', pago: '10', usa: '1' }, 'muy-grande'], [{ compra: '1', pago: '1000001', usa: '1' }, 'muy-grande'],
  ]) assert.equal(ing(d).estado, estado, JSON.stringify(d));
  // Se lee como lo escribe una persona: con «S/», coma decimal y «%».
  assert.equal(ing({ compra: '1,5', pago: 'S/ 15', usa: '1,5', merma: '0 %' }).centimos, 1500);
  assert.equal(ing({ compra: '1', pago: '1,500.50', usa: '1' }).centimos, 150050);
});

test('un ingrediente sin costo (lo que le regalaron) suma cero', () => {
  assert.equal(ing({ compra: '1', pago: '0', usa: '1' }).centimos, 0);
  assert.equal(ing({ compra: '1', pago: '10', usa: '0' }).centimos, 0);
});

test('usa las piezas de montos.js, no una copia, y no escribe unidades ni topes a mano', () => {
  assert.equal(P.formato, w.CoddvisorMontos.soles);
  const programa = leer('public/herramientas/costo-de-un-plato-cuenta.js');
  assert.doesNotMatch(programa, /['"](kg|g|l|ml)['"]|\b90\b/, 'las unidades y los topes vienen de src/datos/costo-de-un-plato.ts');
});

/* ---------- La pantalla ---------- */

const pagina = (opciones = {}) => paginaFalsa({
  archivos: [...ARCHIVOS, 'costo-de-un-plato.js'], formulario: 'plato', hoy: '2026-12-23T12:00:00',
  campos: { plato: '', porciones: '', otros: '', precio: '' }, ventana: { ...VENTANA },
  ids: ['cp-ficha'], ...opciones,
});
const ejemplo = (p) => p.de('[data-accion="ejemplo"]').oyentes.click[0]();
// Una fila de ingredientes que pintó el programa: la página falsa no arma el HTML, así que el campo se
// hace a mano, con los atributos que escribe el programa.
const idsDe = (p) => [...p.de('[data-filas]').innerHTML.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]);
const enFila = (p, i, k, valor, tipo = 'input') => {
  const id = idsDe(p)[i];
  const fila = { getAttribute: (a) => (a === 'data-id' ? id : null) };
  const campo = { value: valor, getAttribute: (a) => (a === 'data-k' ? k : null), closest: (s) => (s === '[data-id]' ? fila : null) };
  p.de('[data-filas]').oyentes[tipo].forEach((f) => f({ target: campo }));
};
const quitar = (p, i) => {
  const id = idsDe(p)[i];
  const fila = { getAttribute: (a) => (a === 'data-id' ? id : null) };
  const boton = { getAttribute: () => null, closest: (s) => (s === '[data-quitar]' ? boton : s === '[data-id]' ? fila : null) };
  p.de('[data-filas]').oyentes.click.forEach((f) => f({ target: boton }));
};

test('vacía al abrir: una fila para empezar y pide un ingrediente', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Agregue un ingrediente');
  assert.equal(idsDe(p).length, 1);
  assert.equal(p.r('porcion'), '—');
});

test('el ejemplo de la guía: arroz con pollo para 4, S/ 5.22 por plato y le quedan S/ 6.78 de S/ 12', () => {
  const p = pagina();
  ejemplo(p);
  assert.equal(idsDe(p).length, plato.ejemplo.ingredientes.length);
  assert.equal(p.r('veredicto'), 'Cada plato le cuesta S/ 5.22');
  assert.equal(p.r('suma'), 'S/ 18.87');
  assert.equal(p.r('insumos'), 'S/ 4.72');
  assert.equal(p.r('otros'), 'S/ 0.50');
  assert.equal(p.r('porcion'), 'S/ 5.22');
  assert.equal(p.r('parte'), '43.5 %');
  assert.equal(p.r('queda'), 'S/ 6.78');
  assert.equal(p.de('[data-reparto]').style.width, '43.5%');
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent, 'S/ 5.22');
  // La ficha de receta, la que se imprime, nombra cada ingrediente con su costo.
  const ficha = p.de('[data-ficha]').innerHTML;
  for (const [nombre, costo] of [['Pollo', 'S/ 13.33'], ['Arroz', 'S/ 1.60'], ['Arvejas', 'S/ 2.00'], ['Zanahoria', 'S/ 0.94'], ['Culantro', 'S/ 1.00']]) {
    assert.match(ficha, new RegExp(`<td>${nombre}</td>.*?<td class="cp-n">${costo.replace('/', '\\/')}</td>`), nombre);
  }
  assert.match(ficha, /Arroz con pollo/);
  assert.match(ficha, /4 porciones/);
  // La guía de abajo cuenta el mismo ejemplo.
  const guia = PAGINA().replace(/<[^>]+>/g, '');
  for (const cifra of ['S/ 20', 'S/ 13.33', 'S/ 18.87', 'S/ 4.72', 'S/ 0.50', 'S/ 5.22', '43.5 %', 'S/ 6.78', '1.333 kg']) {
    assert.ok(guia.includes(cifra), `la guía no dice ${cifra}`);
  }
});

test('escribir en una fila vuelve a sacar la cuenta, y quitarla también', () => {
  const p = pagina();
  ejemplo(p);
  // El pollo sin merma: S/ 10.00 en vez de S/ 13.33. La suma baja a S/ 15.54.
  enFila(p, 0, 'merma', '');
  assert.equal(p.r('suma'), 'S/ 15.54');
  // Una unidad que no se puede pasar se dice.
  enFila(p, 0, 'uu', 'ml', 'change');
  assert.equal(p.r('veredicto'), 'Revise un ingrediente');
  assert.match(p.r('linea'), /^Pollo: compró en kg y usa en ml, que no se pasan/);
  enFila(p, 0, 'uu', 'kg', 'change');
  // Sin el culantro (la última fila), S/ 1.00 menos.
  quitar(p, 4);
  assert.equal(idsDe(p).length, 4);
  assert.equal(p.r('suma'), 'S/ 14.54');
});

test('agregar suma una fila, hasta el tope', () => {
  const p = pagina();
  const agregar = p.de('[data-accion="agregar"]');
  agregar.oyentes.click[0]();
  assert.equal(idsDe(p).length, 2);
  for (let i = 0; i < plato.topes.ingredientes + 5; i++) agregar.oyentes.click[0]();
  assert.equal(idsDe(p).length, plato.topes.ingredientes);
  assert.equal(agregar.disabled, true);
});

test('un nombre con signos no rompe la página: se escribe como texto', () => {
  const p = pagina();
  enFila(p, 0, 'nombre', '<b>Ají</b> & "panca"');
  enFila(p, 0, 'compra', '1');
  enFila(p, 0, 'pago', '5');
  enFila(p, 0, 'usa', '1');
  p.escribir({ porciones: '1' });
  const ficha = p.de('[data-ficha]').innerHTML;
  assert.ok(ficha.includes('&lt;b&gt;Ají&lt;/b&gt; &amp; &quot;panca&quot;'));
  assert.ok(!ficha.includes('<b>Ají'));
});

test('lo escrito se guarda en este navegador y vuelve al abrir', () => {
  const guardado = guardadoFalso();
  const p = pagina({ guardado });
  ejemplo(p);
  assert.match(guardado.datos['coddvisor-costo-de-un-plato-v1'], /"Pollo"/);
  const otra = pagina({ guardado });
  assert.equal(otra.de('campo plato').value, 'Arroz con pollo');
  assert.equal(otra.r('porcion'), 'S/ 5.22');
  assert.equal(idsDe(otra).length, 5);
  // Lo guardado que no se entiende no rompe la página: empieza de cero.
  const roto = pagina({ guardado: guardadoFalso({ 'coddvisor-costo-de-un-plato-v1': '{"filas":"no"}' }) });
  assert.equal(roto.r('veredicto'), 'Agregue un ingrediente');
});

test('si no cargó la cuenta, dice qué hacer', () => {
  const p = pagina({ archivos: ['costo-de-un-plato.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
});

test('todo lo que el programa busca existe en la página', () => {
  const p = pagina();
  ejemplo(p);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'costo-de-un-plato.astro'), []);
});

/* ---------- En el sitio ---------- */

test('está en la lista de herramientas, en su tema, sin fecha de norma', () => {
  const h = herramientas.find((x) => x.href === plato.href);
  assert.ok(h, 'falta en src/datos/herramientas.ts');
  assert.equal(h.categoria, 'Finanzas del negocio');
  assert.ok(temas.find((t) => t.nombre === h.categoria).subtemas.includes(h.subtema));
  assert.equal(h.verificada, undefined, 'no usa cifras de ley');
});

test('el precio con IGV lleva a la calculadora del IGV, y la página no escribe unidades ni enlaces a mano', () => {
  const pagina = PAGINA();
  assert.ok(pagina.includes('href={plato.enlaces.igv}'), 'el aviso del IGV enlaza la calculadora del IGV');
  assert.ok(pagina.includes('define:vars={{ plato }}>window.CODDVISOR_PLATO = plato;'));
  assert.ok(pagina.indexOf('CODDVISOR_PLATO') < pagina.indexOf("'/herramientas/costo-de-un-plato-cuenta.js'"), 'antes de la cuenta');
  assert.ok(pagina.indexOf("'/herramientas/montos.js'") < pagina.indexOf("'/herramientas/costo-de-un-plato-cuenta.js'"));
  assert.match(pagina, /data-imprimir/, 'se imprime como ficha de receta');
  assert.match(pagina, /imprimir\.js/);
});

test('la página no manda nada a ningún lado', () => {
  for (const archivo of ['costo-de-un-plato-cuenta.js', 'costo-de-un-plato.js']) {
    assert.doesNotMatch(leer(`public/herramientas/${archivo}`), /fetch\(|XMLHttpRequest|sendBeacon|window\.open/, archivo);
  }
});
