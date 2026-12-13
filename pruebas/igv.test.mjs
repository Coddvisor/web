// El IGV de una venta: la cuenta (public/herramientas/igv-cuenta.js) y su pantalla (igv.js).
//
// Las cifras esperadas salen de la guía de la página y de las normas que cita, comparadas contra
// SUNAT el 19-nov-2026, y la tasa de restaurantes otra vez el 29-nov-2026 (src/datos/herramientas.ts,
// «verificada»). Las tasas viven en src/datos/igv.ts:
// - 18 % y su reparto por año: TUO de la Ley del IGV, art. 17, y Ley 32387.
// - La tasa especial de restaurantes, hoteles y alojamientos turísticos mype: Ley 31556, modificada
//   por la Ley 32219. En 2026, 10.5 %; en 2027, 15 %; termina el 31 de diciembre de 2027. Pide
//   cuatro requisitos: el cuarto, no estar vinculado económicamente (art. 2.4).
// - La boleta de más de S/ 700 lleva el nombre y el documento de identidad del cliente (casi siempre,
//   su DNI): Reglamento de Comprobantes de Pago, art. 8, inciso 3.10. También los lleva si el cliente
//   los pide, por poco que sea: eso la calculadora no lo pregunta.
// - El Nuevo RUS no cobra IGV: su cuota del mes lo reemplaza (D. Leg. 937, arts. 4 y 8, verificado
//   el 28-nov-2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';
import { tasasIgv, pct, divisor, sinIgv, repartoPorAnio, igvPorAnio, fraseEspecial, ejemplosMenu, primerAnio, ultimoAnio } from '../src/datos/igv.ts';

// La cuenta, tal cual la recibe el navegador: después de montos.js y con la tabla de tasas que la página
// le deja en window (src/datos/igv.ts), como en la página.
const VENTANA = { CODDVISOR_TASAS_IGV: tasasIgv };
const I = cargar(['montos.js', 'igv-cuenta.js'], { ...VENTANA }).CoddvisorIgv;
const PAGINA = readFileSync(new URL('../src/pages/herramientas/igv.astro', import.meta.url), 'utf8');
// Lo que lee la persona en la guía, sin las etiquetas: «S/ 118 ÷ 1.18 = <b>S/ 100</b>» se lee sin <b>.
const GUIA = PAGINA.replace(/<[^>]+>/g, '');

// Soles → céntimos, para escribir los casos como los escribe la guía.
const S = (soles) => Math.round(soles * 100);
const venta = (monto, { anio = 2026, tipo = 'general', incluye = true } = {}) =>
  I.cuenta({ monto: S(monto), incluye, tasa: I.tasa(I.tasas(anio), tipo) });
// Lo que la cuenta da, en soles, para compararlo con la guía.
const enSoles = (x) => ({ base: x.base / 100, igv: x.igv / 100, total: x.total / 100 });
// Los objetos que crea la cuenta nacen en otro espacio (vm): se copian para compararlos.
const plano = (x) => (x === null ? null : { ...x });

test('el valor de venta es el precio ÷ (1 + tasa) al céntimo más cercano, en cada precio de S/ 0.01 a S/ 2,000', () => {
  // La guía (pasos 3 a 5): divida entre 1.18, reste, y «revise que valor de venta + IGV dé exactamente el
  // precio». Las cifras esperadas salen de una cuenta de enteros que no pasa por decimales: la mitad
  // hacia arriba es 2 × a + b, dividido entre 2 × b, sin resto. Así se revisa también la parte
  // municipal: el IGV × la tasa municipal ÷ la tasa total, al céntimo más cercano. Que las partes sumen
  // el todo se revisa aparte: lo promete la cuenta, y si alguien la cambia, que no lo rompa.
  const redondo = (a, b) => Math.floor((2 * a + b) / (2 * b));
  for (const tasa of [{ igv: 1550, ipm: 250 }, { igv: 800, ipm: 250 }, { igv: 1200, ipm: 300 }]) {
    const total = tasa.igv + tasa.ipm, d = 10000 + total;
    for (let precio = 1; precio <= 200000; precio++) {
      const x = I.cuenta({ monto: precio, incluye: true, tasa });
      const base = redondo(precio * 10000, d), igv = precio - base;
      if (x.base !== base) assert.fail(`S/ ${precio / 100} ÷ ${d / 10000}: dio ${x.base}, debía ${base}`);
      if (x.igv !== igv) assert.fail(`S/ ${precio / 100}: el IGV dio ${x.igv}, debía ${igv}`);
      if (x.ipm !== redondo(igv * tasa.ipm, total)) assert.fail(`S/ ${precio / 100}: la parte municipal dio ${x.ipm}`);
      if (x.base + x.igv !== precio || x.ipm + x.igvSolo !== x.igv) assert.fail(`S/ ${precio / 100}: las partes no suman`);
    }
  }
});

