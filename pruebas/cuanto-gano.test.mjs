// La herramienta «¿Cuánto ganó de verdad este mes?»: su cuenta (public/herramientas/cuanto-gano-cuenta.js)
// y su pantalla (public/herramientas/cuanto-gano.js).
//
// La cuenta es la del mes de la guía «¿Cuánto gana de verdad su negocio?» (src/articulos/cuanto-gana.md):
//   ganancia = lo que vendió − lo que le costó lo vendido − los gastos del negocio
//   lo que le costó lo vendido = mercadería al empezar + lo que compró − mercadería al terminar − productos para la casa
// Y después, lo que se llevaron a la casa se compara con la ganancia. El ejemplo de la herramienta es el
// mes completo de esa guía (la bodega del local alquilado): si la guía cambia sus números o sus
// fórmulas, estas pruebas fallan y piden mirar las dos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import { herramientas } from '../src/datos/herramientas.ts';
import { temas } from '../src/datos/temas.ts';

const ARCHIVOS = ['montos.js', 'cuenta-del-dia.js', 'cuanto-gano-cuenta.js'];
const G = cargar(ARCHIVOS).CoddvisorGanancia;
const S = (soles) => Math.round(soles * 100);
// Lo que devuelve la cuenta nace en otro contexto (vm): se compara su contenido, no su prototipo.
const plano = (x) => JSON.parse(JSON.stringify(x));
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const ARTICULO = leer('src/articulos/cuanto-gana.md');
// La página se lee cuando una prueba la pide: así las pruebas de la cuenta corren solas.
const PAGINA_ = () => leer('src/pages/herramientas/cuanto-gano-este-mes.astro');

// Un mes: los montos en soles; lo que no se nombra queda vacío (null).
const mes = ({ gastos = [], ...resto }) => G.cuenta({
  modo: 'conteo',
  ...Object.fromEntries(Object.entries(resto).map(([k, v]) => [k, typeof v === 'number' ? S(v) : v])),
  gastos: gastos.map(([grupo, soles]) => ({ grupo, monto: soles == null ? null : S(soles) })),
});

// El mes completo de la guía: «Un mes completo, con números» y «Lo que se llevan a la casa».
const MES_DE_LA_GUIA = {
  vendio: 12000, inicio: 5000, compras: 9800, fin: 5200, casaProductos: 200, casaPlata: 1500,
  gastos: [['local', 800], ['servicios', 240], ['servicios', 40], ['servicios', 50], ['otros', 80], ['transporte', 160], ['otros', 30]],
};

test('la herramienta hace la cuenta del mes que enseña la guía, con sus mismas palabras', () => {
  // Si la guía cambia una de estas líneas, la cuenta de la herramienta tiene que mirarse en el mismo cambio.
  for (const linea of [
    '**Ganancia del mes = lo que vendió − lo que le costó lo vendido − los gastos del negocio**',
    '**Lo que le costó lo vendido = mercadería al empezar + lo que compró − mercadería al terminar − productos para la casa**',
  ]) assert.ok(ARTICULO.includes(linea), `cuanto-gana.md ya no dice: ${linea}. Revise cuanto-gano-cuenta.js con la guía.`);
});

test('el mes completo de la guía: costó S/ 9,400.00, gastó S/ 1,400.00, ganó S/ 1,200.00 y se llevaron S/ 500.00 de más', () => {
  const r = mes(MES_DE_LA_GUIA);
  assert.equal(r.estado, 'listo');
  assert.equal(r.costo, S(9400));
  assert.equal(r.bruta, S(2600));
  assert.equal(r.gastos, S(1400));
  assert.equal(r.ganancia, S(1200));
  assert.equal(r.margenBruto, 217, 'le dejan 21.7 de cada 100, antes de los gastos');
  assert.equal(r.porCada100, S(10), 'de cada S/ 100 que vendió, ganó S/ 10');
  assert.equal(r.retiro, S(1700));
  assert.equal(r.deMas, S(500));
  // Lo mismo que escribe la guía.
  for (const frase of ['| = Lo que le costó lo vendido | S/ 9,400.00 |', '| Total | S/ 1,400.00 |',
    '2,600 − 1,400 = **S/ 1,200.00**', 'De cada S/ 100 que vendió, ganó S/ 10.', 'Los S/ 500.00 de diferencia salieron de la plata para reponer.']) {
    assert.ok(ARTICULO.includes(frase), `cuanto-gana.md ya no dice «${frase}»: el ejemplo de la herramienta es el de la guía`);
  }
  assert.deepEqual(plano(G.veredicto(r)), { e: 'cuadra', v: 'Ganó S/ 1,200.00', monto: S(1200),
    l: 'Es lo que le dejó el negocio este mes, después de pagar la mercadería que vendió y los gastos.' });
  assert.deepEqual(plano(G.casa(r)), { e: 'sobra', v: 'Se llevaron S/ 500.00 más de lo que ganó',
    l: 'Esa plata salió de la que es para reponer mercadería. Si pasa varios meses seguidos, un día no le alcanzará para surtir.' });
});

