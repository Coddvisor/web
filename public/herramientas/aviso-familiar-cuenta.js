/* Herramienta: «Aviso a un familiar antes de ir». La cuenta: arma el mensaje para WhatsApp.
   No hace aritmética: compone texto con la fecha y la hora de Lima. No toca la página: recibe lo que la
   persona escribió y el reloj, y devuelve el mensaje, su enlace y lo que hay que decirle.

   Todo lo que dice, y todo lo que asume (la zona de Lima, los nombres de los días y los meses, el «a. m.»,
   los máximos de cada campo, la dirección de WhatsApp), llega de src/datos/aviso-familiar.ts en
   window.CODDVISOR_AVISO. Aquí no se escribe ninguno. Sin esos datos, la cuenta no se registra: la
   pantalla dice «No cargó la cuenta» y no queda nada a medias.

   Promete:
   - El mismo mensaje con los mismos datos, siempre. La fecha sale de nuestra tabla y no de Intl, cuyo
     «a. m.» cambia con la versión del navegador.
   - Lo escrito no se interpreta: un «$&» o una etiqueta salen tal cual, y un salto de línea pegado no
     agrega una línea al mensaje.
   - El enlace de WhatsApp no pasa del máximo de los datos: si no cabe, se acorta primero la dirección.
   - Nada se guarda ni se envía: este archivo no sale de la página. */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_AVISO;
  if (!D) return;

  var MINUTO = 60000, DIA = 86400000;

  /* ---------- Lo escrito ---------- */
  /** Un texto limpio: solo letras y números de verdad, un espacio entre palabras, sin saltos ni letras de control. */
  function texto(t) {
    if (typeof t !== 'string' && typeof t !== 'number') return '';
    return String(t).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  /** Las primeras `max` letras, sin partir una letra por la mitad (un emoji ocupa dos lugares del texto). */
  function cortar(t, max) {
    var letras = Array.from(t);
    return letras.length <= max ? t : letras.slice(0, max).join('').trim();
  }
  function largo(t) { return Array.from(t).length; }
  /** Llena los «{nombre}» de una frase de una sola pasada: lo que se pone no se vuelve a leer. */
  function llenar(frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, clave) { return Object.prototype.hasOwnProperty.call(valores, clave) ? valores[clave] : todo; });
  }
  /** «a», «a y b», «a, b y c». */
  function listar(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(D.conectores.coma) + D.conectores.y + items[items.length - 1];
  }
  function dos(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- La fecha y la hora, con la hora de Lima ---------- */
  /** «2027-01-12» → { a, m, d }, o null si no es un día que exista (y que esté entre los años de los datos). */
  function leerDia(t) {
    var x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!x) return null;
    var a = Number(x[1]), m = Number(x[2]), d = Number(x[3]);
    if (a < D.limites.anioDesde || a > D.limites.anioHasta || m < 1 || m > 12 || d < 1) return null;
    var f = new Date(Date.UTC(a, m - 1, d));
    return f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? { a: a, m: m, d: d } : null;
  }
  /** «09:30», «9:30» o «09:30:00» → { h, min }, o null. */
  function leerHora(t) {
    var x = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(t);
    if (!x) return null;
    var h = Number(x[1]), min = Number(x[2]);
    return h < 24 && min < 60 ? { h: h, min: min } : null;
  }
  /** «martes 12 de enero de 2027, 9:30 a. m.», con la tabla de los datos. */
  function escribirCita(dia, hora) {
    var semana = new Date(Date.UTC(dia.a, dia.m - 1, dia.d)).getUTCDay();
    var h12 = hora.h % 12 === 0 ? 12 : hora.h % 12;
    return D.calendario.dias[semana] + ' ' + dia.d + ' de ' + D.calendario.meses[dia.m - 1] + ' de ' + dia.a + ', ' +
      h12 + ':' + dos(hora.min) + ' ' + (hora.h < 12 ? D.calendario.am : D.calendario.pm);
  }
  /** El reloj de Lima: la hora universal más el desplazamiento de la zona, leída con los campos «UTC». */
  function relojDeLaZona(ahora) { return ahora + D.zona.minutosDesdeUtc * MINUTO; }
  /** El día de mañana en Lima, «AAAA-MM-DD». */
  function manana(ahora) { return new Date(relojDeLaZona(ahora) + DIA).toISOString().slice(0, 10); }

  /* ---------- El enlace del aviso ---------- */
  function enlaceValido(t) { return /^https?:\/\/\S+$/i.test(t); }

  /* ---------- El mensaje ---------- */
  function componer(c) {
    var m = D.mensaje, lineas = [m.apertura];
    lineas.push(llenar(m.negocio, { negocio: c.negocio }));
    lineas.push(llenar(m.direccion, { direccion: c.direccion }));
    lineas.push(llenar(m.cuando, { cuando: c.cuando }));
    if (c.con) lineas.push(llenar(m.con, { con: c.con }));
    if (c.aviso) lineas.push(llenar(m.aviso, { aviso: c.aviso }));
    lineas.push(m.cierre);
    var mensaje = lineas.join('\n');
    return { mensaje: mensaje, enlace: D.whatsapp.base + encodeURIComponent(mensaje) };
  }
  /** Lo más largo que puede ser un campo para que el enlace quepa: busca de a mitades, porque más letras
      nunca hacen un enlace más corto. */
  function ajustar(c, campo, minimo) {
    var completo = Array.from(c[campo]), bajo = minimo, alto = completo.length;
    if (alto <= bajo) return false;
    while (bajo < alto) {
      var medio = Math.ceil((bajo + alto) / 2);
      var prueba = {}; for (var k in c) prueba[k] = c[k];
      prueba[campo] = completo.slice(0, medio).join('').trim();
      if (componer(prueba).enlace.length <= D.limites.enlace) bajo = medio; else alto = medio - 1;
    }
    c[campo] = completo.slice(0, bajo).join('').trim();
    return true;
  }

  /* ---------- La cuenta ---------- */
  /** datos: { negocio, direccion, dia, hora, con, enlace } tal como los escribió la persona; ahora: el reloj, en
      milisegundos de la hora universal. Devuelve:
      { estado: 'vacio' | 'falta' | 'listo', veredicto, linea, faltan: [claves], revisar: [claves], cuando, mensaje,
        enlace, avisos: [frases], pasada } */
  function armar(datos, ahora) {
    datos = datos || {};
    var v = {
      negocio: texto(datos.negocio), direccion: texto(datos.direccion), dia: texto(datos.dia), hora: texto(datos.hora),
      con: texto(datos.con), aviso: texto(datos.enlace),
    };
    var vacio = !v.negocio && !v.direccion && !v.dia && !v.hora && !v.con && !v.aviso;
    var dia = leerDia(v.dia), hora = leerHora(v.hora);
    var faltan = [], revisar = [];
    if (!v.negocio) faltan.push('negocio');
    if (!v.direccion) faltan.push('direccion');
    if (!v.dia) faltan.push('dia'); else if (!dia) revisar.push('dia');
    if (!v.hora) faltan.push('hora'); else if (!hora) revisar.push('hora');

    var salida = { estado: 'listo', veredicto: '', linea: '', faltan: faltan, revisar: revisar, cuando: null, mensaje: null, enlace: null, avisos: [], pasada: false };
    if (vacio) {
      salida.estado = 'vacio'; salida.veredicto = D.estados.vacio.v; salida.linea = D.estados.vacio.l;
      return salida;
    }
    if (faltan.length || revisar.length) {
      var nombres = function (claves, lista) { return listar(claves.map(function (k) { return lista[k]; })); };
      var partes = [];
      if (faltan.length) partes.push(llenar(D.estados.falta.l, { lista: nombres(faltan, D.faltan) }));
      if (revisar.length) partes.push(llenar(D.estados.revisar.l, { lista: nombres(revisar, D.revisar) }));
      salida.estado = 'falta';
      salida.veredicto = faltan.length ? D.estados.falta.v : D.estados.revisar.v;
      salida.linea = partes.join(' ');
      return salida;
    }

    var avisos = salida.avisos;
    var cuando = escribirCita(dia, hora);
    // La cita ya pasó si es antes que el reloj de Lima: los dos se leen como «hora de pared» con los campos UTC.
    var cita = Date.UTC(dia.a, dia.m - 1, dia.d, hora.h, hora.min);
    salida.pasada = cita < relojDeLaZona(ahora);
    if (salida.pasada) avisos.push(D.avisos.pasada);

    var c = { negocio: v.negocio, direccion: v.direccion, con: v.con, aviso: v.aviso, cuando: cuando };
    ['negocio', 'direccion', 'con'].forEach(function (campo) {
      if (largo(c[campo]) > D.limites[campo]) { c[campo] = cortar(c[campo], D.limites[campo]); avisos.push(D.avisos.recorte[campo]); }
    });
    // El enlace del aviso va entero o no va: un enlace cortado no abre.
    if (c.aviso && !enlaceValido(c.aviso)) { c.aviso = ''; avisos.push(D.avisos.enlaceMalo); }
    else if (c.aviso && largo(c.aviso) > D.limites.aviso) { c.aviso = ''; avisos.push(D.avisos.enlaceLargo); }

    // Si el enlace de WhatsApp no cabe: primero la dirección, después el enlace del aviso, y por último quien lo recibe y el negocio.
    if (componer(c).enlace.length > D.limites.enlace && ajustar(c, 'direccion', D.piso.direccion)) avisos.push(D.avisos.recorte.direccion);
    if (c.aviso && componer(c).enlace.length > D.limites.enlace) { c.aviso = ''; avisos.push(D.avisos.enlaceLargo); }
    if (componer(c).enlace.length > D.limites.enlace && ajustar(c, 'con', D.piso.con)) avisos.push(D.avisos.recorte.con);
    if (componer(c).enlace.length > D.limites.enlace && ajustar(c, 'negocio', D.piso.negocio)) avisos.push(D.avisos.recorte.negocio);
    // Un mismo aviso no sale dos veces (la dirección ya estaba cortada por su máximo, y otra vez por el enlace).
    salida.avisos = avisos.filter(function (a, i) { return avisos.indexOf(a) === i; });

    var listo = componer(c);
    salida.cuando = cuando;
    salida.mensaje = listo.mensaje;
    salida.enlace = listo.enlace;
    salida.veredicto = D.estados.listo.v;
    salida.linea = D.estados.listo.l;
    return salida;
  }

  raiz.CoddvisorAviso = { armar: armar, manana: manana };
})(window);
