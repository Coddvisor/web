/* Coddvisor, efectos de la portada: mueve las piezas de efectos.css (ver «La capa fluida» en LEEME.md).
   Reglas, las mismas de la capa fluida:
   1. Cuelga de .fluido en <html>. Sin esa clase no hace nada y la portada se ve como antes.
   2. Con «menos movimiento», cada pieza queda en su estado final, sin moverse.
   3. Solo se mueve lo que está a la vista.
   4. Aquí no vive ningún texto ni monto: todo sale del HTML, y el HTML de src/datos/dia-de-ejemplo.ts. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  if (!raiz.classList.contains('fluido') || !('IntersectionObserver' in window)) return;
  raiz.classList.add('efectos');
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var todos = function (sel, dentro) { return Array.prototype.slice.call((dentro || document).querySelectorAll(sel)); };
  var soles = function (c) { return 'S/ ' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var dosCifras = function (n) { return String(n).padStart(2, '0'); };

  /* ---------- 1. La boleta que se imprime al mostrarse la pantalla «Vender» ---------- */
  (function () {
    var pantalla = document.querySelector('.pantalla--boleta');
    var papel = pantalla && pantalla.querySelector('.papel');
    if (!papel || quieto || !papel.animate) return;
    var boton = pantalla.querySelector('.pt-boton');
    var caja = pantalla.closest('.pantallas');
    var aLaVista = false, pendiente = true;
    var limpiar = function () { papel.getAnimations().forEach(function (a) { a.cancel(); }); };
    // Antes de imprimirse, el papel espera dentro de la impresora.
    limpiar();
    papel.animate([{ transform: 'translateY(-100%)' }, { transform: 'translateY(-100%)' }], { duration: 1, fill: 'forwards' });
    var impresora = pantalla.querySelector('.impresora');
    var imprimir = function () {
      // En los anchos en que la boleta no se muestra (efectos.css), no hay nada que imprimir todavía.
      if (window.getComputedStyle(impresora).display === 'none') return;
      pendiente = false;
      limpiar();
      pantalla.classList.add('imprimiendo');
      setTimeout(function () { boton.classList.add('cobra'); }, 450);
      setTimeout(function () { boton.classList.remove('cobra'); }, 680);
      var a = papel.animate([{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }],
        { duration: 2200, delay: 750, easing: 'steps(24, end)', fill: 'both' });
      a.onfinish = function () { pantalla.classList.remove('imprimiendo'); };
    };
    new IntersectionObserver(function (es) {
      aLaVista = es[0].isIntersecting;
      if (aLaVista && pendiente && !pantalla.hidden) imprimir();
    }, { threshold: 0.4 }).observe(caja);
    // sitio.js muestra y esconde las pantallas con el atributo hidden: cada vez que vuelve, imprime otra.
    new MutationObserver(function () {
      if (pantalla.hidden) { pendiente = true; return; }
      if (aLaVista) imprimir();
    }).observe(pantalla, { attributes: true, attributeFilter: ['hidden'] });
  })();

  /* ---------- 2. La sede que se abre en su día, bajo la tabla «Sede por sede» del panel ----------
     El panel lo rehace sitio.js cada vuelta (innerHTML), así que todo se escucha en #panel y la
     ventanita vive fuera de él. */
  (function () {
    var caja = document.querySelector('.sede-dia');
    var panel = document.getElementById('panel');
    if (!caja || !panel) return;
    var marco = caja.parentElement;
    var dia = JSON.parse(caja.getAttribute('data-dia'));
    var H0 = dia.desde, H1 = dia.hasta;
    var porId = {};
    dia.sedes.forEach(function (s) { porId[s.id] = s; });
    var campo = function (k) { return caja.querySelector('[data-sd="' + k + '"]'); };
    var grafico = campo('curva');
    var sede = null, fila = null, hora = H1, cierre = 0, paso = 0, tocado = false;

    var valorEn = function (h) {
      var p = sede.puntos, i = Math.max(0, Math.min(p.length - 2, Math.floor(h - H0))), f = h - H0 - i;
      return p[i] + (p[i + 1] - p[i]) * f;
    };
    var reloj = function (h) { var m = Math.round(h * 60); return Math.floor(m / 60) + ':' + dosCifras(m % 60); };
    var dibujar = function () {
      if (!sede) return;
      var W = grafico.clientWidth, H = grafico.clientHeight;
      if (!W) return;
      var p = sede.puntos, max = p[p.length - 1];
      var x = function (h) { return 4 + (h - H0) / (H1 - H0) * (W - 8); };
      var y = function (v) { return 6 + (1 - v / max) * (H - 26); };
      var par = function (h, v) { return x(h).toFixed(1) + ',' + y(v).toFixed(1); };
      var todo = p.map(function (v, i) { return par(H0 + i, v); });
      var hasta = todo.slice(0, Math.floor(hora - H0) + 1).concat(par(hora, valorEn(hora)));
      var medio = Math.round((H0 + H1) / 2);
      var marcas = [H0, medio, H1].map(function (h) {
        return '<text x="' + x(h).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="' + (h === H0 ? 'start' : h === H1 ? 'end' : 'middle') + '">' + h + ':00</text>';
      }).join('');
      grafico.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      grafico.innerHTML =
        '<polyline class="sd-fondo" points="' + todo.join(' ') + '"/>' +
        '<polygon class="sd-area" points="' + par(H0, 0) + ' ' + hasta.join(' ') + ' ' + par(hora, 0) + '"/>' +
        '<polyline class="sd-linea" points="' + hasta.join(' ') + '"/>' +
        '<line class="sd-guia" x1="' + x(hora).toFixed(1) + '" x2="' + x(hora).toFixed(1) + '" y1="6" y2="' + y(0).toFixed(1) + '"/>' +
        '<circle class="sd-punto" r="5" cx="' + x(hora).toFixed(1) + '" cy="' + y(valorEn(hora)).toFixed(1) + '"/>' + marcas;
      campo('hora').textContent = reloj(hora);
      campo('monto').textContent = soles(Math.round(valorEn(hora)));
    };
    var ponerHora = function (h) { hora = Math.min(H1, Math.max(H0, h)); dibujar(); };
    var colocar = function () {
      var tabla = panel.querySelector('.sedes');
      if (!tabla) return;
      var m = marco.getBoundingClientRect(), t = tabla.getBoundingClientRect();
      var ancho = Math.min(m.width, Math.max(290, t.width));
      caja.style.width = ancho + 'px';
      caja.style.left = Math.max(0, Math.min(t.left - m.left, m.width - ancho)) + 'px';
      caja.style.top = (t.bottom - m.top + 8) + 'px';
    };
    var abrir = function (f) {
      clearTimeout(cierre);
      var hilo = f.querySelector('.hilo');
      var id = hilo && (hilo.className.match(/hilo--(\w+)/) || [])[1];
      if (!porId[id]) return;
      if (fila !== f) {
        if (fila) fila.classList.remove('sd-activa');
        fila = f;
        f.classList.add('sd-activa');
      }
      if (!sede || sede.id !== id) {
        sede = porId[id];
        caja.setAttribute('data-sede', id);
        campo('nombre').textContent = sede.nombre;
      }
      colocar();
      caja.classList.add('si');
      dibujar();
    };
    var cerrar = function () {
      cancelAnimationFrame(paso);
      caja.classList.remove('si');
      if (fila) fila.classList.remove('sd-activa');
      fila = null;
    };
    var luego = function () { clearTimeout(cierre); cierre = setTimeout(cerrar, 280); };
    var recorrer = function () {
      cancelAnimationFrame(paso);
      if (quieto) { ponerHora(H1); return; }
      var ini = performance.now();
      var avanzar = function (t) {
        var u = Math.min(1, (t - ini) / 1600);
        ponerHora(H0 + (H1 - H0) * (1 - (1 - u) * (1 - u)));
        if (u < 1) paso = requestAnimationFrame(avanzar);
      };
      paso = requestAnimationFrame(avanzar);
    };

    // Con el mouse: pasar por una fila la abre, y el lugar del puntero en la fila es la hora.
    panel.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var f = e.target.closest('.sedes-fila');
      if (!f) { if (fila) luego(); return; }
      tocado = true;
      cancelAnimationFrame(paso);
      abrir(f);
      var r = f.getBoundingClientRect();
      ponerHora(H0 + (e.clientX - r.left) / r.width * (H1 - H0));
    });
    panel.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') luego(); });
    caja.addEventListener('pointerenter', function () { clearTimeout(cierre); });
    caja.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') luego(); });
    // Con el dedo: tocar una fila la abre y recorre el día; después se desliza por la curva.
    panel.addEventListener('click', function (e) {
      var f = e.target.closest('.sedes-fila');
      if (!f) return;
      tocado = true;
      abrir(f);
      recorrer();
    });
    var desdeCurva = function (e) {
      var r = grafico.getBoundingClientRect();
      cancelAnimationFrame(paso);
      ponerHora(H0 + (e.clientX - r.left) / r.width * (H1 - H0));
    };
    grafico.addEventListener('pointerdown', desdeCurva);
    grafico.addEventListener('pointermove', desdeCurva);
    document.addEventListener('pointerdown', function (e) {
      if (caja.classList.contains('si') && !caja.contains(e.target) && !e.target.closest('.sedes-fila')) cerrar();
    });
    // Si sitio.js rehízo el panel, la fila abierta ya no existe.
    new MutationObserver(function () { if (fila && !fila.isConnected) cerrar(); }).observe(panel, { childList: true });
    new ResizeObserver(function () { if (caja.classList.contains('si')) { colocar(); dibujar(); } }).observe(marco);

    // Una vez, al ver el panel: Sede Norte se abre sola y recorre su día, para que se note que se puede.
    var demo = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) { if (!tocado) cerrar(); return; }
      if (quieto) { demo.disconnect(); return; }
      demo.disconnect();
      setTimeout(function () {
        var hilo = panel.querySelector('.hilo--norte');
        if (tocado || !hilo) return;
        abrir(hilo.closest('.sedes-fila'));
        recorrer();
        setTimeout(function () { if (!tocado) cerrar(); }, 5200);
      }, 2600);
    }, { threshold: 0.5 });
    demo.observe(panel);
  })();

  /* ---------- 3. La venta que llega sola: una venta tras otra, del paso 1 a los otros tres ----------
     Mientras la sección se ve, entra una venta cada pocos segundos: el paso 1 la muestra, la venta
     vuela en partículas a los pasos 2, 3 y 4, cada uno muestra su cifra al recibirla y la bitácora
     lo anota con su hora. Las ventas y lo que muestra cada paso vienen en data-ventas. */
  (function () {
    var envoltura = document.querySelector('.llega');
    var lienzo = envoltura && envoltura.querySelector('.llega-lienzo');
    var bit = document.querySelector('.bitacora');
    if (!lienzo || !bit || !lienzo.getContext) return;
    var ctx = lienzo.getContext('2d');
    var pasos = todos('.rpaso', envoltura);
    var datos = pasos.map(function (li) { return li.querySelector('.rpaso-dato'); });
    var ventas = JSON.parse(envoltura.getAttribute('data-ventas') || '[]');
    if (!ventas.length) return;
    var inicio = bit.getAttribute('data-hora').split(':').map(Number);
    var ENTRE_VENTAS = 97;   // segundos del reloj de la bitácora entre una venta y la siguiente
    var LINEAS = 8;          // la bitácora guarda las dos últimas ventas
    var aLas = function (seg) {
      var t = inicio[0] * 3600 + inicio[1] * 60 + inicio[2] + seg;
      return [Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60].map(dosCifras).join(':');
    };
    var mostrar = function (k, venta) {
      datos[k].querySelector('span').textContent = venta[k][0];
      datos[k].querySelector('b').textContent = venta[k][1];
    };
    // Cada línea sale del paso mismo: «Se vende: Blusa Emma, talla M, S/ 89.90».
    var anotar = function (k, seg, animar) {
      var li = document.createElement('li');
      var cuando = document.createElement('time');
      cuando.textContent = aLas(seg);
      var que = document.createElement('span');
      var titulo = document.createElement('b');
      titulo.textContent = pasos[k].querySelector('.rpaso-t').textContent;
      que.append(titulo, ': ' + datos[k].querySelector('span').textContent + ', ' + datos[k].querySelector('b').textContent);
      li.append(cuando, que);
      var viejas = todos('li', bit);
      bit.append(li);
      while (bit.children.length > LINEAS) bit.firstElementChild.remove();
      if (!animar) return;
      // La línea nueva entra abajo y las de antes suben una línea, sin saltar.
      li.classList.add('nueva');
      var alto = li.offsetHeight;
      viejas.forEach(function (v) {
        if (v.isConnected && v.animate) v.animate([{ transform: 'translateY(' + alto + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    };
    var marcar = function (el, clase) {
      el.classList.remove(clase);
      void el.offsetWidth;
      el.classList.add(clase);
    };
    // La primera venta ya llegó a los cuatro pasos (así queda sin programa o con menos movimiento).
    bit.textContent = '';
    pasos.forEach(function (p, k) { anotar(k, k); });
    if (quieto) return;

    // Al verse la sección entra la segunda venta, después la tercera, y así en ronda.
    var vez = 1, estado = 'espera', aLaVista = false;
    var correr = function () {
      estado = 'corriendo';
      var venta = ventas[vez % ventas.length], reloj = vez * ENTRE_VENTAS;
      // El paso 1 muestra la venta nueva; los otros tres ya tienen su cifra, pero borrosa hasta que les llega.
      mostrar(0, venta);
      marcar(datos[0], 'cambia');
      marcar(pasos[0], 'envia');
      anotar(0, reloj, true);
      var destinos = [1, 2, 3];
      destinos.forEach(function (k) { mostrar(k, venta); datos[k].classList.remove('llego'); datos[k].classList.add('espera'); });

      var r = lienzo.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      lienzo.width = Math.round(r.width * dpr);
      lienzo.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var centro = function (el) { var b = el.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; };
      var o = centro(datos[0].querySelector('b'));
      var semilla = 7 + vez * 31;
      var azar = function () { return (semilla = semilla * 16807 % 2147483647) / 2147483647; };
      var POR_DESTINO = 44, ps = [], llegados = {};
      destinos.forEach(function (k, j) {
        var t = centro(datos[k].querySelector('b'));
        var c = window.getComputedStyle(datos[k]).getPropertyValue('--c').trim();
        var vertical = Math.abs(t[1] - o[1]) > Math.abs(t[0] - o[0]);
        llegados[k] = 0;
        for (var i = 0; i < POR_DESTINO; i++) {
          var sx = o[0] + (azar() - .5) * 60, sy = o[1] + (azar() - .5) * 16;
          var mx = vertical ? Math.max(sx, t[0]) + 50 + azar() * 70 : (sx + t[0]) / 2 + (azar() - .5) * 90;
          var my = vertical ? (sy + t[1]) / 2 : Math.min(sy, t[1]) - 40 - azar() * 50 - Math.abs(t[0] - sx) * .06;
          ps.push({ k: k, j: j, c: c, sx: sx, sy: sy, mx: mx, my: my, tx: t[0] + (azar() - .5) * 26, ty: t[1] + (azar() - .5) * 8,
            t0: 350 + j * 260 + azar() * 360, dur: 760 + azar() * 420, r: 1.2 + azar() * 1.7 });
        }
      });
      var fin = ps.reduce(function (m, p) { return Math.max(m, p.t0 + p.dur); }, 0);
      var punto = function (p, u) {
        var e = 1 - Math.pow(1 - u, 3), a = 1 - e;
        return [a * a * p.sx + 2 * a * e * p.mx + e * e * p.tx, a * a * p.sy + 2 * a * e * p.my + e * e * p.ty];
      };
      var llegar = function (k, j) {
        datos[k].classList.remove('espera');
        marcar(datos[k], 'llego');
        marcar(pasos[k], 'recibe');
        anotar(k, reloj + j + 1, true);
      };
      var ini = performance.now();
      var cuadro = function (ahora) {
        var t = ahora - ini;
        ctx.clearRect(0, 0, r.width, r.height);
        for (var n = 0; n < ps.length; n++) {
          var p = ps[n], u = (t - p.t0) / p.dur;
          if (u < 0) continue;
          if (u >= 1) {
            if (!p.listo) { p.listo = true; if (++llegados[p.k] === POR_DESTINO) llegar(p.k, p.j); }
            continue;
          }
          ctx.fillStyle = p.c;
          for (var j = 0; j < 4; j++) {
            var q = punto(p, Math.max(0, u - j * .035));
            ctx.globalAlpha = (1 - j * .24) * (u < .85 ? 1 : (1 - u) / .15);
            ctx.beginPath();
            ctx.arc(q[0], q[1], p.r * (1 - j * .18), 0, 6.283);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        if (t < fin + 30) { requestAnimationFrame(cuadro); return; }
        ctx.clearRect(0, 0, r.width, r.height);
        vez++;
        // Una pausa para leer, y la venta siguiente (si la sección se sigue viendo).
        estado = 'pausa';
        setTimeout(function () { estado = 'espera'; intentar(); }, 3400);
      };
      requestAnimationFrame(cuadro);
    };
    var intentar = function () {
      if (estado === 'espera' && aLaVista && !document.hidden) correr();
    };
    // Al entrar a la vista espera un momento, para que las tarjetas terminen de aparecer.
    new IntersectionObserver(function (es) {
      aLaVista = es[0].isIntersecting;
      if (aLaVista) setTimeout(intentar, 700);
    }, { threshold: 0.3 }).observe(envoltura);
    document.addEventListener('visibilitychange', intentar);
  })();

  /* ---------- 4. El sistema en capas: se separa al aparecer y sigue a la pestaña abierta ---------- */
  (function () {
    var capas = document.querySelector('.capas');
    var cuerpo = document.getElementById('producto-cuerpo');
    if (!capas || !cuerpo) return;
    var pila = capas.querySelector('.pila');
    var pestanas = todos('.pestana', cuerpo);
    // La pila se abre en la capa de la pestaña abierta: las que están encima suben y la dejan a la vista.
    var lista = todos('[data-capa]', capas);
    var altura = function (c) { return Number(c.style.getPropertyValue('--i')); };
    var marcar = function () {
      var k = pestanas.findIndex(function (p) { return p.classList.contains('es-activa'); });
      var activa = lista.filter(function (c) { return Number(c.getAttribute('data-capa')) === k; })[0];
      capas.setAttribute('data-activa', k);
      lista.forEach(function (c) {
        c.classList.toggle('es-activa', c === activa);
        c.classList.toggle('encima', !!activa && altura(c) > altura(activa));
      });
    };
    marcar();
    pestanas.forEach(function (p) { new MutationObserver(marcar).observe(p, { attributes: true, attributeFilter: ['class'] }); });
    // Tocar una capa abre su pestaña (y, como cualquier clic en las pestañas, detiene el avance solo).
    // Para que se vea lo que cambió abajo: si su pantalla no está entera a la vista, la página baja
    // hasta ella, y al llegar la pantalla se marca con el color de la capa.
    var pantallas = cuerpo.querySelector('.pantallas');
    var reiniciar = function (el, clase) { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };
    capas.addEventListener('click', function (e) {
      var c = e.target.closest('[data-capa]');
      var p = c && pestanas[Number(c.getAttribute('data-capa'))];
      if (!p) return;
      reiniciar(c, 'toca');
      p.querySelector('.pestana-b').click();
      if (!pantallas) return;
      var marcarPantalla = function () {
        pantallas.style.setProperty('--c', window.getComputedStyle(c).getPropertyValue('--c').trim());
        reiniciar(pantallas, 'desde-capa');
      };
      var r = pantallas.getBoundingClientRect();
      var arriba = parseFloat(window.getComputedStyle(raiz).scrollPaddingTop) || 0;
      // Si la pantalla cabe bajo el encabezado, se centra; si es más alta (celular), se muestra desde arriba.
      var cabe = r.height <= window.innerHeight - arriba;
      var seVe = cabe ? r.top >= arriba && r.bottom <= window.innerHeight : Math.abs(r.top - arriba) < 24;
      if (seVe) { marcarPantalla(); return; }
      // Marca al terminar de bajar (scrollend), o a los 900 ms donde ese aviso no existe.
      var hecho = false;
      var alLlegar = function () {
        if (hecho) return;
        hecho = true;
        window.removeEventListener('scrollend', alLlegar);
        marcarPantalla();
      };
      window.addEventListener('scrollend', alLlegar);
      setTimeout(alLlegar, 900);
      pantallas.scrollIntoView({ block: cabe ? 'center' : 'start' });
    });
    if (quieto) return;
    // Con mouse, la pila se inclina un poco hacia donde está; al salir vuelve a su lugar.
    if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
      capas.addEventListener('pointermove', function (e) {
        var r = capas.getBoundingClientRect();
        pila.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
        pila.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
      });
      capas.addEventListener('pointerleave', function () {
        pila.style.setProperty('--gx', '0');
        pila.style.setProperty('--gy', '0');
      });
    }
    pila.classList.add('abriendo');
    pila.style.setProperty('--sep', '0');
    var obs = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      obs.disconnect();
      var ini = performance.now() + 200;
      var abrir = function (t) {
        var u = Math.max(0, Math.min(1, (t - ini) / 1400));
        pila.style.setProperty('--sep', (1 - Math.pow(1 - u, 3)).toFixed(3));
        if (u < 1) requestAnimationFrame(abrir);
        else pila.classList.remove('abriendo');
      };
      requestAnimationFrame(abrir);
    }, { threshold: 0.6 });
    obs.observe(capas);
  })();

  /* ---------- 5. El foco: las tarjetas se iluminan donde está el mouse, y el fondo vivo lo sigue ---------- */
  var fondo = document.querySelector('.fondo-vivo');
  if (!quieto && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.addEventListener('pointermove', function (e) {
      if (fondo) {
        fondo.style.setProperty('--fx', Math.round(e.clientX) + 'px');
        fondo.style.setProperty('--fy', Math.round(e.clientY) + 'px');
      }
      var t = e.target.closest && e.target.closest('.beneficio, .rpaso');
      if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty('--sx', Math.round(e.clientX - r.left) + 'px');
      t.style.setProperty('--sy', Math.round(e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* ---------- 6. El fondo vivo se corre al bajar por la página (0 arriba, 1 al final) ---------- */
  if (fondo && !quieto) {
    var pendiente = false;
    var correrFondo = function () {
      pendiente = false;
      var largo = document.documentElement.scrollHeight - window.innerHeight;
      fondo.style.setProperty('--avance', largo > 0 ? (window.scrollY / largo).toFixed(4) : '0');
    };
    var pedirFondo = function () { if (!pendiente) { pendiente = true; requestAnimationFrame(correrFondo); } };
    window.addEventListener('scroll', pedirFondo, { passive: true });
    window.addEventListener('resize', pedirFondo);
    correrFondo();
  }
})();
