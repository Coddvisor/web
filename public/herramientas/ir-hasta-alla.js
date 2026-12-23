/* Herramienta: «¿Me conviene ir hasta allá?».
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor y no se guarda nada.

   La cuenta vive en ir-hasta-alla-cuenta.js (CoddvisorIrHastaAlla), con los datos de src/datos/ir-hasta-alla.ts
   que la página le pasa en window.CODDVISOR_IR. Este archivo solo lee los casilleros, pide la cuenta y la muestra:
   - dos trabajos (el segundo, si quiere), cada uno con cinco casilleros (a-sueldo, a-pasaje, a-dias...);
   - por trabajo: lo que le queda al mes, las horas fuera de casa, lo que gana por cada una y una barra que
     muestra cuánto de ese tiempo es viaje;
   - con los dos listos, cuál deja más por hora y cuánta diferencia hay al mes, sin decir cuál aceptar;
   - el casillero que no sirve, marcado (aria-invalid), con su aviso en el trabajo que es;
   - «Compartir por WhatsApp»: un enlace a https://wa.me/?text= con el resumen, sin número. */
(function () {
  'use strict';
  var form = document.getElementById('ir');
  if (!form) return;
  var P = window.CoddvisorIrHastaAlla, D = window.CODDVISOR_IR;
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  if (!P || !D) {
    r$('veredicto').textContent = 'No cargó la cuenta';
    r$('linea').textContent = 'Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var LETRAS = D.trabajos;
  var NOMBRES = ['sueldo', 'pasaje', 'dias', 'horas', 'viaje'];
  function valor(nombre) { return form.elements[nombre].value; }
  function texto(k, t) { r$(k).textContent = t; }
  function oculto(k, si) { r$(k).hidden = !!si; }
  /** 273 (décimas) → «27.3». */
  function decimas(n) { return Math.floor(n / 10) + '.' + (n % 10); }

  function calcular() {
    var trabajos = LETRAS.map(function (l) {
      var e = {};
      NOMBRES.forEach(function (n) { e[n] = valor(l + '-' + n); });
      return { letra: l, L: l.toUpperCase(), r: P.trabajo(e) };
    });
    var listos = trabajos.filter(function (t) { return t.r.estado === 'listo'; });

    trabajos.forEach(function (t) {
      var malos = {};
      t.r.problemas.forEach(function (p) { if (p.tipo !== 'falta') malos[p.campo] = true; });
      NOMBRES.forEach(function (n) { form.elements[t.letra + '-' + n].setAttribute('aria-invalid', malos[n] ? 'true' : 'false'); });
      var aviso = t.r.estado === 'incompleto' || t.r.estado === 'error';
      texto('aviso-' + t.letra, aviso ? P.aviso(t.r) : '');
      oculto('aviso-' + t.letra, !aviso);

      var ve = t.r.estado === 'listo';
      oculto('tarjeta-' + t.letra, !ve);
      if (!ve) return;
      var r = t.r;
      texto('neto-' + t.letra, P.soles(r.neto));
      texto('pasajes-' + t.letra, P.soles(r.pasajes));
      texto('fuera-' + t.letra, P.horas(r.horasFuera));
      texto('hora-' + t.letra, r.porHora == null ? 'No le queda nada' : P.soles(r.porHora));
      // La barra del tiempo fuera de casa: cuánto es trabajo y cuánto es viaje, en décimas de por ciento.
      var viaje = Math.round(r.horasViaje * 1000 / r.horasFuera);
      r$('barra-viaje-' + t.letra).style.width = decimas(viaje) + '%';
      r$('barra-trabajo-' + t.letra).style.width = decimas(1000 - viaje) + '%';
      texto('texto-viaje-' + t.letra, viaje === 0
        ? 'No pasa horas de viaje.'
        : P.horas(r.horasViaje) + ' de esas horas son de viaje: ' + Math.round(viaje / 10) + ' de cada 100.');
    });

    var conError = trabajos.some(function (t) { return t.r.estado === 'error'; });
    var e, v, l;
    if (!listos.length) {
      e = conError ? 'sobra' : 'vacio';
      v = conError ? 'Revise un dato' : 'Escriba un trabajo';
      l = conError ? 'Corrija lo que dice debajo del trabajo, y la cuenta sale sola.'
        : 'Escriba el sueldo, el pasaje, los días y las horas. Con un segundo trabajo verá cuál deja más por hora.';
    } else {
      e = listos.some(function (t) { return t.r.sinNada; }) ? 'sobra' : 'venta';
      v = listos.length > 1 ? 'Sus dos trabajos, uno al lado del otro' : 'Lo que le queda de verdad';
      l = listos.length > 1 ? 'Son sus números. Qué pesa más, eso lo decide usted.'
        : 'Escriba un segundo trabajo si quiere compararlos.';
    }
    $('.ver-estado').setAttribute('data-e', e);
    texto('veredicto', v);
    texto('linea', l);

    var dos = listos.length === LETRAS.length;
    texto('comparacion', dos ? P.comparacionEnPalabras(listos[0].L, listos[1].L, P.comparar(listos[0].r, listos[1].r)) : '');
    oculto('comparacion', !dos);

    var sinNada = listos.filter(function (t) { return t.r.sinNada; });
    texto('explica', sinNada.map(function (t) { return P.sinNada(t.L, t.r); }).join(' '));
    oculto('explica', !sinNada.length);

    var wa = r$('whatsapp');
    wa.setAttribute('href', listos.length ? P.enlaceWhatsapp(P.resumen(listos.map(function (t) { return { letra: t.L, r: t.r }; }), D.enlace)) : '#');
    wa.hidden = !listos.length;
  }

  function poner(datos) {
    LETRAS.forEach(function (l) { NOMBRES.forEach(function (n) { form.elements[l + '-' + n].value = (datos[l] && datos[l][n]) || ''; }); });
  }
  function hayAlgo() {
    return LETRAS.some(function (l) { return NOMBRES.some(function (n) { return String(valor(l + '-' + n)).trim() !== ''; }); });
  }

  calcular();
  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });

  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    var datos = {};
    LETRAS.forEach(function (l, i) { datos[l] = D.ejemplo[i]; });
    poner(datos);
    calcular();
  });
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Borrar todo lo escrito y empezar de nuevo?')) return;
    poner({});
    calcular();
    form.elements['a-sueldo'].focus();
  });
})();
