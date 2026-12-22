/* Coddvisor, herramientas gratis: la cuenta del mes, en UN solo lugar.

   Es la cuenta del mes de la guía «¿Cuánto gana de verdad su negocio?» (src/articulos/cuanto-gana.md),
   la que se hace al terminar el mes con los totales del cuaderno:

     Ganancia del mes            = lo que vendió − lo que le costó lo vendido − los gastos del negocio
     Lo que le costó lo vendido  = mercadería al empezar + lo que compró − mercadería al terminar
                                   − productos para la casa
     Lo que se llevaron a la casa (plata y productos) se compara después con la ganancia.

   Por qué no es la cuenta de cuenta-del-dia.js: esa saca la venta de UN día con la plata del cajón y del
   celular (la forma 1 de la guía) y cuadra el cajón. Esta recibe los totales del mes, ya sumados, y
   resta la mercadería y los gastos. Son dos fórmulas distintas de la misma guía; ninguna repite a la
   otra. Lo que sí es igual se toma de allá: cómo se lee lo escrito (C.centimos) y cómo se escriben los
   soles con su signo (C.soles), que a su vez salen de montos.js. Por eso la página carga montos.js,
   cuenta-del-dia.js y esta, en ese orden. Sin alguno, esta cuenta no se registra y la pantalla dice
   «No cargó la cuenta».

   Promete:
   - Todo monto entra y sale en céntimos (números enteros). Un casillero vacío es null: «no lo escribió»
     no es lo mismo que «escribió 0» (no vender nada en el mes es un 0). Lo que no es un monto es NaN, y
     la cuenta no sale hasta que se arregle: nunca se lee a medias.
   - No toca la página: recibe montos y devuelve montos, estados y lo que hay que decir.
   - Los porcentajes salen en décimas (217 es 21.7 %), redondeados al entero más cercano, sin decimales
     sueltos.
   - Las pruebas (pruebas/cuanto-gano.test.mjs) corren con ella el mes completo de la guía y guardan sus
     fórmulas: si la guía cambia, esta cambia en el mismo cambio. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos, C = raiz.CoddvisorCuentaDelDia;
  if (!M || !C) return;
  var G = {};

  /* Los grupos de gastos, en el orden en que se muestran: primero la mercadería que vendió, después
     cada gasto. Un gasto de un grupo que no está aquí va a «otros». */
  G.GRUPOS = ['mercaderia', 'local', 'equipo', 'servicios', 'transporte', 'cobros', 'impuestos', 'otros'];

  /* Lo escrito en un casillero → céntimos. Varios montos se suman con «+»: «120 + 40,50» es 160.50,
     como los recibos de un mes. Cada parte se lee con el lector de dinero de montos.js (M.dinero): acepta
     «S/», «S/.», la coma decimal y la de miles, y el punto de miles («1.500»). Vacío → null.
     Lo que no es un monto (letras, un «−» o un número que solo se entiende a medias, como «12 soles»)
     → NaN: no se adivina. «120 - 40» leído a medias sería 120, y «mil», 0; los dos cambian la cuenta
     sin que la persona lo note. Con NaN la cuenta pide revisar el casillero. */
  var UN_MONTO = /^(\d+(\.\d*)?|\.\d+)$/;
  function sumar(texto, leer) {
    var total = null;
    String(texto == null ? '' : texto).split('+').forEach(function (parte) {
      var s = M.sinSimbolo(parte);
      if (s === '') return;
      var n = leer(s);
      if (n === null) { total = NaN; return; }
      total = (total || 0) + Math.round(parseFloat(n) * 100);
    });
    return total;
  }
  G.monto = function (texto) { return sumar(texto, M.dinero); };
  /* Lo mismo para una cifra que NO es dinero (un porcentaje, en centésimas): ahí el punto siempre es
     decimal, y «33.333» no son treinta y tres mil. */
  G.cifra = function (texto) {
    return sumar(texto, function (s) { var n = M.conPunto(s); return UN_MONTO.test(n) ? n : null; });
  };
  /* ¿Lo escrito en el casillero se entiende? Vacío también se entiende: es «no lo escribió». */
  G.esMonto = function (c) { return !Number.isNaN(c); };

  // Los casilleros que no son gastos, con su nombre en la cuenta.
  var CASILLEROS = ['vendio', 'costo', 'inicio', 'compras', 'fin', 'casaPlata', 'casaProductos'];
  function cero(x) { return x == null ? 0 : x; }
  function lleno(x) { return x != null; }
  /* a ÷ b redondeado al entero más cercano, con b > 0. El signo se pone después para que −0.5 y 0.5
     redondeen igual. */
  function dividir(a, b) {
    var q = Math.round(Math.abs(a) / b);
    return a < 0 && q ? -q : q;
  }

  /* La cuenta. Recibe, en céntimos (null si está vacío, NaN si lo escrito no es un monto):
       vendio                       lo que vendió en el mes, cobrado o fiado
       modo                         'conteo': el costo sale de lo que compró y de los conteos;
                                    'directo': la persona sabe lo que le costó lo que vendió (costo)
       inicio, compras, fin         la mercadería al empezar, lo que compró y la mercadería al terminar
       costo                        lo que le costó lo vendido, si lo sabe
       gastos                       [{ grupo, monto }]
       casaPlata, casaProductos     lo que se llevaron a la casa (los productos, a lo que le costaron)
     Devuelve el estado y, si está 'listo', cada monto de la cuenta. */
  G.cuenta = function (d) {
    // Solo se revisan los casilleros que la cuenta usa: en «Ya lo sé» los conteos están escondidos, y
    // con los conteos, lo que le costó. Un casillero escondido no puede pedir que lo revisen.
    var noUsado = d.modo === 'directo' ? ['inicio', 'compras', 'fin'] : ['costo'];
    var malo = !(d.gastos || []).every(function (g) { return G.esMonto(g.monto); }) ||
      CASILLEROS.some(function (k) { return noUsado.indexOf(k) < 0 && !G.esMonto(d[k]); });
    var gastos = (d.gastos || []).filter(function (g) { return lleno(g.monto) && G.esMonto(g.monto); });
    var escrito = gastos.length > 0 || CASILLEROS.some(function (k) { return lleno(d[k]); });
    var r = {
      estado: 'listo', modo: d.modo, aOjo: false, vendio: d.vendio, costo: null, bruta: null, gastos: 0, ganancia: null,
      margenBruto: null, porCada100: null, sinGastos: gastos.length === 0, retiro: null, deMas: 0, reparto: []
    };
    gastos.forEach(function (g) { r.gastos += g.monto; });
    var hayCasa = lleno(d.casaPlata) || lleno(d.casaProductos);
    if (hayCasa) r.retiro = cero(d.casaPlata) + cero(d.casaProductos);

    // Lo que le costó lo vendido.
    if (d.modo === 'directo') {
      // Si lo sabe, ese número manda. Los productos de la casa no se restan: no son parte de lo vendido.
      r.costo = lleno(d.costo) ? d.costo : null;
    } else if (lleno(d.inicio) !== lleno(d.fin)) {
      // Con un solo conteo, la cuenta daría toda esa mercadería como vendida, o como si no existiera.
      r.estado = 'falta-conteo';
    } else if (lleno(d.inicio) || lleno(d.compras)) {
      // Sin ningún conteo es la cuenta a ojo de la guía: «lo que compró, menos los productos para la casa».
      r.aOjo = !lleno(d.inicio);
      r.costo = cero(d.inicio) + cero(d.compras) - cero(d.fin) - cero(d.casaProductos);
    }

    if (malo) r.estado = 'no-es-monto';
    else if (!escrito) r.estado = 'vacio';
    else if (!lleno(d.vendio)) r.estado = 'falta-ventas';
    else if (r.estado === 'falta-conteo') { /* ya está dicho */ }
    else if (r.costo == null) r.estado = 'falta-costo';
    // Un costo negativo es imposible. Sin conteos, solo puede venir de los productos de la casa.
    else if (r.costo < 0) r.estado = r.aOjo ? 'revisar-casa' : 'revisar';
    if (r.estado !== 'listo') { r.costo = null; return r; }

    r.bruta = d.vendio - r.costo;
    r.ganancia = r.bruta - r.gastos;
    if (d.vendio > 0) {
      r.margenBruto = dividir(r.bruta * 1000, d.vendio);
      r.porCada100 = dividir(r.ganancia * 10000, d.vendio);
    }
    // Con pérdida, todo lo que se llevaron salió de la plata para reponer, y la pérdida también.
    if (hayCasa) r.deMas = Math.max(0, r.retiro - r.ganancia);

    // En qué se fue la plata: la mercadería, cada grupo de gastos y lo que quedó. Las partes suman lo
    // vendido; si perdió, suman lo que salió, que es más.
    var porGrupo = { mercaderia: r.costo };
    gastos.forEach(function (g) {
      // La mercadería no es un gasto (ya está en lo que le costó lo vendido): solo los grupos de después.
      var grupo = G.GRUPOS.indexOf(g.grupo) > 0 ? g.grupo : 'otros';
      porGrupo[grupo] = cero(porGrupo[grupo]) + g.monto;
    });
    var partes = G.GRUPOS.map(function (grupo) { return { grupo: grupo, monto: cero(porGrupo[grupo]) }; });
    if (r.ganancia > 0) partes.push({ grupo: 'ganancia', monto: r.ganancia });
    var base = Math.max(d.vendio, r.costo + r.gastos);
    r.reparto = partes.filter(function (p) { return p.monto > 0; }).map(function (p) {
      p.ancho = base > 0 ? dividir(p.monto * 1000, base) : 0;
      return p;
    });
    return r;
  };

  /* El resultado en palabras. «e» es el color: cuadra (ganó), venta (ni ganó ni perdió), sobra (perdió o
     falta algo que revisar, en ámbar: es para mirar con calma, no una alarma) o vacio. */
  G.veredicto = function (r) {
    switch (r.estado) {
      case 'no-es-monto': return { e: 'sobra', v: 'Revise un casillero', l: 'Escriba solo números, como 1500 o 1,500.50. Para sumar varios montos, use +: 120 + 40.', monto: null };
      case 'vacio': return { e: 'vacio', v: 'Escriba sus números', l: 'Cuando escriba lo que vendió, lo que le costó y sus gastos, aquí verá cuánto ganó.', monto: null };
      case 'falta-ventas': return { e: 'vacio', v: 'Falta lo que vendió', l: 'Escriba lo que vendió en el mes (paso 1). Si no vendió nada, escriba 0.', monto: null };
      case 'falta-costo': return { e: 'vacio', v: 'Falta lo que le costó', monto: null, l: r.modo === 'directo'
        ? 'Escriba lo que le costó la mercadería que vendió (paso 2).'
        : 'Escriba lo que compró de mercadería en el mes (paso 2). Si ya sabe lo que le costó lo que vendió, elija «Ya lo sé».' };
      case 'falta-conteo': return { e: 'vacio', v: 'Falta un conteo', l: 'Escriba su mercadería al empezar y al terminar el mes. Si no contó, deje los dos vacíos.', monto: null };
      case 'revisar': return { e: 'sobra', v: 'Revise su mercadería', l: 'Lo que le quedó al terminar, más los productos que se llevaron a la casa, no puede ser más que lo que tenía al empezar más lo que compró. Revise los conteos (paso 2) y los productos (paso 4).', monto: null };
      case 'revisar-casa': return { e: 'sobra', v: 'Revise lo de la casa', l: 'Los productos que se llevaron a la casa no pueden ser más que lo que compró. Revise el paso 4.', monto: null };
    }
    if (r.ganancia > 0) return { e: 'cuadra', v: 'Ganó ' + C.soles(r.ganancia), monto: r.ganancia,
      l: 'Es lo que le dejó el negocio este mes, después de pagar la mercadería que vendió y los gastos.' };
    if (r.ganancia === 0) return { e: 'venta', v: 'Ni ganó ni perdió', monto: 0,
      l: 'Lo que vendió alcanzó justo para la mercadería y los gastos.' };
    return { e: 'sobra', v: 'Perdió ' + C.soles(-r.ganancia), monto: r.ganancia,
      l: r.vendio === 0 ? 'Este mes no vendió. La pérdida es lo que costó tener el negocio abierto.'
        : 'Lo que vendió no alcanzó para la mercadería y los gastos. Abajo ve en qué se fue la plata.' };
  };

  /* Lo de la casa comparado con la ganancia. null si no escribió nada de la casa o la cuenta no salió. */
  G.casa = function (r) {
    if (r.estado !== 'listo' || r.retiro == null) return null;
    if (r.deMas > 0) return { e: 'sobra', v: 'Se llevaron ' + C.soles(r.deMas) + ' más de lo que ganó',
      l: 'Esa plata salió de la que es para reponer mercadería. Si pasa varios meses seguidos, un día no le alcanzará para surtir.' };
    if (r.retiro === r.ganancia) return { e: 'cuadra', v: 'Se llevaron justo lo que ganó', l: 'Al negocio no le quedó nada de este mes.' };
    return { e: 'cuadra', v: C.soles(r.ganancia - r.retiro) + ' se quedaron en el negocio',
      l: 'Están en mercadería, en la caja o en lo que le deben.' };
  };

  /* Lo que conviene saber de la cuenta, aunque haya salido. */
  G.notas = function (r) {
    var notas = [];
    if (r.estado !== 'listo') return notas;
    if (r.aOjo) notas.push('Sin contar su mercadería, la cuenta es a ojo: cada S/ 100 que cambie su mercadería cambia su ganancia en S/ 100.');
    if (r.sinGastos) notas.push('No escribió gastos. Revise la lista de los gastos que se olvidan, en la guía de abajo.');
    return notas;
  };

  /* 217 → «21.7 %». */
  G.porciento = function (decimas) {
    return decimas == null ? '—' : (decimas < 0 ? '−' : '') + (Math.abs(decimas) / 10).toFixed(1) + ' %';
  };

  raiz.CoddvisorGanancia = G;
})(window);