test('los céntimos salen exactos: S/ 0.10 + S/ 0.20 de gastos son S/ 0.30', () => {
  const r = G.cuenta({ modo: 'directo', vendio: 10010, costo: 3337, gastos: [{ grupo: 'otros', monto: 10 }, { grupo: 'otros', monto: 20 }] });
  assert.equal(r.gastos, 30);
  assert.equal(r.ganancia, 10010 - 3337 - 30);
  assert.equal(r.ganancia, 6643);
  // Lo escrito, como lo escribe la persona; varios montos en un casillero se suman con «+».
  assert.equal(G.monto('0.10 + 0.20'), 30);
  assert.equal(G.monto('120 + 40,50'), 16050);
  assert.equal(G.monto('S/ 1,234.56'), 123456);
  assert.equal(G.monto('S/. 800'), 80000);
  assert.equal(G.monto(''), null, 'vacío no es 0');
  assert.equal(G.monto(' + '), null);
  assert.equal(G.monto('0'), 0, 'un 0 escrito sí es 0');
});

test('lo que no es un monto no se lee a medias: la herramienta pide revisar el casillero', () => {
  // «120 - 40» no es 120, «mil» no es 0 y «-50» en un gasto no es 50 de más: ninguno se adivina.
  for (const malo of ['120 - 40', 'mil', '-50', '50-', '1.500.50', '12 soles']) {
    assert.ok(Number.isNaN(G.monto(malo)), `«${malo}» no es un monto`);
  }
  assert.equal(G.monto('S/ 120 + S/. 40,50'), 16050, 'lo que sí es un monto se sigue leyendo');
  assert.equal(G.monto('120 +'), 12000, 'un «+» de sobra al final no cambia nada');
  const r = G.cuenta({ modo: 'conteo', vendio: G.monto('mil'), compras: S(100), gastos: [] });
  assert.equal(r.estado, 'no-es-monto');
  assert.equal(r.ganancia, null);
  assert.deepEqual(plano(G.veredicto(r)), { e: 'sobra', v: 'Revise un casillero', monto: null,
    l: 'Escriba solo números, como 1500 o 1,500.50. Para sumar varios montos, use +: 120 + 40.' });
  // También si el que está mal es un gasto: no se resta un gasto que no se sabe cuánto es.
  const gasto = G.cuenta({ modo: 'directo', vendio: S(1000), costo: S(400), gastos: [{ grupo: 'otros', monto: G.monto('-50') }] });
  assert.equal(gasto.estado, 'no-es-monto');
  // Un casillero que la cuenta no usa (escondido en ese modo) no pide revisión.
  assert.equal(G.cuenta({ modo: 'directo', vendio: S(1000), costo: S(400), compras: G.monto('mil'), gastos: [] }).estado, 'listo');
});

test('sin gastos, la ganancia es lo que le dejan sus ventas, y la herramienta pide revisar la lista', () => {
  const r = mes({ ...MES_DE_LA_GUIA, gastos: [] });
  assert.equal(r.estado, 'listo');
  assert.equal(r.gastos, 0);
  assert.equal(r.ganancia, S(2600));
  assert.equal(r.sinGastos, true);
  assert.ok(G.notas(r).includes('No escribió gastos. Revise la lista de los gastos que se olvidan, en la guía de abajo.'));
  // Un casillero de gastos vacío no cuenta como escrito.
  assert.equal(mes({ ...MES_DE_LA_GUIA, gastos: [['local', null]] }).sinGastos, true);
  assert.equal(mes(MES_DE_LA_GUIA).sinGastos, false);
});

