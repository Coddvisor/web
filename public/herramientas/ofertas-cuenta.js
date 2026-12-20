/* Coddvisor, herramientas: la cuenta de «Compare dos ofertas de trabajo», en UN solo lugar.

   Es la cuenta de la ficha 5 (A10) de arquitectura/talento/contenidos/herramientas-gratuitas.md. Con lo que
   la persona escribe de cada oferta:

     S sueldo del mes     d días a la semana     W horas a la semana
     p pasaje por día     m minutos de viaje por día     c comida por día     o otros por mes (+ ayuda, − gasto)

   calcula, con fracciones exactas y UN solo redondeo al final, mitad hacia arriba:

     días_mes      = d × semanas ÷ meses
     neto          = S − días_mes × (p + c) + o
     horas_trabajo = W × semanas ÷ meses
     horas_viaje   = días_mes × m ÷ minutos_por_hora
     hora_real     = neto ÷ (horas_trabajo + horas_viaje)

   Las semanas y los meses (52 ÷ 12) y los minutos de la hora no están escritos aquí: llegan de
   src/datos/ofertas.ts por window.CODDVISOR_OFERTAS, donde tienen su nombre. La página también lo dice con
   ese dato. Sin él, o sin montos.js, esta cuenta no se registra y la pantalla dice «No cargó la cuenta».

   Promete:
   - Nada de flotantes: lo escrito se lee como fracción exacta (BigInt), se opera con fracciones y se
     redondea una sola vez, a céntimos (el dinero), a centésimas de hora (las horas) o a décimas de hora
     (la diferencia entre dos ofertas). Mitad hacia arriba, también en lo negativo: −0.5 es 0.
   - Lo que sale son números enteros: céntimos, centésimas de hora y diezmilésimas de día.
   - Una entrada que no sirve (vacía donde hace falta, negativa donde no cabe, días 0, horas 0, letras,
     demasiado grande) no calcula: dice cuál casillero y qué hacer, en palabras sencillas. Nunca NaN,
     Infinity ni «undefined».
   - Un neto que no es positivo se muestra y se explica: no hay hora real que dividir.
   - La cuenta no toca la página, no lee el reloj, no guarda nada y no habla con ningún servidor.
   - No dice cuál oferta elegir: da dos números de diferencia, nada más. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos, D = raiz.CODDVISOR_OFERTAS;
  if (!M || !D || !D.convencion || !D.maximo) return;
  var MAX = D.maximo;
  var P = {};
  var SEMANAS = BigInt(D.convencion.semanas), MESES = BigInt(D.convencion.meses), MIN_HORA = BigInt(D.minutosPorHora);
  var CERO = 0n, UNO = 1n;

  /* ---------- Fracciones exactas ---------- */
  function mcd(a, b) {
    if (a < CERO) a = -a;
    if (b < CERO) b = -b;
    while (b !== CERO) { var t = a % b; a = b; b = t; }
    return a;
  }
  /** n ÷ d, simplificada, con d > 0. */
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

  /** n ÷ d con `escala` decimales (1 = enteros, 100 = centésimas), redondeado una vez, mitad hacia arriba.
      Piso de (x + ½): −1.5 es −1 y 1.5 es 2. Devuelve un número entero. */
  P.redondear = function (n, d, escala) {
    return Number(piso(2n * n * escala + d, 2n * d));
  };
  function redondea(x, escala) { return P.redondear(x.n, x.d, BigInt(escala)); }

  /* ---------- Leer lo escrito ---------- */
  /** Lo escrito → { vacio: true } | { error } | { valor: fracción }. Se lee como lo escribe una persona:
      «1500.5», «1,500.50», «1500,50» y «S/ 1,500.50» son lo mismo; el signo puede ser «+», «-» o «−».
      `dinero`: hasta dos decimales (céntimos); si no, hasta dos decimales también, con otro aviso.
      `negativo`: si puede ser menor que cero. Un cero con signo («-0») es cero.
      Cuántas cifras enteras y cuántos decimales se leen: D.maximo.cifras y D.maximo.decimales. */
  function leer(texto, dinero, negativo) {
    var t = M.sinSimbolo(texto == null ? '' : texto);
    if (t === '') return { vacio: true };
    var signo = UNO;
    var s = /^([+\-\u2212])(.*)$/.exec(t);
    if (s) { if (s[1] !== '+') signo = -UNO; t = s[2]; }
    var d = /^(\d*)(?:\.(\d+))?$/.exec(M.conPunto(t));
    if (!d || (d[1] === '' && d[2] === undefined)) return { error: 'no-es-numero' };
    var entera = d[1] || '', decimal = d[2] || '';
    if (entera.length > MAX.cifras) return { error: 'grande' };
    if (decimal.length > MAX.decimales) return { error: dinero ? 'centimos' : 'decimales' };
    var n = BigInt((entera + decimal) || '0');
    if (n === CERO) signo = UNO;
    if (signo < CERO && !negativo) return { error: 'negativo' };
    return { valor: fr(signo * n, 10n ** BigInt(decimal.length)) };
  }

  /* Los casilleros, en el orden en que se piden. `requerido`: sin él no hay cuenta. `positivo`: no puede ser
     cero. `tope`: lo más que cabe, de src/datos/ofertas.ts. `cabe`: cómo se dice ese tope en el aviso (lo que
     va antes y después de la cifra). Los vacíos que no se piden cuentan como cero. */
  var SOLES_MES = { antes: 'S/ ', despues: ' al mes' }, SOLES_DIA = { antes: 'S/ ', despues: ' por día' };
  var CAMPOS = [
    { k: 'sueldo', dinero: true, requerido: true, tope: MAX.dineroMes, cabe: SOLES_MES },
    { k: 'dias', requerido: true, positivo: true, tope: MAX.diasSemana, cabe: { antes: '', despues: ' días a la semana' } },
    { k: 'horas', requerido: true, positivo: true, tope: MAX.horasSemana, cabe: { antes: '', despues: ' horas a la semana' } },
    { k: 'pasaje', dinero: true, tope: MAX.dineroDia, cabe: SOLES_DIA },
    { k: 'viaje', tope: MAX.minutosDia, cabe: { antes: '', despues: ' minutos de viaje por día' } },
    { k: 'comida', dinero: true, tope: MAX.dineroDia, cabe: SOLES_DIA },
    { k: 'otros', dinero: true, negativo: true, tope: MAX.dineroMes, cabe: SOLES_MES }
  ];

  /* ---------- Las palabras ---------- */
  var DE = {
    sueldo: { el: 'el sueldo del mes', nombre: 'El sueldo del mes' },
    dias: { el: 'los días a la semana', nombre: 'Los días a la semana', plural: true },
    horas: { el: 'las horas a la semana', nombre: 'Las horas a la semana', plural: true },
    pasaje: { el: 'el pasaje de cada día', nombre: 'El pasaje de cada día' },
    viaje: { el: 'los minutos de viaje de cada día', nombre: 'Los minutos de viaje de cada día' },
    comida: { el: 'la comida de cada día', nombre: 'La comida de cada día' },
    otros: { el: 'lo que escribió en «otros»', nombre: 'Lo que escribió en «otros»' }
  };
  /** Una cifra con su separador de miles: 1440 → «1,440». */
  function miles(n) { return n.toLocaleString('en-US'); }
  /** Lo más que cabe en un casillero, dicho con el tope del dato: «S/ 1,000,000 al mes», «7 días a la semana». */
  function loQueCabe(campo) {
    var c = CAMPOS.filter(function (x) { return x.k === campo; })[0];
    return c ? c.cabe.antes + miles(c.tope) + c.cabe.despues : null;
  }
  /** «2 decimales», «un decimal»: los que se leen, según el dato. */
  function decimalesEnPalabras() { return MAX.decimales === 1 ? 'un decimal' : MAX.decimales + ' decimales'; }
  /** Un monto con esos decimales, como ejemplo del aviso: 6.50 con dos, 6.5 con uno. */
  function ejemploDeMonto() { return MAX.decimales < 1 ? '6' : '6.5' + '0'.repeat(MAX.decimales - 1); }
  /** El aviso de un casillero que no sirve, en palabras sencillas. */
  P.mensaje = function (p) {
    var c = DE[p.campo] || DE.sueldo;
    switch (p.tipo) {
      case 'falta': return (c.plural ? 'Faltan ' : 'Falta ') + c.el + '. Escríbalo para hacer la cuenta.';
      case 'no-es-numero': return 'Escriba ' + c.el + ' solo con números, como 1500 o 1,500.50.';
      case 'negativo': return c.nombre + ' no puede ser negativo. Escriba el número sin el signo menos.';
      case 'cero': return p.campo === 'dias'
        ? 'Escriba cuántos días a la semana va: no puede ser cero.'
        : 'Escriba cuántas horas a la semana trabaja: no puede ser cero.';
      case 'mucho': return 'Lo más que cabe es ' + (loQueCabe(p.campo) || loQueCabe('sueldo')) + '. Revise ' + c.el + '.';
      case 'centimos': return c.nombre + ' lleva ' + decimalesEnPalabras() + ' como mucho, como ' + ejemploDeMonto() + '.';
      case 'decimales': return c.nombre + ' lleva ' + decimalesEnPalabras() + ' como mucho, como 44.5.';
      default: return 'Ese número es demasiado grande. Revise ' + c.el + '.';
    }
  };


  /** El aviso de una oferta que no se puede calcular, en una frase: lo que falta, o lo que está mal escrito. */
  P.avisoDeOferta = function (r) {
    var ps = r.problemas || [];
    if (r.estado === 'incompleta') {
      var nombres = ps.map(function (p) { return (DE[p.campo] || DE.sueldo).el; });
      var plural = nombres.length > 1 || (DE[ps[0].campo] || {}).plural;
      return (plural ? 'Faltan ' : 'Falta ') + nombres.join(' y ') + ' para hacer la cuenta de esta oferta.';
    }
    return ps.map(P.mensaje).join(' ');
  };

  /** Lo que dejó vacío y cuenta como cero, en una frase. null si no dejó vacío el pasaje, el viaje ni la comida
      («otros» vacío es un cero que no sorprende a nadie). */
  P.vaciosEnPalabras = function (letra, vacios) {
    var dichos = (vacios || []).filter(function (k) { return k !== 'otros'; }).map(function (k) { return DE[k].el; });
    if (!dichos.length) return null;
    return 'En la oferta ' + letra + ', lo que dejó vacío (' + dichos.join(', ').replace(/, ([^,]*)$/, ' y $1') + ') cuenta como cero.';
  };

  /* ---------- La cuenta de una oferta ---------- */
  /** Una oferta, tal como la escribió la persona (cada campo, un texto) → su estado y, si está lista, sus números:
        estado       'vacia' (ningún casillero escrito), 'incompleta' (le faltan sueldo, días u horas),
                     'error' (algo no sirve) o 'lista'
        problemas    [{ campo, tipo }]: falta, no-es-numero, negativo, cero, mucho, centimos, decimales, grande
        vacios       los casilleros de pasaje, viaje, comida y otros que dejó vacíos: cuentan como cero
      Y, si está lista (todo en enteros):
        diasMes      diezmilésimas de día (26 días = 260000)
        sueldo, gasto (pasaje y comida del mes), otros, neto     céntimos
        horasTrabajo, horasViaje, horas                          centésimas de hora
        horaReal     céntimos por hora, o null si no le queda nada (neto de cero o menos)
        sinNada      true si el neto no es positivo */
  P.oferta = function (e) {
    e = e || {};
    var leidos = {}, problemas = [], escritos = 0, vacios = [];
    CAMPOS.forEach(function (c) {
      var x = leer(e[c.k], c.dinero, c.negativo);
      if (x.vacio) {
        if (c.requerido) problemas.push({ campo: c.k, tipo: 'falta' });
        else vacios.push(c.k);
        leidos[c.k] = entero(0);
        return;
      }
      escritos += 1;
      if (x.error) { problemas.push({ campo: c.k, tipo: x.error }); return; }
      var v = x.valor, abs = { n: v.n < CERO ? -v.n : v.n, d: v.d };
      if (c.positivo && v.n === CERO) problemas.push({ campo: c.k, tipo: 'cero' });
      else if (abs.n > BigInt(c.tope) * abs.d) problemas.push({ campo: c.k, tipo: 'mucho' });
      leidos[c.k] = v;
    });
    if (escritos === 0) return { estado: 'vacia', problemas: [], vacios: [] };
    if (problemas.length) {
      return { estado: problemas.some(function (p) { return p.tipo !== 'falta'; }) ? 'error' : 'incompleta', problemas: problemas, vacios: vacios };
    }

    var centimos = entero(100);
    var diasMes = entre(por(leidos.dias, entero(SEMANAS)), entero(MESES));
    var gasto = por(diasMes, por(suma(leidos.pasaje, leidos.comida), centimos));
    var otros = por(leidos.otros, centimos);
    var neto = suma(resta(por(leidos.sueldo, centimos), gasto), otros);
    var horasTrabajo = entre(por(leidos.horas, entero(SEMANAS)), entero(MESES));
    var horasViaje = entre(por(diasMes, leidos.viaje), entero(MIN_HORA));
    var horas = suma(horasTrabajo, horasViaje);
    var sinNada = neto.n <= CERO;

    var r = {
      estado: 'lista', problemas: [], vacios: vacios,
      diasMes: redondea(diasMes, 10000),
      sueldo: redondea(por(leidos.sueldo, centimos), 1), gasto: redondea(gasto, 1), otros: redondea(otros, 1), neto: redondea(neto, 1),
      horasTrabajo: redondea(horasTrabajo, 100), horasViaje: redondea(horasViaje, 100), horas: redondea(horas, 100),
      horaReal: sinNada ? null : redondea(entre(neto, horas), 1),
      sinNada: sinNada
    };
    // Los números exactos, para comparar dos ofertas sin redondear antes de tiempo. No se ven en la lista de la oferta.
    Object.defineProperty(r, '_exacto', { value: { neto: neto, horas: horas }, enumerable: false });
    return r;
  };

  /* ---------- Dos ofertas, frente a frente ---------- */
  /** Cómo está `y` respecto de `x`, con dos números: cuánto más (o menos) le queda al mes (céntimos) y cuántas
      horas más (o menos) pasa entre trabajo y viaje (décimas de hora). Sale de los números exactos y se redondea
      una vez. Positivo: `y` le deja más o le toma más horas. */
  P.diferencia = function (x, y) {
    return { neto: redondea(resta(y._exacto.neto, x._exacto.neto), 1), horas: redondea(resta(y._exacto.horas, x._exacto.horas), 10) };
  };

  /* ---------- Escribir lo que sale ---------- */
  /** 113600 → «S/ 1,136.00»; −22000 → «− S/ 220.00». */
  P.soles = function (c) { return c < 0 ? '\u2212 ' + M.soles(-c) : M.soles(c); };
  /** 24700 (centésimas) → «247.00». */
  P.horasEn = function (centesimas) { return M.numero(centesimas); };
  /** 628 (décimas) → «62.8». */
  function decimas(t) { t = Math.abs(t); return Math.floor(t / 10) + '.' + (t % 10); }

  function conMasMenos(cifra, mas, menos, igual) { return cifra > 0 ? mas : cifra < 0 ? menos : igual; }
  /** La diferencia de `y` contra `x`, en una frase con los dos números, sin decir cuál elegir. */
  P.diferenciaEnPalabras = function (x, y, dif) {
    var queda = dif.neto === 0 ? 'le deja lo mismo al mes' : 'le deja ' + M.soles(Math.abs(dif.neto)) + conMasMenos(dif.neto, ' más', ' menos') + ' al mes';
    var tiempo = dif.horas === 0 ? 'le toma las mismas horas entre trabajo y viaje'
      : 'le toma ' + decimas(dif.horas) + ' horas' + conMasMenos(dif.horas, ' más', ' menos') + ' entre trabajo y viaje';
    return 'La oferta ' + y + ', comparada con la ' + x + ', ' + queda + ' y ' + tiempo + '.';
  };

  /** Lo que se explica cuando no queda nada que dividir por hora. */
  P.sinNada = function (letra, r) {
    return 'En la oferta ' + letra + ', ' + (r.neto < 0
      ? 'lo que se le va en pasaje, comida y otros gastos es más que el sueldo: al mes pone S/ ' + M.numero(-r.neto) + ' de su bolsillo y no le queda nada por hora.'
      : 'entre pasaje, comida y otros gastos se va todo el sueldo: no le queda nada por hora.');
  };

  /** El resumen de las ofertas listas, para mandarlo por WhatsApp, con el enlace a la herramienta en la línea de abajo.
      `listas`: [{ letra, r }], con r de P.oferta. En la voz de quien lo manda. */
  P.resumen = function (listas, enlace) {
    var lineas = ['Comparé mis ofertas de trabajo con lo que me queda de verdad:', ''];
    listas.forEach(function (o) {
      var r = o.r;
      lineas.push('Oferta ' + o.letra + ': ' + (r.neto < 0 ? 'pongo ' + M.soles(-r.neto) + ' al mes de mi bolsillo' : 'me quedan ' + M.soles(r.neto) + ' al mes') +
        ' y paso ' + P.horasEn(r.horas) + ' horas entre trabajo y viaje. ' +
        (r.horaReal == null ? 'No me queda nada por hora.' : 'Mi hora real vale ' + M.soles(r.horaReal) + '.'));
    });
    if (listas.length > 1) {
      lineas.push('');
      var base = listas[0];
      listas.slice(1).forEach(function (o) {
        var dif = P.diferencia(base.r, o.r);
        lineas.push('Diferencia: la ' + o.letra + ' me deja ' + (dif.neto === 0 ? 'lo mismo' : M.soles(Math.abs(dif.neto)) + conMasMenos(dif.neto, ' más', ' menos')) + ' al mes que la ' + base.letra +
          ' y me toma ' + (dif.horas === 0 ? 'las mismas horas' : decimas(dif.horas) + ' horas' + conMasMenos(dif.horas, ' más', ' menos')) + '.');
      });
    }
    lineas.push('', 'Son los números que escribí. Haga su cuenta aquí: ' + enlace);
    return lineas.join('\n');
  };

  /** El enlace que abre WhatsApp con el resumen escrito y sin número: la persona elige a quién se lo manda. */
  P.enlaceWhatsapp = function (texto) { return D.compartir.abre + encodeURIComponent(texto); };

  raiz.CoddvisorOfertas = P;
})(window);
