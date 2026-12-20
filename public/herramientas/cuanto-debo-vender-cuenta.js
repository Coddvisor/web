/* Coddvisor, herramientas gratis: la cuenta de «¿Cuánto debo vender?», en UN solo lugar.

   Es una sola división, la de la ficha 8 (C13 y C14): si cada venta le deja un margen, para juntar sus
   gastos fijos tiene que vender

     al mes      V = gastos ÷ margen
     por día     V ÷ días abiertos
     ventas      V ÷ ticket promedio, y por día V ÷ ticket ÷ días

   El margen es el de la venta sobre el precio, no sobre el costo: costo 70 y precio 100 dejan 30 %, no 43 %.
   Con un margen de 30 %, S/ 300 de gastos piden S/ 1,000 de venta; con 43 % pedirían S/ 700 y no alcanzarían.

   Convenciones, aquí y solo aquí (la herramienta no escribe ninguna en su pantalla ni en su página):
   - SIEMPRE para arriba. Redondear para abajo deja una pérdida, aunque sea de un céntimo. El mes y el día se
     suben al céntimo, los conteos al entero, y la meta de la imagen al sol entero.
   - Se calcula desde la fracción exacta, con enteros (BigInt): nunca desde un valor ya redondeado, y nunca
     con decimales de máquina. El margen entra en centésimas de punto (30 % = 3000), los montos en céntimos
     y los gastos se suman como céntimos: 0.10 + 0.20 es 0.30, exacto.
   - Los topes: de 1 a 31 días, un margen de más de 0 y hasta 100 %, y montos de hasta S/ 100,000,000. Con
     esos topes todo resultado cabe exacto en un número de JavaScript (hasta 10^14 céntimos).
   - Margen cero o negativo, o más de 100 %: ninguna cuenta. Nunca sale Infinity ni NaN.

   Lo que no es suyo se toma de otras cuentas, sin copia:
   - Cómo se lee un monto (con «+», el «S/» y la coma decimal), de cuanto-gano-cuenta.js (CoddvisorGanancia),
     que lee con montos.js y cuenta-del-dia.js. Cómo se escribe en soles, de montos.js. Por eso la página
     carga montos.js, cuenta-del-dia.js, cuanto-gano-cuenta.js y esta, en ese orden. Sin alguno, esta
     cuenta no se registra y la pantalla dice «No cargó la cuenta».
   - Las direcciones y las frases de lo que se comparte, de src/datos/vender.ts: la página se las deja en
     window.CODDVISOR_VENDER. Aquí no se escribe ninguna dirección.

   Promete:
   - No toca la página, no lee el reloj y no guarda nada: recibe datos y devuelve datos. Dibujar la imagen
     recibe un contexto de dibujo que le dan y no carga nada de afuera.
   - Un casillero vacío es null y lo que no es un número es NaN: la cuenta no sale a medias.
   - Las pruebas (pruebas/cuanto-debo-vender.test.mjs) corren con ella los casos de la ficha, comprobados
     aparte con fracciones exactas. */