test('sin ventas: la cuenta da lo que el negocio puso, sin margen; y si falta lo que vendió, lo pide', () => {
  const r = G.cuenta({ modo: 'directo', vendio: 0, costo: 0, gastos: [{ grupo: 'local', monto: S(500) }] });
  assert.equal(r.estado, 'listo');
  assert.equal(r.ganancia, -S(500));
  assert.equal(r.margenBruto, null, 'no se divide entre cero');
  assert.equal(r.porCada100, null);
  assert.deepEqual(plano(G.veredicto(r)), { e: 'sobra', v: 'Perdió S/ 500.00', monto: -S(500),
    l: 'Este mes no vendió. La pérdida es lo que costó tener el negocio abierto.' });
  const sinVentas = mes({ inicio: 1000, fin: 1000, compras: 0 });
  assert.equal(sinVentas.estado, 'falta-ventas');
  assert.equal(G.veredicto(sinVentas).v, 'Falta lo que vendió');
  assert.equal(G.veredicto(G.cuenta({ modo: 'conteo', gastos: [] })).v, 'Escriba sus números', 'nada escrito');
});

test('lo que le costó lo vendido sale de lo que compró y de su mercadería al empezar y al terminar', () => {
  const r = mes({ vendio: 5000, inicio: 1000, compras: 3000, fin: 1500, casaProductos: 100 });
  assert.equal(r.costo, S(2400), '1,000 + 3,000 − 1,500 − 100');
  assert.equal(r.aOjo, false);
  // Si sabe lo que le costó, ese número manda: los productos de la casa no se restan, porque no se vendieron.
  const directo = mes({ modo: 'directo', vendio: 5000, costo: 2400, inicio: 1000, fin: 999, casaProductos: 100 });
  assert.equal(directo.costo, S(2400));
  assert.equal(directo.retiro, S(100), 'pero sí son parte de lo que se llevaron');
  assert.equal(mes({ modo: 'directo', vendio: 5000 }).estado, 'falta-costo');
  // Cada modo pide el casillero que se ve: en «Ya lo sé», lo que compró está escondido.
  assert.equal(G.veredicto(mes({ modo: 'directo', vendio: 5000 })).l, 'Escriba lo que le costó la mercadería que vendió (paso 2).');
  assert.equal(G.veredicto(mes({ vendio: 5000 })).l, 'Escriba lo que compró de mercadería en el mes (paso 2). Si ya sabe lo que le costó lo que vendió, elija «Ya lo sé».');
  // Sin contar: la cuenta a ojo de la guía, lo que compró menos los productos para la casa.
  const aOjo = mes({ vendio: 5000, compras: 3000, casaProductos: 100 });
  assert.equal(aOjo.costo, S(2900));
  assert.equal(aOjo.aOjo, true);
  assert.ok(G.notas(aOjo).includes('Sin contar su mercadería, la cuenta es a ojo: cada S/ 100 que cambie su mercadería cambia su ganancia en S/ 100.'));
  // Con un solo conteo, la cuenta no sale: daría toda la mercadería como vendida, o como si no existiera.
  assert.equal(mes({ vendio: 5000, compras: 3000, inicio: 1000 }).estado, 'falta-conteo');
  assert.equal(mes({ vendio: 5000, compras: 3000, fin: 1000 }).estado, 'falta-conteo');
  assert.equal(mes({ vendio: 5000 }).estado, 'falta-costo');
  // Al terminar no puede tener más de lo que tenía y compró.
  const imposible = mes({ vendio: 5000, inicio: 1000, compras: 500, fin: 2000 });
  assert.equal(imposible.estado, 'revisar');
  assert.equal(imposible.ganancia, null);
  assert.equal(imposible.costo, null, 'un costo negativo no se muestra');
  assert.equal(G.veredicto(imposible).l, 'Lo que le quedó al terminar, más los productos que se llevaron a la casa, no puede ser más que lo que tenía al empezar más lo que compró. Revise los conteos (paso 2) y los productos (paso 4).');
  // Sin conteos, lo único que puede pasarse es lo de la casa: se le dice eso, no que revise conteos que no escribió.
  const sinConteo = mes({ vendio: 1000, compras: 100, casaProductos: 200 });
  assert.equal(sinConteo.estado, 'revisar-casa');
  assert.equal(sinConteo.costo, null);
  assert.deepEqual(plano(G.veredicto(sinConteo)), { e: 'sobra', v: 'Revise lo de la casa', monto: null,
    l: 'Los productos que se llevaron a la casa no pueden ser más que lo que compró. Revise el paso 4.' });
});

