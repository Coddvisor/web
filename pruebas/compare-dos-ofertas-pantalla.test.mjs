// La pantalla y la página de «Compare dos ofertas de trabajo» (/herramientas/compare-dos-ofertas/): lo que
// ve y toca la persona. La cuenta y sus casos numéricos están en compare-dos-ofertas.test.mjs.
//
// La pantalla (public/herramientas/ofertas.js) corre aquí en la página falsa (pruebas/pagina-falsa.mjs),
// sin navegador; la página (src/pages/herramientas/compare-dos-ofertas.astro) se lee como texto y, si hay
// dist/, armada. Lo escrito en la pantalla viene de los mismos casos de la cuenta: A, B, C y D.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { paginaFalsa, faltanEnLaPagina, guardadoFalso, cargar } from './pagina-falsa.mjs';
import { ofertas } from '../src/datos/ofertas.ts';
import { herramientas } from '../src/datos/herramientas.ts';
import { temas } from '../src/datos/temas.ts';

const PANTALLA = ['montos.js', 'ofertas-cuenta.js', 'ofertas.js'];
const ENLACE = 'https://www.coddvisor.com/herramientas/compare-dos-ofertas/?de=compartido';
const VENTANA = { CODDVISOR_OFERTAS: { ...ofertas, enlace: ENLACE } };
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/compare-dos-ofertas.astro';

const A = { sueldo: '1,500', dias: '6', horas: '48', pasaje: '6.00', viaje: '90', comida: '8.00', otros: '0' };
const B = { sueldo: '1,300', dias: '5', horas: '40', pasaje: '3.00', viaje: '30', comida: '0', otros: '0' };
const C = { sueldo: '1,000', dias: '6', horas: '36', pasaje: '4.00', viaje: '60', comida: '5.00', otros: '+150' };
const D = { sueldo: '300', dias: '6', horas: '48', pasaje: '10', viaje: '120', comida: '10', otros: '' };
const con = (base, cambios) => ({ ...base, ...cambios });

/* ---------- La convención, en la pantalla y en la página ---------- */

test('52 ÷ 12 no está escrito en la pantalla ni en la página: sale del dato', () => {
  const pantalla = leer('public/herramientas/ofertas.js').replace(/\/\*[\s\S]*?\*\//g, '');
  const pagina = leer(PAGINA);
  assert.doesNotMatch(pantalla, /\b52\b|\b4\.33\b|\b60\b/, 'ofertas.js: ninguna convención escrita');
  assert.doesNotMatch(pagina.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, ''), /\b52\b/, 'la página escribe la convención desde el dato');
  assert.match(pagina, /ofertas\.convencion/);
});

/* ---------- Lo que la página importa está en el repositorio ---------- */

// Un archivo que existe en la computadora de quien lo hizo pero no está subido (por ejemplo, ignorado a mano en
// .git/info/exclude) deja la rama sin compilar en una copia limpia. Se revisa contra Git, no contra el disco.
function subido(ruta) {
  try { execFileSync('git', ['ls-files', '--error-unmatch', '--', ruta], { cwd: new URL('..', import.meta.url), stdio: 'ignore' }); return true; }
  catch (e) { return false; }
}
const hayGit = (() => { try { execFileSync('git', ['rev-parse', '--git-dir'], { cwd: new URL('..', import.meta.url), stdio: 'ignore' }); return true; } catch (e) { return false; } })();

