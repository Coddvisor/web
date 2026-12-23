/* Herramienta: «Mensajes de WhatsApp para su negocio». La pantalla.
   Lee los casilleros, pide los mensajes a la cuenta (mensajes-whatsapp-cuenta.js, CoddvisorMensajes) y el
   código QR a qr.js (CoddvisorQr), y los muestra, cada uno con su botón de copiar.
   Todo ocurre en el navegador de la persona y nada se guarda ni se envía: no hay ningún pedido a ninguna
   dirección y no se escribe nada en el navegador. El enlace de WhatsApp lo abre ella al tocarlo. Lo
   escrito se pinta siempre como texto, nunca como marcado. */
(function () {
  'use strict';
  var form = document.getElementById('mensajes');
  if (!form) return;
  var T = window.CoddvisorMensajes, Q = window.CoddvisorQr, D = window.CODDVISOR_MENSAJES;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!T || !Q || !D) {
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var TEXTOS = ['negocio', 'direccion', 'zona', 'politica', 'celular'];
  var FIJOS = ['bienvenida', 'ausencia', 'resena', 'primerMensaje'];
  var copiables = {};
  // Los colores del QR, de la hoja de colores (--qr, --qr-fondo); si no cargó, negro sobre blanco.
  var estilo = window.getComputedStyle ? window.getComputedStyle(document.documentElement) : null;
  var token = function (n) { return estilo ? String(estilo.getPropertyValue(n) || '').trim() : ''; };
  var colores = { oscuro: token('--qr') || D.qr.oscuro, claro: token('--qr-fondo') || D.qr.claro, borde: D.qr.borde };
  var matrizActual = null;

  function elegido(nombre) { var e = $('input[name="' + nombre + '"]:checked'); return e ? e.value : ''; }

  function leer() {
    var datos = { rubro: elegido('rubro'), delivery: elegido('delivery'), dias: {}, medios: [] };
    TEXTOS.forEach(function (k) { datos[k] = form.elements[k].value; });
    D.dias.forEach(function (d) {
      var abre = form.elements['abre-' + d.id].checked;
      form.elements['desde-' + d.id].disabled = !abre;
      form.elements['hasta-' + d.id].disabled = !abre;
      datos.dias[d.id] = { abre: abre, desde: form.elements['desde-' + d.id].value, hasta: form.elements['hasta-' + d.id].value };
    });
    D.medios.forEach(function (m) { if (form.elements['medio-' + m.id].checked) datos.medios.push(m.id); });
    return datos;
  }

  function calcular() {
    var datos = leer();
    $('[data-si-delivery]').hidden = datos.delivery !== 'si';
    var r = T.armar(datos);

    $('.ver-estado').setAttribute('data-e', r.estado);
    r$('veredicto').textContent = r.veredicto;
    r$('linea').textContent = r.linea;
    r$('avisos').textContent = r.avisos.join('\n');
    r$('avisos').hidden = !r.avisos.length;
    ['negocio', 'zona'].forEach(function (k) {
      form.elements[k].setAttribute('aria-invalid', r.estado === 'falta' && r.faltan.indexOf(k) >= 0 ? 'true' : 'false');
    });

    copiables = {};
    var t = r.textos;
    $('[data-salida]').hidden = !t;
    if (t) {
      FIJOS.forEach(function (k) { $('[data-texto="' + k + '"]').textContent = t[k]; copiables[k] = t[k]; });
      D.plantillas.respuestas.forEach(function (p) {
        var hay = t.respuestas.filter(function (x) { return x.id === p.id; })[0];
        $('[data-caja="' + p.id + '"]').hidden = !hay;
        $('[data-texto="' + p.id + '"]').textContent = hay ? hay.texto : '';
        if (hay) copiables[p.id] = hay.texto;
      });
    }

    var enlace = $('[data-enlace]');
    matrizActual = r.enlace ? Q.matriz(r.enlace) : null;
    if (r.enlace && matrizActual) {
      enlace.setAttribute('href', r.enlace);
      enlace.textContent = r.enlace;
      copiables.enlace = r.enlace;
      var dibujo = Q.svg(matrizActual, colores);
      $('[data-qr]').setAttribute('src', 'data:image/svg+xml,' + encodeURIComponent(dibujo));
      r$('cartel-negocio').textContent = t ? form.elements.negocio.value.trim() : '';
      r$('cartel-numero').textContent = r.numeroVisible;
    } else {
      enlace.removeAttribute('href');
      enlace.textContent = '';
      $('[data-qr]').removeAttribute('src');
    }
    $('[data-qr-caja]').hidden = !(r.enlace && matrizActual && t);
    r$('sin-enlace').hidden = !!(r.enlace && matrizActual && t);
    r$('copiado').textContent = '';
  }

  calcular();
  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  var botones = form.querySelectorAll('[data-copiar]');
  Array.prototype.forEach.call(botones, function (b) {
    b.addEventListener('click', function () {
      var clave = b.getAttribute('data-copiar'), valor = copiables[clave];
      if (!valor) return;
      var no = function () { r$('copiado').textContent = D.estados.noCopio; };
      var portapapeles = navigator.clipboard;
      if (!portapapeles || !portapapeles.writeText) { no(); return; }
      portapapeles.writeText(valor).then(function () { r$('copiado').textContent = D.estados.copiado; }, no);
    });
  });

  $('[data-accion="imprimir"]').addEventListener('click', function () { if (matrizActual) window.print(); });

  // La imagen PNG del QR, dibujada aquí mismo: cuadritos enteros, sin suavizar, con su margen claro.
  $('[data-accion="descargar"]').addEventListener('click', function () {
    if (!matrizActual || !document.createElement) return;
    var m = matrizActual, px = D.qr.pixeles, lado = (m.tam + D.qr.borde * 2) * px;
    var lienzo = document.createElement('canvas');
    if (!lienzo || !lienzo.getContext || !lienzo.toBlob) return;
    lienzo.width = lado; lienzo.height = lado;
    var c = lienzo.getContext('2d');
    c.fillStyle = colores.claro; c.fillRect(0, 0, lado, lado);
    c.fillStyle = colores.oscuro;
    for (var y = 0; y < m.tam; y++) {
      for (var x = 0; x < m.tam; x++) if (m.celdas[y][x]) c.fillRect((x + D.qr.borde) * px, (y + D.qr.borde) * px, px, px);
    }
    lienzo.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = D.qr.imagen;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  });

  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    var e = D.ejemplo;
    TEXTOS.forEach(function (k) { form.elements[k].value = e[k]; });
    form.elements.rubro.value = e.rubro;
    form.elements.delivery.value = e.delivery;
    D.medios.forEach(function (m) { form.elements['medio-' + m.id].checked = e.medios.indexOf(m.id) >= 0; });
    calcular();
  });

  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    form.reset();
    calcular();
    form.elements.negocio.focus();
  });
})();
