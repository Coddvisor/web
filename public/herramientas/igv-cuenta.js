/* Coddvisor, herramientas gratis: la cuenta del IGV de una venta, en UN solo lugar.
   La pantalla es public/herramientas/igv.js: lee lo que escribe la persona, pide aquí la cuenta y la
   pinta. Los montos se leen y se escriben con montos.js, que la página carga antes. Las pruebas cargan
   los dos archivos tal cual (pruebas/igv.test.mjs).

   Promete:
   - Los montos entran y salen en céntimos y las tasas en centésimas de punto (18 % = 1800), todo
     con números enteros: valor de venta + IGV da siempre el precio exacto.
   - La tasa sale del año de la venta, que llega como dato. Aquí nadie lee el reloj.
   - No toca la página.

   Las tasas por año no viven aquí: están en src/datos/igv.ts, de donde la página escribe también sus
   frases, y la página las deja en window.CODDVISOR_TASAS_IGV antes de este archivo. Un año que no está
   en la tabla toma la fila de su último año y lo dice (conocido: false), para que la página avise en
   vez de adivinar. */
(function (raiz) {
  'use strict';
  // Sin montos.js o sin la tabla de tasas no hay cuenta: no se registra, y la pantalla dice «No cargó
  // la cuenta», en vez de calcular con tasas inventadas.
  var M = raiz.CoddvisorMontos;
  if (!M || !raiz.CODDVISOR_TASAS_IGV) return;
  var I = {};

  // Año → tasas en centésimas de punto, de src/datos/igv.ts. Al cambiar la norma, se cambia SOLO esa tabla.
  I.TASAS = raiz.CODDVISOR_TASAS_IGV;
  // S/ 700.00: si la boleta pasa de esto, lleva el nombre y el documento de identidad del cliente, casi
  // siempre su DNI (Reglamento de Comprobantes de Pago, art. 8, inciso 3.10). También si el cliente los pide.
  I.LIMITE_DNI = 70000;

  var ULTIMO = Math.max.apply(null, Object.keys(I.TASAS).map(Number));
  /** El último año con tasa especial: termina el 31 de diciembre de ese año. null si ningún año la tiene. */
  I.FIN_ESPECIAL = Object.keys(I.TASAS).map(Number).reduce(function (fin, a) {
    return I.TASAS[a].especial && (fin === null || a > fin) ? a : fin;
  }, null);

  /** Las tasas del año de la venta: { conocido, general, especial }. especial es null si ese año no
      la tiene. Un año fuera de la tabla toma la general de su último año, con conocido: false. */
  I.tasas = function (anio) {
    var conocido = !!I.TASAS[anio];
    var fila = I.TASAS[anio] || I.TASAS[ULTIMO];
    return { conocido: conocido, general: fila.general, especial: (conocido && fila.especial) || null };
  };

  /** La tasa de lo que eligió la persona: 'general', 'especial' o 'rus'. En el Nuevo RUS, null: no
      cobra IGV. Si el año no tiene tasa especial, la general. */
  I.tasa = function (tasas, tipo) {
    if (tipo === 'rus') return null;
    return (tipo === 'especial' && tasas.especial) || tasas.general;
  };

  /** La cuenta de una venta: { monto, incluye, tasa } → { base, igv, total, ipm, igvSolo, tasa }.
      - monto: lo escrito, en céntimos. incluye: true si ya trae el IGV (el precio de la etiqueta),
        false si es el valor de venta y se quiere saber cuánto cobrar.
      - tasa: la de I.tasa, o null en el Nuevo RUS: entonces todo el monto es suyo.
      - Se redondea una sola vez: el valor de venta si el precio incluye el IGV, el IGV si no. Lo otro
        sale restando o sumando, así base + igv = total siempre, al céntimo.
      - ipm es la parte municipal del impuesto e igvSolo el resto: también suman igv, exacto. */
  I.cuenta = function (o) {
    var t = o.tasa, monto = o.monto;
    if (!t) return { base: monto, igv: 0, total: monto, ipm: 0, igvSolo: 0, tasa: 0 };
    var tasa = t.igv + t.ipm, base, igv, total;
    if (o.incluye) {
      total = monto;
      base = Math.round(monto * 10000 / (10000 + tasa));
      igv = total - base;
    } else {
      base = monto;
      igv = Math.round(monto * tasa / 10000);
      total = base + igv;
    }
    var ipm = Math.round(igv * t.ipm / tasa);
    return { base: base, igv: igv, total: total, ipm: ipm, igvSolo: igv - ipm, tasa: tasa };
  };

  /** ¿La boleta tiene que llevar el nombre y el documento del cliente? Si el total pasa de S/ 700. */
  I.pideDni = function (total) { return total > I.LIMITE_DNI; };

  /* ---------- Números ---------- */
  /** Texto escrito → céntimos (EX-13), con el lector de montos.js: coma o punto como decimal, comas de
      miles y el «S/» o «S/.» delante; el punto del símbolo, solo pegado a la barra: el de «S/ .50» es el
      decimal. 0 si no es un monto. */
  I.centimos = M.centimos;
  /** 123450 → «1,234.50» y «S/ 1,234.50», escritos por montos.js. */
  I.numero = M.numero;
  I.soles = M.soles;
  /** 1550 → «15.5 %». */
  I.pct = function (p) { return String(p / 100).replace(/\.0+$/, '') + ' %'; };
  /** Entre cuánto se divide un precio con IGV: 1800 → «1.18», 1050 → «1.105». */
  I.divisor = function (p) { return String(1 + p / 10000).replace(/0+$/, '').replace(/\.$/, ''); };

  raiz.CoddvisorIgv = I;
})(window);
