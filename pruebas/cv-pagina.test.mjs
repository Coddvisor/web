// «Arme su CV sin cuenta»: la pantalla (public/herramientas/cv.js) y la página
// (src/pages/herramientas/cv-sin-cuenta.astro). La cuenta y el PDF se prueban en cv.test.mjs.
//
// La pantalla arma la parte de la experiencia con elementos que crea ella (createElement), así que aquí
// corre sobre una página falsa propia, con un árbol de elementos de verdad (pagina-falsa.mjs no crea
// elementos). Los elementos fijos de la página se anotan al pedirlos, y se comprueba que estén en el .astro.
//
// Lo que se cuida:
// - la prueba de silencio: llenar, bajar, compartir, guardar y borrar no hace ningún pedido;
// - nada se guarda en el teléfono sin tocar «Guardar en este teléfono», y «Borrar» lo quita;
// - el aviso de error dice qué casillero revisar;
// - la página tiene sus etiquetas, no envía el formulario y no carga nada de otro sitio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import { paraElNavegador, oficios, horarios, hechos, guardado as claves, textos } from '../src/datos/cv.ts';
import { herramientas } from '../src/datos/herramientas.ts';
import { talento } from '../src/datos/talento.ts';
import { rotulos } from '../src/datos/talento-guias.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/cv-sin-cuenta.astro';
const HREF = '/herramientas/cv-sin-cuenta/';
const PROGRAMAS = ['cv-cuenta.js', 'cv.js'];
const plano = (x) => JSON.parse(JSON.stringify(x));

/* ---------- Una página con un árbol de elementos ---------- */

