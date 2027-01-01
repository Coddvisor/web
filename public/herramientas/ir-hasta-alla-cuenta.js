/* Coddvisor, herramientas: la cuenta de «¿Me conviene ir hasta allá?», en UN solo lugar.

   Con lo que la persona escribe de cada trabajo (hasta dos):

     S sueldo del mes     p pasaje de ida y vuelta por día     d días a la semana
     t horas de trabajo al día     v horas de viaje al día (ida más vuelta)

   calcula, con fracciones exactas y UN solo redondeo al final, mitad hacia arriba:

     días_mes    = d × semanas ÷ meses
     pasajes     = p × días_mes
     neto        = S − pasajes
     horas_fuera = (t + v) × días_mes
     por_hora    = neto ÷ horas_fuera

   Las semanas y los meses (52 ÷ 12) no están escritos aquí: llegan de src/datos/ir-hasta-alla.ts (que los
   toma de src/datos/ofertas.ts) por window.CODDVISOR_IR. Sin él, o sin montos.js, esta cuenta no se
   registra y la pantalla dice «No cargó la cuenta».

   Promete:
   - Nada de flotantes: lo escrito se lee como fracción exacta (BigInt) y se redondea una sola vez, a
     céntimos (el dinero) o a centésimas de hora (las horas). Mitad hacia arriba, también en lo negativo.
   - Lee la coma y el punto decimal igual, y el «S/» de delante, con las piezas de montos.js.
   - Una entrada que no sirve (vacía, negativa, días u horas de trabajo en cero, letras, demasiado grande,
     un día de más de 24 horas) no calcula: dice cuál casillero y qué hacer. Nunca NaN ni «undefined».
   - Un neto de cero o menos se muestra y se explica: no hay «por hora» que dividir.
   - La cuenta no toca la página, no lee el reloj, no guarda nada y no habla con ningún servidor.
   - No dice qué trabajo aceptar: dice cuál deja más por hora y cuánta diferencia hay al mes. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos, D = raiz.CODDVISOR_IR;
  if (!M || !D || !D.convencion || !D.maximo || !D.compartir) return;
  var MAX = D.maximo;
  var SEMANAS = BigInt(D.convencion.semanas), MESES = BigInt(D.convencion.meses);
  var CERO = 0n, UNO = 1n;
  var P = {};

  /* ---------- Fracciones exactas ---------- */
  function mcd(a, b) {
    if (a < CERO) a = -a;
    if (b < CERO) b = -b;
    while (b !== CERO) { var t = a % b; a = b; b = t; }
    return a;
  }
  function fr(n, d) {
    if (d < CERO) { n = -n; d = -d; }
    var g = mcd(n, d);
    return g > UNO ? { n: n / g, d: d / g } : { n: n, d: d };
  }
  function suma(a, b) { return fr(a.n * b.d + b.n * a.d, a.d * b.d); }
  function resta(a, b) { return fr(a.n * b.d - b.n * a.d, a.d * b.d); }
  function por(a, b) { return fr(a.n * b.n, a.d * b.d); }
  function entre(a, b) { return fr(a.n * b.d, a.d * b.n); }
  function entero(n) { return { n: BigInt(n), d: UNO }; }
  function piso(a, b) { var q = a / b; return a % b !== CERO && a < CERO ? q - UNO : q; }
  /** x con `escala` partes por unidad (100 = centésimas), redondeado una vez, mitad hacia arriba. */
  function redondea(x, escala) { var e = BigInt(escala); return Number(piso(2n * x.n * e + x.d, 2n * x.d)); }
  function compara(a, b) { var r = a.n * b.d - b.n * a.d; return r > CERO ? 1 : r < CERO ? -1 : 0; }

  /* ---------- Leer lo escrito ---------- */
  /** Lo escrito → { vacio } | { error } | { valor: fracción }. `dinero`: el punto de miles («1.400») vale. */
  function leer(texto, dinero) {
    var t = M.sinSimbolo(texto == null ? '' : texto);
    if (t === '') return { vacio: true };
    if (/^[\-\u2212]/.test(t)) return { error: 'negativo' };
    t = t.replace(/^\+/, '');
    var limpio = dinero ? M.dinero(t) : M.conPunto(t);
    var d = limpio == null ? null : /^(\d*)(?:\.(\d*))?$/.exec(limpio);
    if (!d || (d[1] === '' && !d[2])) return { error: 'no-es-numero' };
    var ent = d[1] || '', dec = d[2] || '';
    if (ent.replace(/^0+/, '').length > MAX.cifras) return { error: 'grande' };
    if (dec.length > MAX.decimales) return { error: 'decimales' };
    return { valor: fr(BigInt((ent + dec) || '0'), 10n ** BigInt(dec.length)) };
  }

  /* Los casilleros, en el orden en que se piden. Todos hacen falta; el pasaje y el viaje pueden ser cero. */
  var CAMPOS = [
    { k: 'sueldo', dinero: true, positivo: true, tope: MAX.sueldo },
    { k: 'pasaje', dinero: true, tope: MAX.pasaje },
    { k: 'dias', positivo: true, tope: MAX.diasSemana },
    { k: 'horas', positivo: true, tope: MAX.horasDia },
    { k: 'viaje', tope: MAX.horasDia }
  ];

  /* ---------- Las palabras ---------- */
  var DE = {
    sueldo: { el: 'el sueldo del mes', nombre: 'El sueldo del mes', cabe: function (n) { return 'S/ ' + n + ' al mes'; } },
    pasaje: { el: 'el pasaje de ida y vuelta de un día', nombre: 'El pasaje', cabe: function (n) { return 'S/ ' + n + ' por día'; } },
    dias: { el: 'los días de trabajo a la semana', nombre: 'Los días de trabajo', plural: true, cabe: function (n) { return n + ' días a la semana'; } },
    horas: { el: 'las horas de trabajo al día', nombre: 'Las horas de trabajo', plural: true, cabe: function (n) { return n + ' horas al día'; } },
    viaje: { el: 'las horas de viaje al día', nombre: 'Las horas de viaje', plural: true, cabe: function (n) { return n + ' horas al día'; } }
  };
  function miles(n) { return Number(n).toLocaleString('en-US'); }
  function tope(k) { return CAMPOS.filter(function (c) { return c.k === k; })[0].tope; }

  /** El aviso de un casillero que no sirve, en palabras sencillas. */
  P.mensaje = function (p) {
    var c = DE[p.campo] || DE.sueldo;
    switch (p.tipo) {
      case 'falta': return (c.plural ? 'Faltan ' : 'Falta ') + c.el + '.' + (p.campo === 'pasaje' || p.campo === 'viaje' ? ' Si va caminando o trabaja cerca, escriba 0.' : '');
      case 'no-es-numero': return 'Escriba ' + c.el + ' solo con números, como 8 o 8.50.';
      case 'negativo': return c.nombre + ' no puede ser negativo. Escríbalo sin el signo menos.';
      case 'cero': return p.campo === 'horas' ? 'Escriba las horas de trabajo al día: no pueden ser cero, así no hay entre qué dividir.'
        : p.campo === 'dias' ? 'Escriba cuántos días a la semana va: no puede ser cero.'
        : 'Escriba el sueldo del mes: no puede ser cero.';
      case 'mucho': return 'Lo más que cabe es ' + c.cabe(miles(tope(p.campo))) + '. Revise ' + c.el + '.';
      case 'dia-largo': return 'Las horas de trabajo y de viaje suman más de ' + MAX.horasDia + ' en un día. Revise las dos.';
      case 'decimales': return c.nombre + ' lleva ' + MAX.decimales + ' decimales como mucho, como 8.50.';
      default: return 'Ese número es demasiado grande. Revise ' + c.el + '.';
    }
  };

  /** El aviso de un trabajo que no se puede calcular, en una frase. */
  P.aviso = function (r) {
    var ps = (r && r.problemas) || [];
    if (!ps.length) return '';
    if (r.estado === 'incompleto') {
      var nombres = ps.map(function (p) { return DE[p.campo].el; });
      var plural = nombres.length > 1 || DE[ps[0].campo].plural;
      var cero = ps.some(function (p) { return p.campo === 'pasaje' || p.campo === 'viaje'; }) ? ' Si va caminando o trabaja cerca, escriba 0 en el pasaje o en el viaje.' : '';
      return (plural ? 'Faltan ' : 'Falta ') + nombres.join(', ').replace(/, ([^,]*)$/, ' y $1') + ' para hacer la cuenta.' + cero;
    }
    return ps.filter(function (p) { return p.tipo !== 'falta'; }).map(P.mensaje).join(' ');
  };

  /* ---------- La cuenta de un trabajo ---------- */
  /** Un trabajo, tal como lo escribió la persona (cada campo, un texto) → su estado y, si está listo, sus números:
        estado      'vacio' (nada escrito), 'incompleto' (falta algo), 'error' (algo no sirve) o 'listo'
        problemas   [{ campo, tipo }]: falta, no-es-numero, negativo, cero, mucho, decimales, grande, dia-largo
      Si está listo (todo en enteros):
        diasMes                          diezmilésimas de día (26 días = 260000)
        sueldo, pasajes, neto            céntimos
        horasFuera, horasViaje           centésimas de hora
        porHora                          céntimos por hora fuera de casa, o null si el neto no es positivo
        sinNada                          true si el neto es cero o menos */
  P.trabajo = function (e) {
    e = e || {};
    var v = {}, problemas = [], escritos = 0;
    CAMPOS.forEach(function (c) {
      var x = leer(e[c.k], c.dinero);
      if (x.vacio) { problemas.push({ campo: c.k, tipo: 'falta' }); return; }
      escritos += 1;
      if (x.error) { problemas.push({ campo: c.k, tipo: x.error }); return; }
      if (c.positivo && x.valor.n === CERO) problemas.push({ campo: c.k, tipo: 'cero' });
      else if (compara(x.valor, entero(c.tope)) > 0) problemas.push({ campo: c.k, tipo: 'mucho' });
      v[c.k] = x.valor;
    });
    if (escritos === 0) return { estado: 'vacio', problemas: [] };
    if (v.horas && v.viaje && !problemas.some(function (p) { return p.campo === 'horas' || p.campo === 'viaje'; }) &&
        compara(suma(v.horas, v.viaje), entero(MAX.horasDia)) > 0) {
      problemas.push({ campo: 'viaje', tipo: 'dia-largo' });
    }
    if (problemas.length) {
      // Lo mal escrito va primero: es lo que hay que corregir antes de completar lo demás.
      var malos = problemas.filter(function (p) { return p.tipo !== 'falta'; });
      return malos.length ? { estado: 'error', problemas: malos.concat(problemas.filter(function (p) { return p.tipo === 'falta'; })) }
        : { estado: 'incompleto', problemas: problemas };
    }

    var cien = entero(100);
    var diasMes = entre(por(v.dias, entero(SEMANAS)), entero(MESES));
    var sueldo = por(v.sueldo, cien);
    var pasajes = por(por(v.pasaje, cien), diasMes);
    var neto = resta(sueldo, pasajes);
    var horasViaje = por(v.viaje, diasMes);
    var horasFuera = por(suma(v.horas, v.viaje), diasMes);
    var sinNada = neto.n <= CERO;
    var r = {
      estado: 'listo', problemas: [],
      diasMes: redondea(diasMes, 10000),
      sueldo: redondea(sueldo, 1), pasajes: redondea(pasajes, 1), neto: redondea(neto, 1),
      horasFuera: redondea(horasFuera, 100), horasViaje: redondea(horasViaje, 100),
      porHora: sinNada ? null : redondea(entre(neto, horasFuera), 1),
      sinNada: sinNada
    };
    // Los números exactos, para comparar sin redondear antes de tiempo. No se ven en la lista.
    Object.defineProperty(r, '_exacto', { value: { neto: neto, horas: horasFuera, porHora: entre(neto, horasFuera) }, enumerable: false });
    return r;
  };

  /* ---------- Dos trabajos ---------- */
  /** Cuál deja más por cada hora fuera de casa ('a', 'b' o null si empatan), por cuánto (céntimos por hora,
      siempre positivo) y cuánto más le queda al mes con el segundo (céntimos; negativo si le queda menos).
      Si en alguno no queda nada, no hay «por hora» que comparar: `sinPorHora` dice en cuál ('a', 'b' o 'ambos').
      `casi`: no son iguales, pero se ven iguales en las dos tarjetas o la diferencia no llega a un céntimo. */
  P.comparar = function (a, b) {
    var alMes = redondea(resta(b._exacto.neto, a._exacto.neto), 1);
    if (a.sinNada || b.sinNada) return { sinPorHora: a.sinNada && b.sinNada ? 'ambos' : a.sinNada ? 'a' : 'b', masPorHora: null, porHora: null, alMes: alMes };
    var c = compara(b._exacto.porHora, a._exacto.porHora);
    var dif = resta(b._exacto.porHora, a._exacto.porHora);
    if (dif.n < CERO) dif = { n: -dif.n, d: dif.d };
    var porHora = redondea(dif, 1);
    return { masPorHora: c > 0 ? 'b' : c < 0 ? 'a' : null, porHora: porHora, casi: c !== 0 && (porHora === 0 || a.porHora === b.porHora), alMes: alMes };
  };

  /** La comparación en una frase, sin decir cuál aceptar. */
  P.comparacionEnPalabras = function (x, y, c) {
    if (c.sinPorHora === 'ambos') {
      return 'En ninguno de los dos le queda nada después de pasajes.' +
        (c.alMes === 0 ? '' : ' Con el trabajo ' + (c.alMes > 0 ? y : x) + ' pondría ' + M.soles(Math.abs(c.alMes)) + ' menos de su bolsillo al mes.');
    }
    var hora = c.sinPorHora ? 'En el trabajo ' + (c.sinPorHora === 'a' ? x : y) + ' no le queda nada, así que no hay cuánto comparar por hora.'
      : c.masPorHora === null ? 'Los dos le dejan lo mismo por cada hora fuera de casa.'
      : c.casi ? 'Por cada hora fuera de casa, los dos le dejan casi lo mismo.'
      : 'El trabajo ' + (c.masPorHora === 'a' ? x : y) + ' le deja ' + M.soles(c.porHora) + ' más por cada hora fuera de casa.';
    var mes = c.alMes === 0 ? ' Al mes, los dos le dejan lo mismo después de pasajes.'
      : ' Al mes, después de pasajes, el trabajo ' + y + ' le deja ' + M.soles(Math.abs(c.alMes)) + (c.alMes > 0 ? ' más' : ' menos') + ' que el ' + x + '.';
    return hora + mes;
  };

  /** Lo que se explica cuando no queda nada que dividir. */
  P.sinNada = function (letra, r) {
    return 'En el trabajo ' + letra + ', ' + (r.neto < 0
      ? 'los pasajes del mes son más que el sueldo: pondría ' + M.soles(-r.neto) + ' de su bolsillo cada mes por ir a trabajar.'
      : 'los pasajes del mes se llevan todo el sueldo: no le queda nada.');
  };

  /* ---------- Escribir lo que sale ---------- */
  /** 119200 → «S/ 1,192.00»; −6000 → «− S/ 60.00». */
  P.soles = function (c) { return c < 0 ? '\u2212 ' + M.soles(-c) : M.soles(c); };
  /** 28600 (centésimas) → «286.00». */
  P.horas = function (centesimas) { return M.numero(centesimas); };

  /** El resumen de los trabajos listos, para WhatsApp o para imprimir, en la voz de quien lo manda.
      `listos`: [{ letra, r }]. El enlace de la herramienta va en la última línea. */
  P.resumen = function (listos, enlace) {
    var lineas = ['Hice la cuenta de lo que me queda si voy hasta allá:', ''];
    listos.forEach(function (o) {
      var r = o.r;
      lineas.push('Trabajo ' + o.letra + ': ' + (r.neto < 0 ? 'pongo ' + M.soles(-r.neto) + ' al mes de mi bolsillo' : 'me quedan ' + M.soles(r.neto) + ' al mes después de pasajes') +
        ', paso ' + P.horas(r.horasFuera) + ' horas al mes fuera de casa y ' +
        (r.porHora == null ? 'no me queda nada por hora.' : 'gano ' + M.soles(r.porHora) + ' por cada hora fuera de casa.'));
    });
    if (listos.length > 1) {
      lineas.push('', 'Diferencia: ' + P.comparacionEnPalabras(listos[0].letra, listos[1].letra, P.comparar(listos[0].r, listos[1].r)));
    }
    lineas.push('', 'Son los números que escribí. Haga su cuenta aquí: ' + enlace);
    return lineas.join('\n');
  };

  /** El enlace que abre WhatsApp con el resumen y sin número: la persona elige a quién se lo manda. */
  P.enlaceWhatsapp = function (texto) { return D.compartir.abre + encodeURIComponent(texto); };

  raiz.CoddvisorIrHastaAlla = P;
})(window);
