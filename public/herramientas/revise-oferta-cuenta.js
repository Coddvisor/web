/* Herramienta: «Revise una oferta antes de responder». La cuenta.
   Cuenta los «sí» y busca en el mensaje pegado las palabras de las señales. No toca la página: recibe las
   respuestas y el texto, y devuelve lo que hay que decir.

   Las preguntas, sus palabras y todas las frases llegan de src/datos/revise-oferta.ts en
   window.CODDVISOR_REVISE. Aquí no se escribe ninguna. Sin esos datos, la cuenta no se registra.

   Promete:
   - Nunca da por buena una oferta: sin señales solo dice que no las vio, y mientras falten preguntas ni eso.
   - Del mensaje pegado no devuelve nada: solo las palabras de la lista. Puede traer nombres y números de
     otras personas.
   - Nada se guarda ni se envía: este archivo no sale de la página. */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_REVISE;
  if (!D) return;

  /** Sin tildes, sin mayúsculas, sin letras invisibles y con un solo espacio. NFKD vuelve comunes también
      las «letras» en negrita o cursiva de las publicaciones de redes (𝗬𝗮𝗽𝗲 se lee Yape). */
  function normal(t) {
    return String(t).normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200d\ufeff]/g, '').toLowerCase().replace(/\s+/g, ' ');
  }
  /** Una expresión para la palabra entera, con su plural: «curso» halla «cursos» e «inversión» halla
      «inversiones», pero «curso» no halla «concurso». */
  function expresion(palabra) {
    var partes = normal(palabra).split(' ').map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:es|s)?'; });
    return new RegExp('(^|[^a-z0-9])' + partes.join(' ') + '(?![a-z0-9])');
  }
  var BUSQUEDAS = [], PATRONES = [];
  D.preguntas.forEach(function (p, i) {
    p.palabras.forEach(function (palabra) { BUSQUEDAS.push({ re: expresion(palabra), palabra: palabra, i: i }); });
    p.patrones.forEach(function (x) { PATRONES.push({ re: new RegExp(x.re), palabra: x.palabra, i: i }); });
  });
  var NEUTRAS = D.neutras.map(function (re) { return new RegExp(re, 'g'); });
  var OTRAS = D.otras.map(function (s) {
    return { s: s, grupos: s.grupos.map(function (g) { return g.map(function (re) { return new RegExp(re); }); }) };
  });
  var ENLACE = new RegExp(D.enlaces.patron);
  var DEL_ENLACE = D.preguntas.map(function (p) { return p.id; }).indexOf(D.enlaces.pregunta);

  function llenar(frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : todo; });
  }

  function buscar(mensaje) {
    var texto = normal(mensaje), vistos = {}, hallados = [];
    function anotar(i, palabra) {
      var clave = i + ' ' + normal(palabra);
      if (vistos[clave]) return;
      vistos[clave] = true;
      hallados.push({ i: i, palabra: palabra });
    }
    // Las palabras se buscan sin las frases que no deben alarmar; los enlaces, en el mensaje entero.
    var limpio = NEUTRAS.reduce(function (t, re) { return t.replace(re, ' . '); }, texto);
    BUSQUEDAS.forEach(function (b) { if (b.re.test(limpio)) anotar(b.i, b.palabra); });
    // Las expresiones solo hablan de una pregunta que ninguna palabra señaló: así no se dice dos veces.
    var conPalabra = {};
    hallados.forEach(function (h) { conPalabra[h.i] = true; });
    PATRONES.forEach(function (x) { if (!conPalabra[x.i] && x.re.test(limpio)) anotar(x.i, x.palabra); });
    if (ENLACE.test(texto)) anotar(DEL_ENLACE, D.enlaces.palabra);
    var deLasPreguntas = hallados.sort(function (a, b) { return a.i - b.i; }).map(function (h) {
      var p = D.preguntas[h.i];
      return { palabra: h.palabra, pregunta: p.id, numero: h.i + 1, frase: llenar(D.estados.hallazgo, { palabra: h.palabra, numero: h.i + 1, corta: p.corta }) };
    });
    // Las señales que no son de ninguna pregunta: sin número, con su consejo.
    var deLasOtras = OTRAS.filter(function (o) {
      return o.grupos.some(function (g) { return g.every(function (re) { return re.test(limpio); }); });
    }).map(function (o) {
      return { palabra: o.s.palabra, pregunta: o.s.id, numero: 0, frase: llenar(D.estados.otra, { palabra: o.s.palabra, consejo: o.s.consejo }) };
    });
    return deLasPreguntas.concat(deLasOtras);
  }

  /** datos: { respuestas: { id: 'si' | 'no' }, mensaje: texto }. Devuelve:
      { estado: 'vacio' | 'alerta' | 'mirar' | 'faltan' | 'sin', veredicto, linea, marcadas: [ids],
        cortas: [frases], respondidas, hallazgos: [{ palabra, pregunta, numero, frase }], nota } */
  function revisar(datos) {
    var respuestas = (datos && datos.respuestas) || {};
    var mensaje = datos && typeof datos.mensaje === 'string' ? datos.mensaje.slice(0, D.limites.mensaje) : '';
    var hayMensaje = mensaje.trim() !== '';
    var marcadas = [], cortas = [], respondidas = 0;
    D.preguntas.forEach(function (p) {
      var r = respuestas[p.id];
      if (r === 'si' || r === 'no') respondidas++;
      if (r === 'si') { marcadas.push(p.id); cortas.push(p.corta); }
    });
    var hallazgos = hayMensaje ? buscar(mensaje) : [];
    var faltan = D.preguntas.length - respondidas;
    var E = D.estados;
    var estado, veredicto, linea;
    if (marcadas.length) {
      estado = 'alerta';
      veredicto = marcadas.length === 1 ? E.alerta.una : llenar(E.alerta.v, { n: marcadas.length });
      linea = E.alerta.l;
    } else if (hallazgos.length) {
      estado = 'mirar'; veredicto = E.mirar.v; linea = faltan ? E.mirar.l : E.mirar.contestadas;
    } else if (!respondidas && !hayMensaje) {
      estado = 'vacio'; veredicto = E.vacio.v; linea = E.vacio.l;
    } else if (faltan) {
      estado = 'faltan'; veredicto = E.faltan.v;
      linea = faltan === 1 ? E.faltan.una : llenar(E.faltan.l, { n: faltan });
    } else {
      estado = 'sin'; veredicto = E.sin.v; linea = E.sin.l;
    }
    return {
      estado: estado, veredicto: veredicto, linea: linea, marcadas: marcadas, cortas: cortas, respondidas: respondidas,
      hallazgos: hallazgos, nota: !hayMensaje ? '' : hallazgos.length ? E.conPalabras : E.sinPalabras,
    };
  }

  raiz.CoddvisorRevise = { revisar: revisar };
})(window);
