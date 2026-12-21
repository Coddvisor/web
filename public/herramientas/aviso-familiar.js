/* Herramienta: «Aviso a un familiar antes de ir». La pantalla.
   Lee los casilleros, le pide el mensaje a la cuenta (aviso-familiar-cuenta.js, CoddvisorAviso) y lo
   muestra. Todo ocurre en el navegador de la persona, y nada se guarda ni se envía:
   - no hay ningún pedido a ninguna dirección: ni fetch, ni imágenes, ni contadores propios;
   - no se escribe en localStorage, ni en cookies, ni en el historial. Si cierra la página, lo escrito se va;
   - el enlace de WhatsApp lo arma la cuenta y lo abre la persona al tocar el botón: este programa no abre nada;
   - lo escrito se pinta siempre como texto (textContent), nunca como marcado.
   Lo único que sale de la página es lo que la persona copia al portapapeles, que no pasa por ningún servidor.
   Los textos salen de src/datos/aviso-familiar.ts (window.CODDVISOR_AVISO). */
(function () {
  'use strict';
  var form = document.getElementById('aviso');
  if (!form) return;
  var A = window.CoddvisorAviso, D = window.CODDVISOR_AVISO;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!A || !D) {
    // La cuenta o sus datos no llegaron: se dice qué hacer, y la hoja no queda a medias.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var CAMPOS = ['negocio', 'direccion', 'dia', 'hora', 'con', 'enlace'];
  var DE_FECHA = ['dia', 'hora'];
  var wa = $('[data-enviar]'), copiar = $('[data-copiar]');
  var ultimo = null;

  function valor(k) { return form.elements[k].value; }
  function datos() { var d = {}; CAMPOS.forEach(function (k) { d[k] = valor(k); }); return d; }

  function calcular() {
    var r = A.armar(datos(), Date.now());
    // Un día o una hora que no existen se marcan, para que la persona sepa cuál revisar.
    DE_FECHA.forEach(function (k) { form.elements[k].setAttribute('aria-invalid', r.revisar.indexOf(k) >= 0 ? 'true' : 'false'); });

    $('.ver-estado').setAttribute('data-e', r.estado);
    r$('veredicto').textContent = r.veredicto;
    r$('linea').textContent = r.linea;

    var mensaje = r.mensaje || '';
    r$('mensaje').textContent = mensaje;
    r$('mensaje').hidden = !mensaje;
    r$('avisos').textContent = r.avisos.join('\n');
    r$('avisos').hidden = r.avisos.length === 0;

    // El botón de WhatsApp solo existe con un mensaje armado: sin él, no hay a dónde ir.
    if (r.enlace) wa.setAttribute('href', r.enlace); else wa.removeAttribute('href');
    wa.hidden = !r.enlace;
    copiar.disabled = !mensaje;
    // Si el mensaje cambió, el «Copiado» de antes ya no vale.
    if (ultimo !== mensaje) r$('copiado').textContent = '';
    ultimo = mensaje;
  }

  function hayAlgo() { return CAMPOS.some(function (k) { return String(valor(k)).trim() !== ''; }); }
  function limpiar() { CAMPOS.forEach(function (k) { form.elements[k].value = ''; }); }

  calcular();
  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  // Enter no envía el formulario a ninguna parte: no hay a dónde.
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    limpiar();
    var e = D.ejemplo;
    ['negocio', 'direccion', 'hora', 'con', 'enlace'].forEach(function (k) { form.elements[k].value = e[k]; });
    // El día del ejemplo es mañana, con el día de Lima, para que el mensaje no diga que la hora ya pasó.
    form.elements.dia.value = A.manana(Date.now());
    calcular();
  });
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    limpiar();
    calcular();
    form.elements.negocio.focus();
  });

  copiar.addEventListener('click', function () {
    if (!ultimo) return;
    var no = function () { r$('copiado').textContent = D.estados.noCopio; };
    var portapapeles = navigator.clipboard;
    if (!portapapeles || !portapapeles.writeText) { no(); return; }
    portapapeles.writeText(ultimo).then(function () { r$('copiado').textContent = D.estados.copiado; }, no);
  });
})();
