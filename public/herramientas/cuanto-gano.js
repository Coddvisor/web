/* Herramienta gratis: ¿cuánto ganó de verdad este mes?
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor.

   La cuenta vive en cuanto-gano-cuenta.js, que es la del mes de la guía «¿Cuánto gana de verdad su
   negocio?», con lo que hay que decir de cada resultado. Este archivo solo lee los casilleros, le pide
   la cuenta y la muestra:
   - el resultado (ganó, perdió, o qué falta), el margen antes de los gastos y lo que ganó de cada S/ 100;
   - en qué se fue la plata, un renglón por grupo, a la escala de lo vendido;
   - si escribió lo de la casa, si se llevaron más de lo que ganó;
   - los pasos de arriba, que se marcan cuando cada parte tiene datos;
   - el casillero donde lo escrito no es un monto, marcado (aria-invalid) hasta que se arregle;
   - «Probar con un ejemplo», con el mes completo de la guía (ganó S/ 1,200.00).

   El grupo de cada gasto sale del nombre de su casillero, «g-<grupo>-<detalle>»: los casilleros los arma
   la página con su lista, en un solo lugar, y este archivo no tiene una copia de ella.

   Lo escrito se guarda en este navegador (localStorage) para no perderlo si se cierra la página. Si el
   navegador no deja guardar (ventana privada), la herramienta funciona igual. */
