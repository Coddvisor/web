/* Coddvisor: el botón «Imprimir» de una hoja para imprimir (por ejemplo, la hoja de fiado).
   Promete: cada botón con data-imprimir abre la ventana de imprimir del navegador. El botón viene
   oculto y aparece solo cuando este programa cargó: sin él, no hay un botón que no hace nada.
   Qué sale en el papel lo decide la hoja de estilos de la página (@media print), no este programa. */
(function () {
  'use strict';
  var botones = document.querySelectorAll('[data-imprimir]');
  for (var i = 0; i < botones.length; i++) {
    botones[i].hidden = false;
    botones[i].addEventListener('click', function () { window.print(); });
  }
})();
