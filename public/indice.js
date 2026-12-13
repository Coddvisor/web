/* Coddvisor, el índice «En esta página» de los artículos del blog (src/pages/blog/[slug].astro).
   El índice ya funciona sin este programa: es una lista de enlaces a los h2 del texto, al lado en la
   computadora y en una barra que se abre (<details>) en el celular. Este programa suma dos cosas:
   - marca la sección que se lee con aria-current="location", en las dos listas, y escribe su nombre
     en la barra del celular. Arriba del primer h2 no marca nada y la barra dice «Introducción».
     Lo sabe por IntersectionObserver sobre los h2, sin escuchar el desplazamiento. No usa aria-live: el lector de pantalla no lo anuncia a cada rato;
   - cierra la barra del celular al elegir una sección, con Escape (el foco vuelve a la barra), al
     tocar afuera o cuando el foco sale de ella (WCAG 2.4.11: abierta, tapa la página).
   No anima ni pinta nada: solo cambia atributos y texto. */
(function () {
  'use strict';
  var doc = window.document;
  var nav = doc.querySelector('[data-indice]');
  if (!nav) return;
  var enlaces = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  var barra = nav.querySelector('details');
  var actual = nav.querySelector('[data-indice-actual]');

  /* ---------- La sección que se lee ---------- */
  var ids = [];
  enlaces.forEach(function (a) {
    var id = a.getAttribute('href').slice(1);
    if (ids.indexOf(id) < 0) ids.push(id);
  });
  var titulos = ids.map(function (id) { return doc.getElementById(id); }).filter(Boolean);
  // Lo que dice la barra antes del primer h2 («Introducción», desde [slug].astro).
  var neutro = actual ? actual.textContent : '';
  var marcado = -1;
  // i = -1: se lee lo de arriba del primer h2; no se marca ninguna sección.
  var marcar = function (i) {
    if (i === marcado || i < -1 || i >= titulos.length) return;
    marcado = i;
    if (i < 0) {
      enlaces.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (actual) actual.textContent = neutro;
      return;
    }
    var href = '#' + titulos[i].id;
    enlaces.forEach(function (a) {
      if (a.getAttribute('href') === href) {
        a.setAttribute('aria-current', 'location');
        if (actual) actual.textContent = a.textContent;
      } else {
        a.removeAttribute('aria-current');
      }
    });
  };
  if (titulos.length && 'IntersectionObserver' in window) {
    // La franja que cuenta es el tercio de arriba de la ventana, bajo la cabecera y la barra.
    var observador = new window.IntersectionObserver(function (vistos) {
      vistos.forEach(function (v) {
        var i = titulos.indexOf(v.target);
        if (v.isIntersecting) marcar(i);
        // Al subir, el h2 sale por abajo de la franja: se lee otra vez la sección de arriba.
        else if (i === marcado && v.rootBounds && v.boundingClientRect.top > v.rootBounds.bottom) marcar(i - 1);
      });
    }, { rootMargin: '-128px 0px -66% 0px' });
    titulos.forEach(function (t) { observador.observe(t); });
  }

  /* ---------- La barra del celular ---------- */
  if (!barra) return;
  var cerrar = function () { barra.open = false; };
  barra.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a')) cerrar();
  });
  barra.addEventListener('focusout', function (e) {
    if (barra.open && !barra.contains(e.relatedTarget)) cerrar();
  });
  doc.addEventListener('click', function (e) {
    if (barra.open && !barra.contains(e.target)) cerrar();
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !barra.open) return;
    var adentro = barra.contains(doc.activeElement);
    cerrar();
    if (adentro) barra.querySelector('summary').focus();
  });
})();
