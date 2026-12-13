/* Coddvisor, sitio público. Un solo archivo, sin librerías.
   1. Contacto: WhatsApp y correo salen de data-whatsapp y data-correo del <body>.
   2. Formularios: guardan el pedido en /api/contacto; si eso falla, abren WhatsApp o el correo.
      Con el pedido va el recorrido: las páginas de este sitio que la persona abrió en esta visita.
      Se anota solo en su navegador (sessionStorage) y sale únicamente si envía el formulario.
   3. (Ya no está: el panel «¿Cómo le va hoy?» se queda quieto tal como viene en el HTML.)
   4. Pestañas de «Qué hace»: cambian solo con un clic o con el teclado, nunca solas.
   5. (Ya no está: nada aparece al bajar; la página se ve entera desde el inicio.)
   6. Menú: un grupo abierto a la vez, Escape lo cierra, y en celular se abre a pantalla completa.
   7. El teléfono de la portada y de cada rubro: muestra una pantalla y cambia con sus botones.
   8. En las lecturas largas (data-lectura), la cabecera se aparta al bajar y vuelve al subir (EX-17).
   Nada avanza solo ni se anima al bajar: la calma de la guía de marca, versión 6. La única excepción
   es la 8, que responde al desplazamiento de quien lee; el movimiento lo pone el CSS. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  raiz.classList.add('js');

  /* ---------- 1. Contacto ---------- */
  var correo = (document.body.getAttribute('data-correo') || '').trim();
  var whatsapp = (document.body.getAttribute('data-whatsapp') || '').replace(/\D/g, '');

  function formatoWhatsapp(n) {
    // 51987654321 → +51 987 654 321
    var m = n.match(/^51(\d{3})(\d{3})(\d{3})$/);
    return m ? '+51 ' + m[1] + ' ' + m[2] + ' ' + m[3] : '+' + n;
  }
  if (whatsapp) {
    document.querySelectorAll('[data-wa]').forEach(function (a) {
      a.href = 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent('Hola. Quiero probar Coddvisor.');
      a.target = '_blank';
      a.rel = 'noopener';
      if (a.hasAttribute('data-wa-texto')) a.querySelector('span').textContent = 'WhatsApp: ' + formatoWhatsapp(whatsapp);
      a.hidden = false;
    });
  }

  /* ---------- 2. Formularios ----------
     Primero se guarda el pedido en el sitio (/api/contacto). Solo si eso falla (sin internet,
     servidor caído, o en la computadora de desarrollo, donde /api no existe) se abre WhatsApp o
     el correo con el mensaje listo, y además se muestra el mensaje para copiarlo a mano.
     Así lo peor que puede pasar es lo que pasaba antes de tener servidor, nunca menos. */
  function abrir(texto) {
    if (whatsapp) {
      // Misma pestaña y no una ventana nueva: después de esperar al servidor, el navegador ya no
      // considera que la persona hizo clic y bloquearía la ventana emergente.
      window.location.href = 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(texto);
      return 'whatsapp';
    }
    window.location.href = 'mailto:' + correo + '?subject=' + encodeURIComponent('Quiero probar Coddvisor') + '&body=' + encodeURIComponent(texto);
    return 'correo';
  }
  // Número único del pedido: si la persona pulsa dos veces o la red reintenta, el servidor
  // reconoce que es el mismo y no lo guarda dos veces.
  /* Recorrido de esta visita: rutas del sitio, sin repetir, en el orden en que se abrieron. */
  var RECORRIDO_MAX = 15;
  function leerRecorrido() {
    try { var r = JSON.parse(sessionStorage.getItem('recorrido') || '[]'); return Array.isArray(r) ? r : []; }
    catch (e) { return []; }
  }
  try {
    var recorrido = leerRecorrido();
    if (recorrido.indexOf(location.pathname) === -1 && recorrido.length < RECORRIDO_MAX) {
      recorrido.push(location.pathname);
      sessionStorage.setItem('recorrido', JSON.stringify(recorrido));
    }
  } catch (e) {}

  function nuevoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function guardar(datos) {
    var control = 'AbortController' in window ? new AbortController() : null;
    var reloj = setTimeout(function () { if (control) control.abort(); }, 10000);
    return fetch('/api/contacto', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(datos),
      signal: control ? control.signal : undefined
    }).then(function (r) {
      clearTimeout(reloj);
      return r.json().catch(function () { return {}; }).then(function (j) { return { estado: r.status, cuerpo: j }; });
    }, function () {
      clearTimeout(reloj);
      return { estado: 0, cuerpo: {} };
    });
  }
  document.querySelectorAll('form[data-form]').forEach(function (form) {
    var nombreForm = form.getAttribute('data-form');
    var estado = form.querySelector('[data-estado="' + nombreForm + '"]');
    var respaldo = form.querySelector('[data-respaldo="' + nombreForm + '"]');
    var boton = form.querySelector('button[type="submit"]');
    var textoBoton = boton ? boton.textContent : '';
    var id = nuevoId();
    var enviando = false;

    function decir(t) { if (estado) estado.textContent = t; }
    function mostrarRespaldo(texto, via) {
      if (!respaldo) return;
      respaldo.querySelector('[data-respaldo-texto]').value = texto;
      respaldo.querySelector('[data-respaldo-a]').textContent = via === 'whatsapp' ? 'WhatsApp ' + formatoWhatsapp(whatsapp) : correo;
      respaldo.hidden = false;
    }
    if (respaldo) {
      respaldo.querySelector('[data-respaldo-copiar]').addEventListener('click', function () {
        var area = respaldo.querySelector('[data-respaldo-texto]');
        var listo = function () { decir('Mensaje copiado. Péguelo y envíelo.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(area.value).then(listo, function () { area.select(); });
        } else { area.select(); try { document.execCommand('copy'); listo(); } catch (e) {} }
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (enviando) return;
      if (!form.reportValidity()) return;
      var d = new FormData(form);
      var v = function (k) { return String(d.get(k) || '').trim(); };
      var texto = 'Hola. Quiero que mi negocio sea de los primeros en probar Coddvisor.\n' +
        'Nombre: ' + v('nombre') + '\n' +
        'WhatsApp: ' + v('whatsapp') + '\n' +
        'Qué vende: ' + (v('vende') || '-') + '\n' +
        'Personas que trabajan: ' + v('personas') + '\n' +
        'Sedes: ' + v('sedes');

      enviando = true;
      if (boton) { boton.disabled = true; boton.textContent = 'Enviando…'; }
      decir('');
      if (respaldo) respaldo.hidden = true;

      guardar({
        id: id, nombre: v('nombre'), whatsapp: v('whatsapp'), vende: v('vende'),
        personas: v('personas'), sedes: v('sedes'), sitio_web: v('sitio_web'),
        pagina: location.pathname, recorrido: leerRecorrido()
      }).then(function (r) {
        enviando = false;
        if (boton) { boton.disabled = false; boton.textContent = textoBoton; }
        if (r.estado === 200 && r.cuerpo.ok) {
          form.reset();
          id = nuevoId();
          decir('Listo, ' + (v('nombre').split(' ')[0] || '') + '. Recibimos sus datos y le escribimos al WhatsApp que nos dejó.');
          return;
        }
        if (r.estado === 400 && r.cuerpo.error) {
          // Un dato que corregir: la persona lo arregla y vuelve a enviar, sin salir del sitio.
          decir(r.cuerpo.error);
          return;
        }
        // No se pudo guardar: se usa el camino de antes, sin perder lo que escribió.
        var via = abrir(texto);
        decir(via === 'whatsapp'
          ? 'No pudimos guardar sus datos. Se abrió WhatsApp con su mensaje listo: solo falta enviarlo.'
          : 'No pudimos guardar sus datos. Se abrió su correo con el mensaje listo: solo falta enviarlo.');
        mostrarRespaldo(texto, via);
      });
    });
  });

  /* ---------- 4. Pestañas de «Qué hace» ----------
     Cada pestaña es un botón: el clic, Enter y Espacio la abren. Nada cambia solo. */
  var cuerpo = document.getElementById('producto-cuerpo');
  if (cuerpo) {
    var pestanas = Array.prototype.slice.call(cuerpo.querySelectorAll('.pestana'));
    var pantallas = Array.prototype.slice.call(cuerpo.querySelectorAll('.pantalla'));
    var activar = function (i) {
      pestanas.forEach(function (p, k) {
        var on = k === i;
        p.classList.toggle('es-activa', on);
        p.querySelector('.pestana-b').setAttribute('aria-expanded', on ? 'true' : 'false');
        p.querySelector('.pestana-det').hidden = !on;
      });
      pantallas.forEach(function (s, k) { s.hidden = k !== i; });
    };
    // Si se llega con /#vender, /#inventario o /#planilla (desde el menú), se abre esa pestaña
    // y se muestra la sección entera, con su título, y no solo la pestaña.
    var desdeAncla = function (ubicar) {
      var id = (window.location.hash || '').slice(1);
      var k = pestanas.findIndex(function (p) { return p.id === id; });
      if (k < 0) return false;
      activar(k);
      var seccion = cuerpo.closest('section');
      if (ubicar && seccion) seccion.scrollIntoView();
      return true;
    };
    if (!desdeAncla(false)) activar(0);
    // Al cargar, el navegador salta a la pestaña; se corrige cuando ya terminó de cargar.
    if (window.location.hash) window.addEventListener('load', function () { desdeAncla(true); });
    window.addEventListener('hashchange', function () { desdeAncla(true); });
    // Un enlace a #vender, #inventario o #planilla de esta misma página abre su pestaña y baja a la
    // sección también cuando la dirección ya dice ese # (ahí el navegador no avisa «hashchange»).
    document.addEventListener('click', function (e) {
      // Abrir en otra pestaña o ventana (Cmd, Ctrl, Mayús, Alt, la rueda) o un clic que otro ya atendió:
      // el navegador hace lo suyo.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || a.pathname !== window.location.pathname || a.host !== window.location.host) return;
      var id = a.hash.slice(1);
      if (!id || !pestanas.some(function (p) { return p.id === id; })) return;
      e.preventDefault();
      if (window.location.hash !== a.hash) history.pushState(null, '', a.hash);
      desdeAncla(true);
    });

    pestanas.forEach(function (p, k) {
      p.querySelector('.pestana-b').addEventListener('click', function () { activar(k); });
    });
  }

  /* ---------- 6. Menú ---------- */
  var cab = document.querySelector('[data-cab]');
  if (cab) {
    var grupos = Array.prototype.slice.call(cab.querySelectorAll('.menu-d'));
    var boton = cab.querySelector('[data-menu-boton]');
    var cerrarGrupos = function (salvo) {
      grupos.forEach(function (g) { if (g !== salvo) g.open = false; });
    };
    // Un solo grupo abierto a la vez.
    grupos.forEach(function (g) {
      g.addEventListener('toggle', function () { if (g.open) cerrarGrupos(g); });
    });

    var abierto = false;
    var celular = function () { return boton && window.getComputedStyle(boton).display !== 'none'; };
    var menuCelular = function (on) {
      if (!boton) return;
      abierto = on;
      if (on) cab.style.setProperty('--menu-top', Math.max(0, cab.getBoundingClientRect().bottom) + 'px');
      cab.classList.toggle('abierta', on);
      raiz.classList.toggle('menu-abierto', on);
      boton.setAttribute('aria-expanded', on ? 'true' : 'false');
      boton.querySelector('.cab-boton-tx').textContent = on ? 'Cerrar' : 'Menú';
      if (!on) cerrarGrupos(null);
    };
    if (boton) boton.addEventListener('click', function () { menuCelular(!abierto); });

    // Tocar un enlace del menú lo cierra (si no, en celular taparía la sección a la que lleva).
    cab.addEventListener('click', function (e) {
      if (!e.target.closest('.cab-nav a')) return;
      cerrarGrupos(null);
      if (abierto) menuCelular(false);
    });
    // En computadora, tocar fuera del panel lo cierra.
    document.addEventListener('click', function (e) {
      if (!celular() && !e.target.closest('.menu-g')) cerrarGrupos(null);
    });
    // Escape cierra lo que esté abierto y devuelve el foco a donde estaba la persona.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var g = grupos.find(function (x) { return x.open; });
      if (g && !celular()) { g.open = false; g.querySelector('summary').focus(); return; }
      if (abierto) { menuCelular(false); boton.focus(); }
    });
    // Si la pantalla crece (celular girado, ventana más ancha), el menú de celular se cierra.
    window.addEventListener('resize', function () { if (abierto && !celular()) menuCelular(false); });
  }

  /* ---------- 8. La cabecera que se aparta en las lecturas largas (EX-17) ----------
     Solo en las páginas marcadas con data-lectura (el artículo del blog). Al bajar más de UMBRAL píxeles,
     ya pasada la altura de la cabecera, se le pone .cab--apartada y al <body> .cab-fuera (la barra del
     índice sube con ella); al subir, se quitan. Nunca con el menú del celular abierto ni con el foco del
     teclado dentro de la cabecera. Con «reducir movimiento» igual se aparta: el CSS la mueve sin
     transición. El oyente es pasivo y junta los avisos del desplazamiento en uno por cuadro. */
  var lectura = document.querySelector('[data-lectura]');
  if (cab && lectura) {
    var UMBRAL = 8;
    var ultimo = window.scrollY || 0;
    var pendiente = false;
    var apartar = function (on) {
      cab.classList.toggle('cab--apartada', on);
      document.body.classList.toggle('cab-fuera', on);
    };
    var revisar = function () {
      pendiente = false;
      var y = Math.max(0, window.scrollY || 0);
      var ocupada = cab.classList.contains('abierta') || raiz.classList.contains('menu-abierto') || cab.contains(document.activeElement);
      if (ocupada || y <= (cab.offsetHeight || 0)) { apartar(false); ultimo = y; return; }
      if (Math.abs(y - ultimo) < UMBRAL) return;
      apartar(y > ultimo);
      ultimo = y;
    };
    window.addEventListener('scroll', function () {
      if (pendiente) return;
      pendiente = true;
      // No anima: junta los avisos del desplazamiento en uno por cuadro.
      window.requestAnimationFrame(revisar);
    }, { passive: true });
    // Si el teclado entra a la cabecera apartada, vuelve a verse.
    cab.addEventListener('focusin', function () { apartar(false); });
  }

  /* ---------- 7. El teléfono que muestra el producto (Telefono.astro, piezas.css) ----------
     Muestra una pantalla quieta (la primera) y cada botón deja fija la suya. .fija es la clase con
     que piezas.css muestra una sola pantalla. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-tel]'), function (caja) {
    var pantallas = Array.prototype.slice.call(caja.querySelectorAll('[data-tel-p]'));
    var marcas = Array.prototype.slice.call(caja.querySelectorAll('[data-tel-ir]'));
    var fijar = function (k) {
      caja.classList.add('fija');
      pantallas.forEach(function (p, i) { p.classList.toggle('es-fija', i === k); });
      marcas.forEach(function (m, i) { m.classList.toggle('es-fija', i === k); m.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
    };
    marcas.forEach(function (m, k) { m.addEventListener('click', function () { fijar(k); }); });
    fijar(0);
  });
})();
