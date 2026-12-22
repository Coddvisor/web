/* Coddvisor, herramientas gratis: la cuenta del precio de venta y el margen, en UN solo lugar.

   Es la cuenta del paso 3 de la guía «Cómo ponerle precio a lo que vende» (src/articulos/poner-precio.md),
   el bloque entre las marcas precio-y-margen:

     Para que le deje un % del precio:   precio = costo ÷ ((100 − ese %) ÷ 100)
     Si le suma un % al costo:           precio = costo × ((100 + ese %) ÷ 100)
     Lo que le deja:                     precio sin IGV − costo
     Margen (del precio):                lo que le deja ÷ precio sin IGV
     Recargo (sobre el costo):           lo que le deja ÷ costo

   Y redondea para arriba, como pide la guía: al céntimo, para que nunca deje menos de lo pedido, y
   después a los 10 céntimos, el precio del letrero, fácil de dar vuelto.

   Lo que no es suyo se toma de otras cuentas, sin copia:
   - El IGV, de igv-cuenta.js (CoddvisorIgv): la tasa del año de la venta, que llega como dato, y cómo se
     separa o se suma al céntimo. Las tasas viven en src/datos/igv.ts.
   - Cómo se lee un monto (con «+», el «S/» y la coma decimal) y cómo se escribe un porcentaje, de
     cuanto-gano-cuenta.js (CoddvisorGanancia), que a su vez lee con montos.js y cuenta-del-dia.js.
   Por eso la página carga montos.js, cuenta-del-dia.js, cuanto-gano-cuenta.js, igv-cuenta.js y esta, en
   ese orden. Sin alguno, esta cuenta no se registra y la pantalla dice «No cargó la cuenta».

   Promete:
   - Montos en céntimos y porcentajes en centésimas de punto (25 % = 2500), con números enteros. Lo que
     sale en porcentaje sale en décimas (217 es 21.7 %), como en la ganancia del mes.
   - Un casillero vacío es null y lo que no es un número es NaN: la cuenta no sale a medias.
   - No toca la página y no lee el reloj: el año llega como dato.
   - Las pruebas (pruebas/precio-y-margen.test.mjs) corren con ella los ejemplos de la guía y guardan la
     huella de su paso 3: si la guía cambia, esta se mira en el mismo cambio. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos, G = raiz.CoddvisorGanancia, I = raiz.CoddvisorIgv;
  if (!M || !G || !I) return;
  var P = {};

  /* ---------- Leer lo escrito ---------- */
  /** Un monto → céntimos; vacío → null; lo que no es un monto → NaN. El de la ganancia del mes. */
  P.monto = G.monto;
  /** Un porcentaje → centésimas de punto: «30», «30 %» y «22,5». Vacío → null; lo demás, NaN. Se lee
      como los montos (30 son 3000 centésimas, como 30 soles son 3000 céntimos), pero sin punto de
      miles (G.cifra). */
  P.porcentaje = function (texto) {
    return G.cifra(String(texto == null ? '' : texto).replace(/%\s*$/, ''));
  };
  /** 217 → «21.7 %». La de la ganancia del mes. */
  P.porciento = G.porciento;

  /* a ÷ b, redondeado para arriba, con a ≥ 0 y b > 0 enteros. */
  function arriba(a, b) { return Math.floor((a + b - 1) / b); }
  /* a ÷ b, al entero más cercano, en décimas: lo que deja, como porcentaje. */
  function decimas(a, b) {
    var q = Math.round(Math.abs(a) * 1000 / b);
    return a < 0 && q ? -q : q;
  }
  /* El margen, lo que deja ÷ el precio, en décimas. Mientras haya costo, una parte del precio lo paga:
     el margen nunca llega a 100 %, aunque al redondear lo pareciera. Se muestra 99.9 %. */
  function margenDe(queda, precio) {
    var m = decimas(queda, precio);
    return queda < precio && m >= 1000 ? 999 : m;
  }
  function escrito(x) { return x != null; }
  function malo(x) { return Number.isNaN(x); }

  /* Precio sin IGV → { base, igv, total }, con la cuenta del IGV. Sin tasa, todo es suyo. */
  function conIgv(base, tasa) { var x = I.cuenta({ monto: base, incluye: false, tasa: tasa }); return { base: x.base, igv: x.igv, total: x.total }; }
  /* Precio del letrero → { base, igv, total }: lo suyo, sin el IGV. */
  function delLetrero(total, tasa) { var x = I.cuenta({ monto: total, incluye: true, tasa: tasa }); return { base: x.base, igv: x.igv, total: x.total }; }

  /* La cuenta. Recibe:
       costo     lo que le cuesta cada uno, en céntimos
       extra     el transporte o el empaque de cada uno, si quiere (céntimos)
       modo      'margen': quiere que le deje pct del precio; 'recargo': le suma pct al costo;
                 'precio': ya tiene su precio y quiere saber cuánto le deja
       pct       el porcentaje, en centésimas de punto (margen y recargo)
       precio    el precio que cobra, el del letrero: con el IGV si lo cobra (modo precio)
       igv       'no' (no cobra IGV, como en el Nuevo RUS), 'general' o 'especial' (restaurantes,
                 hoteles y alojamientos mype)
       anio      el año de la venta: de él sale la tasa
     Devuelve el estado y, si está 'listo', los montos. */
  P.cuenta = function (d) {
    var tasas = I.tasas(d.anio);
    var tasa = I.tasa(tasas, d.igv === 'no' ? 'rus' : d.igv);
    var conPrecio = d.modo === 'precio';
    var r = {
      estado: 'listo', modo: d.modo, conocido: tasas.conocido, especial: !!tasas.especial,
      tasa: tasa ? tasa.igv + tasa.ipm : 0, costo: null, exacto: null, exactoConIgv: null,
      base: null, igv: null, total: null, leQueda: null, margen: null, recargo: null, comun: null
    };
    var usados = [d.costo, d.extra, conPrecio ? d.precio : d.pct];
    var costo = escrito(d.costo) || escrito(d.extra) ? (d.costo || 0) + (d.extra || 0) : null;

    if (usados.some(malo)) r.estado = 'no-es-monto';
    else if (!usados.some(escrito)) r.estado = 'vacio';
    else if (!escrito(d.costo)) r.estado = 'falta-costo';
    else if (conPrecio && !d.precio) r.estado = 'falta-precio';
    else if (!conPrecio && !escrito(d.pct)) r.estado = 'falta-pct';
    // Ningún precio deja el 100 % o más del precio: una parte siempre paga lo que le costó.
    else if (d.modo === 'margen' && d.pct >= 10000) r.estado = 'imposible';
    // Con costo cero, cualquier precio deja el 100 %: no hay precio que sacar.
    else if (!conPrecio && costo === 0) r.estado = 'sin-costo';
    if (r.estado !== 'listo') return r;
    r.costo = costo;

    var x;
    if (conPrecio) {
      x = delLetrero(d.precio, tasa);
    } else {
      r.exacto = d.modo === 'margen' ? arriba(costo * 10000, 10000 - d.pct) : arriba(costo * (10000 + d.pct), 10000);
      r.exactoConIgv = conIgv(r.exacto, tasa).total;
      // El precio del letrero: los 10 céntimos de arriba. Lo suyo sale de ese precio, sin el IGV.
      x = delLetrero(arriba(r.exactoConIgv, 10) * 10, tasa);
    }
    r.base = x.base; r.igv = x.igv; r.total = x.total;
    r.leQueda = r.base - costo;
    r.margen = margenDe(r.leQueda, r.base);
    r.recargo = costo > 0 ? decimas(r.leQueda, costo) : null;

    // El error que no se ve: confundir el % del precio con el % sobre el costo. Sin IGV, al céntimo.
    // Solo se avisa si sumarle ese % al costo deja menos del % pedido. Con un % muy chico, el redondeo
    // al céntimo puede dejar más, y entonces no hay error que avisar.
    if (!conPrecio && d.pct > 0) {
      var sumado = d.modo === 'margen' ? arriba(costo * (10000 + d.pct), 10000) : r.exacto;
      if ((sumado - costo) * 10000 < d.pct * sumado) {
        r.comun = { pct: d.pct, margen: margenDe(sumado - costo, sumado),
          precio: d.modo === 'margen' ? sumado : (d.pct < 10000 ? arriba(costo * 10000, 10000 - d.pct) : null) };
      }
    }
    return r;
  };

  /* El resultado en palabras. «e» es el color: cuadra (le deja), venta (ni gana ni pierde), sobra (pierde
     o hay algo que revisar, en ámbar) o vacio. */
  P.veredicto = function (r) {
    switch (r.estado) {
      case 'no-es-monto': return { e: 'sobra', v: 'Revise un casillero', l: 'Escriba solo números, sin signo menos, como 18.50 o 30.', monto: null };
      case 'vacio': return { e: 'vacio', v: 'Escriba lo que le cuesta', l: 'Cuando escriba lo que le cuesta y cuánto quiere ganar, aquí verá a cuánto venderlo.', monto: null };
      case 'falta-costo': return { e: 'vacio', v: 'Falta lo que le cuesta', l: 'Escriba lo que pagó por cada uno (paso 1).', monto: null };
      case 'falta-pct': return { e: 'vacio', v: 'Falta el porcentaje', l: r.modo === 'margen' ? 'Escriba cuánto quiere que le deje cada venta, como 30.' : 'Escriba cuánto quiere sumarle a lo que le cuesta, como 30.', monto: null };
      case 'falta-precio': return { e: 'vacio', v: 'Falta su precio', l: 'Escriba el precio que cobra, el del letrero.', monto: null };
      case 'imposible': return { e: 'sobra', v: 'Ese margen no existe', l: 'Ningún precio le deja el 100 % o más: una parte siempre paga lo que le costó. Escriba un número menor que 100.', monto: null };
      case 'sin-costo': return { e: 'vacio', v: 'Escriba lo que le cuesta', l: 'Con un costo de cero, cualquier precio le deja el 100 %. Escriba lo que pagó, aunque sea poco.', monto: null };
    }
    var queda = r.tasa ? ' De cada venta, ' + M.soles(r.igv) + ' es IGV.' : '';
    if (r.modo !== 'precio') {
      // Con 0 %, el precio solo recupera lo que le costó: se ve igual que un precio que no deja nada.
      return { e: r.leQueda > 0 ? 'cuadra' : 'venta', v: 'Cobre ' + M.soles(r.total), monto: r.total, l: r.leQueda > 0
        ? 'Le deja ' + M.soles(r.leQueda) + ' por cada uno, el ' + P.porciento(r.margen) + ' de su precio.' + queda
        : 'No le deja nada: solo recupera lo que le costó.' + queda };
    }
    if (r.leQueda > 0) return { e: 'cuadra', v: 'Le deja ' + M.soles(r.leQueda) + ' por cada uno', monto: r.leQueda,
      l: 'Es el ' + P.porciento(r.margen) + ' de su precio' + (r.tasa ? ' sin IGV.' : '.') + queda };
    if (r.leQueda === 0) return { e: 'venta', v: 'No le deja nada', monto: 0, l: 'Su precio solo paga lo que le cuesta. Los gastos del negocio salen de otro lado.' };
    return { e: 'sobra', v: 'Pierde ' + M.soles(-r.leQueda) + ' en cada uno', monto: r.leQueda,
      l: 'Su precio no paga lo que le cuesta. Súbalo o busque comprar más barato.' };
  };

  /* El error común, en palabras. null si no aplica. */
  P.comun = function (r) {
    var c = r.estado === 'listo' && r.comun;
    if (!c) return null;
    var pct = I.pct(c.pct);
    var sin = r.tasa ? ' sin IGV' : '';
    if (r.modo === 'margen') {
      return 'Si le suma ' + pct + ' a lo que le cuesta, cobra ' + M.soles(c.precio) + sin + ' y le deja ' + P.porciento(c.margen) + ', no ' + pct + '.';
    }
    return 'Sumarle ' + pct + ' a lo que le cuesta le deja ' + P.porciento(c.margen) + ' del precio, no ' + pct + '.' +
      (c.precio == null ? '' : ' Para que le deje ' + pct + ', cobre ' + M.soles(c.precio) + sin + '.');
  };

  raiz.CoddvisorPrecio = P;
})(window);
