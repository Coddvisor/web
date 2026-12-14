// La herramienta «Precio de venta y margen»: su cuenta (public/herramientas/precio-y-margen-cuenta.js)
// y su pantalla (public/herramientas/precio-y-margen.js).
//
// La cuenta es la del paso 3 de la guía «Cómo ponerle precio a lo que vende» (src/articulos/poner-precio.md),
// en el bloque entre las marcas precio-y-margen:
//   para que le deje un % del precio, divida el costo entre (100 − ese %) ÷ 100, y redondee para arriba.
// Y el error que no se ve: sumarle al costo el % que quiere que le deje. La herramienta hace las dos
// cuentas y lo dice. El IGV no se calcula aquí: es el de la calculadora del IGV (igv-cuenta.js), con la
// tasa del año de la venta, de src/datos/igv.ts. Si la guía cambia su cuenta, la huella de abajo falla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import { herramientas } from '../src/datos/herramientas.ts';
import { temas } from '../src/datos/temas.ts';
import { tasasIgv } from '../src/datos/igv.ts';

const ARCHIVOS = ['montos.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js', 'igv-cuenta.js', 'precio-y-margen-cuenta.js'];
const VENTANA = { CODDVISOR_TASAS_IGV: tasasIgv };
const w = cargar(ARCHIVOS, { ...VENTANA });
const P = w.CoddvisorPrecio;
const S = (soles) => Math.round(soles * 100);
const plano = (x) => JSON.parse(JSON.stringify(x));
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const ARTICULO = leer('src/articulos/poner-precio.md');
const PAGINA_ = () => leer('src/pages/herramientas/precio-y-margen.astro');

// Un caso: los montos en soles y el porcentaje como lo escribe la persona (25 es 25 %).
const caso = ({ costo, extra, precio, pct, modo = 'margen', igv = 'no', anio = 2026 }) => P.cuenta({
  costo: costo == null ? null : S(costo), extra: extra == null ? null : S(extra),
  precio: precio == null ? null : S(precio), pct: pct == null ? null : Math.round(pct * 100), modo, igv, anio,
});

/* ---------- La cuenta de la guía ---------- */

// La huella del bloque del paso 3 con que se revisó la herramienta. Si cambia, alguien tiene que mirar
// si precio-y-margen-cuenta.js sigue haciendo la misma cuenta.
const HUELLA = '608323635bd62650';
const huellaDe = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 16);

test('la herramienta hace la cuenta del paso 3 de la guía con que se revisó', () => {
  const bloque = ARTICULO.match(/<!-- precio-y-margen -->\n([\s\S]*?)\n<!-- \/precio-y-margen -->/);
  assert.ok(bloque, 'poner-precio.md no tiene el bloque del paso 3 entre sus marcas precio-y-margen');
  const huella = huellaDe(bloque[1]);
  assert.equal(huella, HUELLA, 'La cuenta del precio cambió en la guía. Revise que precio-y-margen-cuenta.js y la ' +
    `guía de la herramienta digan lo mismo, y que los casos de abajo sigan dando su precio. Si todo sigue igual, cambie HUELLA por «${huella}».`);
});