test('si se llevaron más de lo que ganó, se lo dice; si menos, lo que quedó en el negocio', () => {
  const perdio = mes({ modo: 'directo', vendio: 1000, costo: 900, gastos: [['local', 400]], casaPlata: 200 });
  assert.equal(perdio.ganancia, -S(300));
  assert.equal(perdio.deMas, S(500), 'con pérdida, todo lo que se llevaron salió de la plata para reponer, y la pérdida también');
  assert.equal(G.casa(perdio).v, 'Se llevaron S/ 500.00 más de lo que ganó');
  const menos = mes({ modo: 'directo', vendio: 1000, costo: 500, casaPlata: 300 });
  assert.equal(menos.deMas, 0);
  assert.deepEqual(plano(G.casa(menos)), { e: 'cuadra', v: 'S/ 200.00 se quedaron en el negocio',
    l: 'Están en mercadería, en la caja o en lo que le deben.' });
  assert.equal(G.casa(mes({ modo: 'directo', vendio: 1000, costo: 500, casaPlata: 500 })).v, 'Se llevaron justo lo que ganó');
  assert.equal(G.casa(mes({ modo: 'directo', vendio: 1000, costo: 500 })), null, 'si no escribió nada de la casa, no compara');
});

test('en qué se fue la plata: cada grupo con su parte, y las partes suman lo vendido', () => {
  const r = mes(MES_DE_LA_GUIA);
  assert.deepEqual(plano(r.reparto.map((p) => [p.grupo, p.monto])), [
    ['mercaderia', S(9400)], ['local', S(800)], ['servicios', S(330)], ['transporte', S(160)], ['otros', S(110)], ['ganancia', S(1200)],
  ]);
  assert.equal(r.reparto.reduce((s, p) => s + p.monto, 0), S(12000));
  assert.equal(r.reparto[0].ancho, 783, '9,400 de 12,000: 78.3 %');
  // Con pérdida no hay ganancia que mostrar, y la base es lo que salió.
  const perdio = mes({ modo: 'directo', vendio: 1000, costo: 900, gastos: [['local', 400]] });
  assert.deepEqual(plano(perdio.reparto.map((p) => [p.grupo, p.ancho])), [['mercaderia', 692], ['local', 308]]);
  // Un grupo que la cuenta no conoce va a «otros».
  assert.deepEqual(mes({ modo: 'directo', vendio: 100, costo: 0, gastos: [['raro', 10]] }).reparto.map((p) => p.grupo).join(), ['otros', 'ganancia'].join());
});

/* ---------- La pantalla ---------- */

// Los casilleros de la página: los nombres que arma de sus listas.
const NOMBRES = () => [...PAGINA_().matchAll(/(?:nombre|que): '([\w-]+)'/g)].map((m) => m[1]);
const GRUPOS_DE_LA_PAGINA = () => [...PAGINA_().matchAll(/\{ id: '(\w+)', etiqueta:/g)].map((m) => m[1]);
const pagina = (opciones = {}) => paginaFalsa({
  archivos: [...ARCHIVOS, 'cuanto-gano.js'], formulario: 'gano', campos: Object.fromEntries(NOMBRES().map((n) => [n, ''])), elegidos: { modo: 'conteo' },
  ocultos: ['[data-casa]', '[data-r="nota"]', '[data-modo-campos="directo"]'], ...opciones,
});
const ejemplo = (p) => p.de('[data-accion="ejemplo"]').oyentes.click[0]();

test('la página arma los casilleros y los grupos que la cuenta conoce', () => {
  assert.deepEqual(GRUPOS_DE_LA_PAGINA(), [...G.GRUPOS, 'ganancia']);
  for (const n of NOMBRES().filter((x) => x.startsWith('g-'))) assert.ok(G.GRUPOS.includes(n.split('-')[1]), `${n}: su grupo no existe`);
  assert.ok(NOMBRES().includes('vendio') && NOMBRES().includes('casa_plata'));
});

test('vacía al abrir: pide los números', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Escriba sus números');
  assert.equal(p.r('margen'), '—');
});