function crearNodo(etiqueta, raiz) {
  const nodo = {
    tagName: etiqueta.toUpperCase(), atributos: {}, hijos: [], padre: null, oyentes: {}, propio: '',
    id: '', name: '', type: '', value: '', checked: false, hidden: false, disabled: false, className: '',
    get textContent() { return nodo.propio + nodo.hijos.map((h) => h.textContent).join(''); },
    set textContent(t) { nodo.propio = String(t); nodo.hijos = []; },
    set innerHTML(_) { throw new Error('la pantalla no usa innerHTML'); },
    setAttribute(a, v) { nodo.atributos[a] = String(v); if (a === 'name' || a === 'id' || a === 'type' || a === 'value') nodo[a] = String(v); if (a === 'class') nodo.className = String(v); },
    getAttribute(a) { return a in nodo.atributos ? nodo.atributos[a] : null; },
    removeAttribute(a) { delete nodo.atributos[a]; },
    hasAttribute(a) { return a in nodo.atributos; },
    appendChild(h) { h.padre = nodo; nodo.hijos.push(h); return h; },
    append(...hs) { hs.forEach((h) => nodo.appendChild(h)); },
    replaceChildren(...hs) { nodo.hijos = []; nodo.propio = ''; nodo.append(...hs); },
    remove() { if (nodo.padre) nodo.padre.hijos = nodo.padre.hijos.filter((h) => h !== nodo); nodo.padre = null; },
    cumple(s) {
      let m;
      if ((m = s.match(/^\[([\w-]+)\]$/))) return m[1] in nodo.atributos;
      if ((m = s.match(/^\[name="([^"]*)"\]$/))) return nodo.name === m[1];
      if ((m = s.match(/^\[([\w-]+)="([^"]*)"\]$/))) return nodo.atributos[m[1]] === m[2];
      if ((m = s.match(/^#([\w-]+)$/))) return nodo.id === m[1];
      if ((m = s.match(/^\.([\w-]+)$/))) return nodo.className.split(' ').includes(m[1]);
      throw new Error(`selector que la página falsa no entiende: ${s}`);
    },
    todos() { return nodo.hijos.flatMap((h) => [h, ...h.todos()]); },
    querySelectorAll(s) { return nodo.todos().filter((h) => h.cumple(s)); },
    querySelector(s) { return nodo.querySelectorAll(s)[0] ?? null; },
    closest(s) { for (let x = nodo; x; x = x.padre) if (x.cumple(s)) return x; return null; },
    addEventListener(t, f) { (nodo.oyentes[t] ||= []).push(f); },
    focus() { raiz.enfocado = nodo; },
    scrollIntoView() {},
    click() { raiz.clics.push(nodo); despachar(nodo, 'click'); },
  };
  return nodo;
}
function despachar(nodo, type, extra = {}) {
  let evitado = false;
  const ev = { type, target: nodo, preventDefault() { evitado = true; }, ...extra };
  for (let x = nodo; x; x = x.padre) (x.oyentes[type] || []).forEach((f) => f(ev));
  return { evitado };
}

/** Abre la herramienta. `espias` y `ventana` reemplazan lo que ve el programa. */
function abrir({ guardado = guardadoFalso(), compartir = false, confirma = true, programas = PROGRAMAS, globales = {} } = {}) {
  const raiz = { enfocado: null, clics: [], compartidos: [], blobs: [], revocadas: [] };
  const pedidos = new Set();
  const body = crearNodo('body', raiz);
  const form = body.appendChild(crearNodo('form', raiz));
  form.id = 'cv';
  const fijo = (etiqueta, props) => Object.assign(form.appendChild(crearNodo(etiqueta, raiz)), props);
  // Los casilleros fijos de la página.
  for (const name of ['nombre', 'distrito', 'celular']) fijo('input', { name, type: 'text', id: `cv-${name}` });
  for (const o of oficios) fijo('input', { name: 'oficio', type: 'checkbox', value: o.codigo });
  for (const h of horarios) fijo('input', { name: 'horario', type: 'checkbox', value: h.codigo });
  for (const value of ['si', 'todavia']) fijo('input', { name: 'respuesta', type: 'radio', value });
  // Los botones fijos.
  for (const a of ['bajar', 'compartir', 'guardar', 'borrar', 'ejemplo']) {
    fijo('button', {}).setAttribute('data-accion', a);
    pedidos.add(`[data-accion="${a}"]`);
  }
  // Lo demás fijo se crea al pedirlo, y se anota para buscarlo en el .astro.
  const buscarEnForm = form.querySelector.bind(form);
  form.querySelector = (s) => {
    const hallado = buscarEnForm(s);
    let m;
    if ((m = s.match(/^\[data-(r|accion)="([\w-]+)"\]$/))) {
      pedidos.add(s);
      if (!hallado) { const n = crearNodo(m[1] === 'accion' ? 'button' : 'div', raiz); n.setAttribute(`data-${m[1]}`, m[2]); return form.appendChild(n); }
    }
    return hallado;
  };
  const document = {
    getElementById: (id) => (id === 'cv' ? form : body.querySelector(`#${id}`)),
    createElement: (t) => crearNodo(t, raiz),
    body,
  };
  const window = { CODDVISOR_CV: plano(paraElNavegador), localStorage: guardado, confirm: () => confirma, addEventListener() {} };
  class Blob { constructor(partes, o) { this.partes = partes; this.type = o.type; } }
  class File extends Blob { constructor(partes, name, o) { super(partes, o); this.name = name; } }
  const navigator = compartir
    ? { canShare: (d) => !!(d && d.files), share: (d) => { raiz.compartidos.push(d); return compartir === 'cancela' ? Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })) : compartir === 'falla' ? Promise.reject(new Error('x')) : Promise.resolve(); } }
    : {};
  const URL = { createObjectURL: (b) => { raiz.blobs.push(b); return 'blob:cv'; }, revokeObjectURL: (u) => raiz.revocadas.push(u) };
  const contexto = vm.createContext({ window, document, navigator, Blob, File, URL, setTimeout: () => 0, ...globales });
  for (const p of programas) vm.runInContext(readFileSync(new globalThis.URL(`../public/herramientas/${p}`, import.meta.url), 'utf8'), contexto, { filename: p });

  // Las pruebas buscan sin crear: lo que el programa quitó no vuelve a aparecer.
  const uno = (s) => buscarEnForm(s);
  const campo = (name, value) => form.querySelectorAll(`[name="${name}"]`).find((x) => value === undefined || x.value === value);
  return {
    raiz, form, body, pedidos, guardado, uno, campo,
    r: (k) => uno(`[data-r="${k}"]`).textContent,
    estado: () => uno('[data-r="estado"]').getAttribute('data-e'),
    escribir(name, value) { const el = campo(name); el.value = value; despachar(el, 'input'); return el; },
    /** Toca una casilla o un botón de un toque. */
    tocar(name, value, marcado = true) { const el = campo(name, value); assert.ok(el, `no está ${name} ${value}`); el.checked = marcado; despachar(el, 'input'); despachar(el, 'change'); return el; },
    accion(nombre, donde) {
      const boton = donde === undefined ? uno(`[data-accion="${nombre}"]`) : form.querySelectorAll(`[data-accion="${nombre}"]`).find((b) => b.getAttribute('data-donde') === String(donde));
      assert.ok(boton, `no está el botón ${nombre}`);
      boton.click();
      return boton;
    },
    tecla(el, key) { return despachar(el, 'keydown', { key }); },
  };
}
const lleno = (p) => { p.escribir('nombre', 'Rosa Quispe'); p.escribir('distrito', 'Comas'); return p; };

/* ---------- La pantalla ---------- */

test('al abrir, espera sin quejarse y no muestra «Enviar el PDF» si el teléfono no sabe compartir', () => {
  const p = abrir();
  assert.equal(p.estado(), 'vacio');
  assert.equal(p.r('veredicto'), textos.estados.vacio.v);
  assert.equal(p.uno('[data-accion="compartir"]').hidden, true);
  assert.equal(p.uno('[data-r="e-nombre"]').hidden, true);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'cv-sin-cuenta.astro'), []);
});

test('la barra del teléfono conserva su clase al pintar: sin ella no se quita cuando el resultado está a la vista', () => {
  const p = abrir();
  const clases = () => p.uno('[data-r="barra"]').className.split(' ');
  assert.ok(clases().includes('cv-barra'));
  assert.ok(!clases().includes('ve'));
  lleno(p);
  assert.ok(clases().includes('cv-barra'));
  assert.ok(clases().includes('ve'));
});

test('al escribir y tocar, el CV se ve como saldrá', () => {
  const p = abrir();
  p.escribir('nombre', 'Rosa Quispe');
  assert.equal(p.estado(), 'falta');
  assert.match(p.r('linea'), /«Distrito donde vive»/);
  p.escribir('distrito', 'Comas');
  p.tocar('oficio', 'cocina');
  p.tocar('horario', 'tardes');
  assert.equal(p.estado(), 'listo');
  assert.equal(p.r('hoja'), 'Rosa QuispeComasTrabajo que buscaCocinaHorarios en que puede trabajarTardes');
  p.tocar('horario', 'tardes', false);
  assert.ok(!p.r('hoja').includes('Tardes'));
});

test('bajar sin nombre ni distrito: dice qué casillero revisar, lo marca, lo enfoca y no baja nada', () => {
  const p = abrir();
  p.accion('bajar');
  assert.equal(p.raiz.blobs.length, 0);
  assert.match(p.r('mensaje'), /«Nombre y apellidos»/);
  assert.match(p.r('mensaje'), /«Distrito donde vive»/);
  assert.equal(p.campo('nombre').getAttribute('aria-invalid'), 'true');
  assert.equal(p.uno('[data-r="e-nombre"]').hidden, false);
  assert.match(p.r('e-nombre'), /está vacío/);
  assert.equal(p.raiz.enfocado, p.campo('nombre'));
  p.escribir('nombre', 'Rosa');
  assert.equal(p.campo('nombre').getAttribute('aria-invalid'), 'false');
  assert.equal(p.uno('[data-r="e-nombre"]').hidden, true);
  p.accion('bajar');
  assert.equal(p.raiz.enfocado, p.campo('distrito'));
});

test('un celular mal escrito se dice al momento y no deja bajar', () => {
  const p = lleno(abrir());
  p.escribir('celular', '999abc');
  assert.match(p.r('e-celular'), /«Celular con WhatsApp»/);
  p.accion('bajar');
  assert.equal(p.raiz.blobs.length, 0);
  assert.equal(p.raiz.enfocado, p.campo('celular'));
});

test('bajar entrega un PDF con su nombre, y dice dónde buscarlo', () => {
  const p = lleno(abrir());
  p.tocar('oficio', 'ventas');
  p.accion('bajar');
  assert.equal(p.raiz.blobs.length, 1);
  assert.equal(p.raiz.blobs[0].type, 'application/pdf');
  assert.equal(String.fromCharCode(...p.raiz.blobs[0].partes[0].slice(0, 8)), '%PDF-1.4');
  const enlace = p.raiz.clics.at(-1);
  assert.equal(enlace.tagName, 'A');
  assert.equal(enlace.download, 'CV Rosa Quispe Ventas.pdf');
  assert.equal(enlace.href, 'blob:cv');
  assert.equal(enlace.padre, null, 'el enlace se quita de la página');
  assert.match(p.r('mensaje'), /CV Rosa Quispe Ventas\.pdf/);
});

test('«Enviar el PDF» abre la lista para compartir con el archivo, y solo si el teléfono sabe', async () => {
  const p = lleno(abrir({ compartir: true }));
  assert.equal(p.uno('[data-accion="compartir"]').hidden, false);
  p.accion('compartir');
  assert.equal(p.raiz.compartidos.length, 1);
  assert.deepEqual(plano(Object.keys(p.raiz.compartidos[0])), ['files'], 'solo el archivo: ningún texto ni enlace aparte');
  assert.equal(p.raiz.compartidos[0].files[0].name, 'CV Rosa Quispe.pdf');
  await Promise.resolve();
  assert.equal(p.r('mensaje'), textos.acciones.compartido);
  const c = lleno(abrir({ compartir: 'cancela' }));
  c.accion('compartir');
  await new Promise((ok) => setImmediate(ok));
  assert.equal(c.r('mensaje'), '', 'si la persona cierra la lista, no se le muestra un error');
  const f = lleno(abrir({ compartir: 'falla' }));
  f.accion('compartir');
  await new Promise((ok) => setImmediate(ok));
  assert.equal(f.r('mensaje'), textos.acciones.noCompartio);
});

test('«Ya he trabajado»: un trabajo, su oficio, sus tareas a toques, una propia con Enter y los estudios', () => {
  const p = lleno(abrir());
  p.tocar('respuesta', 'si');
  assert.ok(p.campo('t0-oficio', 'cocina'), 'el primer trabajo sale solo');
  p.tocar('t0-oficio', 'cocina');
  p.tocar('t0-tiempo', 'n_1_3_anos');
  const cocina = oficios.find((o) => o.codigo === 'cocina');
  p.tocar('t0-tarea', cocina.tareas[0].codigo);
  p.escribir('t0-lugar', 'Menú de mi familia');
  const propia = p.escribir('t0-propia', 'Hice refrescos');
  assert.equal(p.tecla(propia, 'Enter').evitado, true);
  p.tocar('estudios', 'secundaria_completa');
  for (const t of ['Experiencia', 'Cocina - Menú de mi familia - De 1 a 3 años', cocina.tareas[0].texto, 'Hice refrescos', 'Secundaria completa']) {
    assert.ok(p.r('hoja').includes(t), t);
  }
  assert.equal(p.campo('t0-propia').value, '', 'el casillero queda limpio');
  p.accion('quitar-propia', 0);
  assert.ok(!p.r('hoja').includes('Hice refrescos'));
});

test('los topes en la pantalla: la séptima tarea no se marca y dice por qué; el cuarto trabajo no sale', () => {
  const p = lleno(abrir());
  p.tocar('respuesta', 'si');
  p.tocar('t0-oficio', 'caja');
  const caja = oficios.find((o) => o.codigo === 'caja');
  for (const t of caja.tareas.slice(0, 6)) p.tocar('t0-tarea', t.codigo);
  const septima = p.tocar('t0-tarea', caja.tareas[6].codigo);
  assert.equal(septima.checked, false);
  assert.equal(p.r('t0-aviso'), 'Ya lleva 6. Quite una para elegir otra.');
  p.accion('agregar-trabajo');
  p.accion('agregar-trabajo');
  assert.ok(!p.uno('[data-accion="agregar-trabajo"]'), 'con tres trabajos no hay botón para otro');
  p.accion('quitar-trabajo', 2);
  assert.ok(p.uno('[data-accion="agregar-trabajo"]'));
  assert.equal(p.campo('t2-oficio'), undefined);
});

test('«No tengo experiencia»: cuatro preguntas; con «Sí» salen las tareas; no hay estudios', () => {
  const p = lleno(abrir());
  p.tocar('respuesta', 'todavia');
  for (const h of hechos) assert.ok(p.campo(`h-${h.codigo}`, 'si'), h.codigo);
  assert.equal(p.campo('h-vender-tarea'), undefined, 'sin responder no hay tarjetas');
  p.tocar('h-vender', 'si');
  p.tocar('h-vender-tarea', 'vendi_comida_postres');
  assert.ok(p.r('hoja').includes('Mi primer trabajo'));
  assert.ok(p.r('hoja').includes('Vendí comida o postres'));
  assert.equal(p.campo('estudios'), undefined);
  p.tocar('h-vender', 'no');
  assert.equal(p.campo('h-vender-tarea'), undefined);
  assert.ok(!p.r('hoja').includes('Vendí'));
});

test('lo escrito se pinta como texto, nunca como marcado', () => {
  const p = lleno(abrir());
  p.escribir('nombre', '<img src=x onerror=alert(1)>');
  assert.ok(p.r('hoja').includes('<img src=x onerror=alert(1)>'));
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|outerHTML/.test(leer('public/herramientas/cv.js')));
});

test('una tarea escrita y sin agregar entra al PDF al bajar o enviar, en los dos caminos', () => {
  const p = lleno(abrir());
  p.tocar('respuesta', 'todavia');
  p.escribir('primer-propia', 'Cuidé el puesto de mi tía');
  p.tocar('h-vender', 'si');
  assert.equal(p.campo('primer-propia').value, 'Cuidé el puesto de mi tía', 'tocar otra ficha no borra lo escrito');
  p.accion('bajar');
  assert.equal(p.raiz.blobs.length, 1);
  assert.ok(p.r('hoja').includes('Cuidé el puesto de mi tía'));
  assert.equal(p.campo('primer-propia').value, '');

  const t = lleno(abrir({ compartir: true }));
  t.tocar('respuesta', 'si');
  t.tocar('t0-oficio', 'cocina');
  t.escribir('t0-propia', 'Hice refrescos');
  t.accion('compartir');
  assert.equal(t.raiz.compartidos.length, 1);
  assert.ok(t.r('hoja').includes('Hice refrescos'));
});

test('si la tarea sin agregar no cabe, no se baja un PDF sin ella: se dice por qué', () => {
  const p = lleno(abrir());
  p.tocar('respuesta', 'si');
  p.tocar('t0-oficio', 'caja');
  p.escribir('t0-propia', 'Una más');
  for (const t of oficios.find((o) => o.codigo === 'caja').tareas.slice(0, 6)) p.tocar('t0-tarea', t.codigo);
  p.accion('bajar');
  assert.equal(p.raiz.blobs.length, 0);
  assert.equal(p.r('mensaje'), 'Ya lleva 6. Quite una para elegir otra.');
  assert.equal(p.raiz.enfocado, p.campo('t0-propia'));
  assert.equal(p.campo('t0-propia').value, 'Una más');
});

test('un nombre escrito con otro alfabeto no se trata como vacío', () => {
  const p = abrir();
  p.escribir('nombre', '李伟');
  p.escribir('distrito', 'Ate');
  p.accion('bajar');
  assert.equal(p.raiz.blobs.length, 0);
  assert.match(p.r('e-nombre'), /letras del abecedario/);
  assert.doesNotMatch(p.r('mensaje'), /está vacío/);
});

test('la barra del teléfono dice cómo va y conserva «Ver mi CV»', () => {
  const p = lleno(abrir());
  assert.equal(p.r('barra-t'), textos.estados.listo.v);
  assert.match(fuente(), /<b data-r="barra-t"><\/b><span>Ver mi CV<\/span><\/a>/);
});

/* ---------- Guardar en este teléfono ---------- */

test('nada se guarda sin tocar «Guardar»; desde ahí cada cambio se guarda solo, y «Borrar» lo quita', () => {
  const guardado = guardadoFalso();
  const p = lleno(abrir({ guardado }));
  p.tocar('oficio', 'cocina');
  p.tocar('respuesta', 'todavia');
  p.accion('bajar');
  assert.deepEqual(guardado.datos, {}, 'ni escribir ni bajar guardan');
  p.accion('guardar');
  assert.match(guardado.datos[claves.clave], /Rosa Quispe/);
  p.escribir('distrito', 'Ate');
  assert.match(guardado.datos[claves.clave], /"Ate"/);
  const otra = abrir({ guardado });
  assert.equal(otra.campo('nombre').value, 'Rosa Quispe');
  assert.equal(otra.campo('oficio', 'cocina').checked, true);
  assert.equal(otra.campo('respuesta', 'todavia').checked, true);
  assert.ok(otra.campo('h-vender', 'si'));
  assert.equal(otra.r('guardado'), textos.acciones.recuperado);
  otra.accion('borrar');
  assert.deepEqual(guardado.datos, {});
  assert.equal(otra.campo('nombre').value, '');
  assert.equal(otra.campo('oficio', 'cocina').checked, false);
  assert.equal(otra.campo('h-vender'), undefined);
  assert.equal(otra.estado(), 'vacio');
  otra.escribir('nombre', 'Otro');
  assert.deepEqual(guardado.datos, {}, 'borrado, ya no se guarda solo');
});

test('si el navegador no deja guardar, lo dice y la herramienta sigue', () => {
  const guardado = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };
  const p = lleno(abrir({ guardado }));
  p.accion('guardar');
  assert.equal(p.r('guardado'), textos.acciones.noGuarda);
  p.accion('borrar');
  assert.equal(p.estado(), 'vacio');
});