test('la tabla de la guía: dividir el costo entre su número da el precio que deja ese %', () => {
  const tabla = [...ARTICULO.matchAll(/^\| (\d+) % \| (0\.\d+) \|$/gm)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(tabla.length, 7, 'la tabla del paso 3 tiene siete filas');
  for (const [pct, divisor] of tabla) {
    assert.equal(divisor, (100 - pct) / 100, `${pct} %: el número es (100 − ${pct}) ÷ 100`);
    // S/ 60.00 entre el número de la tabla, redondeado para arriba al céntimo, como la calculadora del celular.
    const r = caso({ costo: 60, pct });
    assert.equal(r.exacto, Math.ceil(Math.round(6000 / divisor * 1e6) / 1e6), `${pct} %`);
    assert.ok(r.margen >= pct * 10, `${pct} %: con el precio del letrero le deja al menos eso`);
  }
});

test('el ejemplo del paso 3: S/ 3.00 al 25 % es S/ 4.00; sumarle 25 % da S/ 3.75, que deja solo 20 %', () => {
  assert.ok(ARTICULO.includes('Con el producto de S/ 3.00: 3 ÷ 0.75 = **S/ 4.00**.'));
  assert.ok(ARTICULO.includes('Si se lo suma, cobra S/ 3.75 y le deja S/ 0.75. Pero S/ 0.75 de S/ 3.75 es el 20 %, no el 25 %.'));
  const r = caso({ costo: 3, pct: 25 });
  assert.equal(r.estado, 'listo');
  assert.equal(r.total, S(4));
  assert.equal(r.leQueda, S(1));
  assert.equal(r.margen, 250);
  assert.equal(r.recargo, 333, 'sobre el costo es 33.3 %');
  assert.deepEqual(plano(r.comun), { pct: 2500, precio: S(3.75), margen: 200 });
  const recargo = caso({ costo: 3, pct: 25, modo: 'recargo' });
  assert.equal(recargo.total, S(3.80), 'S/ 3.75, redondeado para arriba a S/ 3.80');
  assert.equal(recargo.exacto, S(3.75));
  assert.deepEqual(plano(recargo.comun), { pct: 2500, precio: S(4), margen: 200 }, 'sumarle 25 % deja 20 %; para 25 %, S/ 4.00');
});

test('la gaseosa que sube: S/ 2.30 al 20 % sale 2.875, y redondeado para arriba, S/ 2.90', () => {
  assert.ok(ARTICULO.includes('2.30 ÷ 0.80 = 2.875. Redondeado para arriba, S/ 2.90.'));
  const r = caso({ costo: 2.30, pct: 20 });
  assert.equal(r.exacto, S(2.88), 'al céntimo, siempre para arriba: nunca deja menos de lo pedido');
  assert.equal(r.total, S(2.90), 'el precio del letrero, a los 10 céntimos de arriba');
  assert.equal(r.margen, 207, 'con S/ 2.90 le deja 20.7 %');
});

test('con IGV: el producto de S/ 3.00 al 29.5 % y 18 % sale S/ 5.10 en el letrero, en 2026 y en 2027', () => {
  assert.ok(ARTICULO.includes('Redondeado para arriba, **S/ 5.10**.'));
  for (const anio of [2026, 2027]) {
    const r = caso({ costo: 3, pct: 29.5, igv: 'general', anio });
    assert.equal(r.tasa, 1800, `${anio}: 18 % en total`);
    assert.equal(r.total, S(5.10), `${anio}`);
    assert.equal(r.base + r.igv, r.total, 'lo suyo más el IGV es lo que paga el cliente');
    assert.equal(r.base, S(4.32));
    assert.equal(r.igv, S(0.78));
    assert.ok(r.margen >= 295, 'con el precio redondeado le deja al menos lo que pidió');
  }
});

test('la tasa especial de restaurantes y hoteles cambia de 2026 a 2027, y en 2028 ya no existe', () => {
  const en2026 = caso({ costo: 10, pct: 50, igv: 'especial', anio: 2026 });
  const en2027 = caso({ costo: 10, pct: 50, igv: 'especial', anio: 2027 });
  assert.equal(en2026.tasa, 1050);
  assert.equal(en2027.tasa, 1500);
  // Sin IGV es S/ 20.00 en los dos años; con la tasa de cada año, el letrero cambia.
  assert.equal(en2026.exactoConIgv, S(22.10));
  assert.equal(en2027.exactoConIgv, S(23.00));
  const en2028 = caso({ costo: 10, pct: 50, igv: 'especial', anio: 2028 });
  assert.equal(en2028.tasa, 1800, 'desde 2028 se paga la general');
  assert.equal(en2028.especial, false);
  assert.equal(caso({ costo: 10, pct: 50, igv: 'general', anio: 2031 }).conocido, false, 'un año fuera de la tabla se avisa');
});

test('sin IGV, el precio no lleva impuesto', () => {
  const r = caso({ costo: 20, pct: 40 });
  assert.equal(r.tasa, 0);
  assert.equal(r.igv, 0);
  assert.equal(r.base, r.total);
});

test('el transporte o el empaque de cada uno se suma a lo que le cuesta', () => {
  const r = caso({ costo: 18, extra: 2, pct: 40 });
  assert.equal(r.costo, S(20));
  assert.equal(r.exacto, S(33.34));
  assert.equal(r.total, S(33.40));
  assert.equal(r.leQueda, S(13.40));
  assert.equal(r.margen, 401);
  assert.equal(r.recargo, 670);
  assert.deepEqual(plano(r.comun), { pct: 4000, precio: S(28), margen: 286 }, 'sumarle 40 % deja 28.6 %');
});

test('un margen de 100 % o más no existe', () => {
  for (const pct of [100, 120]) {
    const r = caso({ costo: 10, pct });
    assert.equal(r.estado, 'imposible', `${pct} %`);
    assert.equal(r.total, null);
    assert.equal(P.veredicto(r).v, 'Ese margen no existe');
  }
  // Sobre el costo sí se puede sumar 100 % o más: es cobrar el doble.
  assert.equal(caso({ costo: 10, pct: 100, modo: 'recargo' }).total, S(20));
  assert.equal(caso({ costo: 10, pct: 100, modo: 'recargo' }).margen, 500);
});

test('costo cero: no hay precio que calcular, y un precio le deja el 100 %', () => {
  const r = caso({ costo: 0, pct: 30 });
  assert.equal(r.estado, 'sin-costo');
  assert.equal(P.veredicto(r).v, 'Escriba lo que le cuesta');
  const conPrecio = caso({ costo: 0, precio: 5, modo: 'precio' });
  assert.equal(conPrecio.estado, 'listo');
  assert.equal(conPrecio.margen, 1000);
  assert.equal(conPrecio.recargo, null, 'sobre un costo cero no hay porcentaje');
});

test('con su precio: cuánto le deja, y si pierde', () => {
  const r = caso({ costo: 8, precio: 10, modo: 'precio' });
  assert.equal(r.leQueda, S(2));
  assert.equal(r.margen, 200);
  assert.equal(r.recargo, 250);
  assert.equal(r.comun, null, 'con su precio no hay porcentaje que confundir');
  assert.equal(P.veredicto(r).v, 'Le deja S/ 2.00 por cada uno');
  // Con IGV, el precio que escribe es el del letrero: lo suyo sale sin el IGV.
  const conIgv = caso({ costo: 3, precio: 5.10, modo: 'precio', igv: 'general' });
  assert.equal(conIgv.base, S(4.32));
  assert.equal(conIgv.leQueda, S(1.32));
  const pierde = caso({ costo: 8, precio: 7, modo: 'precio' });
  assert.equal(pierde.leQueda, -S(1));
  assert.deepEqual(plano(P.veredicto(pierde)), { e: 'sobra', v: 'Pierde S/ 1.00 en cada uno', monto: -S(1),
    l: 'Su precio no paga lo que le cuesta. Súbalo o busque comprar más barato.' });
  assert.equal(P.veredicto(caso({ costo: 8, precio: 8, modo: 'precio' })).v, 'No le deja nada');
});

test('un margen que no llega a 100 % nunca se muestra como 100 %', () => {
  const r = caso({ costo: 10, pct: 99.99 });
  assert.equal(r.estado, 'listo');
  assert.ok(r.margen < 1000, `le deja menos que todo el precio, y dice ${P.porciento(r.margen)}`);
  assert.equal(r.margen, 999);
  // Solo con costo cero el precio entero es suyo.
  assert.equal(caso({ costo: 0, precio: 5, modo: 'precio' }).margen, 1000);
});

test('el error común solo se avisa si sumar al costo deja menos de lo pedido', () => {
  // 0.01 % sobre S/ 10.00, al céntimo, es S/ 10.01: deja 0.1 %, más de lo pedido. No hay error que avisar.
  const r = caso({ costo: 10, pct: 0.01 });
  assert.equal(r.estado, 'listo');
  assert.equal(P.comun(r), null);
  assert.equal(P.comun(caso({ costo: 10, pct: 0.01, modo: 'recargo' })), null);
  // Con un porcentaje de verdad, sí.
  assert.ok(P.comun(caso({ costo: 20, pct: 40 })));
  assert.ok(P.comun(caso({ costo: 20, pct: 40, modo: 'recargo' })));
});

test('con 0 % no le deja nada: se ve como su precio que no deja nada, no en verde', () => {
  const r = caso({ costo: 10, pct: 0 });
  assert.equal(r.leQueda, 0);
  const v = P.veredicto(r);
  assert.equal(v.e, 'venta');
  assert.equal(v.e, P.veredicto(caso({ costo: 10, precio: 10, modo: 'precio' })).e, 'igual que con su precio');
});

test('un número con signo menos se explica: no basta con «escriba solo números»', () => {
  for (const d of [{ costo: P.monto('-10'), pct: 3000 }, { costo: 1000, pct: P.porcentaje('-10') }]) {
    const r = P.cuenta({ modo: 'margen', igv: 'no', anio: 2026, ...d });
    assert.equal(r.estado, 'no-es-monto');
    assert.match(P.veredicto(r).l, /signo menos/);
  }
});

test('lo que falta o no es un número se pide, sin adivinar', () => {
  assert.equal(caso({}).estado, 'vacio');
  assert.equal(caso({ pct: 30 }).estado, 'falta-costo');
  assert.equal(caso({ costo: 10 }).estado, 'falta-pct');
  assert.equal(caso({ costo: 10, modo: 'precio' }).estado, 'falta-precio');
  assert.equal(caso({ costo: 10, precio: 0, modo: 'precio' }).estado, 'falta-precio');
  assert.equal(P.cuenta({ costo: NaN, pct: 3000, modo: 'margen', igv: 'no', anio: 2026 }).estado, 'no-es-monto');
  // El porcentaje se lee como lo escribe la persona.
  for (const [escrito, leido] of [['30', 3000], ['30 %', 3000], ['30%', 3000], ['22,5', 2250], ['0', 0], ['', null]]) {
    assert.equal(P.porcentaje(escrito), leido, `«${escrito}»`);
  }
  assert.ok(Number.isNaN(P.porcentaje('treinta')));
  assert.ok(Number.isNaN(P.porcentaje('-10')));
});

test('usa las piezas de las otras cuentas, no una copia', () => {
  // El IGV es el de la calculadora del IGV, y el lector de montos, el de la ganancia del mes.
  assert.equal(P.monto, w.CoddvisorGanancia.monto);
  assert.equal(P.porciento, w.CoddvisorGanancia.porciento);
  const programa = leer('public/herramientas/precio-y-margen-cuenta.js');
  assert.doesNotMatch(programa, /10000 \+ tasa|1\.18|1800/, 'el IGV se pide a igv-cuenta.js');
});

/* ---------- La pantalla ---------- */

const pagina = (opciones = {}) => paginaFalsa({
  archivos: [...ARCHIVOS, 'precio-y-margen.js'], formulario: 'precio', hoy: '2026-12-14T12:00:00',
  campos: { costo: '', extra: '', pct: '', precio: '' }, elegidos: { que: 'cobrar', forma: 'margen', igv: 'no' },
  ocultos: ['[data-r="aviso-anio"]', '[data-comun]', '[data-modo-campos="precio"]', '[data-fila="igv"]', '[data-fila="sin-igv"]'],
  ventana: { ...VENTANA }, ...opciones,
});
const ejemplo = (p) => p.de('[data-accion="ejemplo"]').oyentes.click[0]();

test('vacía al abrir: pide lo que le cuesta', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Escriba lo que le cuesta');
  assert.equal(p.r('margen'), '—');
});