(function (raiz) {
  'use strict';
  var M = raiz.CoddvisorMontos, G = raiz.CoddvisorGanancia;
  if (!M || !G) return;
  var V = {};

  /* ---------- Los topes ---------- */
  var DIAS_MAX = 31;
  var MARGEN_MAX = 10000;          // 100 %, en centésimas de punto
  var MAX_CENTIMOS = 10000000000;  // S/ 100,000,000
  var ESCALA = 10000n;             // un margen de 30 % es 3000 de 10000
  V.TOPES = { dias: DIAS_MAX, margen: MARGEN_MAX, centimos: MAX_CENTIMOS };
  /* El tamaño de la imagen «Meta del día», en puntos: 4 de ancho por 5 de alto, como una foto para el celular. */
  V.IMAGEN = { ancho: 1080, alto: 1350, cifra: { max: 360, min: 60 } };
  /* La cifra de la imagen baja de `max` a `min` puntos hasta caber. Con los topes de arriba la meta más larga
     es «S/ 4,000,000,000,000» (20 caracteres), que a 60 puntos mide unos 750 de los 900 que hay entre márgenes. */

  /* ---------- Leer lo escrito ---------- */
  /** Un monto → céntimos; vacío → null; lo que no es un monto → NaN. El de la ganancia del mes. */
  V.monto = G.monto;
  /** Un margen → centésimas de punto: «30», «30 %», «33,5» y «12.25». Vacío → null; lo demás, NaN. Lleva
      hasta dos decimales (más sería redondear un margen que la persona escribió) y no se suma con «+».
      El signo menos se lee: un margen negativo es un error que se explica, no un casillero que no se entiende. */
  V.porcentaje = function (texto) {
    var s = M.sinSimbolo(String(texto == null ? '' : texto).replace(/%\s*$/, ''));
    if (s === '') return null;
    var menos = /^[-−–]/.test(s);
    if (menos) s = s.slice(1);
    s = M.conPunto(s);
    if (!/^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(s)) return NaN;
    var partes = s.split('.');
    var c = (parseInt(partes[0] || '0', 10) * 100) + parseInt(((partes[1] || '') + '00').slice(0, 2), 10);
    return menos && c > 0 ? -c : c;
  };
  /** Los días abiertos: un número entero. Vacío → null; lo demás, NaN. Si está entre 1 y 31, lo dice la cuenta. */
  V.dias = function (texto) {
    var s = String(texto == null ? '' : texto).trim();
    if (s === '') return null;
    if (!/^[-−–]?\d+$/.test(s)) return NaN;
    return parseInt(s.replace(/^[−–]/, '-'), 10);
  };

  /* ---------- Escribir ---------- */
  /** 1234 → «1,234», sin decimales. */
  V.entero = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  /** 800 → «800 ventas»; 1 → «1 venta». */
  V.ventas = function (n) { return V.entero(n) + (n === 1 ? ' venta' : ' ventas'); };
  /** 3000 → «30 %»; 3350 → «33.5 %»; 1225 → «12.25 %». El margen, como lo escribió la persona. */
  V.porciento = function (c) {
    var dec = String(c % 100 + 100).slice(1).replace(/0+$/, '');
    return Math.floor(c / 100) + (dec ? '.' + dec : '') + ' %';
  };
  function llenar(plantilla, valores) {
    return String(plantilla).replace(/\{(\w+)\}/g, function (todo, k) { return valores[k] == null ? todo : valores[k]; });
  }

  /* a ÷ b redondeado para arriba, con a ≥ 0 y b > 0, enteros grandes. */
  function arriba(a, b) { return (a + b - 1n) / b; }
  function escrito(x) { return x != null; }
  function malo(x) { return Number.isNaN(x); }

  /* La cuenta. Recibe:
       gastos   los gastos fijos del mes, en céntimos, uno por casillero (null si está vacío, NaN si no se
                entiende): el alquiler, los sueldos, los servicios y los otros. Se suman.
       margen   lo que le deja cada venta, en centésimas de punto (30 % = 3000)
       dias     los días que abre al mes
       ticket   lo que vende en promedio cada vez, en céntimos (si quiere)
       modo     'todos' o 'alquiler': solo cambia lo que se dice
     Devuelve el estado y, si está 'listo', los montos:
       gastos      la suma, en céntimos
       mes, dia    lo que tiene que vender al mes y por día, en céntimos, subidos al céntimo
       diaSol      lo que tiene que vender por día, subido al sol entero (el de la imagen)
       ventasMes, ventasDia   cuántas ventas del tamaño del ticket son, subidas al entero (null sin ticket) */
  V.cuenta = function (d) {
    var gastos = d.gastos || [];
    var r = { estado: 'listo', modo: d.modo || 'todos', dias: d.dias, margen: d.margen, ticket: d.ticket == null ? null : d.ticket,
      gastos: null, mes: null, dia: null, diaSol: null, ventasMes: null, ventasDia: null };
    var hayGastos = gastos.some(escrito);
    var suma = gastos.reduce(function (t, g) { return t + (g || 0); }, 0);

    if (gastos.some(malo) || malo(d.margen) || malo(d.dias) || malo(d.ticket)) r.estado = 'no-es-monto';
    else if (!hayGastos && !escrito(d.margen) && !escrito(d.dias) && !escrito(d.ticket)) r.estado = 'vacio';
    // Lo que está escrito y no sirve se dice, aunque falte lo demás.
    else if (escrito(d.margen) && d.margen === 0) r.estado = 'margen-cero';
    else if (escrito(d.margen) && d.margen < 0) r.estado = 'margen-negativo';
    else if (escrito(d.margen) && d.margen > MARGEN_MAX) r.estado = 'margen-alto';
    else if (escrito(d.dias) && (d.dias < 1 || d.dias > DIAS_MAX)) r.estado = 'dias-fuera';
    else if (!hayGastos) r.estado = 'falta-gastos';
    else if (!escrito(d.margen)) r.estado = 'falta-margen';
    else if (!escrito(d.dias)) r.estado = 'falta-dias';
    else if (suma === 0) r.estado = 'sin-gastos';
    else if (gastos.some(function (g) { return g > MAX_CENTIMOS; }) || d.ticket > MAX_CENTIMOS) r.estado = 'demasiado';
    else if (d.ticket === 0) r.estado = 'ticket-cero';
    if (r.estado !== 'listo') return r;

    // Todo desde la fracción exacta: gastos × 10000 ÷ (margen × lo que divide).
    var tope = BigInt(suma) * ESCALA, m = BigInt(d.margen), dias = BigInt(d.dias);
    r.gastos = suma;
    r.mes = Number(arriba(tope, m));
    r.dia = Number(arriba(tope, m * dias));
    r.diaSol = Number(arriba(tope, m * dias * 100n));
    if (d.ticket) {
      var t = BigInt(d.ticket);
      r.ventasMes = Number(arriba(tope, m * t));
      r.ventasDia = Number(arriba(tope, m * t * dias));
    }
    return r;
  };

  /* El resultado en palabras. «e» es el color: cuadra (hay cuenta), vacio (falta algo) o sobra (algo que
     revisar, en ámbar). «monto» es el número grande de la barra del celular. */
  V.veredicto = function (r) {
    var alquiler = r.modo === 'alquiler';
    switch (r.estado) {
      case 'no-es-monto': return { e: 'sobra', v: 'Revise un casillero', l: 'Escriba solo números: los gastos como 1500 o 1,500.50 (con + para sumar recibos), el margen como 30 o 33.5 y los días como 26.', monto: null };
      case 'vacio': return { e: 'vacio', v: alquiler ? 'Escriba el alquiler que le piden' : 'Escriba sus gastos fijos', l: 'Cuando escriba ' + (alquiler ? 'el alquiler' : 'sus gastos del mes') + ', su margen y los días que abre, aquí verá cuánto tiene que vender.', monto: null };
      case 'falta-gastos': return { e: 'vacio', v: alquiler ? 'Falta el alquiler' : 'Faltan sus gastos fijos', l: alquiler ? 'Escriba el alquiler que le piden al mes (paso 2).' : 'Escriba lo que paga cada mes: alquiler, sueldos, servicios u otros (paso 2).', monto: null };
      case 'falta-margen': return { e: 'vacio', v: 'Falta el margen', l: 'Escriba cuánto le queda de cada S/ 100 que vende, ya pagado lo que le costó, como 30 (paso 3).', monto: null };
      case 'falta-dias': return { e: 'vacio', v: 'Faltan los días', l: 'Escriba cuántos días abre al mes, de 1 a ' + DIAS_MAX + ' (paso 3).', monto: null };
      case 'sin-gastos': return { e: 'vacio', v: 'Sus gastos son cero', l: 'Con gastos de cero no hay nada que cubrir. Escriba lo que paga cada mes.', monto: null };
      case 'margen-cero': return { e: 'sobra', v: 'Con margen cero no hay venta que alcance', l: 'Si cada venta le deja cero, por mucho que venda no junta sus gastos. Revise el margen: es lo que le queda de cada S/ 100 que vende, ya pagado lo que le costó.', monto: null };
      case 'margen-negativo': return { e: 'sobra', v: 'Con un margen negativo no hay venta que alcance', l: 'Si cada venta le hace perder, vender más lo hace perder más. Revise sus precios antes de hacer esta cuenta.', monto: null };
      case 'margen-alto': return { e: 'sobra', v: 'Ese margen no existe', l: 'El margen es lo que le queda de cada venta: no puede pasar de 100 %. Escriba un número de 1 a 100.', monto: null };
      case 'dias-fuera': return { e: 'sobra', v: 'Revise los días abiertos', l: 'Escriba cuántos días del mes abre, de 1 a ' + DIAS_MAX + '.', monto: null };
      case 'demasiado': return { e: 'sobra', v: 'Ese monto es demasiado grande', l: 'Escriba montos de hasta ' + M.soles(MAX_CENTIMOS) + '.', monto: null };
      case 'ticket-cero': return { e: 'sobra', v: 'El ticket no puede ser cero', l: 'Escriba lo que cobra en una venta típica, como 25. O deje el casillero vacío si no lo sabe.', monto: null };
    }
    var abiertos = r.dias === 1 ? '1 día abierto' : r.dias + ' días abiertos';
    return { e: 'cuadra', v: 'Venda ' + M.soles(r.mes) + ' al mes', monto: r.mes,
      l: 'Son ' + M.soles(r.dia) + ' por día, en ' + abiertos + '. ' + (alquiler
        ? 'Con eso, lo que le deja cada venta paga ese alquiler y queda en cero: ni gana ni pierde.'
        : 'Con eso paga sus gastos fijos y queda en cero: ni gana ni pierde.') };
  };

  /* ---------- Lo que se comparte ---------- */
  /** La imagen «Meta del día»: lo que dice, línea por línea, o null si no hay cuenta. `t` es lo que la
      página deja en window.CODDVISOR_VENDER (src/datos/vender.ts). La meta es la de cada día, subida al sol
      entero: S/ 769.24 se escribe S/ 770, para que el mostrador diga una cifra redonda y nunca de menos. */
  V.imagen = function (r, t) {
    if (!r || r.estado !== 'listo' || !t || !t.imagen) return null;
    var im = t.imagen, meta = M.solesCortos(r.diaSol * 100);
    var lineas = [im.cubre];
    if (r.ventasDia != null) lineas.push(llenar(im.promedio, { n: V.ventas(r.ventasDia) }));
    return { rotulo: im.rotulo, antes: im.antes, meta: meta, lineas: lineas, pie: [im.pie], marca: im.marca,
      enlace: String(t.enlace || '').replace(/^https?:\/\//, ''), descripcion: llenar(im.descripcion, { meta: meta }), archivo: im.archivo };
  };

  /** El enlace de WhatsApp con el texto y sin número: la persona elige a quién se lo manda. null si no hay cuenta. */
  V.whatsapp = function (r, t) {
    if (!r || r.estado !== 'listo' || !t || !t.whatsapp) return null;
    var texto = llenar(t.whatsapp.texto, { meta: M.solesCortos(r.diaSol * 100), mes: M.soles(r.mes), enlace: t.enlace });
    return t.whatsapp.base + '?text=' + encodeURIComponent(texto);
  };

  /* Parte un texto en renglones que quepan en `ancho`. */
  function envolver(ctx, texto, ancho) {
    var palabras = String(texto).split(' '), renglones = [], actual = '';
    palabras.forEach(function (p) {
      var prueba = actual ? actual + ' ' + p : p;
      if (actual && ctx.measureText(prueba).width > ancho) { renglones.push(actual); actual = p; } else actual = prueba;
    });
    if (actual) renglones.push(actual);
    return renglones;
  }

  /* Pone en el contexto la letra más grande, de `max` a `min`, con que `texto` cabe en `ancho`. */
  function ajustar(ctx, texto, peso, max, min, ancho, familia) {
    var tam = max;
    ctx.font = peso + tam + 'px ' + familia;
    while (tam > min && ctx.measureText(texto).width > ancho) { tam -= 2; ctx.font = peso + tam + 'px ' + familia; }
  }

  /* Pone en el contexto la letra de la cifra y dice si cabe en `ancho` con ella. */
  function cabe(ctx, texto, ancho, sans) {
    ajustar(ctx, texto, '700 ', V.IMAGEN.cifra.max, V.IMAGEN.cifra.min, ancho, sans);
    return ctx.measureText(texto).width <= ancho;
  }

  /** Dibuja la imagen en el contexto de un canvas de V.IMAGEN. `colores` trae fondo, tinta, acento y suave
      (y, si quiere, sans y mono): la página los lee de colores.css, aquí no se escribe ninguno. No carga
      nada de afuera: solo rectángulos y texto. Devuelve true si la dibujó. Si la cifra no cabe ni con la
      letra mínima no dibuja nada y devuelve false: nunca una cifra cortada en una imagen que se comparte. */
  V.dibujar = function (ctx, im, colores) {
    if (!im) return false;
    var W = V.IMAGEN.ancho, H = V.IMAGEN.alto, X = W / 2, margen = 90, ancho = W - margen * 2;
    var sans = colores.sans || 'sans-serif', mono = colores.mono || 'monospace';
    if (!cabe(ctx, im.meta, ancho, sans)) return false;
    ctx.fillStyle = colores.fondo; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = colores.acento; ctx.fillRect(0, 0, W, 28);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = colores.suave; ctx.font = '700 46px ' + mono;
    ctx.fillText(im.rotulo.toUpperCase(), X, 190);

    ctx.fillStyle = colores.tinta; ctx.font = '600 56px ' + sans;
    var y = 330;
    envolver(ctx, im.antes, ancho).forEach(function (l) { ctx.fillText(l, X, y); y += 70; });

    // La cifra, tan grande como quepa (ya se comprobó arriba que cabe).
    cabe(ctx, im.meta, ancho, sans);
    ctx.fillStyle = colores.tinta;
    ctx.fillText(im.meta, X, 700);

    ctx.font = '500 46px ' + sans; ctx.fillStyle = colores.suave;
    y = 810;
    im.lineas.forEach(function (linea) { envolver(ctx, linea, ancho).forEach(function (l) { ctx.fillText(l, X, y); y += 62; }); y += 14; });

    ctx.fillStyle = colores.suave; ctx.font = '500 32px ' + sans;
    y = H - 200;
    im.pie.forEach(function (linea) { envolver(ctx, linea, ancho).forEach(function (l) { ctx.fillText(l, X, y); y += 44; }); });
    ctx.fillStyle = colores.tinta; ctx.font = '700 30px ' + sans;
    ctx.fillText(im.marca, X, H - 110);
    ajustar(ctx, im.enlace, '700 ', 32, 18, ancho, sans);
    ctx.fillText(im.enlace, X, H - 62);
    return true;
  };

  raiz.CoddvisorVender = V;
})(window);
