/* Herramienta: «Practique su entrevista». La pantalla.
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor, no se usa la cámara ni el
   micrófono y no se califica nada.

   La cuenta vive en entrevista-cuenta.js (CoddvisorEntrevista), con los datos de src/datos/entrevista.ts que
   la página deja en window.CODDVISOR_ENTREVISTA. Este archivo tiene tres vistas:
   - «inicio»: elegir el puesto y si ya hizo ese trabajo;
   - «practica»: una pregunta a la vez, un espacio para anotar y, al tocar el botón, la pista y un ejemplo.
     En «hábleme de usted», tres elecciones que arman la respuesta;
   - «hoja»: lo que anotó, qué llevar, qué ponerse y qué preguntar.
   Lo escrito se pinta como texto (textContent), nunca como marcado.

   Nada se guarda solo. Solo si la persona toca «Guardar en este teléfono» se guarda en este navegador
   (localStorage); «Borrar» lo quita. */
(function () {
  'use strict';
  var form = document.getElementById('entrevista');
  if (!form) return;
  var C = window.CoddvisorEntrevista, D = window.CODDVISOR_ENTREVISTA;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  var boton = function (a) { return form.querySelector('[data-accion="' + a + '"]'); };
  if (!C || !D) {
    // La cuenta llega en otro archivo, con sus datos. Si no llegó, se dice qué hacer.
    r$('error').textContent = 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.';
    r$('error').hidden = false;
    return;
  }

  var VISTAS = ['inicio', 'practica', 'hoja'];
  var e = C.limpiar(null);
  var abierta = false;      // si la pista de la pregunta a la vista está abierta
  var listas = '';          // para qué puesto y experiencia están puestas las opciones de las elecciones

  function texto(k, t) { r$(k).textContent = t; }
  function oculto(k, si) { r$(k).hidden = !!si; }
  function pasos() { return C.pasos(e.oficio, e.experiencia); }
  function escapar(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function confirmar(t) { return window.confirm(t); }

  /* ---------- Pintar ---------- */
  function sinError() {
    oculto('error', true);
    texto('error', '');
    r$('g-oficio').setAttribute('aria-invalid', 'false');
    r$('g-experiencia').setAttribute('aria-invalid', 'false');
  }

  function ponerOpciones() {
    var clave = e.oficio + ' ' + e.experiencia;
    C.grupos.forEach(function (g) {
      var sel = form.elements[g];
      if (listas !== clave) {
        sel.innerHTML = '<option value="">' + escapar(D.textos.elija) + '</option>' +
          C.opciones(g, e.oficio, e.experiencia).map(function (o) { return '<option value="' + escapar(o.id) + '">' + escapar(o.texto) + '</option>'; }).join('');
      }
      sel.value = e.elecciones[g] || '';
    });
    listas = clave;
  }

  function armada() {
    var p = C.presentacion(e.oficio, e.experiencia, e.elecciones);
    if (p.texto) return p.texto;
    return C.llenar(D.textos.faltaElegir, { lista: p.faltan.map(function (n) { return '«' + n + '»'; }).join(', ') });
  }

  function pintarPregunta() {
    var lista = pasos(), p = lista[e.paso];
    texto('progreso', C.llenar(D.textos.progreso, { n: e.paso + 1, total: lista.length }));
    texto('puesto', C.nombreDelPuesto(e.oficio, e.experiencia));
    texto('pregunta', p.pregunta);
    oculto('elecciones', !p.hableme);
    if (p.hableme) { ponerOpciones(); texto('presentacion', armada()); }
    form.elements.nota.value = e.notas[p.id] || '';
    oculto('ayuda', !abierta);
    texto('pista', abierta ? p.pista : '');
    texto('ejemplo', abierta ? p.ejemplo : '');
    boton('pista').hidden = abierta;
    boton('anterior').disabled = e.paso === 0;
    boton('siguiente').textContent = e.paso === lista.length - 1 ? D.textos.verHoja : D.textos.siguiente;
  }

  function pintarHoja() {
    var o = D.oficios.filter(function (x) { return x.id === e.oficio; })[0];
    texto('hoja-puesto', C.nombreDelPuesto(e.oficio, e.experiencia));
    texto('hoja-presentacion', armada());
    var notas = C.notasEnTexto(e.oficio, e.experiencia, e.notas);
    texto('hoja-notas', notas);
    oculto('hoja-notas-caja', !notas);
    texto('hoja-ropa', o.ropa);
    texto('hoja-propia', o.propia);
    texto('copiado', '');
  }

  function pintar() {
    if (e.vista !== 'inicio' && !pasos().length) e.vista = 'inicio';
    VISTAS.forEach(function (v) { oculto(v, v !== e.vista); });
    if (e.vista === 'practica') pintarPregunta();
    if (e.vista === 'hoja') pintarHoja();
  }

  /** Cambia de vista o de pregunta y lleva el foco a su título, para quien usa teclado o lector de pantalla. */
  function ir(vista, paso, titulo) {
    e.vista = vista;
    if (paso !== undefined) e.paso = paso;
    abierta = false;
    pintar();
    if (titulo) r$(titulo).focus();
  }

  /* ---------- Elegir y empezar ---------- */
  function leerElegido(nombre) {
    var marcado = $('input[name="' + nombre + '"]:checked');
    return marcado ? marcado.value : null;
  }

  function alElegir() {
    var o = leerElegido('oficio'), x = leerElegido('experiencia');
    var cambio = (o && o !== e.oficio) || (x && x !== e.experiencia);
    if (o) e.oficio = o;
    if (x) e.experiencia = x;
    if (cambio) { e.paso = 0; e.elecciones = {}; sinError(); }
  }

  function faltaEn(grupo, frase) {
    var campo = D.campos[grupo];
    texto('error', C.llenar(frase, { campo: campo }));
    oculto('error', false);
    r$('g-oficio').setAttribute('aria-invalid', grupo === 'oficio' ? 'true' : 'false');
    r$('g-experiencia').setAttribute('aria-invalid', grupo === 'experiencia' ? 'true' : 'false');
    $('input[name="' + grupo + '"]').focus();
  }

  function empezar() {
    alElegir();
    if (!e.oficio) return faltaEn('oficio', D.textos.faltaOficio);
    if (!e.experiencia) return faltaEn('experiencia', D.textos.faltaExperiencia);
    sinError();
    ir('practica', Math.min(e.paso, pasos().length - 1), 'pregunta');
  }

  /* ---------- Guardar y borrar ---------- */
  function guardar() {
    try {
      window.localStorage.setItem(D.clave, JSON.stringify(e));
      texto('guardado', D.textos.guardado);
    } catch (err) {
      texto('guardado', D.textos.noGuarda);
    }
  }

  function marcar(nombre, valor) {
    var radio = valor && $('input[name="' + nombre + '"][value="' + valor + '"]');
    if (radio) radio.checked = true;
  }

  function recuperar() {
    var datos = null;
    try { datos = JSON.parse(window.localStorage.getItem(D.clave) || 'null'); } catch (err) {}
    if (!datos) return;
    e = C.limpiar(datos);
    marcar('oficio', e.oficio);
    marcar('experiencia', e.experiencia);
    texto('guardado', D.textos.recuperado);
  }

  function borrar() {
    if (!confirmar(D.textos.confirmaBorrar)) return;
    try { window.localStorage.removeItem(D.clave); } catch (err) {}
    // Los botones de un toque y los casilleros vuelven a quedar como al abrir.
    form.reset();
    e = C.limpiar(null);
    listas = '';
    form.elements.nota.value = '';
    sinError();
    ir('inicio');
    texto('guardado', D.textos.borrado);
  }

  /* ---------- Lo que la persona hace ---------- */
  function alEscribir() {
    if (e.vista !== 'practica') return;
    var p = pasos()[e.paso];
    var nota = String(form.elements.nota.value).slice(0, D.topes.nota);
    if (nota) e.notas[p.id] = nota; else delete e.notas[p.id];
    if (p.hableme) {
      C.grupos.forEach(function (g) {
        var v = form.elements[g].value;
        if (v) e.elecciones[g] = v; else delete e.elecciones[g];
      });
      texto('presentacion', armada());
    }
  }

  form.addEventListener('input', alEscribir);
  form.addEventListener('change', function () {
    if (e.vista === 'inicio') alElegir(); else alEscribir();
  });
  // Enter no envía el formulario a ninguna parte: no hay a dónde.
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });

  function al(accion, hacer) { boton(accion).addEventListener('click', hacer); }
  al('empezar', empezar);
  al('pista', function () {
    abierta = true;
    pintarPregunta();
    r$('ayuda').focus();
  });
  // Un doble toque no salta dos preguntas: el segundo toque, casi seguido, no cuenta.
  var ultimoToque = null;
  function repetido(ev) {
    if (!ev) return false;
    if (ev.detail > 1) return true;
    if (typeof ev.timeStamp !== 'number') return false;
    if (ultimoToque !== null && ev.timeStamp - ultimoToque < 350) return true;
    ultimoToque = ev.timeStamp;
    return false;
  }
  al('anterior', function (ev) { if (!repetido(ev) && e.paso > 0) ir('practica', e.paso - 1, 'pregunta'); });
  al('siguiente', function (ev) {
    if (repetido(ev)) return;
    if (e.paso >= pasos().length - 1) ir('hoja', undefined, 'hoja-titulo');
    else ir('practica', e.paso + 1, 'pregunta');
  });
  al('hoja', function () { ir('hoja', undefined, 'hoja-titulo'); });
  al('volver', function () { ir('practica', undefined, 'pregunta'); });
  al('cambiar', function () { ir('inicio'); $('input[name="oficio"]').focus(); });
  al('guardar', guardar);
  al('borrar', borrar);
  $('[data-copiar]').addEventListener('click', function () {
    var hoja = C.textoHoja(e);
    var no = function () { texto('copiado', D.textos.noCopio); };
    var portapapeles = navigator.clipboard;
    if (!hoja || !portapapeles || !portapapeles.writeText) { no(); return; }
    portapapeles.writeText(hoja).then(function () { texto('copiado', D.textos.copiado); }, no);
  });

  recuperar();
  pintar();
})();
