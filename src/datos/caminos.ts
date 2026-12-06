// Los tres caminos del sitio: UN solo lugar.
// Cada visitante sigue por uno de tres caminos, de menor a mayor compromiso. Se llaman igual en
// todo el sitio: la portada, el cierre de cada página, la barra de arriba, el menú y el formulario.
// Antes, el mismo camino tenía cuatro nombres («Obtener acceso», «Quiero probarlo», «Probar» y
// «Quiero ser de los primeros»); la fundadora eligió estos tres el 6-dic-2026.
// Regla: solo entra un camino que lleva a algo que ya existe. Si un día hay WhatsApp en el sitio
// (data-whatsapp en Base.astro), «Escríbanos por WhatsApp» puede reemplazar al del medio.

export type Camino = {
  /** Lo que dice el botón o el enlace. */
  texto: string;
  /** Una línea bajo el nombre, en las tarjetas del cierre: qué encuentra la persona. */
  frase: string;
  href: string;
};

/** De menor a mayor compromiso. El último es el único botón lleno (ámbar) del sitio. */
export const caminos = {
  herramienta: {
    texto: 'Use una herramienta gratis',
    frase: 'Cierre de caja, IGV, gratificación y más. Se usan ahí mismo, sin registrarse.',
    href: '/herramientas/',
  },
  funciona: {
    texto: 'Vea cómo funciona',
    frase: 'Cada parte del sistema con un día de ejemplo: la venta, la caja, el stock y la planilla.',
    href: '/como-funciona/',
  },
  probar: {
    texto: 'Quiero probarlo',
    frase: 'Buscamos los primeros negocios. Cuéntenos de su negocio y le respondemos nosotros.',
    href: '/#contacto',
  },
} satisfies Record<string, Camino>;

/** Los tres, en su orden: de menor a mayor compromiso. */
export const caminosEnOrden: Camino[] = [caminos.herramienta, caminos.funciona, caminos.probar];
