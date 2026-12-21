/* Herramienta: compare dos ofertas de trabajo.
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor.

   La cuenta vive en ofertas-cuenta.js (CoddvisorOfertas), con los datos de src/datos/ofertas.ts que la
   página le pasa en window.CODDVISOR_OFERTAS. Este archivo solo lee los casilleros, pide la cuenta y la muestra:
   - hasta tres ofertas, cada una con sus siete casilleros (a-sueldo, a-dias, b-sueldo...);
   - una tabla lado a lado, con una columna por cada oferta lista: lo que le queda al mes, las horas entre
     trabajo y viaje y lo que vale su hora real;
   - la diferencia de cada oferta contra la primera, como dos números, sin decir cuál elegir;
   - el casillero que no sirve, marcado (aria-invalid), con su aviso en la oferta que es;
   - el botón «Compartir por WhatsApp»: un enlace a https://wa.me/?text= con el resumen, sin número.
     La persona elige a quién se lo manda; nada pasa por Coddvisor.

   Lo escrito NO se guarda solo. Solo si la persona toca «Guardar en este teléfono» se guarda en este
   navegador (localStorage), y desde entonces se recupera al volver. «Empezar de nuevo» lo borra. */
(function () {
  'use strict';
  var form = document.getElementById('ofertas');
  if (!form) return;
  var P = window.CoddvisorOfertas, D = window.CODDVISOR_OFERTAS;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!P || !D) {
    // La cuenta llega en otros archivos. Si no llegó alguno, la herramienta no puede responder: se dice qué hacer.
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.';
    return;
  }

  var CLAVE = 'coddvisor-compare-ofertas-v1';
  var LETRAS = ['a', 'b', 'c'];
  var NOMBRES = ['sueldo', 'dias', 'horas', 'pasaje', 'viaje', 'comida', 'otros'];
  var CAMPOS = [];
  LETRAS.forEach(function (l) { NOMBRES.forEach(function (n) { CAMPOS.push(l + '-' + n); }); });
  var mayuscula = function (l) { return l.toUpperCase(); };

  function valor(nombre) { return form.elements[nombre].value; }
  function texto(k, t) { r$(k).textContent = t; }
  function oculto(k, si) { r$(k).hidden = !!si; }

  function calcular() {
    var ofertas = LETRAS.map(function (l) {
      var e = {};
      NOMBRES.forEach(function (n) { e[n] = valor(l + '-' + n); });
      return { letra: l, L: mayuscula(l), r: P.oferta(e) };
    });
    var listas = ofertas.filter(function (o) { return o.r.estado === 'lista'; });

    ofertas.forEach(function (o) {
      // El casillero mal escrito se marca. Lo que falta no está mal escrito: solo se dice.
      var malos = {};
      o.r.problemas.forEach(function (p) { if (p.tipo !== 'falta') malos[p.campo] = true; });
      NOMBRES.forEach(function (n) { form.elements[o.letra + '-' + n].setAttribute('aria-invalid', malos[n] ? 'true' : 'false'); });
      var aviso = o.r.estado === 'incompleta' || o.r.estado === 'error';
      texto('aviso-' + o.letra, aviso ? P.avisoDeOferta(o.r) : '');
      oculto('aviso-' + o.letra, !aviso);

      // Una columna de la tabla solo si la oferta está lista.
      var ve = o.r.estado === 'lista';
      oculto('enc-' + o.letra, !ve);
      ['sueldo', 'gasto', 'otros', 'queda', 'horas', 'viaje', 'hora'].forEach(function (k) { oculto(k + '-' + o.letra, !ve); });
      if (!ve) return;
      var r = o.r;
      texto('sueldo-' + o.letra, P.soles(r.sueldo));
      texto('gasto-' + o.letra, P.soles(r.gasto));
      texto('otros-' + o.letra, P.soles(r.otros));
      texto('queda-' + o.letra, P.soles(r.neto));
      texto('horas-' + o.letra, P.horasEn(r.horas));
      texto('viaje-' + o.letra, P.horasEn(r.horasViaje));
      texto('hora-' + o.letra, r.horaReal == null ? 'No le queda nada' : P.soles(r.horaReal));
    });

    oculto('tabla', !listas.length);
    $('[data-fila="otros"]').hidden = !listas.some(function (o) { return o.r.otros !== 0; });

    // El resultado en palabras.
    var conError = ofertas.some(function (o) { return o.r.estado === 'error'; });
    var sinNada = listas.filter(function (o) { return o.r.sinNada; });
    var e, v, l;
    if (!listas.length) {
      e = conError ? 'sobra' : 'vacio';
      v = conError ? 'Revise una oferta' : 'Escriba una oferta';
      l = conError ? 'Corrija lo que dice debajo de la oferta, y la cuenta sale sola.'
        : 'Escriba el sueldo, los días y las horas de una oferta. Con dos ofertas verá la diferencia.';
    } else {
      e = sinNada.length ? 'sobra' : 'venta';
      v = listas.length > 1 ? 'Sus ofertas, lado a lado' : 'Su oferta';
      l = listas.length > 1 ? 'Mire cuánto le queda y cuántas horas le toma cada una. Son sus números, sin más.'
        : 'Escriba otra oferta si quiere compararlas.';
    }
    $('.ver-estado').setAttribute('data-e', e);
    texto('veredicto', v);
    texto('linea', l);

    // La diferencia de cada oferta contra la primera que está lista.
    var base = listas[0];
    ['b', 'c'].forEach(function (letra) {
      var o = listas.filter(function (x) { return x.letra === letra; })[0];
      var hay = !!(o && base && o !== base);
      oculto('dif-' + letra, !hay);
      texto('dif-' + letra, hay ? P.diferenciaEnPalabras(base.L, o.L, P.diferencia(base.r, o.r)) : '');
    });

    // Lo que no le queda y lo que se dejó vacío.
    texto('explica', sinNada.map(function (o) { return P.sinNada(o.L, o.r); }).join(' '));
    oculto('explica', !sinNada.length);
    var vacios = listas.map(function (o) { return P.vaciosEnPalabras(o.L, o.r.vacios); }).filter(Boolean);
    texto('vacios', vacios.join(' '));
    oculto('vacios', !vacios.length);

    // Compartir: el resumen, sin número. Solo cuando hay algo que compartir.
    var wa = r$('whatsapp');
    wa.setAttribute('href', listas.length ? P.enlaceWhatsapp(P.resumen(listas.map(function (o) { return { letra: o.L, r: o.r }; }), D.enlace)) : '#');
    wa.hidden = !listas.length;
  }

  /* ---------- Guardar en este teléfono, solo si la persona lo pide ---------- */
  function guardar() {
    var datos = {};
    CAMPOS.forEach(function (k) { datos[k] = valor(k); });
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(datos));
      texto('guardado', 'Guardado en este teléfono. Si cambia algo, vuelva a tocar «Guardar en este teléfono».');
    } catch (e) {
      texto('guardado', 'Este navegador no deja guardar. La cuenta funciona igual.');
    }
  }
  function poner(datos) {
    CAMPOS.forEach(function (k) {
      var x = datos && datos[k];
      form.elements[k].value = typeof x === 'string' || (typeof x === 'number' && isFinite(x)) ? String(x) : '';
    });
    // La tercera oferta está plegada: si trae algo, se abre.
    var tercera = $('[data-r="tercera"]');
    if (tercera) tercera.open = NOMBRES.some(function (n) { return String(valor('c-' + n)).trim() !== ''; });
  }
  function recuperar() {
    var datos = null;
    try { datos = JSON.parse(window.localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    if (datos && typeof datos === 'object') {
      poner(datos);
      texto('guardado', 'Recuperamos lo que guardó en este teléfono.');
    }
  }
  function hayAlgo() { return CAMPOS.some(function (k) { return String(valor(k)).trim() !== ''; }); }
  function limpiar() { poner({}); }

  recuperar();
  calcular();

  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="guardar"]').addEventListener('click', guardar);
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    limpiar();
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    texto('guardado', '');
    calcular();
    form.elements['a-sueldo'].focus();
  });
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    var datos = {};
    D.ejemplo.forEach(function (o, i) { NOMBRES.forEach(function (n) { datos[LETRAS[i] + '-' + n] = o[n]; }); });
    poner(datos);
    calcular();
  });
})();
