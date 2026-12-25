/* Coddvisor, herramientas gratis: la cuenta del costo de un plato, en UN solo lugar.

     Precio por unidad base     = lo que pagó ÷ lo que compró (g pasa a kg y ml a l)
     Lo que hay que comprar     = lo que usa en la receta ÷ (1 − merma)
     Costo del ingrediente      = precio por unidad base × lo que hay que comprar
     Costo por porción          = suma de los ingredientes ÷ porciones + otros gastos por porción
     Parte del precio           = costo por porción ÷ precio de venta
     Le queda por plato         = precio de venta − costo por porción (el que se muestra)

   Nada de flotantes: lo escrito se lee como fracción exacta (BigInt) y se opera con fracciones. Se
   redondea una sola vez, al mostrar, al céntimo y mitad hacia arriba: tres tercios de sol suman S/ 1.00.
   Lo que le queda se saca del costo por porción que se muestra, para que los dos sumen el precio.

   Lo que no es la cuenta viene de afuera, sin copia:
   - Las unidades, cómo se pasan entre sí y los topes, de src/datos/costo-de-un-plato.ts, que la página
     deja en window.CODDVISOR_PLATO.
   - Cómo se lee un monto (el «S/», la coma decimal y el punto de miles) y cómo se escribe en soles, de
     montos.js. Por eso la página carga montos.js y esta, en ese orden. Sin alguno, la cuenta no se
     registra y la pantalla dice «No cargó la cuenta».

   Promete:
   - Recibe lo escrito, tal cual, y devuelve estados, montos en céntimos y frases. No toca la página.
   - Un casillero que no se entiende nunca se calcula a medias: se nombra y se pide corregir.
   - No usa cifras de ley ni de mercado.
   - Las pruebas (pruebas/costo-de-un-plato.test.mjs) corren con ella los casos de la ficha y el ejemplo
     de la guía. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos, D = raiz.CODDVISOR_PLATO;
  if (!M || !D) return;
  var P = {};
  var T = D.topes;

  /* ---------- Fracciones exactas ---------- */
  function mcd(a, b) { a = a < 0n ? -a : a; while (b) { var t = a % b; a = b; b = t; } return a || 1n; }
  function fr(n, d) { if (d < 0n) { n = -n; d = -d; } var g = mcd(n, d); return { n: n / g, d: d / g }; }
  function entero(n) { return { n: BigInt(n), d: 1n }; }
  function suma(a, b) { return fr(a.n * b.d + b.n * a.d, a.d * b.d); }
  function por(a, b) { return fr(a.n * b.n, a.d * b.d); }
  function entre(a, b) { return fr(a.n * b.d, a.d * b.n); }
  function mayor(a, b) { return a.n * b.d > b.n * a.d; }
  /* Una fracción no negativa, multiplicada por «escala» y redondeada mitad hacia arriba, como Number. */
  function redondear(x, escala) {
    var n = x.n * BigInt(escala);
    return Number((2n * n + x.d) / (2n * x.d));
  }
  P.redondear = redondear;

  /* ---------- Leer lo escrito ---------- */
  var DECIMAL = /^(\d*)(?:\.(\d*))?$/;
  /* «1.25» (ya con punto decimal) → fracción exacta. null si no es un número sin signo. */
  function fraccion(s) {
    var m = DECIMAL.exec(s);
    if (!m || (m[1] + (m[2] || '')) === '') return null;
    var dec = m[2] || '';
    return fr(BigInt((m[1] || '0') + dec), 10n ** BigInt(dec.length));
  }
  /* Una cantidad o un porcentaje: «0,5», «250», «25 %». Vacío → null; lo que no se entiende → false. */
  P.cantidad = function (texto) {
    var s = String(texto == null ? '' : texto).replace(/%\s*$/, '').replace(/\s/g, '');
    if (s === '') return null;
    var x = fraccion(M.conPunto(s));
    return x || false;
  };
  /* Un monto en soles, como lo lee montos.js → céntimos, como fracción exacta. Vacío → null; lo que no
     se entiende → false. */
  P.monto = function (texto) {
    var s = M.sinSimbolo(texto == null ? '' : texto);
    if (s === '') return null;
    var t = M.dinero(s);
    var x = t === null ? null : fraccion(t);
    return x ? por(x, entero(100)) : false;
  };

  /* ---------- Escribir ---------- */
  /** Céntimos → «S/ 1,234.56». El de montos.js. */
  P.formato = M.soles;
  /** Una fracción de céntimos → «S/ 6.67», redondeada al céntimo. */
  P.soles = function (x) { return M.soles(redondear(x, 1)); };
  /** Décimas → «45.8 %». */
  P.porciento = function (d) { return Math.floor(d / 10) + '.' + (d % 10) + ' %'; };
  /** Una cantidad, con tres decimales como mucho y sin ceros de sobra: 2/3 → «0.667». */
  function cifra(x) {
    var mil = redondear(x, 1000);
    var dec = String(mil % 1000).padStart(3, '0').replace(/0+$/, '');
    return Math.floor(mil / 1000).toLocaleString('en-US') + (dec ? '.' + dec : '');
  }
  P.cifra = cifra;

  function unidad(id) {
    for (var i = 0; i < D.unidades.length; i++) if (D.unidades[i].id === id) return D.unidades[i];
    return null;
  }
  /* La unidad base de un tipo: la de más arriba (kg, l), en la que se dice el precio. */
  function grande(tipo) {
    var u = null;
    D.unidades.forEach(function (x) { if (x.tipo === tipo && (!u || x.base > u.base)) u = x; });
    return u;
  }

  /* ---------- Un ingrediente ----------
     Recibe lo escrito: compra y uc (cuánto compró y en qué unidad), pago (cuánto pagó en total), usa y uu
     (cuánto usa en la receta y en qué unidad) y merma (el % que se pierde al limpiar o cocinar; vacío es
     0). Devuelve el estado y, si está 'listo', el costo exacto (céntimos, fracción), el costo al céntimo,
     el precio por kg, l o unidad, lo que hay que comprar para usar lo que pide la receta (comprar), lo que
     usa (usado) y la merma (null si no hay), escritos para leer. */
  P.ingrediente = function (f) {
    var compra = P.cantidad(f.compra), usa = P.cantidad(f.usa), merma = P.cantidad(f.merma), pago = P.monto(f.pago);
    var cu = unidad(f.uc), uu = unidad(f.uu);
    var r = { estado: 'listo', nombre: String(f.nombre || '').trim(), uc: f.uc, uu: f.uu, exacto: null, centimos: null, porBase: null, comprar: null, usado: null, merma: null };
    var escritos = [compra, usa, pago, merma];
    var tope = entero(T.cantidad), topeMonto = entero(T.monto * 100);
    if (escritos.every(function (x) { return x === null; })) r.estado = 'vacio';
    else if (escritos.some(function (x) { return x === false; })) r.estado = 'no-es-numero';
    else if (compra === null) r.estado = 'falta-compra';
    else if (pago === null) r.estado = 'falta-pago';
    else if (usa === null) r.estado = 'falta-usa';
    else if (mayor(compra, tope) || mayor(usa, tope) || mayor(pago, topeMonto)) r.estado = 'muy-grande';
    else if (!cu || !uu || cu.tipo !== uu.tipo) r.estado = 'unidades';
    else if (compra.n === 0n) r.estado = 'compra-cero';
    else if (merma && mayor(merma, entero(T.merma))) r.estado = 'merma-alta';
    if (r.estado !== 'listo') return r;

    // Todo a la unidad más chica de su tipo (g, ml o unidad): 1 kg son 1000 g.
    var compraBase = por(compra, entero(cu.base)), usaBase = por(usa, entero(uu.base));
    // Lo que queda para la receta de cada unidad que compra: (100 − merma) ÷ 100.
    var m = merma || entero(0);
    var hayQueComprar = entre(usaBase, fr(100n * m.d - m.n, 100n * m.d));
    r.exacto = entre(por(pago, hayQueComprar), compraBase);
    r.centimos = redondear(r.exacto, 1);
    var g = grande(cu.tipo);
    r.porBase = P.soles(entre(por(pago, entero(g.base)), compraBase)) + ' el ' + g.nombre;
    r.comprar = cifra(entre(hayQueComprar, entero(uu.base))) + ' ' + uu.nombre;
    r.usado = cifra(usa) + ' ' + uu.nombre;
    r.merma = m.n > 0n ? cifra(m) + ' %' : null;
    return r;
  };

  /* Lo que se dice de un ingrediente que no se puede calcular. */
  P.mensaje = function (r) {
    switch (r.estado) {
      case 'no-es-numero': return 'Escriba solo números, sin signo menos, como 1.5 o 250.';
      case 'falta-compra': return 'Falta cuánto compró.';
      case 'falta-pago': return 'Falta cuánto pagó por lo que compró.';
      case 'falta-usa': return 'Falta cuánto usa en la receta.';
      case 'muy-grande': return 'Ese número es muy grande. Revise que esté bien escrito.';
      case 'compra-cero': return 'Lo que compró no puede ser cero: escriba cuánto compró.';
      case 'merma-alta': return 'La merma va de 0 a ' + T.merma + ' %. Con 100 % no quedaría nada para la receta.';
      case 'unidades': {
        var cu = unidad(r.uc), uu = unidad(r.uu);
        if (!cu || !uu) return 'Elija de la lista la unidad de lo que compró y de lo que usa.';
        return 'Compró en ' + cu.nombre + ' y usa en ' + uu.nombre + ', que no se pasan de una a otra. Use unidades ' + D.tipos[cu.tipo] + ' en las dos.';
      }
    }
    return '';
  };

  /* ---------- La receta ----------
     Recibe lo escrito: plato, porciones, otros (gastos por porción, si quiere), precio (de venta, si lo
     tiene) e ingredientes (la lista, como la recibe P.ingrediente). Devuelve el estado, cada ingrediente
     y, si está 'listo', en céntimos: suma (de la receta), insumos (por porción), otros, porcion (el costo
     por porción), y si hay precio, parte (décimas de %) y queda. */
  P.receta = function (d) {
    var filas = (d.ingredientes || []).map(P.ingrediente);
    var r = { estado: 'listo', filas: filas, error: -1, campo: null, porciones: null, suma: null, insumos: null,
      otros: null, porcion: null, precio: null, parte: null, queda: null };
    var porciones = P.cantidad(d.porciones), otros = P.monto(d.otros), precio = P.monto(d.precio);
    var topeMonto = entero(T.monto * 100);
    r.error = filas.findIndex(function (f) { return f.estado !== 'listo' && f.estado !== 'vacio'; });
    var listas = filas.filter(function (f) { return f.estado === 'listo'; });
    var malo = function (x) { return x === false || (x && mayor(x, topeMonto)); };

    if (r.error >= 0) r.estado = 'revise-ingrediente';
    else if (malo(otros)) { r.estado = 'revise-monto'; r.campo = 'otros'; }
    else if (malo(precio) || (precio && precio.n === 0n)) { r.estado = 'revise-monto'; r.campo = 'precio'; }
    else if (!listas.length) r.estado = filas.length && filas.some(function (f) { return f.estado !== 'vacio'; }) ? 'sin-ingredientes'
      : (porciones === null && otros === null && precio === null ? 'vacio' : 'sin-ingredientes');
    else if (porciones === null) r.estado = 'falta-porciones';
    else if (porciones === false || porciones.d !== 1n || porciones.n < 1n || porciones.n > BigInt(T.porciones)) r.estado = 'porciones-mal';
    if (r.estado !== 'listo') return r;

    var total = listas.reduce(function (a, f) { return suma(a, f.exacto); }, entero(0));
    var insumos = entre(total, porciones);
    var porcion = suma(insumos, otros || entero(0));
    r.porciones = Number(porciones.n);
    r.suma = redondear(total, 1);
    r.insumos = redondear(insumos, 1);
    r.otros = otros ? redondear(otros, 1) : 0;
    r.porcion = redondear(porcion, 1);
    if (precio) {
      r.precio = redondear(precio, 1);
      r.parte = redondear(entre(porcion, precio), 1000);
      r.queda = r.precio - r.porcion;
    }
    return r;
  };

  /* El nombre con que se habla de un ingrediente: el que escribió, o su lugar en la lista. */
  function nombreDe(r, i) { return r.nombre || 'El ingrediente ' + (i + 1); }
  function minuscula(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

  /* El resultado en palabras. «e» es el color: cuadra (le queda), venta (cuenta sin precio, o no le queda
     nada), sobra (pierde, o hay algo que revisar, en ámbar) o vacio. «monto» es el número de la barra. */
  P.veredicto = function (r) {
    switch (r.estado) {
      case 'vacio': return { e: 'vacio', v: 'Agregue un ingrediente', l: 'Escriba cuánto compró, cuánto pagó y cuánto usa en la receta. Aquí verá cuánto le cuesta cada plato.', monto: null };
      case 'sin-ingredientes': return { e: 'vacio', v: 'Agregue un ingrediente', l: 'Llene al menos un ingrediente: cuánto compró, cuánto pagó y cuánto usa.', monto: null };
      case 'revise-ingrediente': {
        var f = r.filas[r.error];
        return { e: 'sobra', v: 'Revise un ingrediente', l: nombreDe(f, r.error) + ': ' + minuscula(P.mensaje(f)), monto: null };
      }
      case 'revise-monto': return { e: 'sobra', v: 'Revise un casillero', monto: null,
        l: r.campo === 'precio' ? 'Escriba su precio de venta solo con números y mayor que cero, como 12.'
          : 'No se entiende «Otros gastos por porción». Escríbalo solo con números, como 0.50.' };
      case 'falta-porciones': return { e: 'vacio', v: 'Faltan las porciones', l: 'Escriba cuántos platos salen de esta receta (paso 1).', monto: null };
      case 'porciones-mal': return { e: 'sobra', v: 'Revise las porciones', l: 'Escriba un número entero de platos, de 1 a ' + T.porciones.toLocaleString('en-US') + '.', monto: null };
    }
    var cuesta = 'Cada plato le cuesta ' + M.soles(r.porcion);
    if (r.precio == null) return { e: 'venta', v: cuesta, monto: r.porcion, l: 'Escriba su precio de venta para ver qué parte se va en costo y cuánto le queda.' };
    if (r.queda > 0) return { e: 'cuadra', v: cuesta, monto: r.porcion,
      l: 'Es el ' + P.porciento(r.parte) + ' de su precio. Le quedan ' + M.soles(r.queda) + ' por plato para el local, el personal y su ganancia.' };
    if (r.queda === 0) return { e: 'venta', v: cuesta, monto: r.porcion, l: 'Es todo su precio: no le queda nada para el local, el personal ni su ganancia.' };
    return { e: 'sobra', v: 'Pierde ' + M.soles(-r.queda) + ' por plato', monto: r.queda,
      l: 'Cada plato le cuesta ' + M.soles(r.porcion) + ' y lo vende a ' + M.soles(r.precio) + '. Suba el precio o revise la receta.' };
  };

  raiz.CoddvisorPlato = P;
})(window);
