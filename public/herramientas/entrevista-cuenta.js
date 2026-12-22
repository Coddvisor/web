/* Herramienta: «Practique su entrevista». La cuenta: qué preguntas salen, cómo se arma «hábleme de usted»
   y qué lleva la hoja. No toca la página ni guarda nada: recibe lo que la persona eligió y devuelve textos.

   Todas las preguntas, pistas, ejemplos y rótulos llegan de src/datos/entrevista.ts en
   window.CODDVISOR_ENTREVISTA. Aquí no se escribe ninguno. Sin esos datos, la cuenta no se registra y la
   pantalla dice «No cargó la cuenta».

   Promete: no da puntajes ni juzga lo que la persona escribe; una elección o un código que no existe se
   descarta; lo escrito se devuelve tal cual (solo se corta en su tope). */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_ENTREVISTA;
  if (!D) return;

  var GRUPOS = ['como', 'hice', 'busco'];

  function porId(lista, id) {
    for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
    return null;
  }
  function oficio(id) { return porId(D.oficios, id); }
  function hayExperiencia(id) { return !!porId(D.experiencias, id); }
  function vale(x, exp) { return !x.solo || x.solo === exp; }
  function llenar(frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : todo; });
  }

  /** Las preguntas, en orden: «hábleme de usted», las del puesto y las de casi todos. */
  function pasos(idOficio, exp) {
    var o = oficio(idOficio);
    if (!o || !hayExperiencia(exp)) return [];
    function paso(p) {
      return { id: p.id, hableme: p.id === D.hableme.id, pregunta: p.pregunta, pista: p.pista, ejemplo: typeof p.ejemplo === 'string' ? p.ejemplo : p.ejemplo[exp] };
    }
    return [D.hableme].concat(o.preguntas, D.comunes).filter(function (p) { return vale(p, exp); }).map(paso);
  }

  /** Las opciones de una de las tres elecciones: [{ id, texto }]. */
  function opciones(grupo, idOficio, exp) {
    var o = oficio(idOficio);
    if (!o || !hayExperiencia(exp)) return [];
    if (grupo === 'hice') {
      return o.hice[exp].concat([D.otraCosa]).map(function (t, i) { return { id: idOficio + '-' + exp + '-' + i, texto: t }; });
    }
    var lista = grupo === 'como' ? D.como : grupo === 'busco' ? D.busco : [];
    return lista.filter(function (x) { return vale(x, exp); }).map(function (x) { return { id: x.id, texto: x.texto }; });
  }

  /** { texto, faltan }: con las tres elecciones, el texto armado; si falta alguna, sus nombres. */
  function presentacion(idOficio, exp, elecciones) {
    var faltan = [], partes = [D.hableme.apertura];
    GRUPOS.forEach(function (g) {
      var x = porId(opciones(g, idOficio, exp), elecciones && elecciones[g]);
      if (x) partes.push(x.texto); else faltan.push(D.campos[g]);
    });
    return { texto: faltan.length ? '' : partes.join(' '), faltan: faltan };
  }

  function nombreDelPuesto(idOficio, exp) {
    var o = oficio(idOficio);
    if (!o) return '';
    return o.nombre + ', ' + (exp === 'con' ? D.textos.experienciaCon : D.textos.experienciaSin);
  }

  /** Lo que la persona anotó, pregunta por pregunta, en el orden en que salieron. */
  function notasEnTexto(idOficio, exp, notas) {
    return pasos(idOficio, exp).filter(function (p) { return String((notas || {})[p.id] || '').trim(); })
      .map(function (p) { return p.pregunta + '\n' + String(notas[p.id]).trim(); }).join('\n\n');
  }

  /** La hoja entera como texto, para copiarla. */
  function textoHoja(estado) {
    var o = oficio(estado && estado.oficio);
    if (!o || !hayExperiencia(estado.experiencia)) return '';
    var H = D.hoja, vinetas = function (l) { return l.map(function (t) { return '- ' + t; }).join('\n'); };
    var partes = [H.titulo + ': ' + nombreDelPuesto(estado.oficio, estado.experiencia)];
    var p = presentacion(estado.oficio, estado.experiencia, estado.elecciones);
    if (p.texto) partes.push(H.presentacion + '\n' + p.texto);
    var notas = notasEnTexto(estado.oficio, estado.experiencia, estado.notas);
    if (notas) partes.push(H.notas + '\n' + notas);
    partes.push(H.llevar + '\n' + vinetas(D.llevar));
    partes.push(H.ropa + '\n' + o.ropa);
    partes.push(H.preguntar + '\n' + vinetas(D.preguntar.concat([o.propia])));
    return partes.join('\n\n');
  }

  /** Lo guardado en el navegador, revisado: solo lo que existe hoy. Sirve también para lo que venga roto. */
  function limpiar(g) {
    var limpio = { oficio: null, experiencia: null, paso: 0, vista: 'inicio', notas: {}, elecciones: {} };
    if (!g || typeof g !== 'object') return limpio;
    if (typeof g.oficio === 'string' && oficio(g.oficio)) limpio.oficio = g.oficio;
    if (typeof g.experiencia === 'string' && hayExperiencia(g.experiencia)) limpio.experiencia = g.experiencia;

    // Las notas de cualquier puesto se conservan: la persona puede haber practicado dos.
    var conocidas = [D.hableme.id].concat(D.comunes.map(function (p) { return p.id; }));
    D.oficios.forEach(function (o) { o.preguntas.forEach(function (p) { conocidas.push(p.id); }); });
    conocidas.forEach(function (id) {
      var t = g.notas && g.notas[id];
      if (typeof t === 'string' && t) limpio.notas[id] = t.slice(0, D.topes.nota);
    });

    var lista = pasos(limpio.oficio, limpio.experiencia);
    if (!lista.length) return limpio;
    GRUPOS.forEach(function (gr) {
      var id = g.elecciones && g.elecciones[gr];
      if (porId(opciones(gr, limpio.oficio, limpio.experiencia), id)) limpio.elecciones[gr] = id;
    });
    var n = Math.floor(Number(g.paso)) || 0;
    limpio.paso = Math.min(Math.max(n, 0), lista.length - 1);
    limpio.vista = g.vista === 'hoja' || g.vista === 'inicio' ? g.vista : 'practica';
    return limpio;
  }

  raiz.CoddvisorEntrevista = {
    pasos: pasos, opciones: opciones, presentacion: presentacion, nombreDelPuesto: nombreDelPuesto,
    notasEnTexto: notasEnTexto, textoHoja: textoHoja, limpiar: limpiar, llenar: llenar, grupos: GRUPOS,
  };
})(window);
