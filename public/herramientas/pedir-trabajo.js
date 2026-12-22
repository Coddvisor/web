/* Herramienta: «Mensaje para pedir trabajo». La pantalla.
   Lee los casilleros, pide el mensaje a la cuenta (pedir-trabajo-cuenta.js, CoddvisorPedir) y lo muestra.
   Todo ocurre en el teléfono de la persona, y nada se guarda ni se envía: no hay ningún pedido a ninguna
   dirección y no se escribe nada en el navegador. El enlace de WhatsApp lo abre la persona al tocar el
   botón. Lo escrito se pinta siempre como texto, nunca como marcado. */
(function () {
  'use strict';
  var form = document.getElementById('pedir');
  if (!form) return;
  var T = window.CoddvisorPedir, D = window.CODDVISOR_PEDIR;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!T || !D) {
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var CAMPOS = ['oficio', 'turno', 'distrito', 'nombre', 'cuando'];
  var NECESARIOS = ['oficio', 'turno', 'distrito'];
  var wa = $('[data-enviar]'), copiar = $('[data-copiar]');
  var ultimo = '';

  function elegido(nombre) { var e = $('input[name="' + nombre + '"]:checked'); return e ? e.value : ''; }

  function calcular() {
    var datos = { aviso: elegido('aviso'), primero: elegido('primero') };
    CAMPOS.forEach(function (k) { datos[k] = form.elements[k].value; });
    var r = T.armar(datos, Date.now());

    NECESARIOS.forEach(function (k) {
      form.elements[k].setAttribute('aria-invalid', r.estado === 'falta' && r.faltan.indexOf(k) >= 0 ? 'true' : 'false');
    });
    $('.ver-estado').setAttribute('data-e', r.estado);
    r$('veredicto').textContent = r.veredicto;
    r$('linea').textContent = r.linea;

    var mensaje = r.mensaje || '';
    r$('mensaje').textContent = mensaje;
    r$('mensaje').hidden = !mensaje;
    r$('avisos').textContent = r.avisos.join('\n');
    r$('avisos').hidden = !r.avisos.length;
    r$('consejo').textContent = r.consejo;
    r$('consejo').hidden = !r.consejo;

    if (r.enlace) wa.setAttribute('href', r.enlace); else wa.removeAttribute('href');
    wa.hidden = !r.enlace;
    copiar.disabled = !mensaje;
    if (ultimo !== mensaje) r$('copiado').textContent = '';
    ultimo = mensaje;
  }

  calcular();
  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    form.reset();
    calcular();
    form.elements.oficio.focus();
  });

  copiar.addEventListener('click', function () {
    if (!ultimo) return;
    var no = function () { r$('copiado').textContent = D.estados.noCopio; };
    var portapapeles = navigator.clipboard;
    if (!portapapeles || !portapapeles.writeText) { no(); return; }
    portapapeles.writeText(ultimo).then(function () { r$('copiado').textContent = D.estados.copiado; }, no);
  });
})();
