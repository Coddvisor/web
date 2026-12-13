/* Coddvisor, guías de las herramientas gratis: el paso a paso y el índice.
   - Paso a paso ([data-pasos] + .escena): la tarjeta de al lado muestra la cuenta entera desde el
     principio, sin armarse al bajar (la calma, guía de marca versión 6). Avisa una vez con
     «guia:paso» el último paso, para que la cuenta de cada herramienta (igv.js) dibuje su final.
     La tarjeta queda centrada en vertical mientras se lee.
   - Índice (.guia-indice): marca, sin animación, la parte que se está leyendo. */
(function () {
  'use strict';
  /* ---------- Paso a paso ---------- */
  var pasos = Array.prototype.slice.call(document.querySelectorAll('[data-pasos] [data-paso]'));
  var escena = document.querySelector('.guia-pro .escena');
  if (pasos.length && escena) {
    var ultimo = pasos.length - 1;
    Array.prototype.forEach.call(escena.querySelectorAll('[data-l]'), function (l) { l.classList.add('ve'); });
    document.dispatchEvent(new CustomEvent('guia:paso', { detail: ultimo }));
    var cabecera = document.querySelector('[data-cab]');
    var centrar = function () {
      var ind = document.querySelector('.guia-indice');
      var arriba = (cabecera ? cabecera.getBoundingClientRect().height : 0) + (ind ? ind.offsetHeight + 20 : 0) + 16;
      var libre = window.innerHeight - arriba;
      escena.style.top = Math.round(arriba + Math.max(0, (libre - escena.offsetHeight) / 2)) + 'px';
    };
    centrar();
    window.addEventListener('resize', centrar);
  }

  /* ---------- Índice ---------- */
  var indice = document.querySelector('.guia-indice');
  if (indice) {
    var enlaces = Array.prototype.slice.call(indice.querySelectorAll('[data-ind]'));
    var marcar = function () {
      var vh = window.innerHeight;
      var activo = enlaces[0];
      enlaces.forEach(function (a) {
        var el = document.getElementById(a.getAttribute('data-ind'));
        if (el && el.getBoundingClientRect().top < vh * .4) activo = a;
      });
      enlaces.forEach(function (a) {
        var on = a === activo;
        a.classList.toggle('activo', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      // En celular el índice se desliza de lado: el activo queda a la vista.
      if (activo && indice.scrollWidth > indice.clientWidth) {
        var izq = activo.offsetLeft - 12;
        if (izq < indice.scrollLeft || activo.offsetLeft + activo.offsetWidth > indice.scrollLeft + indice.clientWidth) indice.scrollTo({ left: izq, behavior: 'auto' });
      }
    };
    marcar();
    // No anima: requestAnimationFrame solo junta los avisos del desplazamiento en uno por cuadro.
    window.addEventListener('scroll', function () { requestAnimationFrame(marcar); }, { passive: true });
    window.addEventListener('resize', marcar);
  }
})();
