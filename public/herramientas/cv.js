/* Herramienta: «Arme su CV sin cuenta». La pantalla.
   Todo ocurre en el teléfono de la persona: no se envía nada a ningún servidor.

   La cuenta, el documento y el PDF viven en cv-cuenta.js (CoddvisorCv), con los datos de src/datos/cv.ts que
   la página le pasa en window.CODDVISOR_CV. Este archivo lee los toques, pide el cambio y pinta:
   - la parte de la experiencia (los trabajos, o las cuatro preguntas de «No tengo experiencia»);
   - el CV tal como saldrá;
   - el aviso de lo que falta, con el casillero que hay que revisar;
   - «Bajar mi CV en PDF» y, si el teléfono sabe compartir archivos, «Enviar el PDF»: la persona elige a quién.

   NO se guarda solo. Solo si la persona toca «Guardar en este teléfono» se guarda en este navegador
   (localStorage) y desde entonces cada cambio; «Borrar» lo quita. Lo escrito se pinta siempre como texto. */
(function () {
  'use strict';
  var form = document.getElementById('cv');
  if (!form) return;
  // Enter no manda el formulario a ninguna parte: no hay a dónde.
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  var A = window.CoddvisorCv, D = window.CODDVISOR_CV;
  if (!D) return;
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  var accion = function (k) { return form.querySelector('[data-accion="' + k + '"]'); };
  var todos = function (name) { return Array.prototype.slice.call(form.querySelectorAll('[name="' + name + '"]')); };
  if (!A) {
    r$('veredicto').textContent = D.textos.noCargo.v;
    r$('linea').textContent = D.textos.noCargo.l;
    return;
  }
  var X = D.textos;

  var cv = A.nuevo();
  var guardando = false;   // true desde que la persona pide guardar
  var intentado = false;   // true desde que intenta bajar: recién ahí se marcan los casilleros vacíos
  var CAMPOS = ['nombre', 'distrito', 'celular'];

  var llenar = function (frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : todo; });
  };
  var listar = function (items) {
    return items.length < 2 ? items.join('') : items.slice(0, -1).join(X.conectores.coma) + X.conectores.y + items[items.length - 1];
  };

  /* ---------- Elementos ---------- */
  function el(etiqueta, clase, texto, hijos) {
    var x = document.createElement(etiqueta);
    if (clase) x.className = clase;
    if (texto) x.textContent = texto;
    (hijos || []).forEach(function (h) { if (h) x.appendChild(h); });
    return x;
  }
  function con(x, atributos) {
    Object.keys(atributos).forEach(function (k) { x.setAttribute(k, atributos[k]); });
    return x;
  }
  /** Una opción que se toca: la casilla o el botón de un toque, con su texto. */
  function ficha(tipo, name, value, texto, marcada) {
    var input = con(el('input'), { type: tipo, name: name, value: value });
    input.checked = !!marcada;
    return el('label', 'casilla cv-ficha', '', [input, el('span', '', texto)]);
  }
  function grupo(titulo, fichas, clase) {
    return el('fieldset', 'cv-grupo' + (clase ? ' ' + clase : ''), '', [el('legend', '', titulo), el('div', 'cv-fichas', '', fichas)]);
  }
  function boton(nombre, texto, clase, donde) {
    var b = con(el('button', clase, texto), { type: 'button', 'data-accion': nombre });
    if (donde !== undefined) b.setAttribute('data-donde', String(donde));
    return b;
  }
  function avisoDe(clave) { return con(el('p', 'cv-aviso'), { 'data-r': clave + '-aviso', role: 'status', hidden: '' }); }

  /** Lo escrito con sus palabras, para un trabajo (su número) o para quien no tiene experiencia («primer»). */
  function propias(donde, lista) {
    var prefijo = donde === 'primer' ? 'primer' : 't' + donde;
    var hijos = [];
    if (lista.length) {
      hijos.push(el('ul', 'cv-propias', '', lista.map(function (t, i) {
        var quitar = boton('quitar-propia', X.propia.quitar, 'enlace-boton', donde);
        con(quitar, { 'data-pos': String(i), 'aria-label': llenar(X.propia.quitarNombre, { tarea: t }) });
        return el('li', '', '', [el('span', '', t), quitar]);
      })));
    }
    if (lista.length < D.topes.propiasPorTrabajo) {
      var id = 'cv-' + prefijo + '-propia';
      var input = con(el('input'), { id: id, name: prefijo + '-propia', type: 'text', maxlength: String(D.topes.letrasPorPropia), enterkeyhint: 'done' });
      hijos.push(el('div', 'campo cv-propia', '', [con(el('label', '', X.propia.etiqueta), { for: id }), input]));
      hijos.push(boton('agregar-propia', X.propia.agregar, 'boton-claro', donde));
    }
    return el('div', 'cv-propias-caja', '', hijos);
  }

  function bloqueTrabajo(t, i) {
    var W = X.trabajo, p = 't' + i;
    var oficio = D.oficios.filter(function (o) { return o.codigo === t.oficio; })[0];
    var idLugar = 'cv-' + p + '-lugar';
    var lugar = con(el('input'), { id: idLugar, name: p + '-lugar', type: 'text', maxlength: String(D.topes.letrasDelLugar), 'aria-describedby': idLugar + '-n' });
    lugar.value = t.lugar;
    var tareas = oficio
      ? grupo(llenar(W.tareas, { maximo: D.topes.tareasPorTrabajo }), oficio.tareas.map(function (x) {
          return ficha('checkbox', p + '-tarea', x.codigo, x.texto, t.tareas.indexOf(x.codigo) >= 0);
        }), 'cv-grupo--tareas')
      : el('p', 'campo-nota', W.sinOficio);
    return el('fieldset', 'cv-trabajo', '', [
      el('legend', '', llenar(W.titulo, { n: i + 1 })),
      grupo(W.oficio, D.oficios.map(function (o) { return ficha('radio', p + '-oficio', o.codigo, o.nombre, o.codigo === t.oficio); })),
      el('div', 'campo', '', [con(el('label', '', W.lugar), { for: idLugar }), lugar, con(el('small', 'campo-nota', W.lugarNota), { id: idLugar + '-n' })]),
      grupo(W.tiempo, D.tiempos.map(function (x) { return ficha('radio', p + '-tiempo', x.codigo, x.texto, x.codigo === t.tiempo); })),
      tareas,
      propias(i, t.propias),
      avisoDe(p),
      boton('quitar-trabajo', W.quitar, 'enlace-boton', i),
    ]);
  }

  /** Los casilleros de la tarea propia que puede haber en la página. */
  function nombresDePropia() {
    var nombres = ['primer-propia'];
    for (var i = 0; i < D.topes.trabajos; i++) nombres.push('t' + i + '-propia');
    return nombres;
  }
  /** Lo que hay escrito y todavía no se agregó: { 't0-propia': 'Hice refrescos' }. */
  function leerPropias() {
    var escrito = {};
    nombresDePropia().forEach(function (n) { var x = todos(n)[0]; if (x && x.value) escrito[n] = x.value; });
    return escrito;
  }

  /** Rehace la parte de la experiencia. Lo escrito y sin agregar se conserva: tocar otra ficha no lo borra. */
  function pintarExperiencia(escrito) {
    escrito = escrito || leerPropias();
    var hijos = [];
    if (cv.respuesta === 'si') {
      hijos = cv.trabajos.map(bloqueTrabajo);
      if (cv.trabajos.length < D.topes.trabajos) hijos.push(boton('agregar-trabajo', X.trabajo.agregar, 'boton-claro'));
      hijos.push(grupo(X.estudios.titulo, D.estudios.map(function (x) { return ficha('radio', 'estudios', x.codigo, x.texto, x.codigo === cv.estudios); })
        .concat(ficha('radio', 'estudios', '', X.estudios.ninguno, !cv.estudios))));
    } else if (cv.respuesta === 'todavia') {
      hijos = [el('p', 'cv-intro', X.primero.intro)];
      D.hechos.forEach(function (h) {
        var r = cv.primer.respuestas[h.codigo], marcadas = cv.primer.tareas[h.codigo] || [];
        var name = 'h-' + h.codigo;
        hijos.push(grupo(h.pregunta, [ficha('radio', name, 'si', X.primero.si, r === 'si'), ficha('radio', name, 'no', X.primero.no, r === 'no')], 'cv-grupo--pregunta'));
        if (r === 'si') {
          hijos.push(el('div', 'cv-fichas cv-fichas--tareas', '', h.tareas.map(function (x) {
            return ficha('checkbox', name + '-tarea', x.codigo, x.texto, marcadas.indexOf(x.codigo) >= 0);
          })));
        }
      });
      hijos.push(propias('primer', cv.primer.propias), avisoDe('primer'));
    }
    var caja = r$('experiencia');
    caja.replaceChildren.apply(caja, hijos);
    nombresDePropia().forEach(function (n) { var x = todos(n)[0]; if (x && escrito[n]) x.value = escrito[n]; });
  }

  /** El CV tal como saldrá, de la misma lista de renglones que el PDF. */
  function pintarHoja(doc) {
    var caja = r$('hoja'), hijos = [], lista = null;
    A.lineasDe(doc).forEach(function (l) {
      if (l.tipo === 'punto') {
        if (!lista) { lista = el('ul', 'cv-l-puntos'); hijos.push(lista); }
        lista.appendChild(el('li', '', l.texto));
      } else {
        lista = null;
        hijos.push(el('p', 'cv-l cv-l--' + l.tipo, l.texto));
      }
    });
    caja.replaceChildren.apply(caja, hijos);
    caja.hidden = !hijos.length;
  }

  function mensaje(texto) { r$('mensaje').textContent = texto; }

  function actualizar() {
    var doc = A.documento(cv);
    CAMPOS.forEach(function (campo) {
      var p = doc.problemas.filter(function (x) { return x.campo === campo; })[0];
      // Lo vacío se marca recién al intentar bajar; lo mal escrito, al momento.
      var ver = !!p && (intentado || p.motivo.indexOf('falta') !== 0);
      todos(campo)[0].setAttribute('aria-invalid', ver ? 'true' : 'false');
      r$('e-' + campo).textContent = ver ? X.revise[p.motivo] : '';
      r$('e-' + campo).hidden = !ver;
    });
    var estado = doc.vacio ? 'vacio' : doc.problemas.length ? 'falta' : 'listo';
    var dice = X.estados[estado];
    r$('estado').setAttribute('data-e', estado);
    r$('veredicto').textContent = dice.v;
    r$('linea').textContent = llenar(dice.l, { lista: listar(doc.problemas.map(function (p) { return '«' + D.casilleros[p.campo].etiqueta + '»'; })) });
    r$('avisos').textContent = doc.avisos.join('\n');
    r$('avisos').hidden = !doc.avisos.length;
    pintarHoja(doc);
    r$('barra-t').textContent = dice.v;
    r$('barra').className = 'barra-movil cv-barra' + (doc.vacio ? '' : ' ve');
    mensaje('');
    if (guardando) guardar();
  }

  /** Pone en los casilleros y las fichas lo que dice el CV. */
  function pintarCampos() {
    CAMPOS.forEach(function (k) { todos(k)[0].value = cv[k]; });
    todos('oficio').forEach(function (x) { x.checked = cv.oficios.indexOf(x.value) >= 0; });
    todos('horario').forEach(function (x) { x.checked = cv.horarios.indexOf(x.value) >= 0; });
    todos('respuesta').forEach(function (x) { x.checked = x.value === cv.respuesta; });
    // Es otro CV (borrado, ejemplo o recuperado): lo que hubiera escrito sin agregar no pasa a él.
    pintarExperiencia({});
  }

  /* ---------- Guardar en este teléfono, solo si la persona lo pide ---------- */
  function guardar() {
    try {
      window.localStorage.setItem(D.guardado.clave, JSON.stringify(cv));
      return true;
    } catch (e) {
      guardando = false;
      r$('guardado').textContent = X.acciones.noGuarda;
      return false;
    }
  }
  function recuperar() {
    var leido = null;
    try { leido = A.leer(window.localStorage.getItem(D.guardado.clave)); } catch (e) {}
    if (!leido) return;
    cv = leido;
    guardando = true;
    r$('guardado').textContent = X.acciones.recuperado;
  }

  /* ---------- Bajar y enviar ---------- */
  var PDF = 'application/pdf';
  function sabeCompartir() {
    try {
      return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File(['%PDF'], 'cv.pdf', { type: PDF })] }));
    } catch (e) { return false; }
  }
  /** Antes de armar el archivo, lo escrito en un casillero de tarea propia entra al CV aunque no se haya
      tocado «Agregar la tarea»: si no, el PDF saldría sin esa frase y nadie lo diría. Devuelve false si una
      no cabe (y dice por qué). */
  function agregarEscritas() {
    var donde = cv.respuesta === 'todavia' ? ['primer']
      : cv.respuesta === 'si' ? cv.trabajos.map(function (t, i) { return i; }) : [];
    var agregadas = 0, fallo = null;
    donde.forEach(function (d) {
      var prefijo = d === 'primer' ? 'primer' : 't' + d;
      var input = todos(prefijo + '-propia')[0];
      if (fallo || !input || !input.value.trim()) return;
      var motivo = aplicar(A.agregarPropia(cv, d, input.value));
      if (motivo) { fallo = { prefijo: prefijo, motivo: motivo }; return; }
      input.value = '';
      agregadas++;
    });
    if (agregadas) { pintarExperiencia(); actualizar(); }
    if (!fallo) return true;
    avisar(fallo.prefijo, fallo.motivo);
    mensaje(A.frase(fallo.motivo));
    todos(fallo.prefijo + '-propia')[0].focus();
    return false;
  }
  /** Los bytes y el nombre del archivo, o null si hay algo que corregir (y se dice qué). */
  function armarArchivo() {
    if (!agregarEscritas()) return null;
    var doc = A.documento(cv);
    if (doc.problemas.length) {
      intentado = true;
      actualizar();
      mensaje(doc.problemas.map(function (p) { return X.revise[p.motivo]; }).join(' '));
      todos(doc.problemas[0].campo)[0].focus();
      return null;
    }
    try { return { bytes: A.pdf(doc), nombre: A.nombreDeArchivo(doc) }; } catch (e) { mensaje(A.frase('no_cabe')); return null; }
  }
  function bajar() {
    var a = armarArchivo();
    if (!a) return;
    try {
      var url = URL.createObjectURL(new Blob([a.bytes], { type: PDF }));
      var enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = a.nombre;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      // Se suelta el archivo un rato después: algunos teléfonos tardan en empezar a bajarlo.
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      mensaje(llenar(X.acciones.bajando, { archivo: a.nombre }));
    } catch (e) { mensaje(X.acciones.noBajo); }
  }
  function compartir() {
    var a = armarArchivo();
    if (!a) return;
    var fallo = function (e) { mensaje(e && e.name === 'AbortError' ? '' : X.acciones.noCompartio); };
    try {
      navigator.share({ files: [new File([a.bytes], a.nombre, { type: PDF })] }).then(function () { mensaje(X.acciones.compartido); }, fallo);
    } catch (e) { fallo(e); }
  }

  /* ---------- Los toques ---------- */
  function avisar(prefijo, motivo) {
    var p = r$(prefijo + '-aviso');
    p.textContent = motivo ? A.frase(motivo) : '';
    if (motivo) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    p.hidden = !motivo;
  }
  function enfocar(name, value) {
    var lista = todos(name);
    var x = lista.filter(function (e) { return e.value === value; })[0] || lista[0];
    if (x) x.focus();
  }
  /** Aplica un cambio de la cuenta. Devuelve el motivo si no se pudo. */
  function aplicar(r) { cv = r.cv; return r.motivo; }

  form.addEventListener('change', function (e) {
    var x = e.target, name = x.name, m;
    if (x.type !== 'checkbox' && x.type !== 'radio') return;
    if (name === 'oficio') aplicar(A.marcar(cv, 'oficios', x.value, x.checked));
    else if (name === 'horario') aplicar(A.marcar(cv, 'horarios', x.value, x.checked));
    else if (name === 'respuesta') {
      aplicar(A.poner(cv, 'respuesta', x.value));
      if (cv.respuesta === 'si' && !cv.trabajos.length) aplicar(A.agregarTrabajo(cv));
      pintarExperiencia();
    } else if (name === 'estudios') aplicar(A.poner(cv, 'estudios', x.value));
    else if ((m = name.match(/^t(\d+)-oficio$/))) {
      aplicar(A.ponerTrabajo(cv, Number(m[1]), 'oficio', x.value));
      pintarExperiencia();
      enfocar(name, x.value);
    } else if ((m = name.match(/^t(\d+)-tiempo$/))) aplicar(A.ponerTrabajo(cv, Number(m[1]), 'tiempo', x.value));
    else if ((m = name.match(/^t(\d+)-tarea$/))) {
      var motivo = aplicar(A.marcarTarea(cv, Number(m[1]), x.value, x.checked));
      avisar('t' + m[1], motivo);
      if (motivo) x.checked = false;
    } else if ((m = name.match(/^h-(\w+)$/))) {
      aplicar(A.responder(cv, m[1], x.value));
      pintarExperiencia();
      enfocar(name, x.value);
    } else if ((m = name.match(/^h-(\w+)-tarea$/))) {
      var tope = aplicar(A.marcarHecho(cv, m[1], x.value, x.checked));
      avisar('primer', tope);
      if (tope) x.checked = false;
    } else return;
    actualizar();
  });

  form.addEventListener('input', function (e) {
    var x = e.target, m;
    if (x.type === 'checkbox' || x.type === 'radio') return;
    if (CAMPOS.indexOf(x.name) >= 0) aplicar(A.poner(cv, x.name, x.value));
    else if ((m = x.name.match(/^t(\d+)-lugar$/))) aplicar(A.ponerTrabajo(cv, Number(m[1]), 'lugar', x.value));
    else return;
    actualizar();
  });

  var dondeDe = function (texto) { return texto === 'primer' ? 'primer' : Number(texto); };
  function agregarPropia(donde) {
    var prefijo = donde === 'primer' ? 'primer' : 't' + donde;
    var input = todos(prefijo + '-propia')[0];
    if (!input) return;
    var motivo = aplicar(A.agregarPropia(cv, donde, input.value));
    if (motivo) { avisar(prefijo, motivo); input.focus(); return; }
    input.value = '';
    pintarExperiencia();
    actualizar();
    enfocar(prefijo + '-propia');
  }
  form.addEventListener('keydown', function (e) {
    var m = e.key === 'Enter' && e.target.name && e.target.name.match(/^(?:t(\d+)|primer)-propia$/);
    if (!m) return;
    e.preventDefault();
    agregarPropia(m[1] === undefined ? 'primer' : Number(m[1]));
  });

  var ACCIONES = {
    'agregar-trabajo': function () {
      if (aplicar(A.agregarTrabajo(cv))) return;
      pintarExperiencia();
      actualizar();
      enfocar('t' + (cv.trabajos.length - 1) + '-oficio');
    },
    'quitar-trabajo': function (b) {
      var i = Number(b.getAttribute('data-donde')), t = cv.trabajos[i];
      if (t && (t.oficio || t.lugar || t.propias.length) && !window.confirm(X.acciones.confirmarQuitar)) return;
      // Lo escrito sin agregar sigue con su trabajo, que ahora tiene otro número.
      var escrito = leerPropias();
      for (var j = i; j < D.topes.trabajos; j++) escrito['t' + j + '-propia'] = escrito['t' + (j + 1) + '-propia'] || '';
      aplicar(A.quitarTrabajo(cv, i));
      pintarExperiencia(escrito);
      actualizar();
      var agregar = accion('agregar-trabajo');
      if (agregar) agregar.focus();
    },
    'agregar-propia': function (b) { agregarPropia(dondeDe(b.getAttribute('data-donde'))); },
    'quitar-propia': function (b) {
      var donde = dondeDe(b.getAttribute('data-donde'));
      aplicar(A.quitarPropia(cv, donde, Number(b.getAttribute('data-pos'))));
      pintarExperiencia();
      actualizar();
      enfocar((donde === 'primer' ? 'primer' : 't' + donde) + '-propia');
    },
    bajar: bajar,
    compartir: compartir,
    guardar: function () {
      guardando = true;
      if (guardar()) r$('guardado').textContent = X.acciones.guardado;
    },
    borrar: function () {
      if (!window.confirm(X.acciones.confirmarBorrar)) return;
      cv = A.nuevo();
      guardando = false;
      intentado = false;
      try { window.localStorage.removeItem(D.guardado.clave); } catch (e) {}
      pintarCampos();
      actualizar();
      r$('guardado').textContent = '';
      mensaje(X.acciones.borrado);
    },
    ejemplo: function () {
      if (!A.documento(cv).vacio && !window.confirm(X.acciones.confirmarEjemplo)) return;
      // El ejemplo nunca pisa lo guardado: para guardarlo hay que volver a tocar el botón.
      guardando = false;
      intentado = false;
      cv = A.ejemplo();
      r$('guardado').textContent = '';
      pintarCampos();
      actualizar();
      mensaje(X.acciones.ejemplo);
    },
  };
  form.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-accion]') : null;
    if (!b) return;
    var hacer = ACCIONES[b.getAttribute('data-accion')];
    if (hacer) hacer(b);
  });

  accion('compartir').hidden = !sabeCompartir();
  recuperar();
  pintarCampos();
  actualizar();

  // La barra de abajo del teléfono se quita cuando el resultado ya está a la vista.
  if (window.IntersectionObserver) {
    new window.IntersectionObserver(function (entradas) {
      r$('barra').hidden = entradas[0].isIntersecting;
    }).observe(r$('estado'));
  }
})();
