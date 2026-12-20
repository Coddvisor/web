/* Herramienta gratis: ¿Cuánto debo vender?
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor, y no se guarda nada.

   La cuenta vive en cuanto-debo-vender-cuenta.js (CoddvisorVender), con lo que hay que decir de cada
   resultado. Las direcciones y las frases de lo que se comparte, en src/datos/vender.ts, que la página
   deja en window.CODDVISOR_VENDER. Este archivo solo lee los casilleros, pide la cuenta y la muestra:
   - lo que tiene que vender al mes y por día, y cuántas ventas del tamaño promedio son (si escribió el ticket);
   - el casillero que no es un número, marcado (aria-invalid) hasta que se arregle;
   - la imagen «Meta del día», dibujada en la página con los colores de colores.css, que la persona
     descarga, comparte o manda por WhatsApp. Se hace aquí mismo: no sale a ningún lado;
   - «Probar con un ejemplo», con el de la guía de abajo.

   A diferencia de otras herramientas, aquí lo escrito NO se guarda en el navegador: nada se guarda sin que
   la persona lo pida, y lo único que pide es bajar la imagen. Al cerrar la página, se empieza de nuevo. */
(function () {
  'use strict';
  var form = document.getElementById('vender');
  if (!form) return;
  var V = window.CoddvisorVender, M = window.CoddvisorMontos, T = window.CODDVISOR_VENDER;
  // Se busca en toda la página, no solo en el formulario: la imagen «Meta del día» y sus botones van debajo de él.
  var $ = function (s) { return document.querySelector(s); };
  var varios = function (s) { return document.querySelectorAll(s); };
  var r$ = function (k) { return document.querySelector('[data-r="' + k + '"]'); };
  if (!V || !M || !T) {
    // La cuenta llega en otros archivos. Si no llegó alguno, la herramienta no puede responder: se dice qué hacer.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.';
    return;
  }

  var GASTOS = { todos: ['alquiler', 'sueldos', 'servicios', 'otros'], alquiler: ['alquiler', 'otros'] };
  var CAMPOS = ['alquiler', 'sueldos', 'servicios', 'otros', 'margen', 'dias', 'ticket'];
  // El ejemplo de la guía de abajo: una bodega que abre 26 días, con 30 % de margen y ventas de 25 en promedio.
  var EJEMPLO = { que: 'todos', alquiler: '2500', sueldos: '3000', servicios: '500', otros: '', margen: '30', dias: '26', ticket: '25' };
  var barra = document.querySelector('[data-barra]');
  var lienzo = $('[data-lienzo]');
  var ultima = null;

  function elegido() { var el = $('input[name="que"]:checked'); return el ? el.value : 'todos'; }
  function elegir(v) { var el = $('input[name="que"][value="' + v + '"]'); if (el) el.checked = true; }
  function valor(nombre) { return form.elements[nombre].value; }
  /* «S/» y su número, y el número y su «%», no se parten al final de una línea: el espacio entre ellos no se
     parte. Es lo mismo que hace el armado del sitio con el texto de la página (astro.config.mjs), para lo
     que este programa escribe después. */
  function unido(t) { return String(t).replace(/(S\/) /g, '$1\u00a0').replace(/(\d) %/g, '$1\u00a0%'); }
  function escribe(el, t) { el.textContent = unido(t); }
  function solesO(c) { return c == null ? '—' : M.soles(c); }

  /* ---------- La imagen ---------- */
  /* Los colores salen de colores.css, por su nombre: la imagen lleva los de la marca y no escribe ninguno. */
  function colores() {
    var c = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
    var v = function (n) { return c ? c.getPropertyValue(n).trim() : ''; };
    return { fondo: v('--blanco'), tinta: v('--cobalto'), acento: v('--ambar'), suave: v('--texto-2'), sans: v('--sans'), mono: v('--mono') };
  }
  /* Dibuja la imagen; devuelve false si no pudo dibujarla (la cifra no cabe): entonces no se ofrece. */
  function pintar(im) {
    if (!im || !lienzo || !lienzo.getContext) return true;
    lienzo.width = V.IMAGEN.ancho;
    lienzo.height = V.IMAGEN.alto;
    var ctx = lienzo.getContext('2d');
    return ctx ? V.dibujar(ctx, im, colores()) : true;
  }
  // Las letras de la página pueden llegar después del primer dibujo: se dibuja otra vez con ellas.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ultima && !pintar(ultima)) $('[data-meta]').hidden = true; });

  function conImagen(hacer) {
    if (!lienzo || !lienzo.toBlob) return;
    lienzo.toBlob(function (blob) { if (blob) hacer(blob); }, 'image/png');
  }
  function descargar() {
    conImagen(function (blob) {
      var direccion = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = direccion;
      a.download = T.imagen.archivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(direccion); }, 10000);
    });
  }
  function compartir() {
    conImagen(function (blob) {
      var archivo = new File([blob], T.imagen.archivo, { type: 'image/png' });
      // Si la persona cierra el menú de compartir, no es un error.
      navigator.share({ files: [archivo], title: T.imagen.rotulo }).catch(function () {});
    });
  }
  /* El botón de compartir la imagen sale solo donde el teléfono sabe compartir archivos. */
  var compartirBoton = $('[data-accion="compartir"]');
  try {
    if (typeof File === 'function' && navigator.share && navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) compartirBoton.hidden = false;
  } catch (e) {}

  /* ---------- La cuenta ---------- */
  function calcular() {
    var modo = elegido();
    var activos = GASTOS[modo] || GASTOS.todos;
    var lectura = {
      alquiler: V.monto(valor('alquiler')), sueldos: V.monto(valor('sueldos')), servicios: V.monto(valor('servicios')), otros: V.monto(valor('otros')),
      margen: V.porcentaje(valor('margen')), dias: V.dias(valor('dias')), ticket: V.monto(valor('ticket')),
    };
    var d = { gastos: activos.map(function (k) { return lectura[k]; }), margen: lectura.margen, dias: lectura.dias, ticket: lectura.ticket, modo: modo };
    var r = V.cuenta(d);

    // El casillero que no es un número se marca, para que la persona sepa cuál revisar. Los gastos que el
    // modo no usa no cuentan ni se marcan: no se ven.
    CAMPOS.forEach(function (k) {
      var cuenta = GASTOS.todos.indexOf(k) < 0 || activos.indexOf(k) >= 0;
      var malo = cuenta && Number.isNaN(lectura[k]);
      if (k === 'margen' && /^margen-/.test(r.estado)) malo = true;
      if (k === 'dias' && r.estado === 'dias-fuera') malo = true;
      form.elements[k].setAttribute('aria-invalid', malo ? 'true' : 'false');
    });

    // Lo que se pide según lo que quiere saber.
    varios('[data-solo="todos"]').forEach(function (el) { el.hidden = modo !== 'todos'; });
    varios('[data-solo="alquiler"]').forEach(function (el) { el.hidden = modo !== 'alquiler'; });
    r$('et-alquiler').textContent = modo === 'alquiler' ? 'El alquiler que le piden al mes' : 'Alquiler del local';
    r$('et-otros').textContent = modo === 'alquiler' ? 'Otros gastos fijos al mes (si quiere)' : 'Otros gastos fijos (si quiere)';

    var ver = V.veredicto(r);
    $('.ver-estado').setAttribute('data-e', ver.e);
    escribe(r$('veredicto'), ver.v);
    escribe(r$('linea'), ver.l);

    var listo = r.estado === 'listo';
    escribe(r$('gastos'), solesO(r.gastos));
    escribe(r$('margen'), listo ? V.porciento(r.margen) : '—');
    escribe(r$('mes'), solesO(r.mes));
    escribe(r$('dia'), solesO(r.dia));
    var promedio = listo && r.ventasMes != null;
    $('[data-fila="promedio"]').hidden = !promedio;
    escribe(r$('ventas-mes'), promedio ? V.ventas(r.ventasMes) : '—');
    escribe(r$('ventas-dia'), promedio ? V.ventas(r.ventasDia) : '—');

    // La imagen «Meta del día» y el botón de WhatsApp: solo cuando hay cuenta.
    var im = V.imagen(r, T);
    ultima = im;
    // Si la cifra no cabe ni con la letra mínima, no se ofrece la imagen ni el botón de WhatsApp.
    if (im && !pintar(im)) im = ultima = null;
    $('[data-meta]').hidden = !im;
    escribe(r$('meta-sol'), im ? im.meta : '—');
    if (im) {
      lienzo.setAttribute('aria-label', im.descripcion);
      $('[data-wa]').setAttribute('href', V.whatsapp(r, T));
    }

    // Barra del celular: el mismo resultado de arriba y su monto.
    if (barra) {
      barra.setAttribute('data-e', ver.e);
      escribe(barra.querySelector('[data-barra-tx]'), ver.monto == null ? ver.v : 'Venda al mes');
      escribe(barra.querySelector('[data-barra-n]'), ver.monto == null ? '' : M.soles(ver.monto));
    }
  }

  function poner(datos) {
    Object.keys(datos).forEach(function (k) {
      if (k === 'que') elegir(datos[k]);
      else if (CAMPOS.indexOf(k) >= 0) form.elements[k].value = datos[k];
    });
  }
  function hayAlgo() { return CAMPOS.some(function (k) { return String(valor(k)).trim() !== ''; }); }
  function limpiar() { CAMPOS.forEach(function (k) { form.elements[k].value = ''; }); elegir('todos'); }

  /* La barra del celular se ve solo mientras se llena la hoja y el resultado no está en pantalla. */
  if (barra && 'IntersectionObserver' in window) {
    var enHoja = false, enRes = false;
    var pintarBarra = function () { barra.classList.toggle('ve', enHoja && !enRes); };
    new IntersectionObserver(function (es) { enHoja = es[0].isIntersecting; pintarBarra(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.hoja'));
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintarBarra(); }, { threshold: 0.2 }).observe($('.veredicto'));
  }

  calcular();

  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    limpiar();
    calcular();
    form.elements.alquiler.focus();
  });
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    limpiar();
    poner(EJEMPLO);
    calcular();
  });
  $('[data-accion="descargar"]').addEventListener('click', descargar);
  compartirBoton.addEventListener('click', compartir);
})();