(function () {
  'use strict';
  var form = document.getElementById('gano');
  if (!form) return;
  var G = window.CoddvisorGanancia, C = window.CoddvisorCuentaDelDia, M = window.CoddvisorMontos;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!G || !C || !M) {
    // La cuenta llega en otros archivos (montos.js, cuenta-del-dia.js y cuanto-gano-cuenta.js). Si no
    // llegó alguno, la herramienta no puede responder: se dice qué hacer.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.';
    return;
  }

  var CLAVE = 'coddvisor-cuanto-gano-v1';
  // Los casilleros que no son gastos, con su nombre en la cuenta.
  var CAMPOS = { vendio: 'vendio', costo: 'costo', inicio: 'inicio', compras: 'compras', fin: 'fin',
    casa_plata: 'casaPlata', casa_prod: 'casaProductos' };
  // El mes completo de la guía: la bodega del local alquilado («Un mes completo, con números»).
  var EJEMPLO = {
    modo: 'conteo', vendio: '12000', inicio: '5000', compras: '9800', fin: '5200', casa_plata: '1500', casa_prod: '200',
    'g-local-alquiler': '800', 'g-servicios-luz': '240', 'g-servicios-agua': '40', 'g-servicios-internet': '50',
    'g-transporte-pasajes': '160', 'que-1': 'Bolsas', 'g-otros-1': '80', 'que-2': 'Congeladora, la parte del mes', 'g-otros-2': '30'
  };
  var barra = document.querySelector('[data-barra]');

  function campos() { return Array.prototype.filter.call(form.elements, function (el) { return el.name; }); }
  function valor(nombre) { return form.elements[nombre] ? form.elements[nombre].value : ''; }
  function escrito(nombre) { return String(valor(nombre)).trim() !== ''; }
  function modo() { var m = $('input[name="modo"]:checked'); return m ? m.value : 'conteo'; }
  function elegirModo(v) { var r = $('input[name="modo"][value="' + v + '"]'); if (r) r.checked = true; }
  function solesO(c) { return c == null || !G.esMonto(c) ? '—' : C.soles(c); }
  function gastos() {
    return campos().filter(function (el) { return /^g-/.test(el.name); })
      .map(function (el) { return { grupo: el.name.split('-')[1], monto: G.monto(el.value) }; });
  }

  function calcular() {
    var d = { modo: modo(), gastos: gastos() };
    Object.keys(CAMPOS).forEach(function (k) { d[CAMPOS[k]] = G.monto(valor(k)); });
    var r = G.cuenta(d);

    // El casillero que no es un monto se marca, para que la persona sepa cuál revisar.
    campos().forEach(function (el) {
      if (el.name === 'modo' || /^que-/.test(el.name)) return;
      el.setAttribute('aria-invalid', G.esMonto(G.monto(el.value)) ? 'false' : 'true');
    });

    // Lo que se pide según el modo: los conteos o lo que le costó.
    ['conteo', 'directo'].forEach(function (m) { $('[data-modo-campos="' + m + '"]').hidden = d.modo !== m; });

    var ver = G.veredicto(r);
    $('.ver-estado').setAttribute('data-e', ver.e);
    r$('veredicto').textContent = ver.v;
    r$('linea').textContent = ver.l;
    var notas = G.notas(r);
    r$('nota').hidden = !notas.length;
    r$('nota').textContent = notas.join(' ');

    var listo = r.estado === 'listo';
    r$('vendio').textContent = solesO(d.vendio);
    r$('costo').textContent = solesO(r.costo);
    r$('bruta').textContent = solesO(r.bruta);
    r$('margen').textContent = G.porciento(r.margenBruto);
    r$('gastos').textContent = listo ? C.soles(r.gastos) : '—';
    r$('gastos-pie').textContent = r.estado === 'no-es-monto' ? '—' : C.soles(r.gastos);
    if (r.ganancia == null) M.escribir(r$('ganancia'), '—'); else M.contar(r$('ganancia'), r.ganancia, C.soles);
    r$('por100').textContent = solesO(r.porCada100);

    // En qué se fue la plata: cada renglón con su monto y su barra, a la escala de lo vendido.
    var partes = {};
    r.reparto.forEach(function (p) { partes[p.grupo] = p; });
    G.GRUPOS.concat('ganancia').forEach(function (grupo) {
      var p = partes[grupo];
      $('[data-fila="' + grupo + '"]').hidden = !p;
      $('[data-g="' + grupo + '"]').textContent = C.soles(p ? p.monto : 0);
      $('[data-gb="' + grupo + '"]').style.width = (p ? p.ancho / 10 : 0) + '%';
    });

    // Lo de la casa.
    var casa = G.casa(r);
    var bloque = $('[data-casa]');
    bloque.hidden = !casa;
    if (casa) {
      bloque.setAttribute('data-e', casa.e);
      r$('casa').textContent = casa.v;
      r$('casa-l').textContent = casa.l;
    }

    // Pasos de arriba: cada uno se marca cuando su parte tiene datos.
    var hechos = [
      escrito('vendio'),
      d.modo === 'directo' ? escrito('costo') : ['inicio', 'compras', 'fin'].some(escrito),
      d.gastos.some(function (g) { return g.monto != null; }),
      escrito('casa_plata') || escrito('casa_prod')
    ];
    var cuenta = 0;
    hechos.forEach(function (h, i) {
      var li = form.querySelector('[data-riel="' + (i + 1) + '"]');
      if (li) li.classList.toggle('hecho', h);
      if (h) cuenta++;
    });
    $('[data-avance-tx]').textContent = cuenta + ' de ' + hechos.length + ' pasos';

    // Barra del celular: el mismo resultado de arriba y su monto.
    if (barra) {
      barra.setAttribute('data-e', ver.e);
      barra.querySelector('[data-barra-tx]').textContent = ver.monto == null ? ver.v : (ver.monto < 0 ? 'Perdió este mes' : 'Ganó este mes');
      barra.querySelector('[data-barra-n]').textContent = ver.monto == null ? '' : C.soles(Math.abs(ver.monto));
    }
  }

  /* ---------- Guardar en este navegador ---------- */
  function guardar() {
    var datos = { modo: modo() };
    campos().forEach(function (el) { if (el.name !== 'modo') datos[el.name] = el.value; });
    try { window.localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
  }
  function poner(datos) {
    Object.keys(datos).forEach(function (k) {
      if (k === 'modo') elegirModo(datos[k]);
      else if (form.elements[k]) form.elements[k].value = datos[k];
    });
  }
  function recuperar() {
    var datos = null;
    try { datos = JSON.parse(window.localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    if (datos) poner(datos);
  }
  function hayAlgo() {
    return campos().some(function (el) { return el.name !== 'modo' && String(el.value).trim() !== ''; });
  }
  function limpiar() { campos().forEach(function (el) { if (el.name !== 'modo') el.value = ''; }); }

  /* La barra del celular se ve solo mientras se llena la hoja y el resultado no está en pantalla. */
  if (barra && 'IntersectionObserver' in window) {
    var enHoja = false, enRes = false;
    var pintarBarra = function () { barra.classList.toggle('ve', enHoja && !enRes); };
    new IntersectionObserver(function (es) { enHoja = es[0].isIntersecting; pintarBarra(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.hoja'));
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintarBarra(); }, { threshold: 0.2 }).observe($('.veredicto'));
  }

  recuperar();
  calcular();

  form.addEventListener('input', function () { calcular(); guardar(); });
  form.addEventListener('change', function () { calcular(); guardar(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    limpiar();
    elegirModo('conteo');
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    calcular();
    form.elements.vendio.focus();
  });
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    limpiar();
    poner(EJEMPLO);
    calcular(); guardar();
  });
})();
