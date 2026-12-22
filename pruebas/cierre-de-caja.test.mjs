// La pantalla del cierre de caja (public/herramientas/cierre-de-caja.js). Su cuenta, la cuenta del día
// de las guías, tiene sus pruebas en cuenta-del-dia.test.mjs; aquí se prueba lo que ve la persona: el
// ejemplo de la guía, la venta según la plata y la hoja para firmar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';

const PAGINA = readFileSync(new URL('../src/pages/herramientas/cierre-de-caja.astro', import.meta.url), 'utf8');
const GUIA = PAGINA.replace(/<[^>]+>/g, '');
// Los billetes y monedas de la página, en céntimos, tal como los arma su lista.
const VALORES = [...PAGINA.match(/const billetes = \[([\s\S]*?)\];/)[1].matchAll(/c: (\d+)/g)].map((m) => m[1])
  .concat(PAGINA.match(/const monedas = \[([^\]]*)\]/)[1].split(',').map((x) => x.trim()));
// Los casilleros de soles que la página arma de sus listas (cajon, llego, celular, despues).
const NOMBRES = [...PAGINA.matchAll(/\{ id: 'cc-[\w-]+', nombre: '(\w+)'/g)].map((m) => m[1]);
// Los datos del turno (sede, fecha, quién cierra), que la página también arma de su lista.
const TURNO = [...PAGINA.matchAll(/\{ id: 'cc-[\w-]+', campo: '(\w+)'/g)].map((m) => m[1]);

// Los campos de la hoja: los de arriba, los casilleros de soles y, en la lista, cada billete y moneda.
const CAMPOS = Object.fromEntries(['sede', 'fecha', 'quien', ...NOMBRES].map((n) => [n, '']));
const pagina = (opciones = {}) => paginaFalsa({
  archivos: ['montos.js', 'cuenta-del-dia.js', 'cierre-de-caja.js'], formulario: 'cierre', hoy: '2026-11-28T20:00:00', campos: CAMPOS,
  listas: { '[data-valor]': { valores: VALORES, nombre: (v) => 'd' + v } },
  ocultos: ['[data-sugiere]', '[data-celular]', '[data-t-celular]'], ...opciones,
});
// Toca + o − de un billete o una moneda: la página falsa no arma la fila, así que el botón se hace a mano.
const tocar = (p, valor, d) => {
  const input = p.de(`[data-valor="${valor}"]`);
  const boton = { getAttribute: (a) => (a === 'data-d' ? d : null), parentNode: { querySelector: () => input }, closest: () => null };
  p.evento('click', { closest: (s) => (s === '[data-d]' ? boton : null) });
  return input.value;
};
const ejemplo = (p) => p.de('[data-accion="ejemplo"]').oyentes.click[0]();

test('la página falsa cuenta con los mismos billetes y monedas que la página', () => {
  assert.deepEqual(VALORES, ['20000', '10000', '5000', '2000', '1000', '500', '200', '100', '50', '20', '10']);
});

test('vacía al abrir: pide llenar la hoja', () => {
  const p = pagina();
  assert.equal(p.r('veredicto'), 'Llene la hoja');
  assert.equal(p.r('v-total'), '—');
  assert.equal(p.de('campo fecha').value, '2026-11-28', 'la fecha de hoy');
});

test('el ejemplo de la guía: faltan S/ 10.00 en el cajón, el celular cuadra y vendió S/ 1,965.50', () => {
  const p = pagina();
  ejemplo(p);
  // La guía: «Debería haber 200 + 1,350 + 30 − 25 − 1,000 = S/ 555.00. Si al contar hay S/ 545.00,
  // faltan S/ 10.00» y «En total vendió 1,350 + 460.50 + 120 con tarjeta + 35 al fiado = S/ 1,965.50».
  assert.equal(p.r('veredicto'), 'Faltan S/ 10.00');
  assert.equal(p.r('linea'), 'Hay menos efectivo del que debería.');
  assert.equal(p.r('esperado'), 'S/ 555.00');
  assert.equal(p.r('contado'), 'S/ 545.00');
  assert.equal(p.r('diferencia'), '− S/ 10.00');
  assert.equal(p.r('celular'), 'Cuadra');
  assert.equal(p.r('v-total'), 'S/ 1,965.50');
  assert.equal(p.de('[data-sub="20000"]').textContent, 'S/ 200.00', 'un billete de S/ 200');
  assert.equal(p.de('[data-t="estado"]').textContent, 'FALTAN 10.00', 'la hoja para firmar');
  assert.equal(p.de('[data-t="firma"]').textContent, 'Firma de Ana');
  assert.equal(p.de('[data-barra] [data-barra-n]').textContent, '− S/ 10.00');
  assert.ok(GUIA.includes('Si al contar hay S/ 545.00, faltan S/ 10.00.'));
  assert.ok(GUIA.includes('35 al fiado = S/ 1,965.50'));
});

test('sin la hoja de ventas, la venta sale de la plata', () => {
  const p = pagina();
  ejemplo(p);
  p.escribir({ ventas: '', ventas_cel: '' });
  assert.equal(p.r('veredicto'), 'Vendió S/ 1,955.50', 'los S/ 10.00 que faltan salen como una venta menos');
  assert.equal(p.r('linea'), 'Es la venta según la plata. Si se perdió plata, aquí no se nota: para saberlo, anote cada venta y escriba sus ventas en efectivo.');
});

test('si no cargó la cuenta, la hoja dice qué hacer', () => {
  const p = pagina({ archivos: ['cierre-de-caja.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.equal(p.r('linea'), 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.');
});

test('borrar lo de la mañana mientras la venta cuenta deja «—», no una cifra a medio camino', () => {
  // La falla que la #125 arregló en el IGV, aquí peor: la cuenta que iba escribía un cuadro más encima
  // del «—», y quedaba una venta que no era ni la de antes ni la de ahora: aquí, «S/ 2,208.95».
  const p = pagina({ animar: true });
  ejemplo(p);
  p.escribir({ ventas: '', ventas_cel: '' });
  p.avanzar(1000);
  p.de('[data-valor="20000"]').value = '3';
  p.escribir({});
  p.avanzar(100);
  p.escribir({ fondo: '' });
  p.avanzar(1000);
  assert.equal(p.r('linea'), 'Falta lo que había en el cajón al abrir (paso 2). Si abrió con el cajón vacío, escriba 0.');
  assert.equal(p.r('v-total'), '—');
});

test('el + y el − de cada billete y moneda', () => {
  const p = pagina();
  assert.equal(tocar(p, '20000', '1'), '1');
  assert.equal(tocar(p, '20000', '1'), '2');
  assert.equal(p.de('[data-sub="20000"]').textContent, 'S/ 400.00');
  assert.equal(p.r('contado'), 'S/ 400.00');
  assert.equal(tocar(p, '20000', '-1'), '1');
  assert.equal(tocar(p, '20000', '-1'), '', 'en cero, el casillero queda vacío');
  assert.equal(tocar(p, '20000', '-1'), '', 'y no baja de cero');
  assert.equal(p.de('[data-sub="20000"]').textContent, '—');
  assert.ok(PAGINA.includes('data-d="1"') && PAGINA.includes('data-d="-1"'), 'la página tiene los dos botones');
});

test('la hoja se guarda en el navegador y vuelve al abrir la página otra vez', () => {
  const guardado = guardadoFalso();
  ejemplo(pagina({ guardado }));
  const otra = pagina({ guardado });
  assert.equal(otra.r('veredicto'), 'Faltan S/ 10.00');
  assert.equal(otra.r('v-total'), 'S/ 1,965.50');
  assert.equal(otra.de('campo quien').value, 'Ana');
});

test('una hoja guardada antes de juntar «Gastos» y «Retiros» vuelve con lo que salió del cajón', () => {
  // Desde el 28-nov-2026, «Salió del cajón» junta los dos casilleros de la hoja de antes.
  const guardado = guardadoFalso({ 'coddvisor-cierre-de-caja-v1': JSON.stringify({ fondo: '200', gastos: '25', retiros: '1,000', d20000: '1' }) });
  const p = pagina({ guardado });
  assert.equal(p.de('campo salio').value, '1025.00');
  assert.equal(p.de('campo fondo').value, '200');
  assert.equal(p.de('[data-valor="20000"]').value, '1');
  assert.ok(guardado.datos['coddvisor-cierre-de-caja-v2'], 'se guarda con la clave nueva');
  assert.equal(guardado.datos['coddvisor-cierre-de-caja-v1'], undefined, 'y la de antes se borra');
});

test('lo que el programa busca existe en la página: campos, clases y [data-…]', () => {
  assert.deepEqual(NOMBRES, ['fondo', 'ventas', 'entro', 'salio', 'yape', 'plin', 'transf', 'entro_cel', 'devolvio', 'ventas_cel', 'tarjeta', 'fio']);
  const p = pagina();
  ejemplo(p);
  assert.deepEqual(TURNO, ['sede', 'fecha', 'quien']);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'cierre-de-caja.astro', { name: [...TURNO, ...NOMBRES], 'data-sub': VALORES }), []);
});

// La hoja en blanco, para llenarla a mano cada noche. Sale de las mismas listas que la herramienta:
// lo que se prueba es la página armada (dist/), para ver lo que de verdad se imprime.
const ARMADA = new URL('../dist/herramientas/cierre-de-caja/index.html', import.meta.url);
const sinArmar = !existsSync(ARMADA) && 'sin dist/: corra npm run build';
const html = () => readFileSync(ARMADA, 'utf8');
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

test('«Imprimir en blanco» imprime la hoja vacía, y el otro botón, la llena', () => {
  const impresas = [];
  const p = pagina({ ventana: { print: () => impresas.push(p.form.classList.contains('cc--blanco')) } });
  ejemplo(p);
  p.de('[data-accion="blanco"]').oyentes.click[0]();
  p.de('[data-accion="imprimir"]').oyentes.click[0]();
  assert.deepEqual(impresas, [true, false], 'la vacía primero, la llena después');
  assert.equal(p.de('campo quien').value, 'Ana', 'imprimir en blanco no borra lo escrito');
  assert.ok(/data-accion="blanco"[^>]*>Imprimir en blanco</.test(PAGINA), 'el botón dice «Imprimir en blanco»');
});

test('en el celular, imprimir no detiene la página: la hoja en blanco espera a que termine de imprimir', () => {
  // En el celular, print() vuelve enseguida y el navegador arma la hoja después. La clase que elige la
  // hoja en blanco se queda hasta que el navegador avisa que terminó (afterprint), no un rato fijo.
  const oyentes = {};
  const p = pagina({ ventana: { print() {}, addEventListener: (tipo, f) => { (oyentes[tipo] ||= []).push(f); } } });
  p.de('[data-accion="blanco"]').oyentes.click[0]();
  assert.ok(p.form.classList.contains('cc--blanco'), 'sigue en blanco mientras el navegador imprime');
  (oyentes.afterprint || []).forEach((f) => f());
  assert.ok(!p.form.classList.contains('cc--blanco'), 'al terminar de imprimir vuelve a la hoja llena');
});

test('la hoja en blanco trae los mismos campos que la herramienta, ni uno más ni uno menos', { skip: sinArmar }, () => {
  const h = html();
  const form = h.slice(h.indexOf('<form'), h.indexOf('</form>'));
  const enLaHerramienta = [...form.matchAll(/<input[^>]*\bname="(\w+)"/g)].map((m) => m[1]);
  const filas = Object.fromEntries([...h.matchAll(/<(p|tr)\b[^>]*\bdata-campo="(\w+)"[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => [m[2], texto(m[3])]));
  assert.deepEqual(Object.keys(filas).sort(), [...enLaHerramienta].sort());
  assert.equal(enLaHerramienta.length, 3 + NOMBRES.length + VALORES.length, 'el turno, los casilleros de soles y cada billete y moneda');
  // Cada fila se llama como el casillero de la herramienta.
  for (const [, id, etiqueta] of form.matchAll(/<label for="cc-([\w-]+)">([\s\S]*?)<\/label>/g)) {
    const nombre = form.match(new RegExp(`id="cc-${id}"[^>]*name="(\\w+)"`))[1];
    assert.ok(filas[nombre].startsWith(texto(etiqueta)), `«${texto(etiqueta)}» en la hoja en blanco: «${filas[nombre]}»`);
  }
  for (const v of VALORES) {
    const c = Number(v);
    assert.ok(filas['d' + v].startsWith(c >= 100 ? 'S/ ' + c / 100 : c + ' céntimos'), `el billete o la moneda de ${v}: «${filas['d' + v]}»`);
  }
  const blanco = texto(h.slice(h.indexOf('data-blanco'), h.indexOf('</form>')));
  for (const t of ['El turno', 'Lo que debería haber en el cajón', 'Lo que llegó al celular', 'Tarjeta y fiado', 'Debería haber', 'Diferencia', 'Venta del día', 'Firma']) {
    assert.ok(blanco.includes(t), `la hoja en blanco no trae «${t}»`);
  }
});

test('«Me falta plata en la caja» tiene su ancla, y el índice lleva a ella', { skip: sinArmar }, () => {
  const h = html();
  assert.match(h, /<section[^>]*id="me-falta-plata"/);
  assert.match(h, /<h3[^>]*>Me falta plata en la caja: qué revisar primero<\/h3>/);
  assert.match(h, /<a href="#me-falta-plata" data-ind="me-falta-plata">/);
  // Las tarjetas «Si no cuadra» están una sola vez: se ordenaron, no se copiaron.
  assert.equal((h.match(/class="error-c"/g) || []).length, 5);
});

test('el título es la búsqueda «cierre de caja diario formato», en menos de 60 letras', { skip: sinArmar }, () => {
  const titulo = html().match(/<title>([^<]*)<\/title>/)[1].replace(/ \| Coddvisor$/, '');
  assert.ok(titulo.toLowerCase().startsWith('cierre de caja diario: formato'), titulo);
  assert.ok(titulo.length < 60, `${titulo.length} letras`);
});

test('la guía enlaza dentro del texto a las tres guías vecinas, y existen', { skip: sinArmar }, () => {
  const h = html();
  const guia = h.slice(h.indexOf('id="guia-t"'));
  for (const ruta of ['/blog/anotar-ventas/', '/blog/cuanto-gana/', '/blog/yape-plin/']) {
    assert.ok(guia.includes(`href="${ruta}"`), `falta el enlace a ${ruta}`);
    assert.ok(existsSync(new URL(`../dist${ruta}index.html`, import.meta.url)), `${ruta} no existe`);
  }
});

test('la guía no dice si un faltante se le puede descontar a quien cerró (no está verificado)', () => {
  assert.doesNotMatch(GUIA, /descont/i);
});

// La cuenta de la hoja en blanco, hecha a mano como la haría la persona: cada fila se lee del papel
// impreso, se reemplaza cada nombre por lo que escribió en ese casillero (o por una fila de arriba) y
// se suma y resta. Tiene que dar lo mismo que la herramienta, anote o no cada venta.
const cuentaDelPapel = (h, escrito) => {
  const blanco = h.slice(h.indexOf('data-blanco'), h.indexOf('</form>'));
  const valores = new Map([['el total del paso 3', escrito.hay]]);
  // Los casilleros: por su etiqueta y por su etiqueta con el paso, para las que se repiten.
  const repetidas = new Set();
  for (const [bloque, n] of blanco.matchAll(/<i>(\d)<\/i>[\s\S]*?(?=<i>|$)/g)) {
    for (const [, campo, fila] of bloque.matchAll(/data-campo="(\w+)"[^>]*>([\s\S]*?)<\/p>/g)) {
      const etiqueta = texto(fila.replace(/<small>[\s\S]*?<\/small>/g, '')).replace(/S\/$/, '').trim().toLowerCase();
      if (valores.has(etiqueta)) repetidas.add(etiqueta);
      valores.set(etiqueta, campo);
      valores.set(`${etiqueta} del paso ${n}`, campo);
    }
  }
  for (const r of repetidas) valores.delete(r);
  const valor = (nombre) => {
    const t = nombre.toLowerCase();
    assert.ok(valores.has(t), `la hoja en blanco nombra «${t}» y no hay casillero ni fila que se llame así`);
    const v = valores.get(t);
    return typeof v === 'string' ? escrito[v] ?? 0 : v;
  };
  const filas = {};
  const cuenta = blanco.slice(blanco.indexOf('fb-cuenta'));
  for (const [, fila] of cuenta.matchAll(/<p class="fb-fila"[^>]*>([\s\S]*?)<\/p>/g)) {
    const m = texto(fila).match(/^(.*?) \((.*)\) S\/$/);
    assert.ok(m, `fila de la cuenta sin su cuenta: «${texto(fila)}»`);
    const [, etiqueta, como] = m;
    let total = 0;
    for (const [, signo, termino] of (' + ' + como).matchAll(/ ([+−]) (.+?)(?= [+−] |$)/g)) total += (signo === '−' ? -1 : 1) * valor(termino);
    filas[etiqueta] = total;
    valores.set(etiqueta.toLowerCase(), total);
  }
  return filas;
};

test('la cuenta de la hoja en blanco da lo mismo que la herramienta, anote o no cada venta', { skip: sinArmar }, () => {
  const espacio = {};
  for (const archivo of ['montos.js', 'cuenta-del-dia.js']) {
    vm.runInNewContext(readFileSync(new URL(`../public/herramientas/${archivo}`, import.meta.url), 'utf8'), { window: espacio });
  }
  const C = espacio.CoddvisorCuentaDelDia;
  // Un día de la guía, en céntimos: abrió con 50, vendió en efectivo 240, le pagaron un fiado de 15, salieron 62.
  const dia = { fondo: 5000, entro: 1500, salio: 6200, hay: 22800, yape: 8000, plin: 1500, transf: 0, entro_cel: 1000, devolvio: 2000, tarjeta: 4000, fio: 1500 };
  const herramienta = (d) => C.cuenta({ abrio: d.fondo, ventas: d.ventas ?? null, entro: d.entro, salio: d.salio, hay: d.hay,
    yape: d.yape, plin: d.plin, transf: d.transf, devolvio: d.devolvio, entroCel: d.entro_cel, ventasCel: d.ventas_cel ?? null,
    tarjeta: d.tarjeta, fio: d.fio });

  // Anota cada venta: con un sol de menos en el cajón y dos de más en el celular, para que la diferencia se note.
  const anota = { ...dia, ventas: 22600, ventas_cel: 6300 };
  const r = herramienta(anota);
  const papel = cuentaDelPapel(html(), anota);
  assert.equal(papel['Diferencia en el cajón'], r.cajon.diferencia);
  assert.equal(papel['Diferencia en el celular'], r.celular.diferencia);
  assert.equal(papel['Venta del día'], r.venta);

  // No anota cada venta: saca las dos ventas de la plata, las escribe en su casillero y suma.
  const sinAnotar = herramienta(dia);
  const deLaPlata = cuentaDelPapel(html(), dia);
  assert.equal(deLaPlata['Ventas en efectivo según la plata'], sinAnotar.cajon.ventas);
  assert.equal(deLaPlata['Ventas por celular según la plata'], sinAnotar.celular.ventas);
  const conLasVentas = cuentaDelPapel(html(), { ...dia, ventas: deLaPlata['Ventas en efectivo según la plata'], ventas_cel: deLaPlata['Ventas por celular según la plata'] });
  assert.equal(conLasVentas['Venta del día'], sinAnotar.venta);
});

test('un monto que no se entiende se marca, se dice cuál es y la hoja no suma la venta', () => {
  const p = pagina();
  ejemplo(p);
  p.de('campo salio').value = '20 soles';
  p.evento('input');
  assert.equal(p.r('veredicto'), 'Revise un monto');
  assert.match(p.r('linea'), /«Salió del cajón» \(paso 2\)/);
  assert.equal(p.r('v-total'), '—');
  assert.equal(p.de('campo salio').atributos['aria-invalid'], 'true');
  assert.equal(p.de('[data-t="salio"]').textContent, '—', 'la hoja impresa no pone 0.00');
  assert.equal(p.de('[data-t="estado"]').textContent, 'Sin cerrar');
  // Con punto de miles sí se entiende.
  p.de('campo salio').value = '1.025';
  p.evento('input');
  assert.equal(p.r('veredicto'), 'Faltan S/ 10.00');
});