test('el ejemplo de la guía: el polo de S/ 18.00 con S/ 2.00 de transporte, al 40 %, se cobra S/ 33.40', () => {
  const p = pagina();
  ejemplo(p);
  assert.equal(p.r('veredicto'), 'Cobre S/ 33.40');
  assert.equal(p.r('costo'), 'S/ 20.00');
  assert.equal(p.r('exacto'), 'S/ 33.34');
  assert.equal(p.r('queda'), 'S/ 13.40');
  assert.equal(p.r('margen'), '40.1 %');
  assert.equal(p.r('recargo'), '67.0 %');
  assert.equal(p.de('[data-comun]').hidden, false);
  assert.equal(p.r('comun'), 'Si le suma 40 % a lo que le cuesta, cobra S/ 28.00 y le deja 28.6 %, no 40 %.');
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent, 'S/ 33.40');
  // La guía de abajo cuenta el mismo ejemplo.
  const guia = PAGINA_().replace(/<[^>]+>/g, '');
  for (const cifra of ['S/ 18.00', 'S/ 2.00', 'S/ 20.00', '33.34', 'S/ 33.40', 'S/ 28.00', '28.6 %', '40.1 %']) {
    assert.ok(guia.includes(cifra), `la guía de la herramienta no dice ${cifra}`);
  }
});