test('el ejemplo de la guía: ganó S/ 1,200.00, el 21.7 % antes de los gastos, y se llevaron S/ 500.00 de más', () => {
  const p = pagina();
  ejemplo(p);
  assert.equal(p.r('veredicto'), 'Ganó S/ 1,200.00');
  assert.equal(p.r('costo'), 'S/ 9,400.00');
  assert.equal(p.r('bruta'), 'S/ 2,600.00');
  assert.equal(p.r('margen'), '21.7 %');
  assert.equal(p.r('gastos'), 'S/ 1,400.00');
  assert.equal(p.r('por100'), 'S/ 10.00');
  assert.equal(p.r('casa'), 'Se llevaron S/ 500.00 más de lo que ganó');
  assert.equal(p.de('[data-casa]').hidden, false);
  assert.equal(p.de('[data-g="mercaderia"]').textContent, 'S/ 9,400.00');
  assert.equal(p.de('[data-gb="mercaderia"]').style.width, '78.3%');
  assert.equal(p.de('[data-fila="impuestos"]').hidden, true, 'un grupo sin monto no se muestra');
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent, 'S/ 1,200.00');
  // La guía de abajo cuenta el mismo ejemplo.
  const guia = PAGINA_().replace(/<[^>]+>/g, '');
  for (const cifra of ['12,000.00', '9,400.00', '2,600.00', '1,400.00', '1,200.00', '21.7 %', 'S/ 500.00']) {
    assert.ok(guia.includes(cifra), `la guía de la herramienta no dice ${cifra}`);
  }
});

test('un casillero suma varios montos con «+», y lo de la casa pasa a la cuenta', () => {
  const p = pagina();
  p.escribir({ vendio: '1000', compras: '600', 'g-servicios-luz': '100 + 20.50' });
  assert.equal(p.r('veredicto'), 'Ganó S/ 279.50', 'sin contar: a ojo');
  assert.equal(p.de('[data-r="nota"]').hidden, false);
  p.escribir({ casa_plata: '300' });
  assert.equal(p.r('casa'), 'Se llevaron S/ 20.50 más de lo que ganó');
});

test('la pantalla marca el casillero que no es un monto, y lo desmarca al arreglarlo', () => {
  const p = pagina();
  p.escribir({ vendio: '1000', compras: '600', 'g-otros-1': '120 - 40' });
  assert.equal(p.r('veredicto'), 'Revise un casillero');
  assert.equal(p.de('campo g-otros-1').getAttribute('aria-invalid'), 'true');
  assert.equal(p.de('campo vendio').getAttribute('aria-invalid'), 'false');
  assert.equal(p.r('gastos-pie'), '—', 'el total de gastos no se muestra a medias');
  p.escribir({ 'g-otros-1': '120 + 40' });
  assert.equal(p.de('campo g-otros-1').getAttribute('aria-invalid'), 'false');
  assert.equal(p.r('veredicto'), 'Ganó S/ 240.00');
});

test('si la mercadería no cuadra, «Le costó lo que vendió» no muestra un número negativo', () => {
  const p = pagina();
  p.escribir({ vendio: '1000', compras: '100', casa_prod: '200' });
  assert.equal(p.r('veredicto'), 'Revise lo de la casa');
  assert.equal(p.r('costo'), '—');
});

test('la guía de abajo cuenta los mismos pasos que la hoja, con el mismo número', () => {
  const hoja = [...PAGINA_().matchAll(/<li data-riel="\d">[^<]*<i>\d<\/i>([^<]+)<\/li>/g)].map((m) => m[1]);
  const guia = [...PAGINA_().matchAll(/<li data-paso="\d"><span class="n">PASO (\d)<\/span>/g)].map((m) => m[1]);
  assert.equal(hoja.length, 4);
  assert.deepEqual(guia, ['1', '2', '3', '4'], 'la guía tiene tantos pasos como la hoja');
  // Lo que la hoja llama «paso 4» es lo de la casa, en la hoja y en la guía.
  assert.match(PAGINA_(), /<span class="n">PASO 4<\/span><h4>[^<]*casa/);
});

