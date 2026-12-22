/* Herramienta: «Arme su aviso». La cuenta: arma el texto para WhatsApp y el cartel, y revisa el sueldo y
   las palabras. No toca la página: recibe lo que la persona escribió y la fecha de hoy, y devuelve lo
   que hay que mostrar.

   Todo lo que dice y los topes llegan de src/datos/arme-su-aviso.ts en window.CODDVISOR_AVISO_TRABAJO.
   El sueldo mínimo llega de src/datos/laboral.ts en window.CODDVISOR_MINIMAS y lo lee laboral.js, que
   la página carga antes, junto con montos.js. El turno de noche, la jornada máxima y el medio tiempo
   llegan de ese mismo archivo dentro de los datos (jornadaLegal). Aquí no se escribe ninguna cifra ni
   ninguna norma. Sin esos datos, la cuenta no se registra: la pantalla dice «No cargó la cuenta».

   Promete:
   - Lo escrito no se interpreta: un «$&» o una etiqueta salen tal cual, y un salto de línea pegado no
     agrega una línea al aviso.
   - Las palabras que avisan nunca impiden armar el aviso. El distrito que parece una dirección, sí.
   - Nada se guarda ni se envía: este archivo no sale de la página. */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_AVISO_TRABAJO, M = raiz.CoddvisorMontos, L = raiz.CoddvisorLaboral;
  var MINIMAS = raiz.CODDVISOR_MINIMAS;
  if (!D || !M || !L || !MINIMAS || !MINIMAS.length) return;

  /* ---------- Textos ---------- */
  /** Una línea limpia: sin saltos ni letras de control, y un solo espacio entre palabras. */
  function limpio(t) {
    if (typeof t !== 'string' && typeof t !== 'number') return '';
    return String(t).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  /** Las primeras `max` letras, sin partir una por la mitad. */
  function cortar(t, max) {
    var letras = Array.from(t);
    return letras.length <= max ? t : letras.slice(0, max).join('').trim();
  }
  /** Llena los «{nombre}» de una frase de una sola pasada: lo que se pone no se vuelve a leer. */
  function llenar(frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : todo; });
  }
  /** «a», «a y b», «a, b y c». */
  function listar(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(D.conectores.coma) + D.conectores.y + items[items.length - 1];
  }
  function porId(lista, id) { return lista.filter(function (x) { return x.id === id; })[0] || lista[0]; }

  /* ---------- Las palabras que avisan ---------- */
  /** Sin mayúsculas ni tildes, letra por letra: mide lo mismo que el original, para poder citar lo escrito. */
  function plano(t) {
    return Array.from(t).map(function (c) { return Array.from(c.normalize('NFD'))[0].toLowerCase(); }).join('');
  }
  function patron(p) { return new RegExp('\\b(?:' + plano(p) + ')\\b', 'g'); }
  var NEUTRO = D.neutro.map(patron);
  var ALERTAS = D.alertas.map(function (a) { return { id: a.id, dice: a.dice, buscar: a.palabras.map(patron) }; });
  var CON_SEXO = D.puestosConSexo.map(function (p) { return { forma: p.forma, buscar: patron(p.palabras) }; });
  var DIRECCION = new RegExp(plano(D.direccion));

  /** Los textos, uno por casillero → [{ id, encontrado: ['Señorita'], texto }] en el orden de los datos. */
  function revisarPalabras(textos) {
    var hallado = ALERTAS.map(function () { return []; });
    [].concat(textos).forEach(function (t) {
      var original = limpio(t);
      var base = plano(original);
      NEUTRO.forEach(function (n) { base = base.replace(n, function (m) { return new Array(m.length + 1).join(' '); }); });
      ALERTAS.forEach(function (a, i) {
        a.buscar.forEach(function (re) {
          re.lastIndex = 0;
          var m;
          while ((m = re.exec(base))) {
            var dicho = original.slice(m.index, m.index + m[0].length);
            if (!hallado[i].some(function (x) { return plano(x) === plano(dicho); })) hallado[i].push(dicho);
          }
        });
      });
    });
    return ALERTAS.map(function (a, i) {
      return { id: a.id, encontrado: hallado[i], texto: listar(hallado[i].map(function (x) { return '«' + x + '»'; })) + ': ' + a.dice };
    }).filter(function (a) { return a.encontrado.length; });
  }

  function sugerir(puesto) {
    var base = plano(puesto);
    for (var i = 0; i < CON_SEXO.length; i++) {
      CON_SEXO[i].buscar.lastIndex = 0;
      var m = CON_SEXO[i].buscar.exec(base);
      if (m) return llenar(D.sugerencia, { palabra: puesto.slice(m.index, m.index + m[0].length), forma: CON_SEXO[i].forma });
    }
    return null;
  }

  /* ---------- Los datos ---------- */
  /** Los días marcados (números del navegador) → «de lunes a sábado» o «lunes, miércoles y viernes». */
  function diasEnPalabras(dias) {
    var puestos = D.ordenDias.map(function (d, i) { return dias.indexOf(d) >= 0 ? i : -1; }).filter(function (i) { return i >= 0; });
    var n = puestos.length, semana = D.ordenDias.length;
    var nombre = function (i) { return L.DIAS[D.ordenDias[i % semana]]; };
    if (n === semana) return 'de ' + nombre(0) + ' a ' + nombre(semana - 1);
    if (n >= 3) {
      // Días seguidos, también si pasan del domingo al lunes: empiezan donde el día anterior no está.
      var inicio = puestos.filter(function (i) { return puestos.indexOf((i + semana - 1) % semana) < 0; });
      if (inicio.length === 1) return 'de ' + nombre(inicio[0]) + ' a ' + nombre(inicio[0] + n - 1);
    }
    return listar(puestos.map(nombre));
  }
  /** «18:00» → «6:00 p. m.», o null si no es una hora. */
  function hora(t) {
    var x = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(t);
    if (!x) return null;
    var h = Number(x[1]), min = Number(x[2]);
    if (h > 23 || min > 59) return null;
    return (h % 12 || 12) + ':' + x[2] + ' ' + (h < 12 ? D.calendario.am : D.calendario.pm);
  }
  /** El monto escrito → céntimos, o null si no es un monto entero o con hasta dos decimales, mayor que cero. */
  function monto(t) {
    var s = M.conPunto(M.sinSimbolo(t));
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    var c = Math.round(parseFloat(s) * 100);
    return c > 0 && c <= D.limites.sueldoMax ? c : null;
  }
  function telefonoValido(t) {
    var cifras = t.replace(/\D/g, '').length;
    return /^\+?[\d\s().-]+$/.test(t) && cifras >= D.limites.telefonoMin && cifras <= D.limites.telefonoMax;
  }
  /** Una tarea por línea, sin sus viñetas. → { lineas, sobra } */
  function tareas(t) {
    var todas = String(typeof t === 'string' ? t : '').split(/\r?\n/)
      .map(function (x) { return limpio(x).replace(/^(?:[-•*]+|\d{1,2}[.)](?=\s))\s*/, ''); })
      .filter(Boolean);
    var sobra = todas.length > D.limites.tareas || todas.some(function (x) { return Array.from(x).length > D.limites.tarea; });
    return { lineas: todas.slice(0, D.limites.tareas).map(function (x) { return cortar(x, D.limites.tarea); }), todas: todas, sobra: sobra };
  }

  /* ---------- El horario ---------- */
  var J = D.jornadaLegal;
  function minutos(t) { var p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  /** El turno entre dos horas válidas y distintas (si la salida es menor, termina al día siguiente):
      { horas, noche: null | 'parte' | 'toda' }. */
  function turno(entrada, salida) {
    var dia = 24 * 60;
    var desde = minutos(entrada), dura = (minutos(salida) - desde + dia) % dia, hasta = desde + dura;
    var inicio = minutos(J.noche.desde), fin = minutos(J.noche.hasta);
    var deNoche = [[0, fin], [inicio, dia + fin], [dia + inicio, 2 * dia]].reduce(function (n, tramo) {
      return n + Math.max(0, Math.min(hasta, tramo[1]) - Math.max(desde, tramo[0]));
    }, 0);
    return { horas: dura / 60, noche: !deNoche ? null : deNoche >= dura ? 'toda' : 'parte' };
  }

  /* ---------- El sueldo mínimo ---------- */
  /** Lo que hay que decir de un sueldo de `c` céntimos, o null. La mínima es la vigente en `hoy`.
      `t` es el turno escrito (o null) y `dias`, cuántos días va. */
  function revisarSueldo(c, jornada, unidad, hoy, t, dias) {
    var rmv = L.rmv(hoy);
    var fila = MINIMAS.filter(function (m) { return m.desde <= hoy && m.rmv === rmv; }).pop();
    if (!fila) return null;
    // La mínima completa vale para tiempo completo y para un «medio tiempo» que llega a las horas.
    var porHorario = !jornada.comparaMinimo && !!t && dias > 0 && !L.jornada(rmv, t.horas * dias, dias).menos4h;
    var completa = jornada.comparaMinimo || porHorario;
    var noche = t ? t.noche : null;
    var minimoNoche = Math.round(rmv * (100 + J.noche.sobretasa) / 100);
    var valores = {
      rmv: M.solesCortos(rmv), desde: L.corta(L.fecha(fila.desde)), norma: fila.norma,
      horasDia: J.medioTiempo.horasDia, normaParcial: J.medioTiempo.norma,
      cuando: J.noche.dicho, sobretasa: J.noche.sobretasa, normaNoche: J.noche.norma, minimoNoche: M.solesCortos(minimoNoche),
    };
    var deNoche = completa && noche === 'toda' ? 'nocturno' : 'noche';
    var tipo = null, frases = [];
    if (unidad.comparaMinimo) {
      if (c < rmv) {
        tipo = completa ? 'bajo' : 'parcial';
        frases.push(porHorario ? 'bajoParcial' : tipo);
        if (noche) frases.push(deNoche);
      } else if (completa && noche && c < minimoNoche) {
        tipo = deNoche;
        frases.push(deNoche);
      }
    } else if (completa) {
      tipo = 'otra';
      frases.push('otra');
      if (noche) frases.push('noche');
    }
    if (!tipo) return null;
    return { tipo: tipo, texto: frases.map(function (k) { return llenar(D.sueldo[k], valores); }).join(' ') };
  }

  /* ---------- El aviso ---------- */
  /** datos: { negocio, puesto, distrito, jornada, d0…d6, entrada, salida, sueldo, unidad, extra, tareas,
      telefono, venir } tal como los escribió la persona; hoy: «AAAA-MM-DD».
      Devuelve { estado: 'vacio' | 'falta' | 'revisar' | 'listo', veredicto, linea, faltan, revisar,
      sueldoAviso, alertas, sugerencia, notas, texto, enlace, cartel } */
  function armar(datos, hoy) {
    datos = datos || {};
    var lim = D.limites;
    var v = {};
    ['negocio', 'puesto', 'distrito', 'entrada', 'salida', 'sueldo', 'extra', 'telefono', 'venir'].forEach(function (k) { v[k] = limpio(datos[k]); });
    ['negocio', 'puesto', 'distrito', 'extra', 'venir'].forEach(function (k) { v[k] = cortar(v[k], lim[k]); });
    var jornada = porId(D.jornadas, datos.jornada), unidad = porId(D.unidades, datos.unidad);
    var dias = D.ordenDias.filter(function (d) { return datos['d' + d] === true; });
    var t = tareas(datos.tareas);

    var vacio = !dias.length && !t.todas.length && Object.keys(v).every(function (k) { return !v[k]; });
    var faltan = [], revisar = [];
    if (!v.puesto) faltan.push('puesto');
    if (!v.distrito) faltan.push('distrito'); else if (DIRECCION.test(plano(v.distrito))) revisar.push('distrito');
    if (!dias.length) faltan.push('dias');
    var entrada = v.entrada ? hora(v.entrada) : null, salida = v.salida ? hora(v.salida) : null;
    if (v.entrada && !entrada) revisar.push('entrada');
    if (v.salida && (!salida || salida === entrada)) revisar.push('salida');
    if (!v.entrada && v.salida) faltan.push('entrada');
    if (v.entrada && !v.salida) faltan.push('salida');
    var c = v.sueldo ? monto(v.sueldo) : null;
    if (!v.sueldo) faltan.push('sueldo'); else if (c === null) revisar.push('sueldo');
    if (v.telefono && !telefonoValido(v.telefono)) revisar.push('telefono');
    if (!v.telefono && !v.venir) faltan.push('responder');

    var notas = [];
    if (t.sobra) notas.push(llenar(D.notas.tareas, { tareas: lim.tareas, letras: lim.tarea }));
    if (dias.length === D.ordenDias.length) notas.push(D.notas.sieteDias);
    var elTurno = entrada && salida && entrada !== salida ? turno(v.entrada, v.salida) : null;
    var horasSemana = elTurno ? elTurno.horas * dias.length : 0;
    if (horasSemana > J.maximo.horasSemana) {
      notas.push(llenar(D.notas.semana, { horas: Math.round(horasSemana * 10) / 10, maximo: J.maximo.horasSemana, norma: J.maximo.norma }));
    }

    var r = {
      estado: 'listo', veredicto: '', linea: '', faltan: faltan, revisar: revisar,
      sueldoAviso: c === null ? null : revisarSueldo(c, jornada, unidad, hoy, elTurno, dias.length),
      alertas: revisarPalabras([v.puesto, v.extra].concat(t.todas, [v.venir])),
      sugerencia: sugerir(v.puesto), notas: notas, texto: null, enlace: null, cartel: null,
    };
    if (vacio) {
      r.estado = 'vacio'; r.veredicto = D.estados.vacio.v; r.linea = D.estados.vacio.l;
      return r;
    }
    if (faltan.length || revisar.length) {
      var frases = [];
      if (faltan.length) frases.push(llenar(D.estados.falta.l, { lista: listar(faltan.map(function (k) { return D.faltan[k]; })) }));
      if (revisar.length) frases.push(llenar(D.estados.revisar.l, { lista: listar(revisar.map(function (k) { return D.revisar[k]; })) }));
      r.estado = faltan.length ? 'falta' : 'revisar';
      r.veredicto = D.estados[r.estado].v;
      r.linea = frases.join(' ');
      return r;
    }

    var T = D.texto, C = D.cartel;
    // Un celular escrito de corrido se agrupa de tres en tres: así se copia bien desde la vereda.
    var numero = v.telefono.replace(/^(9\d\d)(\d{3})(\d{3})$/, '$1 $2 $3');
    var pago = { monto: M.solesCortos(c), unidad: unidad.enElAviso };
    var lineaDias = llenar(T.dias, { dias: diasEnPalabras(dias) });
    var lineaHorario = entrada ? llenar(T.horario, { entrada: entrada, salida: salida }) : '';
    var lineaExtra = v.extra ? llenar(T.extra, { extra: v.extra }) : '';

    var lineas = [llenar(T.titulo, { puesto: v.puesto })];
    lineas.push(v.negocio ? llenar(T.negocio, { negocio: v.negocio, distrito: v.distrito }) : llenar(T.distrito, { distrito: v.distrito }));
    lineas.push(llenar(T.jornada, { jornada: jornada.enElAviso }), lineaDias);
    if (lineaHorario) lineas.push(lineaHorario);
    lineas.push(llenar(T.sueldo, pago));
    if (lineaExtra) lineas.push(lineaExtra);
    if (t.lineas.length) lineas = lineas.concat(T.tareas, t.lineas.map(function (x) { return llenar(T.tarea, { tarea: x }); }));
    lineas.push(T.postular);
    if (v.telefono) lineas.push(llenar(T.whatsapp, { numero: numero }));
    if (v.venir) lineas.push(llenar(v.telefono ? T.oPersona : T.persona, { venir: v.venir }));
    lineas.push('', llenar(T.pie, { enlace: D.enlace }));

    var postular = [];
    if (v.venir) postular.push(llenar(C.persona, { venir: v.venir }));
    if (v.telefono) postular.push(llenar(v.venir ? C.oWhatsapp : C.whatsapp, { numero: numero }));

    r.texto = lineas.join('\n');
    r.enlace = D.whatsapp + encodeURIComponent(r.texto);
    r.cartel = {
      titulo: C.titulo, negocio: v.negocio, puesto: v.puesto,
      horario: [jornada.enElCartel, lineaDias, lineaHorario].filter(Boolean).join('\n'),
      sueldo: [llenar(C.sueldo, pago), lineaExtra].filter(Boolean).join('\n'),
      tareas: t.lineas.join('\n'),
      postular: postular.join('\n'),
      pie: llenar(C.pie, { sitio: D.sitio }),
    };
    r.veredicto = D.estados.listo.v;
    r.linea = D.estados.listo.l;
    return r;
  }

  raiz.CoddvisorArmeAviso = { armar: armar, diasEnPalabras: diasEnPalabras, revisarPalabras: revisarPalabras };
})(window);