test('«Todavía no»: el IGV es el valor de venta por la tasa, y el precio es la suma', () => {
  // La guía: «IGV = valor de venta × 0.18, y precio = valor de venta + IGV».
  assert.deepEqual(enSoles(venta(100, { incluye: false })), { base: 100, igv: 18, total: 118 });
  // El error 2 de la guía: sumarle 18 % a S/ 118 da S/ 139.24. Bien hecho solo si 118 es el valor de venta.
  assert.deepEqual(enSoles(venta(118, { incluye: false })), { base: 118, igv: 21.24, total: 139.24 });
  // Medio céntimo se redondea hacia arriba: S/ 0.25 × 18 % = 4.5 céntimos → 5.
  assert.deepEqual(plano(venta(0.25, { incluye: false })), { base: 25, igv: 5, total: 30, ipm: 1, igvSolo: 4, tasa: 1800 });
  for (let valor = 1; valor <= 200000; valor++) {
    const x = I.cuenta({ monto: valor, incluye: false, tasa: { igv: 1550, ipm: 250 } });
    if (x.total !== x.base + x.igv || x.base !== valor) assert.fail(`S/ ${valor / 100}: no suma`);
    if (x.igv !== Math.floor((2 * valor * 1800 + 10000) / 20000)) assert.fail(`S/ ${valor / 100}: IGV ${x.igv}`);
  }
});

test('los ejemplos de la guía dan lo que dice la guía', () => {
  const casos = [
    // [lo que dice la guía, la venta, lo que debe dar]
    ['S/ 118 ÷ 1.18 = S/ 100', venta(118), { base: 100, igv: 18, total: 118 }],
    ['Un producto a S/ 25.90: valor de venta S/ 25.90 ÷ 1.18 = S/ 21.95', venta(25.9), { base: 21.95, igv: 3.95, total: 25.9 }],
    ['Si vendió S/ 1,180 con IGV incluido, su venta es S/ 1,000', venta(1180), { base: 1000, igv: 180, total: 1180 }],
  ];
  for (const [frase, x, esperado] of casos) {
    assert.ok(GUIA.includes(frase), `La guía ya no dice «${frase}». Si cambió el ejemplo, cambie también este caso.`);
    assert.deepEqual(enSoles(x), esperado, frase);
  }
});

test('18 % todos los años, repartido entre IGV y municipal como manda la Ley 32387', () => {
  const reparto = { 2026: [1550, 250], 2027: [1500, 300], 2028: [1450, 350], 2029: [1400, 400] };
  for (const [anio, [igv, ipm]] of Object.entries(reparto)) {
    const t = I.tasas(Number(anio));
    assert.equal(t.conocido, true, anio);
    assert.deepEqual(plano(t.general), { igv, ipm }, anio);
    assert.equal(t.general.igv + t.general.ipm, 1800, `${anio}: el total sigue en 18 %`);
  }
  // Con S/ 118, la parte municipal crece cada año y el IGV de la boleta sigue en S/ 18.
  assert.deepEqual([venta(118).igvSolo, venta(118).ipm], [1550, 250]);
  assert.deepEqual([venta(118, { anio: 2029 }).igvSolo, venta(118, { anio: 2029 }).ipm], [1400, 400]);
  assert.equal(venta(118, { anio: 2029 }).igv, 1800);
});

test('la tasa especial: 10.5 % en 2026, 15 % en 2027 y ninguna desde 2028', () => {
  assert.deepEqual(plano(I.tasas(2026).especial), { igv: 800, ipm: 250 });
  assert.deepEqual(plano(I.tasas(2027).especial), { igv: 1200, ipm: 300 });
  assert.equal(I.tasas(2028).especial, null);
  assert.equal(I.tasas(2029).especial, null);
  // Un menú de S/ 50 en 2027: 50 ÷ 1.15 = 43.48.
  assert.deepEqual(enSoles(venta(50, { anio: 2027, tipo: 'especial' })), { base: 43.48, igv: 6.52, total: 50 });
  // Desde 2028, si algo pide la especial, se cobra la general.
  assert.deepEqual(enSoles(venta(118, { anio: 2028, tipo: 'especial' })), { base: 100, igv: 18, total: 118 });
  // Lo que la guía dice de estas tasas sale de la misma tabla: lo revisan las pruebas de las frases, abajo.
});

