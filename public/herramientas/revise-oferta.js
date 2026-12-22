/* Herramienta: «Revise una oferta antes de responder». La pantalla.
   Lee las respuestas y el mensaje pegado, pide la cuenta (revise-oferta-cuenta.js, CoddvisorRevise) y la
   muestra. Todo ocurre en el teléfono de la persona, y nada se guarda ni se envía: no hay ningún pedido a
   ninguna dirección y no se escribe nada en el navegador. Si cierra la página, lo escrito se va.
   Lo que se muestra se pinta siempre como texto, nunca como marcado. */
(function () {
  'use strict';
  var form = document.getElementById('revise');
  if (!form) return;
  var R = window.CoddvisorRevise, D = window.CODDVISOR_REVISE;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!R || !D) {
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var barra = $('[data-barra]');

  function calcular() {
    var respuestas = {};
    D.preguntas.forEach(function (p) {
      var elegido = $('input[name="p-' + p.id + '"]:checked');
      if (elegido) respuestas[p.id] = elegido.value;
    });
    var r = R.revisar({ respuestas: respuestas, mensaje: form.elements.mensaje.value });

    $('.ver-estado').setAttribute('data-e', r.estado);
    r$('veredicto').textContent = r.veredicto;
    r$('linea').textContent = r.linea;

    r$('marcadas').textContent = r.cortas.join('\n');
    r$('marcadas').hidden = !r.cortas.length;
    r$('hallazgos').textContent = r.hallazgos.map(function (h) { return h.frase; }).join('\n');
    r$('hallazgos').hidden = !r.hallazgos.length;
    r$('nota').textContent = r.nota;
    r$('nota').hidden = !r.nota;
    r$('quehacer').hidden = r.estado !== 'alerta' && r.estado !== 'mirar';

    // En el celular, el resultado queda a la vista mientras se responde.
    barra.classList.toggle('ve', r.estado !== 'vacio');
    barra.setAttribute('data-e', r.estado);
    r$('barra').textContent = r.veredicto;
  }

  calcular();
  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar el mensaje y sus respuestas?')) return;
    form.reset();
    calcular();
  });
})();
