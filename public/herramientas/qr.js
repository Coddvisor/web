/* El código QR, armado en el navegador de la persona: ningún servicio de afuera ve el enlace.
   Lo usa «Mensajes de WhatsApp para su negocio» (mensajes-whatsapp.js) y sirve para cualquier herramienta.

   Sigue la norma ISO/IEC 18004 (el modelo 2 del QR): modo de bytes (UTF-8), corrección de errores de
   nivel M (se lee aunque se manche o se arrugue hasta cerca del 15 % del código), versiones 1 a 40 y la
   máscara con menos castigo. No toca la página: recibe un texto y devuelve la matriz de cuadritos, o su
   dibujo como SVG en texto.

   Expone window.CoddvisorQr:
   - matriz(texto) → { version, tam, celdas: [[true = oscuro]] }, o null si el texto no cabe en un QR.
   - svg(matriz, { oscuro, claro, borde }) → el dibujo en texto SVG, con su margen claro alrededor.

   Pruebas: pruebas/mensajes-whatsapp.test.mjs (lo lee de vuelta con un lector escrito aparte y compara
   con códigos que se leyeron con un lector de QR del sistema). */
(function (raiz) {
  'use strict';

  // Nivel M: códigos de corrección por bloque y número de bloques, por versión (índice 0 sin uso).
  var ECC_POR_BLOQUE = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26,
    26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  var BLOQUES = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23,
    25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  var NIVEL_M = 0; // Los dos bits del nivel M en la información de formato.

  function bit(x, i) { return ((x >>> i) & 1) !== 0; }

  /** Los bytes UTF-8 de un texto, sin depender de TextEncoder. */
  function utf8(texto) {
    var salida = [];
    for (var i = 0; i < texto.length; i++) {
      var c = texto.codePointAt(i);
      if (c > 0xffff) i++;
      if (c < 0x80) salida.push(c);
      else if (c < 0x800) salida.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) salida.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else salida.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return salida;
  }

  function modulosDeDatos(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) {
      var n = Math.floor(v / 7) + 2;
      r -= (25 * n - 10) * n - 55;
      if (v >= 7) r -= 36;
    }
    return r;
  }
  function palabrasDeDatos(v) { return Math.floor(modulosDeDatos(v) / 8) - ECC_POR_BLOQUE[v] * BLOQUES[v]; }

  // Reed-Solomon sobre GF(256), polinomio 0x11D.
  function multiplicar(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }
  function divisor(grado) {
    var r = [];
    for (var i = 0; i < grado - 1; i++) r.push(0);
    r.push(1);
    var raizG = 1;
    for (i = 0; i < grado; i++) {
      for (var j = 0; j < r.length; j++) {
        r[j] = multiplicar(r[j], raizG);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      raizG = multiplicar(raizG, 2);
    }
    return r;
  }
  function resto(datos, div) {
    var r = div.map(function () { return 0; });
    datos.forEach(function (b) {
      var f = b ^ r.shift();
      r.push(0);
      div.forEach(function (c, i) { r[i] ^= multiplicar(c, f); });
    });
    return r;
  }

  function posicionesDeAlineacion(v) {
    if (v === 1) return [];
    var n = Math.floor(v / 7) + 2;
    var paso = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
    var r = [6];
    for (var p = v * 4 + 10; r.length < n; p -= paso) r.splice(1, 0, p);
    return r;
  }

  var MASCARAS = [
    function (x, y) { return (x + y) % 2 === 0; },
    function (x, y) { return y % 2 === 0; },
    function (x) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; },
    function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; },
    function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; },
  ];

  function matriz(texto) {
    if (typeof texto !== 'string') return null;
    var bytes = utf8(texto);
    var v, cuenta;
    for (v = 1; v <= 40; v++) {
      cuenta = v <= 9 ? 8 : 16;
      if (4 + cuenta + bytes.length * 8 <= palabrasDeDatos(v) * 8) break;
    }
    if (v > 40) return null;

    // Los bits: modo de bytes (0100), cuántos bytes, los bytes, el fin y el relleno.
    var bits = [];
    function poner(valor, largo) { for (var i = largo - 1; i >= 0; i--) bits.push((valor >>> i) & 1); }
    poner(4, 4);
    poner(bytes.length, cuenta);
    bytes.forEach(function (b) { poner(b, 8); });
    var capacidad = palabrasDeDatos(v) * 8;
    poner(0, Math.min(4, capacidad - bits.length));
    poner(0, (8 - bits.length % 8) % 8);
    for (var relleno = 0xec; bits.length < capacidad; relleno ^= 0xec ^ 0x11) poner(relleno, 8);
    var datos = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      datos.push(b);
    }

    // Los bloques con su corrección, entrelazados.
    var nBloques = BLOQUES[v], eccLargo = ECC_POR_BLOQUE[v];
    var total = Math.floor(modulosDeDatos(v) / 8);
    var cortos = nBloques - total % nBloques, largoCorto = Math.floor(total / nBloques);
    var div = divisor(eccLargo), bloques = [], k = 0;
    for (i = 0; i < nBloques; i++) {
      var dat = datos.slice(k, k + largoCorto - eccLargo + (i < cortos ? 0 : 1));
      k += dat.length;
      var ecc = resto(dat, div);
      if (i < cortos) dat.push(0);
      bloques.push(dat.concat(ecc));
    }
    var palabras = [];
    for (i = 0; i < bloques[0].length; i++) {
      for (j = 0; j < bloques.length; j++) {
        if (i !== largoCorto - eccLargo || j >= cortos) palabras.push(bloques[j][i]);
      }
    }

    var tam = v * 4 + 17, celdas = [], fija = [];
    for (i = 0; i < tam; i++) { celdas.push(new Array(tam).fill(false)); fija.push(new Array(tam).fill(false)); }
    function marcar(x, y, oscuro) { celdas[y][x] = oscuro; fija[y][x] = true; }

    // Las líneas de tiempo, los tres buscadores y las alineaciones.
    for (i = 0; i < tam; i++) { marcar(6, i, i % 2 === 0); marcar(i, 6, i % 2 === 0); }
    [[3, 3], [tam - 4, 3], [3, tam - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var d = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy;
          if (x >= 0 && x < tam && y >= 0 && y < tam) marcar(x, y, d !== 2 && d !== 4);
        }
      }
    });
    var pos = posicionesDeAlineacion(v), ultimo = pos.length - 1;
    for (i = 0; i < pos.length; i++) {
      for (j = 0; j < pos.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === ultimo) || (i === ultimo && j === 0)) continue;
        for (var ay = -2; ay <= 2; ay++) {
          for (var ax = -2; ax <= 2; ax++) marcar(pos[i] + ax, pos[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
        }
      }
    }
    function formato(mascara) {
      var d = (NIVEL_M << 3) | mascara, r = d;
      for (var n = 0; n < 10; n++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var f = ((d << 10) | r) ^ 0x5412;
      for (n = 0; n <= 5; n++) marcar(8, n, bit(f, n));
      marcar(8, 7, bit(f, 6));
      marcar(8, 8, bit(f, 7));
      marcar(7, 8, bit(f, 8));
      for (n = 9; n < 15; n++) marcar(14 - n, 8, bit(f, n));
      for (n = 0; n < 8; n++) marcar(tam - 1 - n, 8, bit(f, n));
      for (n = 8; n < 15; n++) marcar(8, tam - 15 + n, bit(f, n));
      marcar(8, tam - 8, true);
    }
    formato(0);
    if (v >= 7) {
      var r = v;
      for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      var vb = (v << 12) | r;
      for (i = 0; i < 18; i++) {
        var a = tam - 11 + i % 3, c = Math.floor(i / 3);
        marcar(a, c, bit(vb, i));
        marcar(c, a, bit(vb, i));
      }
    }

    // Las palabras, en zigzag de abajo hacia arriba, de dos columnas en dos.
    var n = 0;
    for (var der = tam - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (var vert = 0; vert < tam; vert++) {
        for (j = 0; j < 2; j++) {
          var x = der - j, sube = ((der + 1) & 2) === 0, y = sube ? tam - 1 - vert : vert;
          if (!fija[y][x] && n < palabras.length * 8) {
            celdas[y][x] = bit(palabras[n >>> 3], 7 - (n & 7));
            n++;
          }
        }
      }
    }

    function enmascarar(m) {
      for (var yy = 0; yy < tam; yy++) {
        for (var xx = 0; xx < tam; xx++) if (!fija[yy][xx] && MASCARAS[m](xx, yy)) celdas[yy][xx] = !celdas[yy][xx];
      }
    }
    var mejor = 0, menor = Infinity;
    for (var m = 0; m < 8; m++) {
      enmascarar(m);
      formato(m);
      var p = castigo(celdas, tam);
      if (p < menor) { menor = p; mejor = m; }
      enmascarar(m);
    }
    enmascarar(mejor);
    formato(mejor);
    return { version: v, tam: tam, celdas: celdas };
  }

  /** El castigo de la norma para elegir máscara: filas largas, cuadros de 2 × 2, el patrón del buscador
      y el desequilibrio entre oscuros y claros. */
  function castigo(c, tam) {
    var p = 0, oscuros = 0, x, y;
    function linea(valor) {
      var s = 0, corrida = 1;
      for (var i = 1; i <= valor.length; i++) {
        if (i < valor.length && valor[i] === valor[i - 1]) corrida++;
        else { if (corrida >= 5) s += corrida - 2; corrida = 1; }
      }
      var t = valor.map(function (b) { return b ? '1' : '0'; }).join('');
      var re = /(?=(10111010000|00001011101))/g;
      while (re.exec(t)) { s += 40; re.lastIndex++; }
      return s;
    }
    for (y = 0; y < tam; y++) {
      p += linea(c[y]);
      var col = [];
      for (x = 0; x < tam; x++) { col.push(c[x][y]); if (c[y][x]) oscuros++; }
      p += linea(col);
    }
    for (y = 0; y < tam - 1; y++) {
      for (x = 0; x < tam - 1; x++) {
        var v = c[y][x];
        if (v === c[y][x + 1] && v === c[y + 1][x] && v === c[y + 1][x + 1]) p += 3;
      }
    }
    var totalC = tam * tam;
    p += Math.floor(Math.abs(oscuros * 20 - totalC * 10) / totalC) * 10;
    return p;
  }

  /** El dibujo en texto SVG: un fondo claro con su margen y un solo trazo para los cuadritos oscuros. */
  function svg(m, opciones) {
    var o = opciones || {}, borde = o.borde == null ? 4 : o.borde, lado = m.tam + borde * 2, d = [];
    for (var y = 0; y < m.tam; y++) {
      for (var x = 0; x < m.tam; x++) if (m.celdas[y][x]) d.push('M' + (x + borde) + ' ' + (y + borde) + 'h1v1h-1z');
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + lado + ' ' + lado + '" shape-rendering="crispEdges">' +
      '<rect width="' + lado + '" height="' + lado + '" fill="' + o.claro + '"/>' +
      '<path d="' + d.join('') + '" fill="' + o.oscuro + '"/></svg>';
  }

  raiz.CoddvisorQr = { matriz: matriz, svg: svg };
})(window);