test('un año fuera de la tabla no adivina: usa el reparto de su último año y avisa', () => {
  const t = I.tasas(2030);
  assert.equal(t.conocido, false);
  assert.deepEqual(plano(t.general), { igv: 1400, ipm: 400 });
  assert.equal(t.especial, null);
  assert.equal(I.tasas(2025).conocido, false);
});

test('el Nuevo RUS no cobra IGV: todo el monto es suyo, lo incluya o no', () => {
  assert.equal(I.tasa(I.tasas(2026), 'rus'), null);
  for (const incluye of [true, false]) {
    assert.deepEqual(plano(I.cuenta({ monto: S(118), incluye, tasa: null })), { base: 11800, igv: 0, total: 11800, ipm: 0, igvSolo: 0, tasa: 0 });
  }
});

test('la boleta pide el nombre y el documento del cliente solo si pasa de S/ 700', () => {
  assert.equal(I.pideDni(S(700)), false, 'S/ 700 justo no pasa');
  assert.equal(I.pideDni(S(700.01)), true);
  // Cuenta lo que paga el cliente, no el valor de venta: S/ 600 más IGV son S/ 708.
  assert.equal(I.pideDni(venta(600, { incluye: false }).total), true);
  assert.equal(I.pideDni(venta(600).total), false);
});

test('lo escrito se lee como lo escribe una persona', () => {
  assert.equal(I.centimos('118.00'), 11800);
  assert.equal(I.centimos('118'), 11800);
  assert.equal(I.centimos('12,50'), 1250, 'coma decimal');
  assert.equal(I.centimos('1,180'), 118000, 'coma de miles');
  assert.equal(I.centimos('1,234.50'), 123450);
  assert.equal(I.centimos('S/ 12.50'), 1250, 'con el símbolo (EX-13)');
  assert.equal(I.centimos('S/1,180'), 118000);
  assert.equal(I.centimos('S/. 25.90'), 2590, 'con el símbolo de antes, «S/.»: antes daba S/ 0.25');
  assert.equal(I.centimos('S/.1,180'), 118000);
  assert.equal(I.centimos('S/ .50'), 50, 'el punto suelto es el decimal: cincuenta céntimos, no S/ 50');
  assert.equal(I.centimos(' 25.90 '), 2590);
  assert.equal(I.centimos('1.15'), 115, 'sin errores de decimales');
  assert.equal(I.centimos(''), 0);
  assert.equal(I.centimos('abc'), 0);
  assert.equal(I.centimos('-5'), 0, 'un precio negativo no es un precio');
  assert.equal(I.soles(123450), 'S/ 1,234.50');
  assert.equal(I.pct(1550), '15.5 %');
  assert.equal(I.pct(1800), '18 %');
  assert.equal(I.divisor(1800), '1.18');
  assert.equal(I.divisor(1050), '1.105');
  assert.equal(I.divisor(1500), '1.15');
});

// ---------- La pantalla, en una página falsa ----------

// La página trae escritas las cifras de 2026 para quien todavía no carga el programa: la página falsa
// abre ese año, con lo que la página trae elegido y lo que trae oculto.
const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'igv-cuenta.js', 'igv.js'], formulario: 'igv', hoy: '2026-11-28T12:00:00',
  campos: { monto: '118.00' }, elegidos: { incluye: 'si', tasa: 'general' },
  ocultos: ['[data-r="aviso-anio"]', '[data-c="sin-factura"]'], ventana: { ...VENTANA }, ...opciones,
});

test('al abrir, la página pinta lo mismo que trae escrito para quien todavía no carga el programa', () => {
  const p = pagina();
  for (const clave of ['igv', 'frase', 'base', 'lbl-igv', 'igv-solo', 'lbl-ipm', 'ipm', 'c-base', 'c-igv', 'c-igv-tasa', 'c-boleta', 'tasa-especial']) {
    const escrito = PAGINA.match(new RegExp(`data-r="${clave}"[^>]*>([^<]*)<`));
    assert.ok(escrito, `igv.astro no tiene data-r="${clave}"`);
    assert.equal(p.r(clave), escrito[1], clave);
  }
});

