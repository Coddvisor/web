/* Coddvisor, sitio público. Lo que cambia con la fecha, en el navegador de quien lee, aunque el sitio
   no se haya vuelto a publicar después de esa fecha.
   - [data-vence="AAAA-MM-DD"]: aparece desde el día siguiente a esa fecha (el aviso de que un tema
     terminó, la marca «Terminó» de su tarjeta, lo que dice una página cuando venció un plazo).
   - [data-hasta="AAAA-MM-DD"]: se va desde el día siguiente a esa fecha (el plazo que todavía corre).
   Es la regla de src/datos/vence.ts (yaVencio), que la página usa al armarse. Solo avanza: lo que la
   página ya trae al día no se deshace con un reloj atrasado. Las pruebas: pruebas/vence.test.mjs. */
(function () {
  var d = new Date(), dos = function (n) { return (n < 10 ? '0' : '') + n; };
  var hoy = d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
  function cada(selector, hacer) {
    var xs = document.querySelectorAll(selector);
    for (var i = 0; i < xs.length; i++) hacer(xs[i]);
  }
  cada('[data-vence]', function (el) { if (hoy > el.getAttribute('data-vence')) el.hidden = false; });
  cada('[data-hasta]', function (el) { if (hoy > el.getAttribute('data-hasta')) el.hidden = true; });
})();