test('con IGV, la pantalla muestra el precio con IGV y el IGV de cada venta', () => {
  const p = pagina();
  ejemplo(p);
  p.elegir({ igv: 'general' });
  assert.equal(p.r('veredicto'), 'Cobre S/ 39.40');
  assert.equal(p.r('sin-igv'), 'S/ 33.39');
  assert.equal(p.r('igv'), 'S/ 6.01');
  assert.equal(p.de('[data-fila="igv"]').hidden, false);
  assert.equal(p.r('queda'), 'S/ 13.39');
  assert.equal(p.r('exacto'), 'S/ 39.34');
  // La guía dice los mismos montos que la pantalla, y ningún precio sin IGV que la pantalla no muestre.
  const guia = PAGINA_().replace(/<[^>]+>/g, '');
  for (const r of ['veredicto', 'exacto', 'sin-igv', 'igv']) {
    const monto = p.r(r).replace(/^Cobre /, '');
    assert.ok(guia.includes(monto), `la guía del IGV no dice ${monto} (${r})`);
  }
  assert.doesNotMatch(guia, /S\/ 33\.34 sin IGV/, 'con IGV, lo suyo es S/ 33.39, no S/ 33.34');
});

test('la fila y la escena del precio al céntimo no dicen «sin redondear»: ya va redondeado al céntimo', () => {
  const pagina = PAGINA_();
  assert.doesNotMatch(pagina, /Sin redondear/);
  assert.match(pagina, /<p data-fila="exacto"><span>Precio al céntimo<\/span>/);
  assert.match(pagina, /<span>Precio al céntimo<\/span><span>33\.34<\/span>/);
});