test('la pantalla dice la cuenta con los números de la persona', () => {
  const p = pagina();
  p.escribir({ monto: '25.90' });
  assert.equal(p.r('igv'), 'S/ 3.95');
  assert.equal(p.r('frase'), 'De los S/ 25.90 que paga el cliente, S/ 21.95 son suyos.');
  assert.equal(p.de('[data-r="cuenta"]').innerHTML, '25.90 ÷ 1.18 = <span class="ce">21.95</span><br>25.90 − 21.95 = <span class="am">3.95</span>');
  p.elegir({ incluye: 'no' });
  assert.equal(p.r('frase'), 'Cobre S/ 30.56: su valor de venta más el IGV.');
  assert.equal(p.de('[data-r="cuenta"]').innerHTML, '25.90 × 0.18 = <span class="am">4.66</span><br>25.90 + 4.66 = <span class="ce">30.56</span>');
});

test('en el Nuevo RUS la pantalla no muestra ningún IGV', () => {
  const p = pagina();
  p.elegir({ tasa: 'rus' });
  assert.equal(p.r('et'), 'Nuevo RUS');
  assert.equal(p.r('igv'), 'No cobra IGV');
  assert.equal(p.r('frase'), 'El cliente paga S/ 118.00. Usted paga su cuota fija del Nuevo RUS.');
  assert.equal(p.de('[data-barra-n]').textContent, 'No cobra IGV');
  assert.equal(p.r('c-boleta'), 'No lleva IGV: su cuota del mes lo reemplaza.');
  assert.equal(p.de('[data-c="factura"]').hidden, true, 'en el Nuevo RUS no se emiten facturas');
  assert.equal(p.de('[data-c="sin-factura"]').hidden, false);
  assert.equal(p.de('[data-b="igv"]').hidden, true);
  assert.equal(p.de('[data-b="ipm"]').hidden, true);
  assert.equal(p.de('input[name="incluye"]').disabled, true, '«Ya lo incluye» y «Todavía no» no aplican');
  assert.equal(p.de('[data-r="por-que"]').hidden, true, 'no se divide entre 1.18');
});

test('al tocar un botón, el número grande escribe su valor de una vez, sin contar', () => {
  // El navegador avisa dos veces al tocar un botón, «input» y «change»: las dos escriben lo mismo. Sin
  // cuenta animada (la calma, guía de marca versión 6), la cifra a la vista es la final desde el inicio.
  const p = pagina({ animar: true });
  p.elegir({ incluye: 'no' });
  assert.equal(p.r('igv'), 'S/ 21.24');
  p.avanzar(1000);
  assert.equal(p.r('igv'), 'S/ 21.24');
});

test('elegir el Nuevo RUS mientras el número grande cuenta deja «No cobra IGV» (el caso de la #125)', () => {
  // Antes de la #125, la cuenta que ya había empezado seguía y terminaba escribiendo un IGV, por
  // ejemplo «S/ 13.73», bajo el rótulo «Nuevo RUS».
  const p = pagina({ animar: true });
  p.escribir({ monto: '90' });
  p.avanzar(100);
  assert.equal(p.r('igv'), 'S/ 13.73', 'el IGV de los S/ 90, ya escrito');
  p.elegir({ tasa: 'rus' });
  p.avanzar(1000);
  assert.equal(p.r('et'), 'Nuevo RUS');
  assert.equal(p.r('igv'), 'No cobra IGV');
  // Y al volver a 18 %, cuenta hasta el IGV de los S/ 90.
  p.elegir({ tasa: 'general' });
  p.avanzar(1000);
  assert.equal(p.r('igv'), 'S/ 13.73');
});

test('el aviso del DNI sale con la boleta de más de S/ 700', () => {
  const p = pagina();
  p.escribir({ monto: '700' });
  assert.equal(p.de('[data-c="dni"]').classList.contains('ve'), false);
  p.escribir({ monto: '700.01' });
  assert.equal(p.de('[data-c="dni"]').classList.contains('ve'), true);
  p.escribir({ monto: '600' });
  p.elegir({ incluye: 'no' });
  assert.equal(p.de('[data-c="dni"]').classList.contains('ve'), true, 'S/ 600 más IGV son S/ 708');
});

