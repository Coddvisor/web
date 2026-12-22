/* Herramienta: «Mensaje para pedir trabajo». La cuenta: arma el mensaje para WhatsApp.
   No toca la página: recibe lo que la persona escribió y el reloj, y devuelve el mensaje, su enlace y lo
   que hay que decirle.

   Las frases, los turnos, los saludos, los topes y la hora de Lima llegan de src/datos/pedir-trabajo.ts en
   window.CODDVISOR_PEDIR. Aquí no se escribe ninguno. Sin esos datos, la cuenta no se registra.

   Promete:
   - Lo escrito no se interpreta: un «$&» o una etiqueta salen tal cual, y un salto de línea pegado no
     agrega una línea al mensaje.
   - El enlace de WhatsApp no lleva número: la persona elige el chat.
   - Nada se guarda ni se envía: este archivo no sale de la página. */
(function (raiz) {
  'use strict';
  var D = raiz.CODDVISOR_PEDIR;
  if (!D) return;

  var NUMERO = new RegExp(D.patrones.numero);
  var DIRECCION = new RegExp(D.patrones.direccion, 'i');

  /** Un texto limpio y con su tope, sin partir una letra por la mitad. */
  function texto(t, max) {
    if (typeof t !== 'string') return '';
    var limpio = t.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(limpio).slice(0, max).join('').trim();
  }
  function llenar(frase, valores) {
    return frase.replace(/\{(\w+)\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : todo; });
  }
  function listar(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(D.conectores.coma) + D.conectores.y + items[items.length - 1];
  }
  /** «Limpieza» va en medio de la frase como «limpieza»; una sigla («TI») se queda como está. */
  function enMinuscula(t) {
    return /^\p{Lu}\p{Ll}/u.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  }
  function elegido(lista, id) { return lista.filter(function (x) { return x.id === id; })[0]; }
  function horaDeLaZona(ahora) { return new Date(ahora + D.zona.minutosDesdeUtc * 60000).getUTCHours(); }

  /** datos: { oficio, turno, distrito, nombre, cuando, aviso: 'si' | 'no', primero: 'si' | 'no' }; ahora:
      el reloj, en milisegundos de la hora universal. Devuelve:
      { estado: 'vacio' | 'falta' | 'listo', veredicto, linea, faltan: [claves], mensaje, enlace, avisos, consejo } */
  function armar(datos, ahora) {
    datos = datos || {};
    var oficio = texto(datos.oficio, D.limites.oficio);
    var distrito = texto(datos.distrito, D.limites.distrito);
    var nombre = texto(datos.nombre, D.limites.nombre);
    var turno = elegido(D.turnos, datos.turno);
    var cuando = elegido(D.cuandos, datos.cuando);

    var faltan = [];
    if (!oficio) faltan.push('oficio');
    if (!turno) faltan.push('turno');
    if (!distrito) faltan.push('distrito');

    var avisos = [];
    if ([oficio, distrito, nombre].some(function (t) { return NUMERO.test(t); })) avisos.push(D.avisos.numero);
    if (DIRECCION.test(distrito)) avisos.push(D.avisos.direccion);

    var salida = { estado: 'listo', veredicto: '', linea: '', faltan: faltan, mensaje: null, enlace: null, avisos: avisos, consejo: '' };
    if (faltan.length === 3 && !nombre && !cuando) {
      salida.estado = 'vacio'; salida.veredicto = D.estados.vacio.v; salida.linea = D.estados.vacio.l;
      return salida;
    }
    if (faltan.length) {
      salida.estado = 'falta'; salida.veredicto = D.estados.falta.v;
      salida.linea = llenar(D.estados.falta.l, { lista: listar(faltan.map(function (k) { return D.faltan[k]; })) });
      return salida;
    }

    var hora = horaDeLaZona(ahora), m = D.mensaje;
    var saludo = D.saludos.filter(function (s) { return hora < s.antesDe; })[0].texto;
    var lineas = [nombre ? saludo + ' ' + llenar(m.nombre, { nombre: nombre }) : saludo];
    lineas.push(llenar(datos.aviso === 'no' ? m.sinAviso : m.conAviso, { oficio: enMinuscula(oficio) }));
    lineas.push(llenar(m.donde, { distrito: distrito, turno: turno.frase }));
    if (cuando) lineas.push(llenar(m.cuando, { cuando: cuando.frase }));
    if (datos.primero === 'si') lineas.push(m.primero);
    lineas.push(m.cierre);

    salida.mensaje = lineas.join('\n');
    salida.enlace = D.whatsapp.base + encodeURIComponent(salida.mensaje);
    salida.veredicto = D.estados.listo.v;
    salida.linea = D.estados.listo.l;
    salida.consejo = hora < D.horaSugerida.desde || hora >= D.horaSugerida.hasta ? D.consejoHora : '';
    return salida;
  }

  raiz.CoddvisorPedir = { armar: armar };
})(window);
