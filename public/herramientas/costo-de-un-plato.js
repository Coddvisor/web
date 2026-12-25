/* Herramienta gratis: costo de un plato.
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor.

   La cuenta vive en costo-de-un-plato-cuenta.js (CoddvisorPlato), con lo que hay que decir de cada
   resultado. Las unidades, los topes y el ejemplo vienen de src/datos/costo-de-un-plato.ts, que la página
   deja en window.CODDVISOR_PLATO. Este archivo solo lee lo escrito, pide la cuenta y la muestra:
   - una fila por ingrediente, que se agrega y se quita, con su costo en la receta;
   - el costo por porción, qué parte del precio se va en costo y cuánto le queda por plato;
   - la ficha de receta, que es lo único que sale al imprimir;
   - «Probar con un ejemplo», con el arroz con pollo de la guía de abajo.

   Lo escrito se guarda en este navegador (localStorage) para no perderlo si se cierra la página. Si el
   navegador no deja guardar (ventana privada), la herramienta funciona igual. */
(function () {
  'use strict';
  var form = document.getElementById('plato');
  if (!form) return;
  var P = window.CoddvisorPlato, M = window.CoddvisorMontos, D = window.CODDVISOR_PLATO;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!P || !M || !D) {
    // La cuenta llega en otros archivos. Si no llegó alguno, la herramienta no puede responder: se dice qué hacer.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.';
    return;
  }

  var CLAVE = 'coddvisor-costo-de-un-plato-v1';
  var CAMPOS = ['plato', 'porciones', 'otros', 'precio'];
  var DE_FILA = ['nombre', 'compra', 'uc', 'pago', 'usa', 'uu', 'merma'];
  var UNIDAD = D.unidades[0].id;
  var lista = $('[data-filas]');
  var agregar = $('[data-accion="agregar"]');
  var ficha = document.querySelector('[data-ficha]');
  var barra = document.querySelector('[data-barra]');
  var filas = [];
  var siguiente = 1;

  function nueva(datos) {
    var f = { id: 'i' + siguiente++, nombre: '', compra: '', uc: UNIDAD, pago: '', usa: '', uu: UNIDAD, merma: '' };
    DE_FILA.forEach(function (k) { if (datos && datos[k] != null) f[k] = String(datos[k]); });
    return f;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function valor(nombre) { return form.elements[nombre].value; }

  /* ---------- Las filas de ingredientes ---------- */
  function opciones(elegida) {
    return D.unidades.map(function (u) {
      return '<option value="' + esc(u.id) + '"' + (u.id === elegida ? ' selected' : '') + '>' + esc(u.nombre) + '</option>';
    }).join('');
  }
  function htmlFila(f, i) {
    var p = 'cp-' + f.id + '-';
    var n = i + 1;
    return '<div class="cp-fila" data-id="' + f.id + '">' +
      '<div class="cp-fila-cab">' +
        '<div class="campo"><label for="' + p + 'nombre">Ingrediente ' + n + '</label>' +
        '<input id="' + p + 'nombre" data-k="nombre" type="text" maxlength="60" value="' + esc(f.nombre) + '" placeholder="Pollo, arroz, aceite…"></div>' +
        '<button type="button" class="enlace-boton cp-quitar" data-quitar aria-label="Quitar el ingrediente ' + n + '">Quitar</button>' +
      '</div>' +
      '<div class="cp-fila-campos">' +
        '<div class="campo"><label for="' + p + 'compra">Compró</label><div class="cp-cant">' +
          '<input id="' + p + 'compra" data-k="compra" type="text" inputmode="decimal" value="' + esc(f.compra) + '">' +
          '<select data-k="uc" aria-label="Unidad de lo que compró (ingrediente ' + n + ')">' + opciones(f.uc) + '</select></div></div>' +
        '<div class="campo"><label for="' + p + 'pago">Pagó en total</label><div class="monto"><span>S/</span>' +
          '<input id="' + p + 'pago" data-k="pago" type="text" inputmode="decimal" value="' + esc(f.pago) + '"></div></div>' +
        '<div class="campo"><label for="' + p + 'usa">Usa en la receta</label><div class="cp-cant">' +
          '<input id="' + p + 'usa" data-k="usa" type="text" inputmode="decimal" value="' + esc(f.usa) + '">' +
          '<select data-k="uu" aria-label="Unidad de lo que usa (ingrediente ' + n + ')">' + opciones(f.uu) + '</select></div></div>' +
        '<div class="campo"><label for="' + p + 'merma">Merma <small>(si hay)</small></label><div class="monto cp-pct">' +
          '<input id="' + p + 'merma" data-k="merma" type="text" inputmode="decimal" value="' + esc(f.merma) + '" placeholder="0"><span>%</span></div></div>' +
      '</div>' +
      '<p class="cp-fila-res"><span id="' + p + 'nota"></span><b id="' + p + 'costo">—</b></p>' +
    '</div>';
  }
  function pintarFilas() {
    lista.innerHTML = filas.map(htmlFila).join('');
    agregar.disabled = filas.length >= D.topes.ingredientes;
  }
  function filaDe(el) {
    var caja = el && el.closest ? el.closest('[data-id]') : null;
    var id = caja ? caja.getAttribute('data-id') : null;
    for (var i = 0; i < filas.length; i++) if (filas[i].id === id) return filas[i];
    return null;
  }

  /* ---------- La cuenta y lo que se ve ---------- */
  function calcular() {
    var r = P.receta({ plato: valor('plato'), porciones: valor('porciones'), otros: valor('otros'), precio: valor('precio'), ingredientes: filas });
    var ver = P.veredicto(r);
    var listo = r.estado === 'listo';

    // Cada fila dice su costo, o qué le falta. (Los elementos de la fila los arma pintarFilas.)
    r.filas.forEach(function (x, i) {
      var p = 'cp-' + filas[i].id + '-';
      var costo = document.getElementById(p + 'costo'), nota = document.getElementById(p + 'nota');
      if (costo) costo.textContent = x.estado === 'listo' ? M.soles(x.centimos) : '—';
      if (nota) nota.textContent = x.estado === 'listo'
        ? x.porBase + (x.merma ? '. Para usar ' + x.usado + ', compre ' + x.comprar + '.' : '.')
        : P.mensaje(x);
    });

    $('.ver-estado').setAttribute('data-e', ver.e);
    r$('veredicto').textContent = ver.v;
    r$('linea').textContent = ver.l;
    var soles = function (c) { return listo && c != null ? M.soles(c) : '—'; };
    r$('suma').textContent = soles(r.suma);
    r$('insumos').textContent = soles(r.insumos);
    r$('otros').textContent = soles(r.otros);
    r$('porcion').textContent = soles(r.porcion);
    r$('parte').textContent = listo && r.parte != null ? P.porciento(r.parte) : '—';
    r$('queda').textContent = soles(r.queda);
    // El reparto del precio: lo que se va en costo, sobre el ancho de la barra (todo el precio).
    $('[data-reparto]').style.width = listo && r.parte != null ? Math.min(r.parte, 1000) / 10 + '%' : '0%';

    pintarFicha(r, listo);

    // Barra del celular: el mismo resultado de arriba y su monto.
    if (barra) {
      barra.setAttribute('data-e', ver.e);
      barra.querySelector('[data-barra-tx]').textContent = ver.monto == null ? ver.v : (ver.monto < 0 ? 'Pierde por plato' : 'Cada plato le cuesta');
      barra.querySelector('[data-barra-n]').textContent = ver.monto == null ? '' : M.soles(Math.abs(ver.monto));
    }
  }

  /* La ficha de receta: lo que sale al imprimir. Solo los ingredientes que ya tienen su costo. */
  function pintarFicha(r, listo) {
    if (!ficha) return;
    var nombre = String(valor('plato')).trim() || 'Su plato';
    var cuerpo = r.filas.map(function (x, i) {
      if (x.estado !== 'listo') return '';
      return '<tr><td>' + esc(x.nombre || 'Ingrediente ' + (i + 1)) + '</td><td>' + esc(x.usado) + '</td><td>' +
        esc(x.merma || '—') + '</td><td class="cp-n">' + M.soles(x.centimos) + '</td></tr>';
    }).join('');
    var fila = function (et, v) { return '<p><span>' + et + '</span><b>' + v + '</b></p>'; };
    var totales = listo ? fila('Insumos de la receta', M.soles(r.suma)) + fila('Insumos por porción', M.soles(r.insumos)) +
      fila('Otros gastos por porción', M.soles(r.otros)) + fila('Costo por porción', M.soles(r.porcion)) +
      (r.precio != null ? fila('Precio de venta', M.soles(r.precio)) + fila('Parte del precio en costo', P.porciento(r.parte)) +
        fila(r.queda < 0 ? 'Pierde por plato' : 'Le queda por plato', M.soles(Math.abs(r.queda))) : '') : '';
    ficha.innerHTML = '<p class="igv-et">Ficha de receta</p><h3 class="cp-ficha-t">' + esc(nombre) + '</h3>' +
      (listo ? '<p class="cp-ficha-s">Rinde ' + r.porciones + (r.porciones === 1 ? ' porción' : ' porciones') + '</p>' : '') +
      (cuerpo ? '<div class="tabla-caja"><table class="cp-tabla"><thead><tr><th>Ingrediente</th><th>Usa</th><th>Merma</th><th class="cp-n">Costo</th></tr></thead><tbody>' +
        cuerpo + '</tbody></table></div>' : '<p class="cp-ficha-s">Cuando llene un ingrediente, aparece aquí.</p>') +
      (totales ? '<div class="cp-totales">' + totales + '</div>' : '');
  }

  /* ---------- Guardar en este navegador ---------- */
  function guardar() {
    var datos = { filas: filas.map(function (f) { var x = {}; DE_FILA.forEach(function (k) { x[k] = f[k]; }); return x; }) };
    CAMPOS.forEach(function (k) { datos[k] = valor(k); });
    try { window.localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
  }
  function poner(datos) {
    CAMPOS.forEach(function (k) { form.elements[k].value = datos[k] == null ? '' : String(datos[k]); });
    filas = (datos.ingredientes || datos.filas || []).slice(0, D.topes.ingredientes).map(nueva);
    if (!filas.length) filas.push(nueva());
    pintarFilas();
  }
  function recuperar() {
    var datos = null;
    try { datos = JSON.parse(window.localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    // Lo guardado que no tiene la forma de hoy no se usa: se empieza de cero.
    if (datos && typeof datos === 'object' && Array.isArray(datos.filas)) poner(datos);
    else poner({});
  }
  function hayAlgo() {
    return CAMPOS.some(function (k) { return String(valor(k)).trim() !== ''; }) ||
      filas.some(function (f) { return ['nombre', 'compra', 'pago', 'usa', 'merma'].some(function (k) { return f[k].trim() !== ''; }); });
  }

  /* La barra del celular se ve solo mientras se llena la hoja y el resultado no está en pantalla. */
  if (barra && 'IntersectionObserver' in window) {
    var enHoja = false, enRes = false;
    var pintarBarra = function () { barra.classList.toggle('ve', enHoja && !enRes); };
    new IntersectionObserver(function (es) { enHoja = es[0].isIntersecting; pintarBarra(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.hoja'));
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintarBarra(); }, { threshold: 0.2 }).observe($('.veredicto'));
  }

  recuperar();
  calcular();

  // Lo que se escribe en una fila cambia esa fila; la cuenta se vuelve a sacar sin volver a pintar las
  // filas, para que el cursor se quede donde está.
  function enFila(e) {
    var f = filaDe(e.target), k = e.target && e.target.getAttribute ? e.target.getAttribute('data-k') : null;
    if (!f || DE_FILA.indexOf(k) < 0) return;
    f[k] = String(e.target.value);
    calcular(); guardar();
  }
  lista.addEventListener('input', enFila);
  lista.addEventListener('change', enFila);
  lista.addEventListener('click', function (e) {
    var boton = e.target && e.target.closest ? e.target.closest('[data-quitar]') : null;
    var f = boton && filaDe(boton);
    if (!f) return;
    filas = filas.filter(function (x) { return x !== f; });
    if (!filas.length) filas.push(nueva());
    pintarFilas(); calcular(); guardar();
  });

  form.addEventListener('input', function () { calcular(); guardar(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  agregar.addEventListener('click', function () {
    if (filas.length >= D.topes.ingredientes) return;
    var f = nueva();
    filas.push(f);
    pintarFilas(); calcular(); guardar();
    var campo = document.getElementById('cp-' + f.id + '-nombre');
    if (campo) campo.focus();
  });
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    poner({});
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    calcular();
    form.elements.plato.focus();
  });
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    poner(D.ejemplo);
    calcular(); guardar();
  });
})();