test('el ejemplo llena la hoja; si ya hay algo escrito, pregunta antes', () => {
  const p = abrir();
  p.accion('ejemplo');
  assert.equal(p.estado(), 'listo');
  assert.equal(p.campo('respuesta', 'todavia').checked, true);
  assert.ok(p.r('hoja').includes('(ejemplo)'));
  assert.equal(p.r('mensaje'), textos.acciones.ejemplo);
  const no = lleno(abrir({ confirma: false }));
  no.accion('ejemplo');
  assert.equal(no.campo('nombre').value, 'Rosa Quispe');
  no.accion('borrar');
  assert.equal(no.campo('nombre').value, 'Rosa Quispe');
});

test('Enter no envía el formulario; sin la cuenta, la pantalla lo dice', () => {
  const p = abrir();
  assert.equal(despachar(p.form, 'submit').evitado, true);
  const sin = abrir({ programas: ['cv.js'] });
  assert.equal(sin.r('veredicto'), textos.noCargo.v);
});

/* ---------- La prueba de silencio ---------- */

test('prueba de silencio: llenar, bajar, compartir, guardar y borrar no hace ningún pedido', () => {
  const llamadas = [];
  const anota = (n) => (...a) => { llamadas.push(`${n} ${a.join(' ')}`); return Promise.resolve(); };
  const clase = (n) => class { constructor() { llamadas.push(`new ${n}`); } };
  const p = lleno(abrir({
    compartir: true,
    globales: { fetch: anota('fetch'), XMLHttpRequest: clase('XHR'), WebSocket: clase('WebSocket'), EventSource: clase('EventSource'), Image: clase('Image') },
  }));
  p.escribir('celular', '999888777');
  p.tocar('respuesta', 'si');
  p.tocar('t0-oficio', 'ventas');
  for (const a of ['bajar', 'compartir', 'guardar', 'borrar', 'ejemplo']) p.accion(a);
  assert.deepEqual(llamadas, []);
});