test('la tasa especial se apaga cuando termina, y un año sin tabla avisa', () => {
  assert.equal(pagina().r('tasa-especial'), '10.5 %');
  assert.equal(pagina().r('ayuda-tasa'), 'La mayoría de negocios paga 18 %. En 2026: 15.5 % de IGV + 2.5 % municipal.');
  assert.equal(pagina({ hoy: '2027-03-01T12:00:00' }).r('ayuda-tasa'), 'La mayoría de negocios paga 18 %. En 2027: 15 % de IGV + 3 % municipal.');
  assert.equal(pagina({ hoy: '2027-03-01T12:00:00' }).r('tasa-especial'), '15 %');
  const p = pagina({ hoy: '2028-03-01T12:00:00' });
  assert.equal(p.de('#ig-especial').disabled, true);
  assert.equal(p.r('tasa-especial'), 'Especial');
  assert.match(p.r('ayuda-tasa'), /terminó el 31 de diciembre de 2027/);
  assert.equal(p.de('[data-r="aviso-anio"]').hidden, true, '2028 está en la tabla: no hay aviso');
  const lejos = pagina({ hoy: '2031-03-01T12:00:00' });
  assert.equal(lejos.de('[data-r="aviso-anio"]').hidden, false, 'después de 2029 la página avisa');
  assert.equal(lejos.r('ayuda-tasa'), 'La mayoría de negocios paga 18 %. Revise el reparto vigente en SUNAT. La tasa especial de restaurantes y hoteles terminó el 31 de diciembre de 2027.');
});

test('«Copiar resultado» copia la cuenta de la factura', async () => {
  const p = pagina();
  p.escribir({ monto: '1,180' });
  assert.equal(await p.copiar(), 'Precio S/ 1,180.00: valor de venta S/ 1,000.00, IGV S/ 180.00.');
});

test('al salir del Nuevo RUS, «Ya lo incluye» y «Todavía no» vuelven a encenderse', () => {
  const p = pagina();
  p.elegir({ tasa: 'rus' });
  assert.equal(p.de('input[name="incluye"]').disabled, true);
  p.elegir({ tasa: 'general' });
  assert.equal(p.de('input[name="incluye"]').disabled, false);
  assert.equal(p.de('[data-r="por-que"]').hidden, false, 'y vuelve el enlace de por qué se divide entre 1.18');
});

test('la barra del celular dice el IGV, no el precio', () => {
  const p = pagina();
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 18.00');
  p.escribir({ monto: '100' });
  p.elegir({ incluye: 'no' });
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 18.00', 'con «Todavía no», el IGV de S/ 100 sigue siendo S/ 18');
  p.elegir({ tasa: 'especial' });
  assert.equal(p.de('[data-barra-n]').textContent, 'S/ 10.50');
});

test('«Pruebe con su precio», en la guía, hace la misma cuenta con la tasa general del año', () => {
  const p = pagina({ ids: ['esc-precio'] });
  // Al abrir, con el precio de la etiqueta del ejemplo de la guía: S/ 118.
  assert.equal(p.de('[data-e="p"]').textContent, 'S/ 118.00');
  assert.equal(p.de('[data-e="v"]').textContent, '100.00');
  assert.equal(p.de('[data-e="i"]').textContent, '18.00');
  const precio = p.de('#esc-precio');
  precio.value = '25.90';
  precio.oyentes.input.forEach((f) => f({}));
  assert.equal(p.de('[data-e="v"]').textContent, '21.95');
  assert.equal(p.de('[data-e="i"]').textContent, '3.95');
  assert.equal(p.de('[data-eb="s"]').textContent, 'Suyo S/ 21.95');
  assert.equal(p.de('[data-eb="i"]').textContent, 'IGV S/ 3.95');
  // Las barras aparecen con el paso de la guía que se está leyendo.
  assert.equal(p.de('[data-eb="s"]').style.flexGrow, 0);
  p.eventoDePagina('guia:paso', 3);
  assert.equal(p.de('[data-eb="s"]').style.flexGrow, '84.75');
  assert.equal(p.de('[data-eb="i"]').style.flexGrow, '15.25');
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'igv.astro'), []);
});

