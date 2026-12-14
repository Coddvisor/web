/* Herramienta gratis: precio de venta y margen.
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor.

   La cuenta vive en precio-y-margen-cuenta.js (CoddvisorPrecio), que es la del paso 3 de la guía «Cómo
   ponerle precio a lo que vende», con lo que hay que decir de cada resultado. El IGV y su tasa por año
   son los de igv-cuenta.js. Este archivo solo lee los casilleros, pide la cuenta y la muestra:
   - a cuánto vender (o cuánto le deja su precio), lo que le queda por unidad, el margen y el recargo;
   - con IGV, el precio sin IGV y el IGV de cada venta, con la tasa del año del visitante;
   - el error común: sumarle al costo el % que quiere que le deje;
   - el casillero que no es un número, marcado (aria-invalid) hasta que se arregle;
   - «Probar con un ejemplo», con el polo de la guía de abajo.

   Lo escrito se guarda en este navegador (localStorage) para no perderlo si se cierra la página. Si el
   navegador no deja guardar (ventana privada), la herramienta funciona igual. */
(function () {
  'use strict';
  var form = document.getElementById('precio');
  if (!form) return;
  var P = window.CoddvisorPrecio, I = window.CoddvisorIgv, M = window.CoddvisorMontos;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!P || !I || !M) {
    // La cuenta llega en otros archivos. Si no llegó alguno, la herramienta no puede responder: se dice qué hacer.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.';
    return;
  }

  var CLAVE = 'coddvisor-precio-y-margen-v1';
  var CAMPOS = ['costo', 'extra', 'pct', 'precio'];
  var GRUPOS = { que: 'cobrar', forma: 'margen', igv: 'no' };
  // El polo de la guía de abajo: le cuesta S/ 18.00, más S/ 2.00 de transporte y bolsa, y quiere que le deje 40 %.
  var EJEMPLO = { que: 'cobrar', forma: 'margen', igv: 'no', costo: '18', extra: '2', pct: '40' };
  var barra = document.querySelector('[data-barra]');

  // La tasa del año del visitante: la especial se escribe con la suya, o se apaga si ese año no existe.
  var anio = new Date().getFullYear();
  var tasas = I.tasas(anio);
  if (tasas.especial) r$('tasa-especial').textContent = I.pct(tasas.especial.igv + tasas.especial.ipm);
  else { $('#pm-especial').disabled = true; r$('tasa-especial').textContent = 'Especial'; }
  r$('aviso-anio').hidden = tasas.conocido;

  function elegido(grupo) { var el = $('input[name="' + grupo + '"]:checked'); return el ? el.value : GRUPOS[grupo]; }
  function elegir(grupo, v) { var el = $('input[name="' + grupo + '"][value="' + v + '"]'); if (el) el.checked = true; }
  function valor(nombre) { return form.elements[nombre].value; }
  function solesO(c) { return c == null ? '—' : M.soles(c); }

  function calcular() {
    var que = elegido('que'), forma = elegido('forma'), igv = elegido('igv');
    // Si la tasa especial no existe este año, se cobra la general.
    if (igv === 'especial' && !tasas.especial) igv = 'general';
    var modo = que === 'precio' ? 'precio' : forma;
    var d = { costo: P.monto(valor('costo')), extra: P.monto(valor('extra')), pct: P.porcentaje(valor('pct')),
      precio: P.monto(valor('precio')), modo: modo, igv: igv, anio: anio };
    var r = P.cuenta(d);

    // El casillero que no es un número se marca, para que la persona sepa cuál revisar.
    CAMPOS.forEach(function (k) { form.elements[k].setAttribute('aria-invalid', Number.isNaN(d[k]) ? 'true' : 'false'); });

    // Lo que se pide según lo que quiere saber.
    $('[data-modo-campos="cobrar"]').hidden = modo === 'precio';
    $('[data-modo-campos="precio"]').hidden = modo !== 'precio';
    r$('pct-et').textContent = forma === 'recargo' ? 'Cuánto le suma a lo que le cuesta' : 'Cuánto quiere que le deje';
    r$('pct-nota').textContent = forma === 'recargo'
      ? 'En porcentaje sobre lo que le cuesta. Si le suma la mitad, escriba 50.'
      : 'En porcentaje del precio de venta. Si de cada S/ 100 quiere que le queden S/ 30, escriba 30.';
    r$('ayuda-igv').textContent = igv === 'no' ? 'En el Nuevo RUS no cobra IGV: su cuota del mes lo reemplaza.'
      : (igv === 'especial' ? 'Solo restaurantes, hoteles y alojamientos mype que cumplen los requisitos de SUNAT.'
        : 'Si compró con factura, escriba lo que le cuesta sin el IGV.');

    var ver = P.veredicto(r);
    $('.ver-estado').setAttribute('data-e', ver.e);
    r$('veredicto').textContent = ver.v;
    r$('linea').textContent = ver.l;

    var listo = r.estado === 'listo';
    r$('costo').textContent = solesO(r.costo);
    r$('exacto').textContent = solesO(r.exactoConIgv);
    $('[data-fila="exacto"]').hidden = modo === 'precio';
    r$('sin-igv').textContent = solesO(r.base);
    r$('igv').textContent = solesO(r.igv);
    $('[data-fila="sin-igv"]').hidden = !(listo && r.tasa);
    $('[data-fila="igv"]').hidden = !(listo && r.tasa);
    r$('queda').textContent = solesO(r.leQueda);
    r$('margen').textContent = listo ? P.porciento(r.margen) : '—';
    r$('recargo').textContent = listo ? P.porciento(r.recargo) : '—';

    var comun = P.comun(r);
    $('[data-comun]').hidden = !comun;
    r$('comun').textContent = comun || '';

    // Barra del celular: el mismo resultado de arriba y su monto.
    if (barra) {
      barra.setAttribute('data-e', ver.e);
      barra.querySelector('[data-barra-tx]').textContent = ver.monto == null ? ver.v
        : (modo === 'precio' ? (ver.monto < 0 ? 'Pierde en cada uno' : 'Le deja por cada uno') : 'Cobre');
      barra.querySelector('[data-barra-n]').textContent = ver.monto == null ? '' : M.soles(Math.abs(ver.monto));
    }
  }

  /* ---------- Guardar en este navegador ---------- */
  function guardar() {
    var datos = {};
    Object.keys(GRUPOS).forEach(function (g) { datos[g] = elegido(g); });
    CAMPOS.forEach(function (k) { datos[k] = valor(k); });
    try { window.localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
  }
  function poner(datos) {
    Object.keys(datos).forEach(function (k) {
      if (GRUPOS[k]) elegir(k, datos[k]);
      else if (CAMPOS.indexOf(k) >= 0) form.elements[k].value = datos[k];
    });
  }
  function recuperar() {
    var datos = null;
    try { datos = JSON.parse(window.localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    if (datos) poner(datos);
  }
  function hayAlgo() { return CAMPOS.some(function (k) { return String(valor(k)).trim() !== ''; }); }
  function limpiar() { CAMPOS.forEach(function (k) { form.elements[k].value = ''; }); poner(GRUPOS); }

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
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    calcular();
    form.elements.costo.focus();
  });
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    limpiar();
    poner(EJEMPLO);
    calcular(); guardar();
  });
})();