test('prueba de silencio: los programas no traen ninguna forma de salir', () => {
  const prohibidas = [/\bfetch\b/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /\bnew\s+Image\b/, /\bimport\s*\(/,
    /importScripts/, /BroadcastChannel/, /sessionStorage/, /indexedDB/, /document\.cookie/, /\bcaches\b/, /window\.open\b/,
    /location\s*[.=]/, /\.submit\s*\(/, /\.action\b/, /\.src\s*=/, /https?:/, /wa\.me/];
  for (const archivo of PROGRAMAS) {
    const fuente = leer(`public/herramientas/${archivo}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const regla of prohibidas) assert.doesNotMatch(fuente, regla, `${archivo}: ${regla}`);
  }
});

/* ---------- La página ---------- */

const fuente = () => leer(PAGINA);

test('la página: sin envío del formulario, programas en orden y nada de otro sitio', () => {
  const s = fuente();
  const form = /<form\b[^>]*id="cv"[^>]*>/.exec(s)?.[0] ?? '';
  for (const x of [/method="dialog"/, /\snovalidate\b/, /autocomplete="off"/, /\sdata-calculadora\b/]) assert.match(form, x);
  assert.doesNotMatch(form, /\saction=/);
  assert.equal((s.match(/<form\b/g) ?? []).length, 1);
  assert.equal((s.match(/<h1\b/g) ?? []).length, 0, 'el h1 lo pone <EncabezadoInterior>');
  const programas = [...s.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)];
  assert.deepEqual(programas.map((m) => m[1]), ['cv-cuenta.js', 'cv.js', 'guia.js']);
  for (const m of programas) assert.match(m[0], /\sdefer\b/);
  assert.match(s, /define:vars=\{\{ cvDatos: paraElNavegador \}\}[^>]*>window\.CODDVISOR_CV = cvDatos;/);
  assert.doesNotMatch(s, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(s, /@import|url\(\s*['"]?https?:|localStorage|fetch\(|document\.cookie/);
  assert.doesNotMatch(s, /\bseguro\b|\bsegura\b|confiable|gratis|gratuit/i);
});

test('la página: cada casillero con su etiqueta y su aviso, y «Borrar» a la vista', () => {
  const s = fuente();
  for (const nombre of ['nombre', 'distrito', 'celular']) {
    const campo = new RegExp(`<input\\b[^>]*\\bname="${nombre}"[^>]*>`).exec(s)?.[0] ?? '';
    const id = /\bid="([^"]+)"/.exec(campo)?.[1];
    assert.ok(id && s.includes(`for="${id}"`), nombre);
    assert.match(campo, /maxlength=\{topes\./, `${nombre}: el máximo sale de los datos`);
    assert.match(campo, /aria-describedby=/);
    assert.ok(s.includes(`data-r="e-${nombre}"`), nombre);
  }
  assert.match(s, /<button[^>]*data-accion="guardar"[^>]*>Guardar en este teléfono<\/button>/);
  assert.match(s, /<button[^>]*data-accion="borrar"[^>]*>Borrar<\/button>/);
  assert.doesNotMatch(s, /name="(dni|foto|edad|nacimiento|sexo|estado)"|type="file"|type="date"/i);
  assert.equal((s.match(/<InvitacionTalento\b/g) ?? []).length, 1, 'una sola invitación, la de la bandera');
  assert.doesNotMatch(s, /talento\.coddvisor\.com/);
});

test('la página: «Quitar», al lado de una tarea larga, no se parte en letras', () => {
  assert.match(fuente(), /\.cv-propias \.enlace-boton \{[^}]*flex:none;[^}]*white-space:nowrap;/);
});

const registrada = () => herramientas.find((h) => h.href === HREF);
test('la herramienta está registrada en src/datos/herramientas.ts', { skip: !registrada() && 'falta registrarla (lo hace quien une las herramientas)' }, () => {
  const h = registrada();
  assert.equal(h.categoria, 'Buscar trabajo');
  assert.doesNotMatch(`${h.nombre} ${h.frase} ${h.guia} ${h.resumen}`, /gratis|gratuit|\bseguro\b/i);
});

const ARMADA = new URL('../dist/herramientas/cv-sin-cuenta/index.html', import.meta.url);
test('la página armada: un h1, solo baja de su propio sitio y sigue la bandera de Talento', { skip: !existsSync(ARMADA) && 'sin dist/: corra npm run build' }, () => {
  const html = readFileSync(ARMADA, 'utf8');
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  const bajan = [...html.matchAll(/<(?:script|link|img|iframe|source|embed|object|video|audio)\b[^>]*?\b(?:src|href|data)="([^"]+)"[^>]*>/gi)]
    .filter((m) => !/rel="(canonical|alternate)"/.test(m[0])).map((m) => m[1]);
  assert.deepEqual(bajan.filter((d) => /^(?:https?:)?\/\//i.test(d)), []);
  if (!talento.abierto) assert.ok(!html.includes(rotulos.invitacion.enlace));
});