test('si no cargó la cuenta (igv-cuenta.js), la página lo dice en vez de quedarse en S/ 18.00', () => {
  const p = pagina({ archivos: ['igv.js'] });
  assert.equal(p.r('igv'), '—');
  assert.equal(p.r('frase'), 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.');
});

test('lo que el programa busca existe en la página: campos, ids, clases y [data-…]', () => {
  const p = pagina();
  p.elegir({ tasa: 'rus' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'igv.astro'), []);
});

test('la página dice los cuatro requisitos de la tasa de restaurantes, con el de la vinculación', async () => {
  const { readFileSync } = await import('node:fs');
  const pagina = readFileSync(new URL('../src/pages/herramientas/igv.astro', import.meta.url), 'utf8');
  const parrafo = pagina.slice(pagina.indexOf('<b>Restaurantes, hoteles y alojamientos turísticos.</b>'));
  const hasta = parrafo.slice(0, parrafo.indexOf('</p>'));
  for (const requisito of ['micro o pequeña empresa', '1,700 UIT', '70 %', 'no está vinculado económicamente']) {
    assert.ok(hasta.includes(requisito), requisito);
  }
  assert.ok(pagina.includes('art. 2.4'), 'cita el artículo del requisito');
});

test('las tasas llegan de src/datos/igv.ts: la página se las pasa a la cuenta, y sin ellas no hay cuenta', () => {
  // Un solo lugar para las tasas: el texto de la guía y la cuenta del navegador las leen de la misma tabla.
  assert.ok(PAGINA.includes('define:vars={{ tasasIgv }}>window.CODDVISOR_TASAS_IGV = tasasIgv;'),
    'igv.astro le pasa la tabla de src/datos/igv.ts a la cuenta');
  assert.ok(PAGINA.indexOf('CODDVISOR_TASAS_IGV') < PAGINA.indexOf("'/herramientas/igv-cuenta.js'"), 'antes de la cuenta');
  assert.ok(!/(igv|ipm):\s*[1-9]/.test(readFileSync(new URL('../public/herramientas/igv-cuenta.js', import.meta.url), 'utf8')),
    'igv-cuenta.js no trae una copia de la tabla');
  // Sin la tabla, la cuenta no se registra y la pantalla dice que no cargó, en vez de inventar una tasa.
  assert.equal(cargar(['montos.js', 'igv-cuenta.js']).CoddvisorIgv, undefined);
  const p = pagina({ ventana: {} });
  assert.equal(p.r('frase'), 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.');
});

test('el fin de la tasa especial sale de la tabla, no del programa', () => {
  // Ley 31556, según la Ley 32219: termina el 31 de diciembre de 2027.
  assert.equal(I.FIN_ESPECIAL, 2027);
  // Si una ley la alargara un año, basta con la fila nueva en src/datos/igv.ts.
  const alargada = { ...tasasIgv, 2028: { ...tasasIgv[2028], especial: { igv: 1200, ipm: 350 } } };
  const p = pagina({ hoy: '2029-03-01T12:00:00', ventana: { CODDVISOR_TASAS_IGV: alargada } });
  assert.match(p.r('ayuda-tasa'), /terminó el 31 de diciembre de 2028\.$/);
  assert.equal(pagina({ hoy: '2028-03-01T12:00:00', ventana: { CODDVISOR_TASAS_IGV: alargada } }).r('tasa-especial'), '15.5 %');
});

// ---------- Las frases de la guía: salen de la misma tabla que la cuenta ----------
// La página escribe sus frases con src/datos/igv.ts, desde el año en que se publica, y cada frase nombra
// su año. Estas pruebas leen cada tasa escrita en esas frases y la comparan con la que la cuenta usa
// para ese año: si no coinciden, fallan.
const ANIOS = Object.keys(tasasIgv).map(Number);
const DESDES = [...ANIOS, ANIOS[0] - 1, Math.max(...ANIOS) + 1];
const tasa = (texto) => Math.round(Number(texto) * 100);

test('la guía no escribe a mano ninguna tasa: fuera de la calculadora, solo 18 %, 70 % y 30 %', () => {
  // La calculadora (el formulario) trae las cifras de 2026 para quien todavía no carga el programa; las
  // revisa «al abrir». Todo lo demás con una tasa la toma de src/datos/igv.ts.
  const fuera = PAGINA.replace(/<form[\s\S]*?<\/form>/, '').replace(/^---[\s\S]*?^---$/m, '');
  const escritas = [...fuera.matchAll(/(\d+(?:\.\d+)?) ?%/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(escritas)].sort(), ['18', '30', '70'],
    'una tasa escrita a mano en igv.astro: escríbala con src/datos/igv.ts, para que diga la de su año');
  for (const uso of ['repartoPorAnio(anio)', 'repartoPorAnio(anio, 2)', 'igvPorAnio(anio)', 'fraseEspecial(anio)', 'ejemplosMenu(anio)']) {
    assert.ok(PAGINA.includes(uso), `igv.astro escribe ${uso}`);
  }
  assert.ok(PAGINA.includes('const anio = new Date().getFullYear();'), 'desde el año en que se publica');
});

test('el reparto del 18 % que escribe la guía es el de la cuenta en cada año', () => {
  assert.equal(repartoPorAnio(2026),
    'en 2026, 15.5 % de IGV y 2.5 % municipal; en 2027, 15 % y 3 %; en 2028, 14.5 % y 3.5 %; y en 2029, 14 % y 4 %');
  assert.equal(repartoPorAnio(2026, 2), 'en 2026, 15.5 % de IGV y 2.5 % municipal; y en 2027, 15 % y 3 %');
  assert.equal(repartoPorAnio(2027, 2), 'en 2027, 15 % de IGV y 3 % municipal; y en 2028, 14.5 % y 3.5 %');
  assert.equal(igvPorAnio(2026), '15.5 % o 15 %');
  for (const desde of DESDES) {
    const frase = repartoPorAnio(desde);
    const dichos = [...frase.matchAll(/en (\d{4}), (\d+(?:\.\d+)?) %(?: de IGV)? y (\d+(?:\.\d+)?) %/g)];
    assert.ok(dichos.length > 0, `desde ${desde}: ${frase}`);
    for (const [, anio, igv, ipm] of dichos) {
      assert.deepEqual({ igv: tasa(igv), ipm: tasa(ipm) }, plano(I.tasas(Number(anio)).general), `${anio}: ${frase}`);
      assert.ok(Number(anio) >= Math.min(desde, Math.max(...ANIOS)), `desde ${desde} no dice años que ya pasaron: ${frase}`);
    }
    for (const igv of igvPorAnio(desde).split(/, | o /)) {
      assert.ok(ANIOS.some((a) => a >= Math.min(desde, Math.max(...ANIOS)) && pct(I.tasas(a).general.igv) === igv), `desde ${desde}: ${igv}`);
    }
  }
  assert.equal(`${primerAnio()} a ${ultimoAnio()}`, '2026 a 2029');
});

test('la tasa especial que escribe la guía es la de la cuenta en cada año, y dice cuándo termina', () => {
  assert.equal(fraseEspecial(2026), 'En 2026 es 10.5 % (8 % de IGV + 2.5 % municipal); desde el 1 de enero de 2027, 15 % (12 % + 3 %). ' +
    'Termina el 31 de diciembre de 2027: desde 2028, se paga la tasa general de 18 %.');
  assert.equal(fraseEspecial(2027), 'En 2027 es 15 % (12 % de IGV + 3 % municipal). Termina el 31 de diciembre de 2027: desde 2028, se paga la tasa general de 18 %.');
  assert.equal(fraseEspecial(2028), 'Terminó el 31 de diciembre de 2027: desde 2028, se paga la tasa general de 18 %.');
  for (const desde of DESDES) {
    const frase = fraseEspecial(desde);
    for (const [, anio, total, igv, ipm] of frase.matchAll(/(?:En|de) (\d{4}),? (?:es )?(\d+(?:\.\d+)?) % \((\d+(?:\.\d+)?) %(?: de IGV)? \+ (\d+(?:\.\d+)?) %/g)) {
      const e = I.tasas(Number(anio)).especial;
      assert.ok(e, `${anio} no tiene tasa especial en la cuenta: ${frase}`);
      assert.deepEqual({ igv: tasa(igv), ipm: tasa(ipm) }, plano(e), `${anio}: ${frase}`);
      assert.equal(tasa(total), e.igv + e.ipm, `${anio}: ${frase}`);
    }
    assert.ok(frase.includes(`31 de diciembre de ${I.FIN_ESPECIAL}`), `dice el fin que usa la cuenta: ${frase}`);
  }
});

test('el ejemplo del menú de S/ 50 da lo que da la cuenta con la tasa especial de su año', () => {
  assert.deepEqual(ejemplosMenu(2026), [
    'En 2026, con 10.5 %, se divide entre 1.105. Un menú de S/ 50: valor de venta S/ 50 ÷ 1.105 = S/ 45.25, e IGV = S/ 4.75.',
    'Desde el 1 de enero de 2027, con 15 %, se divide entre 1.15. Un menú de S/ 50: valor de venta S/ 50 ÷ 1.15 = S/ 43.48, e IGV = S/ 6.52.',
  ]);
  assert.deepEqual(ejemplosMenu(2028), [], 'sin tasa especial, sin ejemplo');
  for (const desde of DESDES) {
    for (const ejemplo of ejemplosMenu(desde)) {
      const [, anio, total, d, precio, base, igv] = ejemplo.match(/(\d{4}), con (\d+(?:\.\d+)?) %, se divide entre ([\d.]+)\. Un menú de S\/ ([\d.]+): valor de venta S\/ [\d.]+ ÷ [\d.]+ = S\/ ([\d.]+), e IGV = S\/ ([\d.]+)\./);
      const e = I.tasas(Number(anio)).especial;
      assert.equal(tasa(total), e.igv + e.ipm, ejemplo);
      assert.equal(d, I.divisor(e.igv + e.ipm), ejemplo);
      assert.deepEqual(enSoles(venta(Number(precio), { anio: Number(anio), tipo: 'especial' })),
        { base: Number(base), igv: Number(igv), total: Number(precio) }, ejemplo);
    }
  }
});

test('las piezas de las frases escriben y cuentan igual que la cuenta, con cada tasa de la tabla', () => {
  const tasas = ANIOS.flatMap((a) => [tasasIgv[a].general, tasasIgv[a].especial].filter(Boolean));
  for (const t of tasas) {
    for (const p of [t.igv, t.ipm, t.igv + t.ipm]) {
      assert.equal(pct(p), I.pct(p));
      assert.equal(divisor(p), I.divisor(p));
    }
    const total = t.igv + t.ipm;
    for (let precio = 1; precio <= 200000; precio++) {
      const x = I.cuenta({ monto: precio, incluye: true, tasa: t }), y = sinIgv(precio, total);
      if (x.base !== y.base || x.igv !== y.impuesto) assert.fail(`S/ ${precio / 100} con ${total}: la guía y la cuenta no dan lo mismo`);
    }
  }
});

test('los artículos del blog que escriben el reparto del 18 % dicen el de la cuenta para su año', async () => {
  // Un artículo no puede leer src/datos/igv.ts: escribe el reparto con su año («en 2026, 15.5 % más
  // 2.5 %»). Esta prueba lee cada reparto escrito con su año y lo compara con la cuenta, para que el
  // cambio de cada enero (Ley 32387) no deje una cifra vieja sin año. ventas-cliente.md lo pide el
  // calendario de LEEME.md.
  const { readdirSync } = await import('node:fs');
  const carpeta = new URL('../src/articulos/', import.meta.url);
  let leidos = 0;
  for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith('.md'))) {
    const texto = readFileSync(new URL(archivo, carpeta), 'utf8');
    // Primero cada reparto que sume 18 %, esté donde esté; después, su año: el último que se escribe
    // antes de la cifra en la misma línea, sin otra cifra pegada (para no leer «2387» en «32387»).
    for (const m of texto.matchAll(/(?<![\d.])(\d+(?:\.\d+)?) % (?:de IGV )?(?:más|y|\+) (\d+(?:\.\d+)?) %/g)) {
      const [igv, ipm] = [tasa(m[1]), tasa(m[2])];
      if (igv + ipm !== 1800) continue;
      leidos++;
      const antes = texto.slice(texto.lastIndexOf('\n', m.index) + 1, m.index);
      const anio = [...antes.matchAll(/(?<!\d)\d{4}(?!\d)/g)].at(-1)?.[0];
      assert.ok(anio, `${archivo}: «${m[0]}» no dice de qué año es el reparto`);
      const t = I.tasas(Number(anio));
      assert.ok(t.conocido, `${archivo}: «${m[0]}» nombra un año que no está en la tabla (${anio})`);
      assert.deepEqual({ igv, ipm }, plano(t.general), `${archivo}: «${m[0]}» no es el reparto de ${anio}`);
    }
  }
  assert.ok(leidos >= 5, `leyó ${leidos} repartos: ventas-cliente.md (2026 dos veces y 2027) y declarar-en-cero.md (dos)`);
  const ventas = readFileSync(new URL('ventas-cliente.md', carpeta), 'utf8');
  assert.ok(/1 de enero de 2027, 15 % más 3 %/.test(ventas), 'ventas-cliente.md dice el reparto de 2027');
});
