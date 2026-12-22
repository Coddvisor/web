/* Herramienta: «Arme su CV sin cuenta». La cuenta: guarda lo que la persona toca o escribe, arma el
   documento y escribe el PDF. No toca la página ni el teléfono: recibe datos y devuelve datos.

   Todo lo que dice y todo lo que limita (oficios, tareas, topes, títulos del PDF, avisos) llega de
   src/datos/cv.ts en window.CODDVISOR_CV. Sin esos datos, la cuenta no se registra.

   El PDF se escribe a mano, sin librerías: una hoja, una columna, texto que se selecciona, con las letras
   que todo lector ya tiene (Helvetica en WinAnsi), sin imágenes ni enlaces. Es la misma forma del PDF del CV
   de Coddvisor Talento (aplicaciones/talento/src/cv/pdf.ts y letra.ts de Coddvisor/coddvisor).

   Promete: nada entra al CV si la persona no lo tocó o lo escribió, y nada sale de este archivo salvo los
   datos que se le piden. */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_CV;
  if (!D) return;
  var T = D.topes;

  /* ---------- Piezas ---------- */
  var largo = function (t) { return Array.from(t).length; };
  var cortar = function (t, max) { return Array.from(t).slice(0, max).join(''); };
  /** Un solo renglón: sin saltos, letras de control ni espacios de más. */
  var limpio = function (t) { return String(t).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var llenar = function (frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : todo; });
  };
  var porCodigo = function (lista, codigo) { return lista.filter(function (o) { return o.codigo === codigo; })[0]; };
  /** Las frases de los códigos marcados, en el orden de la lista. */
  var frases = function (lista, codigos) {
    return lista.filter(function (o) { return codigos.indexOf(o.codigo) >= 0; }).map(function (o) { return o.texto; });
  };
  var copia = function (x) { return JSON.parse(JSON.stringify(x)); };
  var tareasDe = function (codigo) { var o = porCodigo(D.oficios, codigo); return o ? o.tareas : D.generales; };
  var alternar = function (lista, codigo, si) {
    var sin = lista.filter(function (c) { return c !== codigo; });
    return si ? sin.concat(codigo) : sin;
  };

  /* ---------- Lo que la persona toca y escribe ---------- */
  function nuevo() {
    return { respuesta: '', nombre: '', distrito: '', celular: '', oficios: [], horarios: [], estudios: '', trabajos: [],
      primer: { respuestas: {}, tareas: {}, propias: [] } };
  }
  var bien = function (cv) { return { cv: cv }; };
  var mal = function (cv, motivo) { return { cv: cv, motivo: motivo }; };

  var MAXIMOS = { nombre: T.letrasDelNombre, distrito: T.letrasDelDistrito, celular: T.letrasDelDistrito };
  function poner(cv, campo, valor) {
    var n = copia(cv);
    if (MAXIMOS[campo]) n[campo] = cortar(String(valor), MAXIMOS[campo]);
    else if (campo === 'respuesta') n.respuesta = valor === 'si' || valor === 'todavia' ? valor : '';
    else if (campo === 'estudios') n.estudios = porCodigo(D.estudios, valor) ? valor : '';
    return bien(n);
  }
  function marcar(cv, lista, codigo, si) {
    var opciones = lista === 'oficios' ? D.oficios : D.horarios;
    if (!porCodigo(opciones, codigo)) return bien(cv);
    var n = copia(cv);
    n[lista] = alternar(n[lista], codigo, si);
    return bien(n);
  }

  function agregarTrabajo(cv) {
    if (cv.trabajos.length >= T.trabajos) return mal(cv, 'tope_de_trabajos');
    var n = copia(cv);
    n.trabajos.push({ oficio: '', lugar: '', tiempo: '', tareas: [], propias: [] });
    return bien(n);
  }
  function conTrabajo(cv, i, cambiar) {
    if (!cv.trabajos[i]) return mal(cv, 'trabajo_inexistente');
    var n = copia(cv);
    var motivo = cambiar(n.trabajos[i], n);
    return motivo ? mal(cv, motivo) : bien(n);
  }
  function quitarTrabajo(cv, i) { return conTrabajo(cv, i, function (t, n) { n.trabajos.splice(i, 1); }); }
  function ponerTrabajo(cv, i, campo, valor) {
    return conTrabajo(cv, i, function (t) {
      if (campo === 'oficio') {
        var codigo = porCodigo(D.oficios, valor) ? valor : '';
        // Las tarjetas marcadas eran de otro oficio; lo escrito con sus palabras se queda.
        if (codigo !== t.oficio) { t.oficio = codigo; t.tareas = []; }
      } else if (campo === 'lugar') t.lugar = cortar(String(valor), T.letrasDelLugar);
      else if (campo === 'tiempo') t.tiempo = porCodigo(D.tiempos, valor) ? valor : '';
    });
  }
  function marcarTarea(cv, i, codigo, si) {
    return conTrabajo(cv, i, function (t) {
      if (!porCodigo(tareasDe(t.oficio), codigo)) return;
      if (si && t.tareas.indexOf(codigo) < 0 && t.tareas.length + t.propias.length >= T.tareasPorTrabajo) return 'tope_de_tareas';
      t.tareas = alternar(t.tareas, codigo, si);
    });
  }

  function cuantasSinExperiencia(primer) {
    return D.hechos.reduce(function (n, h) {
      return n + (primer.respuestas[h.codigo] === 'si' ? (primer.tareas[h.codigo] || []).length : 0);
    }, primer.propias.length);
  }
  function responder(cv, hecho, respuesta) {
    if (!porCodigo(D.hechos, hecho)) return bien(cv);
    var n = copia(cv);
    n.primer.respuestas[hecho] = respuesta === 'si' ? 'si' : 'no';
    return bien(n);
  }
  function marcarHecho(cv, hecho, codigo, si) {
    var h = porCodigo(D.hechos, hecho);
    if (!h || !porCodigo(h.tareas, codigo)) return bien(cv);
    var n = copia(cv);
    var actuales = n.primer.tareas[hecho] || [];
    if (si) n.primer.respuestas[hecho] = 'si';
    n.primer.tareas[hecho] = alternar(actuales, codigo, si);
    return cuantasSinExperiencia(n.primer) > T.tareasPorTrabajo ? mal(cv, 'tope_de_tareas') : bien(n);
  }

  /** «donde»: el número del trabajo, o «primer» para quien no tiene experiencia. */
  function agregarPropia(cv, donde, texto) {
    var dicho = limpio(texto);
    if (dicho === '') return mal(cv, 'propia_vacia');
    if (largo(dicho) > T.letrasPorPropia) return mal(cv, 'propia_muy_larga');
    if (donde === 'primer') {
      if (cv.primer.propias.length >= T.propiasPorTrabajo) return mal(cv, 'tope_de_propias');
      if (cuantasSinExperiencia(cv.primer) >= T.tareasPorTrabajo) return mal(cv, 'tope_de_tareas');
      var n = copia(cv);
      n.primer.propias.push(dicho);
      return bien(n);
    }
    return conTrabajo(cv, donde, function (t) {
      if (t.propias.length >= T.propiasPorTrabajo) return 'tope_de_propias';
      if (t.tareas.length + t.propias.length >= T.tareasPorTrabajo) return 'tope_de_tareas';
      t.propias.push(dicho);
    });
  }
  function quitarPropia(cv, donde, posicion) {
    if (donde === 'primer') {
      var n = copia(cv);
      n.primer.propias.splice(posicion, 1);
      return bien(n);
    }
    return conTrabajo(cv, donde, function (t) { t.propias.splice(posicion, 1); });
  }

  /** La frase de un tope o un problema, con su cifra. */
  function frase(motivo) {
    var maximo = { tope_de_trabajos: T.trabajos, tope_de_tareas: T.tareasPorTrabajo, tope_de_propias: T.propiasPorTrabajo, propia_muy_larga: T.letrasPorPropia }[motivo];
    return llenar(D.textos.errores[motivo] || D.textos.revise[motivo] || '', { maximo: maximo });
  }

  /* ---------- Las letras del PDF ---------- */
  // Los anchos de Helvetica y Helvetica en negrita, en milésimas, del número 32 al 255 de WinAnsi.
  var ANCHOS = {
    normal: ('278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,' +
      '667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,' +
      '556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,' +
      '556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,' +
      '278,333,556,556,556,556,260,556,333,737,370,556,584,0,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,' +
      '667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,' +
      '556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500').split(',').map(Number),
    negrita: ('278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,' +
      '722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,' +
      '556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,' +
      '556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,' +
      '278,333,556,556,556,556,280,556,333,737,370,556,584,0,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,' +
      '722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,' +
      '556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556').split(',').map(Number),
  };
  var ALTOS = [0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017d, 0,
    0, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e, 0x0178];
  var BYTE = {};
  var b;
  for (b = 32; b <= 126; b++) BYTE[b] = b;
  for (b = 160; b <= 255; b++) if (b !== 173) BYTE[b] = b;
  ALTOS.forEach(function (cp, i) { if (cp) BYTE[cp] = 128 + i; });
  var EQUIVALENTES = { '\u2010': '-', '\u2011': '-', '\u2012': '\u2013', '\u2212': '-', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ' };

  /** Un texto con las letras que tiene el PDF. Lo que no existe se cambia por su letra base o se quita. */
  function paraElPdf(original, quitadas) {
    var salida = '';
    Array.from(limpio(original)).forEach(function (c) {
      if (EQUIVALENTES[c] !== undefined) salida += EQUIVALENTES[c];
      else if (BYTE[c.codePointAt(0)] !== undefined) salida += c;
      else {
        var base = c.normalize('NFD').replace(/\p{M}/gu, '');
        if (base !== '' && base !== c && Array.from(base).every(function (x) { return BYTE[x.codePointAt(0)] !== undefined; })) salida += base;
        else if (quitadas && !/^[\p{M}\p{Cc}\p{Cf}]$/u.test(c) && quitadas.indexOf(c) < 0) quitadas.push(c);
      }
    });
    return salida.replace(/ {2,}/g, ' ').trim();
  }
  function ancho(texto, letra, tamano) {
    var suma = 0;
    Array.from(texto).forEach(function (c) {
      var x = BYTE[c.codePointAt(0)];
      suma += ANCHOS[letra][(x === undefined ? 110 : x) - 32];
    });
    return suma * tamano / 1000;
  }

  /* ---------- El documento ---------- */
  /** Lo que entra al CV, ya limpio, con lo que hay que corregir («problemas», frenan) y lo que conviene
      revisar («avisos», no frenan). */
  function documento(cv) {
    var avisos = [], problemas = [];
    var texto = function (valor, casillero, obligatorio) {
      var quitadas = [];
      var t = paraElPdf(valor, quitadas);
      // Si un casillero obligatorio queda vacío, ya lo dice su problema: el aviso sobraría.
      if (quitadas.length && (t || !obligatorio)) {
        var aviso = llenar(D.textos.revise.letras, { casillero: casillero, letras: quitadas.join(' ') });
        if (avisos.indexOf(aviso) < 0) avisos.push(aviso);
      }
      return t;
    };
    var C = D.casilleros;
    var doc = { nombre: texto(cv.nombre, C.nombre.etiqueta, true), distrito: texto(cv.distrito, C.distrito.etiqueta, true) };
    // Escrito solo con otro alfabeto o con dibujos no es «vacío»: se dice que use el abecedario.
    ['nombre', 'distrito'].forEach(function (k) {
      if (!doc[k]) problemas.push({ campo: k, motivo: (limpio(cv[k]) ? 'letras_' : 'falta_') + k });
    });

    var celular = limpio(cv.celular);
    if (celular) {
      var numeros = celular.replace(/\D/g, '').length;
      if (!/^\+?[\d -]*$/.test(celular) || numeros === 0) problemas.push({ campo: 'celular', motivo: 'celular_invalido' });
      else if (numeros > T.numerosDelCelular) problemas.push({ campo: 'celular', motivo: 'celular_largo' });
      else {
        doc.celular = celular;
        if (numeros < T.celularMinimo) avisos.push(D.textos.revise.celular_corto);
      }
    }

    doc.busca = D.oficios.filter(function (o) { return cv.oficios.indexOf(o.codigo) >= 0; }).map(function (o) { return o.nombre; });
    doc.horarios = frases(D.horarios, cv.horarios);
    var propias = function (lista) {
      return lista.map(function (p) { return texto(p, D.textos.revise.lugar_tareas); }).filter(Boolean);
    };
    doc.trabajos = cv.respuesta !== 'si' ? [] : cv.trabajos.map(function (t) {
      var o = porCodigo(D.oficios, t.oficio), tiempo = porCodigo(D.tiempos, t.tiempo);
      return {
        oficio: o ? o.nombre : '',
        lugar: texto(t.lugar, D.textos.trabajo.lugar),
        tiempo: tiempo ? tiempo.texto : '',
        tareas: frases(tareasDe(t.oficio), t.tareas).concat(propias(t.propias)),
      };
    }).filter(function (t) { return t.oficio || t.lugar || t.tareas.length; });
    doc.primerTrabajo = [];
    if (cv.respuesta === 'todavia') {
      D.hechos.forEach(function (h) {
        if (cv.primer.respuestas[h.codigo] === 'si') doc.primerTrabajo = doc.primerTrabajo.concat(frases(h.tareas, cv.primer.tareas[h.codigo] || []));
      });
      doc.primerTrabajo = doc.primerTrabajo.concat(propias(cv.primer.propias));
    }
    var estudio = cv.respuesta === 'si' && porCodigo(D.estudios, cv.estudios);
    if (estudio) doc.estudios = estudio.texto;

    doc.vacio = !limpio(cv.nombre) && !limpio(cv.distrito) && !celular && !doc.busca.length && !doc.horarios.length &&
      !doc.trabajos.length && !doc.primerTrabajo.length;
    doc.problemas = problemas;
    doc.avisos = avisos;
    return doc;
  }

  /** El CV como una lista de renglones con su papel: la vista en la pantalla y el PDF salen de aquí. */
  function lineasDe(doc) {
    var salida = [];
    var poner = function (tipo, texto) { if (texto) salida.push({ tipo: tipo, texto: texto }); };
    var seccion = function (titulo, tipo, textos) {
      if (!textos.length) return;
      poner('titulo', titulo);
      textos.forEach(function (t) { poner(tipo, t); });
    };
    poner('nombre', doc.nombre);
    poner('dato', doc.distrito);
    if (doc.celular) poner('dato', D.pdf.celular + ': ' + doc.celular);
    seccion(D.pdf.busca, 'texto', doc.busca.length ? [doc.busca.join(', ')] : []);
    seccion(D.pdf.horarios, 'texto', doc.horarios.length ? [doc.horarios.join(', ')] : []);
    if (doc.trabajos.length) {
      poner('titulo', D.pdf.experiencia);
      doc.trabajos.forEach(function (t) {
        poner('subtitulo', [t.oficio, t.lugar, t.tiempo].filter(Boolean).join(' - '));
        t.tareas.forEach(function (x) { poner('punto', x); });
      });
    }
    seccion(D.pdf.primerTrabajo, 'punto', doc.primerTrabajo);
    seccion(D.pdf.estudios, 'texto', doc.estudios ? [doc.estudios] : []);
    return salida;
  }

  /* ---------- El PDF ---------- */
  var MARGEN = 50, SANGRIA = 14, INTERLINEA = 1.3;
  // Del más cómodo de leer al más apretado: el primero que cabe en la hoja.
  var TAMANOS = [12, 11.5, 11, 10.5, 10, 9.5, 9];

  /** Los renglones que caben en «maximo», partiendo por palabras y, si no cabe una, por letras. */
  function partir(texto, letra, tamano, maximo) {
    var salida = [], actual = '';
    var cabe = function (t) { return ancho(t, letra, tamano) <= maximo; };
    texto.split(' ').forEach(function (palabra) {
      if (!palabra) return;
      var prueba = actual ? actual + ' ' + palabra : palabra;
      if (cabe(prueba)) { actual = prueba; return; }
      if (actual) salida.push(actual);
      var resto = palabra;
      while (!cabe(resto)) {
        var letras = Array.from(resto), n = letras.length - 1;
        while (n > 1 && !cabe(letras.slice(0, n).join(''))) n--;
        salida.push(letras.slice(0, n).join(''));
        resto = letras.slice(n).join('');
      }
      actual = resto;
    });
    if (actual) salida.push(actual);
    return salida;
  }

  // Cada papel: su letra, cuánto crece sobre el tamaño base y cuánto se baja antes (en tamaños base).
  var ESTILO = {
    nombre: { letra: 'negrita', mas: 9, antes: 0 },
    dato: { letra: 'normal', mas: 1, antes: 1.45 },
    titulo: { letra: 'negrita', mas: 1.5, antes: 1.9 },
    texto: { letra: 'normal', mas: 0, antes: 1.4 },
    subtitulo: { letra: 'negrita', mas: 0, antes: 1.7 },
    punto: { letra: 'normal', mas: 0, antes: 1.4 },
  };

  function acomodar(lineas, tamano) {
    var util = D.hoja.ancho - 2 * MARGEN;
    var puestas = [], y = D.hoja.alto - MARGEN, anterior = null;
    lineas.forEach(function (l) {
      var e = ESTILO[l.tipo], t = tamano + e.mas, punto = l.tipo === 'punto';
      // El primer dato se separa del nombre; el primer renglón de la hoja baja lo que mide su letra.
      var antes = anterior === null ? t : (l.tipo === 'dato' && anterior === 'nombre' ? 2.1 : e.antes) * tamano;
      var x = MARGEN + (punto ? SANGRIA : 0);
      partir(l.texto, e.letra, t, util - (punto ? SANGRIA : 0)).forEach(function (renglon, i) {
        y -= i === 0 ? antes : t * INTERLINEA;
        if (i === 0 && punto) puestas.push({ texto: '\u2022', letra: 'normal', tamano: t, x: MARGEN, y: y });
        puestas.push({ texto: renglon, letra: e.letra, tamano: t, x: x, y: y });
      });
      anterior = l.tipo;
    });
    return y >= MARGEN ? puestas : null;
  }

  /** Un texto como cadena PDF: cada letra con su número de WinAnsi, en octal si no es ASCII. */
  function cadena(texto) {
    var salida = '';
    Array.from(texto).forEach(function (c) {
      var x = BYTE[c.codePointAt(0)];
      if (x === undefined) return;
      salida += x >= 32 && x < 127 && x !== 40 && x !== 41 && x !== 92 ? String.fromCharCode(x) : '\\' + ('00' + x.toString(8)).slice(-3);
    });
    return '(' + salida + ')';
  }
  /** El título del archivo, en UTF-16 escrito en hexadecimal. */
  function titulo(texto) {
    var h = 'FEFF';
    for (var i = 0; i < texto.length; i++) h += ('000' + texto.charCodeAt(i).toString(16).toUpperCase()).slice(-4);
    return '<' + h + '>';
  }
  var numero = function (n) { return String(Math.round(n * 100) / 100); };

  /** El CV como los bytes de un PDF de una hoja. Si ni con la letra más chica cabe, lanza «no_cabe». */
  function pdf(doc) {
    var lineas = lineasDe(doc), puestas = null;
    for (var i = 0; i < TAMANOS.length && !puestas; i++) puestas = acomodar(lineas, TAMANOS[i]);
    if (!puestas) throw new Error('no_cabe');
    var contenido = 'BT\n';
    puestas.forEach(function (l) {
      contenido += '/' + (l.letra === 'normal' ? 'F1' : 'F2') + ' ' + numero(l.tamano) + ' Tf 1 0 0 1 ' + numero(l.x) + ' ' + numero(l.y) + ' Tm ' + cadena(l.texto) + ' Tj\n';
    });
    contenido += 'ET\n';
    var objetos = [
      '<< /Type /Catalog /Pages 2 0 R /Lang (es-PE) /ViewerPreferences << /DisplayDocTitle true >> >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + numero(D.hoja.ancho) + ' ' + numero(D.hoja.alto) + '] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
      '<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + 'endstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      '<< /Title ' + titulo(llenar(D.pdf.titulo, { nombre: doc.nombre })) + ' >>',
    ];
    // Todo el archivo es ASCII: el largo de la cadena es el largo en bytes.
    var salida = '%PDF-1.4\n', posiciones = [];
    objetos.forEach(function (o, n) {
      posiciones.push(salida.length);
      salida += (n + 1) + ' 0 obj\n' + o + '\nendobj\n';
    });
    var xref = salida.length;
    salida += 'xref\n0 ' + (objetos.length + 1) + '\n0000000000 65535 f \n';
    posiciones.forEach(function (p) { salida += ('000000000' + p).slice(-10) + ' 00000 n \n'; });
    salida += 'trailer\n<< /Size ' + (objetos.length + 1) + ' /Root 1 0 R /Info ' + objetos.length + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    var bytes = new Uint8Array(salida.length);
    for (var k = 0; k < salida.length; k++) bytes[k] = salida.charCodeAt(k);
    return bytes;
  }

  var LARGO_DEL_ARCHIVO = 80;
  function nombreDeArchivo(doc) {
    var nombre = llenar(D.pdf.archivo, { nombre: doc.nombre, oficio: doc.busca[0] || '' })
      .replace(/[\\/:*?"<>|]/g, ' ').replace(/\.+(\s|$)|(^|\s)\.+/g, ' ').replace(/\s+/g, ' ').trim();
    return cortar(nombre, LARGO_DEL_ARCHIVO).trim() + '.pdf';
  }

  /* ---------- Lo guardado y el ejemplo ---------- */
  /** Rehace un CV con los mismos pasos que la pantalla: lo que no exista o pase un tope no entra. */
  function rehacer(g) {
    var lista = function (x) { return Array.isArray(x) ? x : []; };
    var texto = function (x) { return typeof x === 'string' ? x : ''; };
    var cv = nuevo();
    var paso = function (r) { cv = r.cv; };
    ['nombre', 'distrito', 'celular', 'respuesta', 'estudios'].forEach(function (k) { paso(poner(cv, k, texto(g[k]))); });
    ['oficios', 'horarios'].forEach(function (k) { lista(g[k]).forEach(function (c) { paso(marcar(cv, k, c, true)); }); });
    lista(g.trabajos).forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      var antes = cv.trabajos.length;
      paso(agregarTrabajo(cv));
      if (cv.trabajos.length === antes) return;
      ['oficio', 'lugar', 'tiempo'].forEach(function (k) { paso(ponerTrabajo(cv, antes, k, texto(t[k]))); });
      lista(t.tareas).forEach(function (c) { paso(marcarTarea(cv, antes, c, true)); });
      lista(t.propias).forEach(function (p) { paso(agregarPropia(cv, antes, texto(p))); });
    });
    var primer = g.primer || {};
    D.hechos.forEach(function (h) {
      lista((primer.tareas || {})[h.codigo]).forEach(function (c) { paso(marcarHecho(cv, h.codigo, c, true)); });
      var r = (primer.respuestas || {})[h.codigo];
      if (r === 'si' || r === 'no') paso(responder(cv, h.codigo, r));
    });
    lista(primer.propias).forEach(function (p) { paso(agregarPropia(cv, 'primer', texto(p))); });
    return cv;
  }
  /** Lo guardado en el teléfono, o null si no sirve. */
  function leer(guardado) {
    var g;
    try { g = JSON.parse(guardado); } catch (e) { return null; }
    return g && typeof g === 'object' && !Array.isArray(g) ? rehacer(g) : null;
  }
  function ejemplo() { return rehacer(D.ejemplo); }

  raiz.CoddvisorCv = {
    nuevo: nuevo, poner: poner, marcar: marcar, agregarTrabajo: agregarTrabajo, quitarTrabajo: quitarTrabajo,
    ponerTrabajo: ponerTrabajo, marcarTarea: marcarTarea, responder: responder, marcarHecho: marcarHecho,
    agregarPropia: agregarPropia, quitarPropia: quitarPropia, frase: frase, documento: documento, lineasDe: lineasDe,
    pdf: pdf, nombreDeArchivo: nombreDeArchivo, leer: leer, ejemplo: ejemplo,
  };
})(window);
