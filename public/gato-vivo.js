/* Coddvisor: el gato parpadea cuando el mouse pasa por encima. Nada más (decisión de la fundadora,
   guía de marca versión 6): el resto del tiempo está quieto, con los ojos abiertos.
   Sirve para el gato del logo en la cabecera y para el de la página de error ([data-gato-parpadea]).
   Solo con mouse: en el teléfono un toque deja el puntero «encima» y el gato no tiene por qué
   reaccionar. El parpadeo mismo está en CSS (Logotipo.astro y GatoError.astro), dentro de
   «sin preferencia de movimiento»: si la persona pidió menos movimiento, la clase no anima nada. */
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('.cab .marca, [data-gato-parpadea]'), function (el) {
    // Quitar y volver a poner la clase hace que el parpadeo empiece de nuevo en cada pasada.
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') el.classList.add('parpadea'); });
    el.addEventListener('pointerleave', function () { el.classList.remove('parpadea'); });
  });
})();