test('la tasa especial se escribe con la del año, y se apaga cuando termina', () => {
  assert.equal(pagina().r('tasa-especial'), '10.5 %');
  assert.equal(pagina({ hoy: '2027-03-01T12:00:00' }).r('tasa-especial'), '15 %');
  const p = pagina({ hoy: '2028-03-01T12:00:00' });
  assert.equal(p.de('#pm-especial').disabled, true);
  assert.equal(p.de('[data-r="aviso-anio"]').hidden, true);
  assert.equal(pagina({ hoy: '2031-03-01T12:00:00' }).de('[data-r="aviso-anio"]').hidden, false);
});

test('con su precio: la página pide el precio y dice cuánto le deja', () => {
  const p = pagina();
  p.escribir({ costo: '8', precio: '10' });
  p.elegir({ que: 'precio' });
  assert.equal(p.de('[data-modo-campos="precio"]').hidden, false);
  assert.equal(p.de('[data-modo-campos="cobrar"]').hidden, true);
  assert.equal(p.r('veredicto'), 'Le deja S/ 2.00 por cada uno');
  assert.equal(p.r('margen'), '20.0 %');
  assert.equal(p.r('recargo'), '25.0 %');
  assert.equal(p.de('[data-comun]').hidden, true);
});

test('un margen de 100 % se explica, y el casillero que no es un número se marca', () => {
  const p = pagina();
  p.escribir({ costo: '10', pct: '100' });
  assert.equal(p.r('veredicto'), 'Ese margen no existe');
  p.escribir({ pct: 'mucho' });
  assert.equal(p.de('campo pct').getAttribute('aria-invalid'), 'true');
  assert.equal(p.de('campo costo').getAttribute('aria-invalid'), 'false');
  p.escribir({ pct: '30' });
  assert.equal(p.de('campo pct').getAttribute('aria-invalid'), 'false');
  assert.equal(p.r('veredicto'), 'Cobre S/ 14.30');
});

