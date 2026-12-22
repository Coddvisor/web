/* Herramienta: «Arme su aviso». La pantalla.
   Lee los casilleros, le pide el aviso a la cuenta (arme-su-aviso-cuenta.js, CoddvisorArmeAviso) y lo
   muestra: el texto para WhatsApp, el cartel, lo que falta y los avisos sobre el sueldo y las palabras.
   Todo ocurre en el navegador de la persona y no se envía nada a ninguna parte:
   - el enlace de WhatsApp lo arma la cuenta, sin número, y lo abre la persona al tocar el botón;
   - «Imprimir el cartel» abre la ventana de imprimir del navegador, y en el papel sale solo el cartel
     (lo decide la hoja de estilos de la página, por el atributo data-listo del formulario);
   - lo escrito se pinta siempre como texto (textContent), nunca como marcado.
   En el celular, una barra fija abajo dice cómo va el aviso y lleva a él (barraMovil, de laboral.js).

   Lo escrito NO se guarda solo. Solo si la persona toca «Guardar en este teléfono» se guarda en este
   navegador, y desde entonces se recupera al volver. «Borrar» lo quita. */
(function () {
  'use strict';
  var form = document.getElementById('aviso-trabajo');
  if (!form) return;
  var A = window.CoddvisorArmeAviso, D = window.CODDVISOR_AVISO_TRABAJO;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!A || !D) {
    // La cuenta o sus datos no llegaron: se dice qué hacer, y la hoja no queda a medias.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var CLAVE = 'coddvisor-arme-su-aviso-v1';
  var TEXTOS = ['negocio', 'puesto', 'distrito', 'entrada', 'salida', 'sueldo', 'extra', 'tareas', 'telefono', 'venir'];
  var ELEGIDOS = { jornada: D.jornadas, unidad: D.unidades };
  var DIAS = D.ordenDias.map(function (d) { return 'd' + d; });
  var MARCABLES = ['distrito', 'entrada', 'salida', 'sueldo', 'telefono'];
  var CARTEL = ['negocio', 'puesto', 'horario', 'sueldo', 'tareas', 'postular', 'pie'];
  var wa = $('[data-enviar]'), copiar = $('[data-copiar]'), imprimir = $('[data-accion="imprimir"]');
  var ultimo = '';

  function el(k) { return form.elements[k]; }
  function datos() {
    var d = {};
    TEXTOS.concat(Object.keys(ELEGIDOS)).forEach(function (k) { d[k] = el(k).value; });
    DIAS.forEach(function (k) { d[k] = !!el(k).checked; });
    return d;
  }
  /** Pone lo guardado o el ejemplo. Lo que no es un texto, un día marcado o una opción que existe, no entra. */
  function poner(d) {
    d = d && typeof d === 'object' ? d : {};
    TEXTOS.forEach(function (k) { el(k).value = typeof d[k] === 'string' ? d[k] : ''; });
    Object.keys(ELEGIDOS).forEach(function (k) {
      var opciones = ELEGIDOS[k];
      el(k).value = opciones.some(function (o) { return o.id === d[k]; }) ? d[k] : opciones[0].id;
    });
    DIAS.forEach(function (k) { el(k).checked = d[k] === true; });
  }
  function hayAlgo() {
    return TEXTOS.some(function (k) { return String(el(k).value).trim() !== ''; }) || DIAS.some(function (k) { return el(k).checked; });
  }
  /** En el cartel, la letra grande no parte «a. m.» ni «p. m.» en dos líneas. */
  function junto(t) { return t.replace(/\b([ap])\. m\./g, '$1.\u00a0m.'); }
  function hoy() {
    var f = new Date(), dos = function (n) { return (n < 10 ? '0' : '') + n; };
    return f.getFullYear() + '-' + dos(f.getMonth() + 1) + '-' + dos(f.getDate());
  }

  /** Escribe un texto y muestra su caja solo si hay algo que decir. */
  function decir(caja, texto, contenido) {
    r$(texto).textContent = contenido;
    r$(caja).hidden = !contenido;
  }

  function calcular() {
    var r = A.armar(datos(), hoy());
    MARCABLES.forEach(function (k) { el(k).setAttribute('aria-invalid', r.revisar.indexOf(k) >= 0 ? 'true' : 'false'); });

    $('.ver-estado').setAttribute('data-e', r.estado === 'listo' ? 'venta' : r.estado === 'vacio' ? 'vacio' : 'sobra');
    r$('veredicto').textContent = r.veredicto;
    r$('linea').textContent = r.linea;

    var s = r.sueldoAviso;
    decir('aviso-sueldo', 'aviso-sueldo-t', s ? s.texto : '');
    r$('enlace-guia').hidden = !s || s.tipo === 'otra';
    decir('alertas', 'alertas-t', r.alertas.map(function (a) { return a.texto; }).join('\n'));
    decir('sugerencia', 'sugerencia', r.sugerencia || '');
    decir('notas', 'notas', r.notas.join('\n'));

    var texto = r.texto || '';
    decir('mensaje', 'mensaje', texto);
    if (r.enlace) wa.setAttribute('href', r.enlace); else wa.removeAttribute('href');
    wa.hidden = !r.enlace;
    copiar.disabled = !texto;
    imprimir.disabled = !r.cartel;

    r$('cartel').hidden = !r.cartel;
    CARTEL.forEach(function (k) { decir('c-' + k, 'c-' + k, r.cartel ? junto(r.cartel[k]) : ''); });

    var barra = document.querySelector('[data-barra-n]');
    if (barra) barra.textContent = r.veredicto;
    if (r.cartel) form.setAttribute('data-listo', 'si'); else form.removeAttribute('data-listo');

    // Si el aviso cambió, el «Copiado» de antes ya no vale.
    if (texto !== ultimo) r$('copiado').textContent = '';
    ultimo = texto;
  }

  function recuperar() {
    var d = null;
    try { d = JSON.parse(window.localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    if (d && typeof d === 'object') {
      poner(d);
      r$('guardado').textContent = D.estados.recuperado;
    }
  }

  recuperar();
  calcular();
  if (window.CoddvisorLaboral) window.CoddvisorLaboral.barraMovil(form, $('.av-res'));

  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  // Enter no envía el formulario a ninguna parte: no hay a dónde.
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="guardar"]').addEventListener('click', function () {
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(datos()));
      r$('guardado').textContent = D.estados.guardado;
    } catch (e) {
      r$('guardado').textContent = D.estados.noGuardo;
    }
  });
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm(D.estados.confirmarBorrar)) return;
    poner({});
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    r$('guardado').textContent = '';
    calcular();
    el('puesto').focus();
  });
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm(D.estados.confirmarEjemplo)) return;
    var d = {}, e = D.ejemplo;
    TEXTOS.concat(Object.keys(ELEGIDOS)).forEach(function (k) { d[k] = e[k]; });
    e.dias.forEach(function (n) { d['d' + n] = true; });
    poner(d);
    calcular();
  });
  imprimir.addEventListener('click', function () { if (!imprimir.disabled) window.print(); });
  copiar.addEventListener('click', function () {
    if (!ultimo) return;
    var no = function () { r$('copiado').textContent = D.estados.noCopio; };
    var portapapeles = navigator.clipboard;
    if (!portapapeles || !portapapeles.writeText) { no(); return; }
    portapapeles.writeText(ultimo).then(function () { r$('copiado').textContent = D.estados.copiado; }, no);
  });
})();
