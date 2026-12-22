/* Coddvisor, herramientas gratis: los montos, en UN solo lugar.
   Cómo se lee un monto escrito, cómo se escribe en soles y cómo se escribe el número grande.
   Toda página de herramientas carga este archivo antes de su cuenta, y cada cuenta toma de aquí sus
   piezas (igv-cuenta.js, laboral.js, cuenta-del-dia.js, inventario-cuenta.js). Antes cada una tenía su
   copia, y la misma falla apareció tres veces (#135): si una regla cambia, ahora cambia en todas.

   Promete:
   - Los montos entran y salen en céntimos (números enteros), como en todas las cuentas.
   - M.conPunto, M.dinero, M.centimos, M.ilegible, M.porCorregir, M.numero, M.soles y M.solesCortos no
     tocan la página: reciben un dato y devuelven otro.
   - Un monto que no se entiende nunca se calcula a medias: se pide corregir.
   - M.contar y M.escribir sí la tocan: escriben en el número grande, de una vez. Nada cuenta hasta su
     valor ni se anima (la calma, guía de marca versión 6): la cifra que se lee es siempre la final.
   - Si este archivo no llegó, ninguna cuenta se registra y la pantalla dice «No cargó la cuenta».
     Nunca queda una cuenta a medias.

   Aquí va solo lo que usan dos herramientas o más. Lo que decide cada una se queda en su cuenta: el
   cierre de caja lee el signo menos y distingue un casillero vacío de un 0, y el inventario no acepta
   lo que no sea un monto. Las dos leen la coma con la misma regla (M.conPunto); el punto de miles lo
   lee M.dinero, y el inventario, que no la usa, pide corregir «1.500». El IGV, las laborales
   y el cierre quitan el «S/» o el «S/.» de delante con la misma pieza (M.sinSimbolo); el inventario
   todavía no lo acepta. */
(function (raiz) {
  'use strict';
  var M = {};

  /* ---------- Leer lo escrito ---------- */
  /** Quita el «S/» o el «S/.» de delante y los espacios: «S/. 1,500.50» → «1,500.50». El símbolo se
      quita antes que los espacios, y su punto solo si va pegado a la barra: el de «S/ .50» es el
      decimal. Lo demás, un signo o letras, lo deja como está. */
  M.sinSimbolo = function (s) {
    return String(s).replace(/^\s*s\s*\/\.?/i, '').replace(/\s/g, '');
  };
  /** La regla de la coma decimal (EX-13): la coma es de miles solo si la siguen grupos de tres cifras
      («1,500» y «1,500.50»); si no, es la coma decimal («12,50» es 12.50). Recibe lo escrito sin
      espacios y solo mira las comas: lo demás, como un «S/» delante, lo deja como está, y cada lector
      decide qué hacer con eso. Devuelve el texto con punto decimal y sin comas de miles. */
  M.conPunto = function (s) {
    return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  };
  /** Un monto de DINERO, ya sin símbolo ni espacios → el texto con punto decimal («1500.50»), o null si
      no se entiende. En el Perú la coma es de miles y el punto, decimal; pero «1.500» también se
      escribe queriendo decir mil quinientos. Por eso un punto seguido de grupos de exactamente tres
      cifras, con parte entera que no empieza en 0, es de miles («1.500», «1.500,50»). «0.125» y «1.50»
      siguen siendo decimales. Todo el texto tiene que ser el monto: «1,500 soles» no se lee a medias.
      No sirve para porcentajes ni cantidades: ahí «33.333» es un decimal. */
  M.dinero = function (s) {
    if (/^[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(s)) return s.replace(/\./g, '').replace(',', '.');
    // «1,5000» no son miles ni céntimos: se pide corregir, no se lee como 1.50.
    if (/,\d{3}/.test(s) && !/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) return null;
    // El punto de sobra de «1,500.» es el de quien todavía está escribiendo los decimales.
    var t = M.conPunto(s.replace(/(,\d{3})\.$/, '$1'));
    // Sin parte entera, solo céntimos: «S/.. 1500» queda «.1500» y no es un monto.
    return /^(\d+(\.\d*)?|\.\d{1,2})$/.test(t) ? t : null;
  };
  /** Lo escrito → céntimos, como lo escribe una persona: «1500,50», «1500.50», «1,500.50», «1.500,50»,
      «S/ 1,500.50» y «S/. 1,500.50» son lo mismo. 0 si no es un monto mayor que cero. Lo usan el IGV y
      las laborales, que antes preguntan M.ilegible para no calcular con ese 0. */
  M.centimos = function (t) {
    var s = M.dinero(M.sinSimbolo(t == null ? '' : t));
    return s === null ? 0 : Math.round(parseFloat(s) * 100);
  };
  /** ¿Escribió algo que no se entiende como monto? Vacío no: es «no lo escribió». */
  M.ilegible = function (t) {
    var s = M.sinSimbolo(t == null ? '' : t);
    return s !== '' && M.dinero(s) === null;
  };
  /** Recibe [[nombre del casillero, lo escrito], ...] y devuelve qué decir del primero que no se
      entiende, o null si todos se entienden. */
  M.porCorregir = function (casilleros) {
    for (var i = 0; i < casilleros.length; i++) {
      if (M.ilegible(casilleros[i][1])) return 'No se entiende el monto de «' + casilleros[i][0] + '». Escríbalo solo con números, como 1500 o 1,500.50.';
    }
    return null;
  };

  /* ---------- Escribir en soles ---------- */
  /** 123456 → «1,234.56». */
  M.numero = function (c) { return (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  /** 123456 → «S/ 1,234.56». */
  M.soles = function (c) { return 'S/ ' + M.numero(c); };
  /** 12300 → «S/ 123», sin decimales si son cero; 12350 → «S/ 123.50». Es la forma de la etiqueta de la
      asignación familiar de la gratificación y la CTS: la página la arma igual al publicarse
      (solesCortos, en src/datos/laboral.ts), y el programa la reescribe sin que cambie de forma. */
  M.solesCortos = function (c) { return 'S/ ' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }); };

  /* ---------- El número grande ---------- */
  /** Escribe el monto en el número grande, de una vez: sin cuenta ni animación, para que la cifra a la
      vista sea siempre la del resultado. Lo escribe con forma: M.soles si no se da otra (el cierre de
      caja da la suya, que pone «− S/» a lo negativo). El nombre se queda porque cada cuenta lo llama así. */
  M.contar = function (el, c, forma) {
    el.textContent = (forma || M.soles)(c);
  };
  /** Escribe un texto en el número grande («No cobra IGV», «S/ 0.00», «—»). */
  M.escribir = function (el, texto) {
    el.textContent = texto;
  };

  raiz.CoddvisorMontos = M;
})(window);