test('todo lo que la página y sus pruebas importan de src/ está subido a Git, no solo en el disco', { skip: !hayGit && 'sin Git: no hay qué comparar' }, () => {
  const fuentes = [PAGINA, 'pruebas/compare-dos-ofertas.test.mjs', 'pruebas/compare-dos-ofertas-pantalla.test.mjs'];
  const vistos = new Set();
  for (const f of fuentes) {
    const texto = leer(f);
    // `from '…'` y `import('…')` con una ruta relativa.
    for (const m of texto.matchAll(/(?:from\s+|import\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const absoluta = new URL(m[1], new URL(`../${f}`, import.meta.url));
      const conExtension = ['', '.ts', '.astro', '.mjs'].map((x) => absoluta.pathname + x).find((x) => existsSync(x) && statSync(x).isFile());
      assert.ok(conExtension, `${f}: no existe «${m[1]}»`);
      const relativa = conExtension.slice(new URL('..', import.meta.url).pathname.length);
      if (vistos.has(relativa)) continue;
      vistos.add(relativa);
      assert.ok(subido(relativa), `${f} importa ${relativa}, que no está en Git: en una copia limpia la rama no compila`);
    }
  }
  assert.ok(vistos.has('src/datos/talento.ts'), 'la página lee la bandera de Talento de src/datos/talento.ts');
});

/* ---------- La guía cuenta lo mismo que la herramienta ---------- */

// La guía escribe el ejemplo de Ana con sus cifras (el texto de una guía no se arma con la cuenta). Para que no se
// separe de lo que hace la herramienta, cada cifra que dice se cruza aquí con la cuenta, corrida sobre el
// ejemplo del dato (ofertas.ejemplo), el mismo que sale al tocar «Probar con un ejemplo».
test('las cifras del ejemplo de la guía son las que da la cuenta con el ejemplo del dato', () => {
  const P = cargar(['montos.js', 'ofertas-cuenta.js'], { CODDVISOR_OFERTAS: { ...ofertas, enlace: ENLACE } }).CoddvisorOfertas;
  const [e1, e2] = ofertas.ejemplo;
  const a = P.oferta(e1), b = P.oferta(e2);
  const dif = P.diferencia(a, b);
  const guia = leer(PAGINA).replace(/<!--[\s\S]*?-->/g, '').replace(/\{diasAlMes\(\d+\)\}/g, (m) => String(((+m.match(/\d+/)[0]) * ofertas.convencion.semanas) / ofertas.convencion.meses));
  const dice = (texto, que) => assert.ok(guia.includes(texto), `la guía debe decir «${texto}» (${que})`);
  const miles = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  const dosDecimales = (c) => (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Oferta A
  dice(`S/ ${miles(e1.sueldo)}`, 'el sueldo de A');
  dice(`${e1.dias === '6' ? 'seis' : e1.dias} días a la semana, ${e1.horas} horas`, 'días y horas de A');
  dice(`S/ ${dosDecimales(+e1.pasaje * 100)} al día`, 'el pasaje de A');
  dice(`la comida S/ ${dosDecimales(+e1.comida * 100)}`, 'la comida de A');
  dice(`${e1.viaje} minutos`, 'el viaje de A');
  dice(`${a.diasMes / 10000} días`, 'los días al mes de A');
  dice(`S/ ${dosDecimales(a.gasto)}`, 'lo que se le va a A');
  dice(`S/ ${dosDecimales(a.neto)}`, 'lo que le queda a A');
  dice(`${P.horasEn(a.horas).replace(/\.00$/, '')} horas`, 'las horas de A');
  dice(`S/ ${dosDecimales(a.horaReal)}`, 'la hora real de A');
  dice(`S/ ${miles(a.neto / 100)}`, 'el neto de A, en la sección de 30 segundos');
  dice(`${dosDecimales(a.horaReal)} ✓`, 'la hora real de A, en la tarjeta');
  // Oferta B
  dice(`S/ ${miles(e2.sueldo)}`, 'el sueldo de B');
  dice(`S/ ${dosDecimales(b.neto)}`, 'lo que le queda a B');
  dice(`${P.horasEn(b.horas)} horas`, 'las horas de B');
  dice(`S/ ${dosDecimales(b.horaReal)}`, 'la hora real de B');
  // La diferencia
  dice(`S/ ${dosDecimales(Math.abs(dif.neto))} más`, 'cuánto más le deja B');
  dice(`${Math.abs(dif.horas) / 10} horas menos`, 'cuántas horas menos le toma B');
});

/* ---------- La pantalla ---------- */

const NOMBRES = ['sueldo', 'dias', 'horas', 'pasaje', 'viaje', 'comida', 'otros'];
const campos = (cambios = {}) => Object.fromEntries(['a', 'b', 'c'].flatMap((l) => NOMBRES.map((n) => [`${l}-${n}`, cambios[`${l}-${n}`] ?? ''])));
const de = (letra, oferta) => Object.fromEntries(NOMBRES.map((n) => [`${letra}-${n}`, oferta[n]]));
const abrir = (cambios = {}, extra = {}) => paginaFalsa({ archivos: PANTALLA, formulario: 'ofertas', campos: campos(cambios), ventana: { ...VENTANA }, ...extra });
const clic = (p, accion) => (p.de(`[data-accion="${accion}"]`).oyentes.click || []).forEach((f) => f({ preventDefault() {} }));
const HORA = (p, l) => p.r(`hora-${l}`);

test('la pantalla, vacía: pide una oferta y no pinta ninguna cifra', () => {
  const p = abrir();
  assert.equal(p.de('.ver-estado').atributos['data-e'], 'vacio');
  assert.equal(p.r('veredicto'), 'Escriba una oferta');
  assert.equal(p.de('[data-r="tabla"]').hidden, true);
  assert.equal(p.de('[data-r="whatsapp"]').hidden, true);
  assert.doesNotMatch(p.elementos.get('[data-r="linea"]').textContent, /NaN|Infinity|undefined/);
});

test('la pantalla, con A y B: la tabla lado a lado, la diferencia y el botón de WhatsApp', () => {
  const p = abrir({ ...de('a', A), ...de('b', B) });
  assert.equal(p.de('[data-r="tabla"]').hidden, false);
  assert.equal(p.r('queda-a'), 'S/ 1,136.00');
  assert.equal(p.r('queda-b'), 'S/ 1,235.00');
  assert.equal(p.r('horas-a'), '247.00');
  assert.equal(p.r('horas-b'), '184.17');
  assert.equal(p.r('viaje-a'), '39.00');
  assert.equal(p.r('viaje-b'), '10.83');
  assert.equal(HORA(p, 'a'), 'S/ 4.60');
  assert.equal(HORA(p, 'b'), 'S/ 6.71');
  assert.equal(p.r('sueldo-a'), 'S/ 1,500.00');
  assert.equal(p.r('gasto-a'), 'S/ 364.00');
  assert.equal(p.de('[data-r="enc-a"]').hidden, false);
  assert.equal(p.de('[data-r="enc-b"]').hidden, false);
  assert.equal(p.de('[data-r="queda-c"]').hidden, true, 'la tercera oferta, vacía, no tiene columna');
  assert.equal(p.de('[data-r="enc-c"]').hidden, true);
  assert.match(p.r('dif-b'), /La oferta B, comparada con la A, le deja S\/ 99\.00 más al mes y le toma 62\.8 horas menos/);
  assert.equal(p.de('[data-r="dif-b"]').hidden, false);
  assert.equal(p.de('[data-r="dif-c"]').hidden, true);
  assert.equal(p.de('.ver-estado').atributos['data-e'], 'venta');
  assert.equal(p.de('[data-fila="otros"]').hidden, true, 'si nadie escribió «otros», la fila no sale');
  const url = p.de('[data-r="whatsapp"]').atributos.href;
  assert.ok(url.startsWith('https://wa.me/?text='));
  assert.equal(p.de('[data-r="whatsapp"]').hidden, false);
  const resumen = decodeURIComponent(url.split('?text=')[1]);
  assert.match(resumen, /S\/ 1,136\.00/);
  assert.ok(resumen.trimEnd().endsWith(ENLACE));
});

test('la pantalla, con tres ofertas: dos diferencias, cada una contra la primera', () => {
  const p = abrir({ ...de('a', A), ...de('b', B), ...de('c', C) });
  assert.equal(p.r('queda-c'), 'S/ 916.00');
  assert.equal(HORA(p, 'c'), 'S/ 5.03');
  assert.equal(p.de('[data-r="queda-c"]').hidden, false);
  assert.match(p.r('dif-c'), /La oferta C, comparada con la A, le deja S\/ 220\.00 menos al mes y le toma 65\.0 horas menos/);
  assert.equal(p.de('[data-fila="otros"]').hidden, false, 'C tiene +150: la fila sale');
  assert.equal(p.r('otros-c'), 'S/ 150.00');
});

test('la pantalla con una sola oferta llena: sin comparación', () => {
  const p = abrir(de('b', B));
  assert.equal(p.de('[data-r="enc-a"]').hidden, true, 'A está vacía: sin columna');
  assert.equal(p.de('[data-r="enc-b"]').hidden, false);
  assert.equal(p.r('queda-b'), 'S/ 1,235.00');
  assert.equal(p.de('[data-r="dif-b"]').hidden, true);
  assert.equal(p.de('[data-r="dif-c"]').hidden, true);
  assert.match(p.r('linea'), /otra oferta/);
  assert.doesNotMatch(decodeURIComponent(p.de('[data-r="whatsapp"]').atributos.href), /Diferencia|más al mes|menos al mes/);
});

test('la pantalla con un neto negativo lo muestra y lo explica, sin hora real', () => {
  const p = abrir(de('a', D));
  assert.equal(p.r('queda-a'), '− S/ 220.00');
  assert.equal(HORA(p, 'a'), 'No le queda nada');
  assert.equal(p.de('[data-r="explica"]').hidden, false);
  assert.match(p.r('explica'), /no le queda nada por hora/);
  assert.equal(p.de('.ver-estado').atributos['data-e'], 'sobra');
});

test('la pantalla marca el casillero malo y dice qué hacer en esa oferta', () => {
  const p = abrir({ ...de('a', con(A, { dias: '0', horas: 'ocho' })), ...de('b', B) });
  assert.equal(p.form.elements['a-dias'].atributos['aria-invalid'], 'true');
  assert.equal(p.form.elements['a-horas'].atributos['aria-invalid'], 'true');
  assert.equal(p.form.elements['a-sueldo'].atributos['aria-invalid'], 'false');
  assert.equal(p.de('[data-r="aviso-a"]').hidden, false);
  assert.match(p.r('aviso-a'), /días a la semana/);
  assert.match(p.r('aviso-a'), /no puede ser cero/);
  assert.match(p.r('aviso-a'), /horas a la semana/);
  assert.equal(p.de('[data-r="aviso-b"]').hidden, true);
  assert.equal(p.de('[data-r="enc-a"]').hidden, true, 'la oferta con error no entra a la tabla');
  assert.equal(p.r('queda-b'), 'S/ 1,235.00', 'la otra sigue');
  // Se arregla y la oferta entra.
  p.escribir({ 'a-dias': '6', 'a-horas': '48' });
  assert.equal(p.form.elements['a-dias'].atributos['aria-invalid'], 'false');
  assert.equal(p.de('[data-r="aviso-a"]').hidden, true);
  assert.equal(p.r('queda-a'), 'S/ 1,136.00');
});

test('la pantalla con una oferta a medias dice qué le falta, sin llamarlo error', () => {
  const p = abrir({ 'a-sueldo': '1500' });
  assert.match(p.r('aviso-a'), /Falta/);
  assert.match(p.r('aviso-a'), /días a la semana/);
  assert.equal(p.form.elements['a-sueldo'].atributos['aria-invalid'], 'false', 'lo que falta no es lo mal escrito');
  assert.equal(p.r('veredicto'), 'Escriba una oferta');
});

test('lo que dejó vacío cuenta como cero, y la pantalla lo dice', () => {
  const p = abrir({ 'a-sueldo': '1000', 'a-dias': '5', 'a-horas': '40' });
  assert.equal(p.de('[data-r="vacios"]').hidden, false);
  assert.match(p.r('vacios'), /pasaje/);
  assert.match(p.r('vacios'), /cuenta como cero/);
  const completo = abrir(de('a', A));
  assert.equal(completo.de('[data-r="vacios"]').hidden, true);
});

test('la pantalla nunca pinta NaN, Infinity ni «undefined», escriba lo que escriba', () => {
  const rarezas = ['', 'abc', '-1', '0', '1e999', '9'.repeat(30), '5.', '.5', '1,2,3', 'S/', '٣'];
  for (const x of rarezas) {
    for (const n of NOMBRES) {
      const p = abrir({ ...de('a', A), ...de('b', B) });
      p.escribir({ [`a-${n}`]: x, [`b-${n}`]: x });
      const pintado = [...p.elementos.values()].map((e) => `${e.textContent} ${e.innerHTML} ${Object.values(e.atributos).join(' ')}`).join(' | ');
      assert.doesNotMatch(pintado, /NaN|Infinity|undefined/, `${n}=${x}`);
      for (const claves of [p.de('[data-r="whatsapp"]').atributos.href ?? '']) assert.doesNotMatch(claves, /NaN|Infinity|undefined/);
    }
  }
});

test('«Probar con un ejemplo» llena A y B con los casos de la guía', () => {
  const p = abrir();
  clic(p, 'ejemplo');
  assert.equal(p.r('queda-a'), 'S/ 1,136.00');
  assert.equal(p.r('queda-b'), 'S/ 1,235.00');
  assert.equal(p.form.elements['a-sueldo'].value, '1500');
  assert.equal(p.form.elements['c-sueldo'].value, '');
});

test('«Empezar de nuevo» deja todo vacío y borra lo guardado', () => {
  const guardado = guardadoFalso();
  const p = abrir(de('a', A), { guardado });
  clic(p, 'guardar');
  assert.ok(Object.keys(guardado.datos).length === 1);
  clic(p, 'borrar');
  assert.equal(p.form.elements['a-sueldo'].value, '');
  assert.deepEqual(guardado.datos, {});
  assert.equal(p.r('veredicto'), 'Escriba una oferta');
});

/* ---------- Lo que no sale de la página ---------- */

test('prueba de silencio: llenar, calcular y armar el enlace no pide nada por la red ni guarda nada', () => {
  const guardado = guardadoFalso();
  let pedidos = 0;
  const p = abrir(de('a', A), { guardado, ventana: { ...VENTANA, fetch: () => { pedidos += 1; }, XMLHttpRequest: function () { pedidos += 1; } } });
  p.escribir({ ...de('b', B), ...de('c', C) });
  p.escribir({ 'a-sueldo': '1700' });
  clic(p, 'ejemplo');
  assert.equal(pedidos, 0, 'ninguna petición');
  assert.deepEqual(guardado.datos, {}, 'nada guardado: la persona no lo pidió');
  for (const archivo of ['ofertas-cuenta.js', 'ofertas.js']) {
    const texto = leer(`public/herramientas/${archivo}`).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(texto, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie|new Image|WebSocket|EventSource/, `${archivo}: no habla con ningún servidor`);
    assert.doesNotMatch(texto, /https?:\/\/(?!wa\.me)/, `${archivo}: ninguna dirección escrita, salvo la de WhatsApp que viene del dato`);
  }
});

test('guarda solo cuando la persona toca «Guardar en este teléfono», y lo recupera al volver', () => {
  const guardado = guardadoFalso();
  const p = abrir(de('a', A), { guardado });
  assert.deepEqual(guardado.datos, {}, 'abrir y escribir no guarda');
  p.escribir({ 'a-sueldo': '1600' });
  assert.deepEqual(guardado.datos, {});
  clic(p, 'guardar');
  const clave = Object.keys(guardado.datos);
  assert.equal(clave.length, 1);
  assert.match(clave[0], /^coddvisor-/);
  assert.match(p.r('guardado'), /Guardado en este teléfono/);
  // Otra vez la página: lo recupera.
  const otra = abrir({}, { guardado });
  assert.equal(otra.form.elements['a-sueldo'].value, '1600');
  assert.equal(otra.r('queda-a'), 'S/ 1,236.00');
  // Lo guardado roto o de otra forma no rompe la página.
  const roto = abrir({}, { guardado: guardadoFalso({ [clave[0]]: '{no es json' }) });
  assert.equal(roto.r('veredicto'), 'Escriba una oferta');
  const raro = abrir({}, { guardado: guardadoFalso({ [clave[0]]: JSON.stringify({ 'a-sueldo': { x: 1 }, zzz: '5', 'a-dias': 7 }) }) });
  assert.equal(raro.form.elements['a-dias'].value, '7');
  assert.doesNotMatch(raro.r('linea'), /object|NaN|undefined/);
});

test('la pantalla busca solo lo que la página tiene', () => {
  const p = abrir({ ...de('a', A), ...de('b', B), ...de('c', C) });
  clic(p, 'ejemplo'); clic(p, 'guardar'); clic(p, 'borrar');
  const armados = { 'data-fila': ['otros'], name: ['a', 'b', 'c'].flatMap((l) => NOMBRES.map((n) => `${l}-${n}`)), 'data-r': ['tercera', ...['enc', 'sueldo', 'gasto', 'otros', 'queda', 'horas', 'viaje', 'hora', 'dif', 'aviso'].flatMap((k) => ['a', 'b', 'c'].map((l) => `${k}-${l}`))] };
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'compare-dos-ofertas.astro', armados), []);
});

test('si no llega la cuenta, la pantalla dice «No cargó la cuenta»', () => {
  const sin = paginaFalsa({ archivos: ['montos.js', 'ofertas.js'], formulario: 'ofertas', campos: campos(), ventana: { ...VENTANA } });
  assert.equal(sin.r('veredicto'), 'No cargó la cuenta');
  const sinMontos = paginaFalsa({ archivos: ['ofertas-cuenta.js', 'ofertas.js'], formulario: 'ofertas', campos: campos(), ventana: { ...VENTANA } });
  assert.equal(sinMontos.r('veredicto'), 'No cargó la cuenta');
});

/* ---------- La página ---------- */

test('la herramienta está en la lista de herramientas, con su guía y su tema', () => {
  const h = herramientas.find((x) => x.href === '/herramientas/compare-dos-ofertas/');
  assert.ok(h, 'src/datos/herramientas.ts no la lista');
  assert.equal(h.nombre, 'Compare dos ofertas de trabajo');
  assert.ok(temas.some((t) => t.nombre === h.categoria && t.subtemas.includes(h.subtema)), `${h.categoria} / ${h.subtema} no existe en temas.ts`);
  assert.ok(!('verificada' in h), 'no usa ninguna ley: no lleva fecha de verificación');
  assert.match(h.publicada, /^\d{4}-\d{2}-\d{2}$/);
});

test('el texto de «lo que no es», tal como lo pide la ficha, está en la página', () => {
  assert.ok(leer(PAGINA).includes('Compara los números que usted escribió. No dice cuál elegir ni si el negocio es serio: antes de responder, revise la oferta.'));
});

test('lo que la página no dice: «gratis», «valor hora», el sueldo mínimo, enlaces a /talento/ ni «elija»', () => {
  const lo_que_se_lee = [PAGINA, 'public/herramientas/ofertas-cuenta.js', 'public/herramientas/ofertas.js', 'src/datos/ofertas.ts']
    .map((a) => leer(a).replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('\n');
  assert.doesNotMatch(lo_que_se_lee, /gratis|gratuit/i, 'se dice «no le cuesta nada»');
  assert.doesNotMatch(lo_que_se_lee, /valor[ -]hora|valor por hora/i);
  assert.doesNotMatch(lo_que_se_lee, /sueldo m[ií]nimo|remuneraci[oó]n m[ií]nima|RMV/i);
  assert.doesNotMatch(lo_que_se_lee, /href="\/talento\//, 'las guías de Talento todavía no existen');
  assert.doesNotMatch(lo_que_se_lee, /\belija\b|\bconviene\b|\bla mejor oferta\b/i);
  assert.match(leer(PAGINA), /no le cuesta nada/i);
});

test('la página usa sus programas con defer y montos.js antes que la cuenta', () => {
  const orden = [...leer(PAGINA).matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)].map((m) => m[0].match(/herramientas\/([\w-]+\.js)/)[1]);
  assert.ok(orden.indexOf('montos.js') >= 0 && orden.indexOf('montos.js') < orden.indexOf('ofertas-cuenta.js'), orden.join(', '));
  assert.ok(orden.indexOf('ofertas-cuenta.js') < orden.indexOf('ofertas.js'), orden.join(', '));
  for (const m of leer(PAGINA).matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/[\w-]+\.js'\)\}[^>]*>/g)) assert.match(m[0], /\sdefer\b/, m[0]);
  assert.match(leer(PAGINA), /window\.CODDVISOR_OFERTAS\s*=/);
});

test('el estilo de la página no escribe colores a mano ni mueve nada solo', () => {
  const pagina = leer(PAGINA);
  const css = (pagina.match(/<style[^>]*>([\s\S]*?)<\/style>/g) ?? []).join('\n');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, 'ningún color a mano');
  assert.doesNotMatch(css, /\banimation\b|\btransition\b/, 'nada se mueve solo');
});

test('la página usa la invitación de todo el sitio, una sola vez, justo debajo del resultado y antes de la guía', () => {
  const pagina = leer(PAGINA);
  assert.equal((pagina.match(/<InvitacionTalento\b/g) ?? []).length, 1, 'una sola invitación');
  assert.match(pagina, /<InvitacionTalento\s*\/>/, 'sin propiedades: el componente lee su bandera y su texto');
  assert.match(pagina, /<SigaCon href=\{h\.href\}>\s*<InvitacionTalento \/>\s*<\/SigaCon>/, 'va con «Siga con», debajo de la herramienta');
  assert.ok(pagina.indexOf('<SigaCon') < pagina.indexOf('<article class="guia'), 'antes de la guía');
  const sinComentarios = pagina.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(sinComentarios, /talento\.coddvisor\.com|datos\/talento'|invitacionTalento|Ver avisos de mi ciudad/, 'ni la dirección, ni la bandera, ni un texto propio');
  assert.doesNotMatch(sinComentarios, /<CierreFuerte\b/, 'la invitación no es una caja cobalto ni lleva el botón ámbar de Coddvisor');
  for (const a of ['public/herramientas/ofertas-cuenta.js', 'public/herramientas/ofertas.js']) {
    assert.doesNotMatch(leer(a).replace(/\/\*[\s\S]*?\*\//g, ''), /talento/i, `${a}: el programa no sabe de Talento`);
  }
});

const DIST = new URL('../dist/herramientas/compare-dos-ofertas/index.html', import.meta.url);
test('la página armada: con la bandera como esté, la invitación aparece solo si Talento abrió', { skip: !existsSync(DIST) && 'sin dist/: corra npm run build' }, async () => {
  const html = readFileSync(DIST, 'utf8');
  const { talento } = await import('../src/datos/talento.ts');
  const enlaces = [...html.matchAll(/href="([^"]*talento\.coddvisor\.com[^"]*)"/g)].map((m) => m[1]);
  if (talento.abierto) {
    assert.deepEqual(enlaces, [`${talento.href}?de=herramienta`.replace(/&amp;/g, '&')], 'abierto: un solo enlace, con ?de=herramienta');
    assert.equal((html.match(/Ver los avisos en Coddvisor Talento/g) ?? []).length, 1);
  } else {
    assert.deepEqual(enlaces, [], 'cerrado: ningún enlace a Talento');
    assert.doesNotMatch(html, /Ver avisos de mi ciudad|avisos de su ciudad|Ver los avisos en Coddvisor Talento|talento\.coddvisor/i, 'cerrado: ni la invitación ni su dirección');
  }
});

test('la página armada: un solo h1, ninguna caja cobalto ni botón ámbar propio, y la tabla con sus encabezados', { skip: !existsSync(DIST) && 'sin dist/: corra npm run build' }, () => {
  const html = readFileSync(DIST, 'utf8');
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.doesNotMatch(html, /Compare dos ofertas de trabajo[^<]*gratis/i);
  assert.equal((html.match(/<table\b/g) ?? []).length, 1);
  assert.match(html, /<th[^>]*scope="row"[^>]*>Le queda al mes<\/th>/);
  assert.match(html, /Lo que vale su hora real/);
  assert.match(html, /Horas al mes entre trabajo y viaje/);
  assert.match(html, /Compartir por WhatsApp/);
  assert.match(html, /52 ÷ 12/, 'la convención se dice en la página');
});