test('si cobra IGV, la hoja dice que las compras con factura y los conteos también van sin IGV', () => {
  // Si solo las ventas van sin IGV y las compras con IGV, la ganancia sale más baja de lo que es.
  assert.ok(ARTICULO.includes('lo que compra con factura va sin el IGV'), 'la guía dice cómo van las compras');
  assert.ok(ARTICULO.includes('Lo que compra con boleta va con todo lo que pagó'));
  const texto = PAGINA_().replace(/<[^>]+>/g, '');
  assert.ok(texto.includes('Si cobra IGV, lo que compró con factura y sus conteos van sin el IGV.'), 'en el paso 2');
  assert.match(PAGINA_(), /<summary>Tengo RUC\.[^]*?con boleta va con todo lo que pagó[^]*?href="\/blog\/cuanto-gana\/#si-tiene-ruc"/, 'en la pregunta del RUC');
});

test('la herramienta no pide otros ingresos, y la guía y la hoja lo dicen', () => {
  // El paso 4 de la guía suma otros ingresos (lo que paga el banco por ser agente, un fiado perdido que
  // pagaron). La herramienta no tiene casillero para eso: ninguna de las dos puede prometer lo contrario.
  assert.ok(!ARTICULO.includes('hace estos cuatro pasos por usted'));
  assert.ok(ARTICULO.includes('Los otros ingresos no los pide: si tuvo alguno, súmelo a la ganancia que le da.'));
  const texto = PAGINA_().replace(/<[^>]+>/g, '');
  assert.ok(texto.includes('La herramienta no pide otros ingresos'), 'la hoja lo dice');
});

test('las comisiones se nombran por lo que son, no como plata por cobrar', () => {
  // «Por cobrar» es plata que le deben: se leería como comisiones que todavía no recibe.
  assert.ok(!PAGINA_().includes('Comisiones por cobrar'));
  assert.equal(PAGINA_().split("etiqueta: 'Comisiones de tarjeta y celular'").length - 1, 2, 'el casillero y su renglón');
});

test('si sabe lo que le costó, la página pide solo ese número', () => {
  const p = pagina();
  p.escribir({ vendio: '1000', costo: '400', compras: '999' });
  p.elegir({ modo: 'directo' });
  assert.equal(p.r('veredicto'), 'Ganó S/ 600.00');
  assert.equal(p.de('[data-modo-campos="directo"]').hidden, false);
  assert.equal(p.de('[data-modo-campos="conteo"]').hidden, true);
});

test('lo escrito se guarda en este navegador y vuelve al abrir', () => {
  const guardado = guardadoFalso();
  const p = pagina({ guardado });
  p.escribir({ vendio: '1500', costo: '700' });
  assert.match(guardado.datos['coddvisor-cuanto-gano-v1'], /"vendio":"1500"/);
  const otra = pagina({ guardado });
  assert.equal(otra.de('campo vendio').value, '1500');
});

test('si no cargó la cuenta, dice qué hacer', () => {
  const p = pagina({ archivos: ['cuanto-gano.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
});

test('todo lo que el programa busca existe en la página', () => {
  const p = pagina();
  ejemplo(p);
  p.elegir({ modo: 'directo' });
  const grupos = GRUPOS_DE_LA_PAGINA();
  const armados = { name: NOMBRES(), 'data-g': grupos, 'data-gb': grupos, 'data-fila': grupos };
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'cuanto-gano-este-mes.astro', armados), []);
});

/* ---------- En el sitio ---------- */

test('está en la lista de herramientas, en su tema, y enlazada con la guía «¿Cuánto gana?» en los dos sentidos', () => {
  const h = herramientas.find((x) => x.href === '/herramientas/cuanto-gano-este-mes/');
  assert.ok(h, 'falta en src/datos/herramientas.ts');
  assert.equal(h.categoria, 'Finanzas del negocio');
  assert.ok(temas.find((t) => t.nombre === h.categoria).subtemas.includes(h.subtema));
  assert.equal(h.verificada, undefined, 'no es una fórmula de ley');
  assert.match(ARTICULO, /\]\(\/herramientas\/cuanto-gano-este-mes\/\)/, 'la guía lleva a la herramienta en su texto');
  assert.match(ARTICULO, /href: "\/herramientas\/cuanto-gano-este-mes\/"/, 'y en sus enlaces');
  assert.match(PAGINA_(), /href="\/blog\/cuanto-gana\/"/, 'la herramienta lleva a la guía');
});