test('lo escrito se guarda en este navegador y vuelve al abrir', () => {
  const guardado = guardadoFalso();
  const p = pagina({ guardado });
  p.escribir({ costo: '12', pct: '30' });
  assert.match(guardado.datos['coddvisor-precio-y-margen-v1'], /"costo":"12"/);
  const otra = pagina({ guardado });
  assert.equal(otra.de('campo costo').value, '12');
  assert.equal(otra.r('veredicto'), 'Cobre S/ 17.20');
});

test('si no cargó la cuenta, dice qué hacer', () => {
  const p = pagina({ archivos: ['precio-y-margen.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
});

test('todo lo que el programa busca existe en la página', () => {
  const p = pagina();
  ejemplo(p);
  p.elegir({ igv: 'general' });
  p.elegir({ que: 'precio' });
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'precio-y-margen.astro'), []);
});

/* ---------- En el sitio ---------- */

test('está en la lista de herramientas, en su tema, y enlazada con la guía del precio en los dos sentidos', () => {
  const h = herramientas.find((x) => x.href === '/herramientas/precio-y-margen/');
  assert.ok(h, 'falta en src/datos/herramientas.ts');
  assert.equal(h.categoria, 'Finanzas del negocio');
  assert.ok(temas.find((t) => t.nombre === h.categoria).subtemas.includes(h.subtema));
  assert.equal(h.verificada, undefined, 'no es una fórmula de ley: el IGV es el de su calculadora');
  assert.match(ARTICULO, /\]\(\/herramientas\/precio-y-margen\/\)/, 'la guía lleva a la herramienta en su texto');
  assert.match(ARTICULO, /href: "\/herramientas\/precio-y-margen\/"/, 'y en sus enlaces');
  for (const destino of ['/blog/poner-precio/', '/herramientas/igv/', '/herramientas/cuanto-gano-este-mes/']) {
    assert.ok(PAGINA_().includes(`href="${destino}"`), `la herramienta lleva a ${destino}`);
  }
});

test('la página no escribe la tasa del IGV a mano: la toma de src/datos/igv.ts', () => {
  const pagina = PAGINA_();
  assert.ok(pagina.includes('define:vars={{ tasasIgv }}>window.CODDVISOR_TASAS_IGV = tasasIgv;'));
  assert.ok(pagina.indexOf('CODDVISOR_TASAS_IGV') < pagina.indexOf("'/herramientas/igv-cuenta.js'"), 'antes de la cuenta');
  assert.doesNotMatch(pagina.replace(/^---[\s\S]*?^---$/m, ''), /\b(18|10\.5|15) %/, 'las tasas salen de la tabla');
});
