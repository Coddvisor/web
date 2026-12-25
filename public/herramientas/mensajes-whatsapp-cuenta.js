/* Herramienta: «Mensajes de WhatsApp para su negocio». La cuenta: arma los mensajes y el enlace.
   No toca la página: recibe lo que la persona escribió y devuelve los textos, el número, el enlace y lo que
   hay que decirle.

   Las plantillas, los días, los medios de pago, el código del país y los avisos llegan de
   src/datos/mensajes-whatsapp.ts en window.CODDVISOR_MENSAJES. Aquí no se escribe ninguno: cada texto
   sale de una plantilla por su clave y solo se le cambian las {variables}. Sin esos datos, la cuenta no
   se registra.

   Promete:
   - Lo escrito no se interpreta: un «$&» o una etiqueta salen tal cual, un salto de línea no agrega una
     línea y el punto medio no pasa a ningún texto.
   - El enlace es https://wa.me/ + el número solo con dígitos + ?text= + el primer mensaje codificado. Con
     un número de menos de 9 dígitos, no hay enlace.
   - Sin delivery no salen sus respuestas; sin Yape, tampoco la de cómo pagar con Yape.
   - Nada se guarda ni se envía: este archivo no sale de la página. */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_MENSAJES;
  if (!D) return;

  // El punto medio y sus parecidos (viñeta, punto de silabeo, punto de multiplicar), que la persona pudo
  // pegar: se cambian por un espacio. Van por su número porque el sitio no escribe ese carácter
  // (pruebas/textos.test.mjs); la prueba de la herramienta comprueba que no pasa a ningún mensaje.
  var PARECIDOS_AL_PUNTO_MEDIO = new RegExp('[' + [0xb7, 0x2022, 0x2027, 0x22c5].map(function (c) { return String.fromCharCode(c); }).join('') + ']', 'g');

  /** Un texto limpio y con su tope, sin partir una letra por la mitad y sin el punto medio. */
  function texto(t, max) {
    if (typeof t !== 'string') return '';
    var limpio = t.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(PARECIDOS_AL_PUNTO_MEDIO, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(limpio).slice(0, max).join('').trim();
  }
  /** Cambia las {variables}. Si lo puesto ya termina en punto («8 p. m.»), no se le suma otro. */
  function llenar(frase, valores) {
    return frase.replace(/\{(\w+)\}(\.?)/g, function (todo, k, punto) {
      if (!Object.prototype.hasOwnProperty.call(valores, k)) return todo;
      var v = String(valores[k]);
      return v + (punto && /\.$/.test(v) ? '' : punto);
    });
  }
  function listar(items, final) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(D.conectores.coma) + (final || D.conectores.y) + items[items.length - 1];
  }
  function elegido(lista, id) { return lista.filter(function (x) { return x.id === id; })[0]; }
  /** «Cambios hasta 7 días.» o «cambios hasta 7 días»: la frase de la persona termina con su punto. */
  function conPunto(t) { return /[.!?…]$/.test(t) ? t : t + '.'; }

  /** «08:00» → { h: 8, m: 0 }, o null. */
  function leerHora(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(typeof t === 'string' ? t.trim() : '');
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return { h: +m[1], m: +m[2] };
  }
  /** { h: 20, m: 30 } → «8:30 p. m.»; las 12 en punto, «12 del mediodía» o «12 de la noche». */
  function decirHora(x) {
    var H = D.horas;
    if (x.m === 0 && x.h === 12) return H.mediodia;
    if (x.m === 0 && x.h === 0) return H.medianoche;
    var h12 = x.h % 12 === 0 ? 12 : x.h % 12;
    return h12 + (x.m ? ':' + (x.m < 10 ? '0' : '') + x.m : '') + ' ' + (x.h < 12 ? H.am : H.pm);
  }

  /** Los días abiertos, juntos cuando van seguidos con la misma hora: «de lunes a sábado, de 8 a. m. a 8 p. m.». */
  function horario(semana) {
    var abiertos = [], avisos = [];
    D.dias.forEach(function (d, i) {
      var s = semana && semana[d.id];
      if (!s || !s.abre) return;
      var desde = leerHora(s.desde), hasta = leerHora(s.hasta);
      if (!desde || !hasta) return;
      if (desde.h === hasta.h && desde.m === hasta.m) avisos.push(llenar(D.avisos.horario, { dia: d.nombre }));
      abiertos.push({ i: i, dia: d, tramo: llenar(D.horas.tramo, { desde: decirHora(desde), hasta: decirHora(hasta) }) });
    });
    var grupos = [];
    abiertos.forEach(function (a) {
      var g = grupos[grupos.length - 1];
      if (g && g.tramo === a.tramo && g.ultimo.i === a.i - 1) g.ultimo = a;
      else grupos.push({ primero: a, ultimo: a, tramo: a.tramo });
    });
    var partes = grupos.map(function (g) {
      var H = D.horas, a = g.primero.dia.nombre, b = g.ultimo.dia.nombre, cuantos = g.ultimo.i - g.primero.i + 1;
      var dias = cuantos === 1 ? llenar(H.unDia, { dia: a }) : cuantos === 2 ? llenar(H.dosDias, { a: a, b: b }) : llenar(H.variosDias, { a: a, b: b });
      return dias + D.conectores.coma + g.tramo;
    });
    return { texto: listar(partes, D.conectores.coma + D.conectores.y.replace(/^ /, '')), hay: partes.length > 0, avisos: avisos };
  }

  /** El celular solo con dígitos, con el código del país. Devuelve { numero, local, aviso }. */
  function leerCelular(t) {
    var C = D.celular;
    var d = (typeof t === 'string' ? t : '').replace(/\D/g, '');
    if (!d) return { numero: null, local: null, aviso: null };
    if (d.indexOf(C.prefijoInternacional) === 0) d = d.slice(C.prefijoInternacional.length);
    var aviso = null;
    if (d.length < C.largoLocal) return { numero: null, local: null, aviso: D.avisos.corto };
    if (d.length > C.maximo) return { numero: null, local: null, aviso: D.avisos.largo };
    if (d.length === C.largoLocal) { d = C.codigoPais + d; aviso = D.avisos.agregado; }
    var local = null;
    if (d.indexOf(C.codigoPais) === 0) {
      local = d.slice(C.codigoPais.length);
      if (local.length !== C.largoLocal) return { numero: null, local: null, aviso: D.avisos.peru };
      if (local.charAt(0) !== C.empiezaCon) aviso = D.avisos.noCelular;
    }
    return { numero: d, local: local, aviso: aviso };
  }
  /** «987654321» → «987 654 321»; de otro país, «+56912345678». */
  function decirNumero(c) {
    if (c.local) return c.local.replace(/(\d{3})(?=\d)/g, '$1 ');
    return '+' + c.numero;
  }

  /** datos: { negocio, rubro, direccion, dias: { lun: { abre, desde, hasta }, ... }, medios: [ids],
      delivery: 'si' | 'no', zona, politica, celular }. Devuelve:
      { estado: 'vacio' | 'falta' | 'listo', veredicto, linea, faltan: [claves], avisos: [textos],
        numero, numeroVisible, enlace, textos: { bienvenida, ausencia, respuestas: [{ id, titulo, texto }], resena,
        primerMensaje } | null } */
  function armar(datos) {
    datos = datos || {};
    var L = D.limites, P = D.plantillas;
    var negocio = texto(datos.negocio, L.negocio);
    var direccion = texto(datos.direccion, L.direccion);
    var zona = texto(datos.zona, L.zona);
    var politica = texto(datos.politica, L.politica);
    var rubro = elegido(D.rubros, datos.rubro);
    var conDelivery = datos.delivery === 'si';
    var marcados = [].concat(datos.medios || []);
    var medios = D.medios.filter(function (m) { return marcados.indexOf(m.id) >= 0; });
    var h = horario(datos.dias);
    var cel = leerCelular(datos.celular);

    var faltan = [];
    if (!negocio) faltan.push('negocio');
    if (!rubro) faltan.push('rubro');
    if (!h.hay) faltan.push('dias');
    if (!medios.length) faltan.push('medios');
    if (conDelivery && !zona) faltan.push('zona');

    var avisos = h.avisos.slice();
    if (cel.aviso) avisos.push(cel.aviso);

    var salida = { estado: 'listo', veredicto: '', linea: '', faltan: faltan, avisos: avisos, numero: null, numeroVisible: null, enlace: null, textos: null };
    var nadaEscrito = !negocio && !rubro && !medios.length && !texto(datos.celular, L.celular) && !direccion && !zona && !politica;
    if (nadaEscrito) {
      salida.estado = 'vacio'; salida.veredicto = D.estados.vacio.v; salida.linea = D.estados.vacio.l;
      salida.avisos = [];
      return salida;
    }
    if (faltan.length) {
      salida.estado = 'falta'; salida.veredicto = D.estados.falta.v;
      salida.linea = llenar(D.estados.falta.l, { lista: listar(faltan.map(function (k) { return D.faltan[k]; })) });
      return salida;
    }

    var valores = {
      negocio: negocio,
      pregunta: rubro.pregunta,
      horario: h.texto,
      direccion: direccion || P.sinDireccion,
      zona: zona,
      medios: listar(medios.map(function (m) { return m.frase; })),
      numero: cel.numero ? decirNumero(cel) : P.sinNumero,
      politica: politica ? conPunto(politica) : P.sinPolitica,
    };
    var tieneYape = marcados.indexOf('yape') >= 0;
    var respuestas = P.respuestas.filter(function (r) {
      if (r.requiere === 'delivery') return conDelivery;
      if (r.requiere === 'yape') return tieneYape;
      return true;
    }).map(function (r) { return { id: r.id, titulo: r.titulo, texto: llenar(r.texto, valores) }; });

    salida.textos = {
      bienvenida: llenar(P.bienvenida, valores),
      ausencia: llenar(P.ausencia, valores),
      respuestas: respuestas,
      resena: llenar(P.resena, valores),
      primerMensaje: llenar(P.primerMensaje, valores),
    };
    if (cel.numero) {
      salida.numero = cel.numero;
      salida.numeroVisible = cel.local ? '+' + D.celular.codigoPais + ' ' + decirNumero(cel) : decirNumero(cel);
      salida.enlace = D.whatsapp.base + cel.numero + D.whatsapp.texto + encodeURIComponent(salida.textos.primerMensaje);
    }
    salida.veredicto = D.estados.listo.v;
    salida.linea = D.estados.listo.l;
    return salida;
  }

  raiz.CoddvisorMensajes = { armar: armar };
})(window);
