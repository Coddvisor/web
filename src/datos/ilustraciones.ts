// Los dibujos de los temas del blog: UN solo lugar.
//
// Promete: un dibujo propio y simple por tema de src/datos/temas.ts, con la clave `id` del tema. Lo
// pinta src/components/Ilustracion.astro en las tarjetas de lectura y en la portada del artículo
// (guía de marca, versión 6, sección 11: «un dibujo propio por tema»).
// Asume: el lienzo mide 120 × 80 y el trazo lo pone el componente (currentColor, 3 de grosor, puntas
// redondas). Cada dibujo trae solo sus trazos. El acento va en var(--grafico), que cambia solo con
// el tema claro u oscuro; ningún color se escribe a mano (pruebas/lectura.test.mjs).
// Un tema nuevo en temas.ts pide su dibujo aquí: sin él, la prueba falla y el sitio no se publica.

const ACENTO = 'stroke="var(--grafico)"';

export const ilustraciones: Record<string, string> = {
  // Planilla y beneficios: el sobre del sueldo y una moneda.
  planilla: `<rect x="22" y="26" width="64" height="40" rx="6"/><path d="M22 32l32 20 32-20"/><circle cx="90" cy="24" r="10" ${ACENTO}/>`,
  // Caja, cobros y reclamos: la caja registradora con su cajón.
  caja: `<rect x="40" y="14" width="40" height="14" rx="4"/><path d="M60 28v6"/><rect x="26" y="34" width="68" height="32" rx="6"/><path d="M26 54h68"/><path d="M52 60h16" ${ACENTO}/>`,
  // SUNAT y comprobantes: una boleta con el borde cortado.
  sunat: `<path d="M38 12h44v54l-7.3-5-7.4 5-7.3-5-7.3 5-7.4-5L38 66z"/><path d="M48 26h24M48 36h24"/><path d="M48 46h12" ${ACENTO}/>`,
  // Inventario y compras: tres cajas apiladas.
  inventario: `<rect x="22" y="40" width="34" height="26" rx="4"/><rect x="64" y="40" width="34" height="26" rx="4"/><rect x="43" y="14" width="34" height="26" rx="4"/><path d="M60 14v8M39 40v8M81 40v8" ${ACENTO}/>`,
  // Abrir su negocio: la tienda con su toldo y su puerta.
  abrir: `<path d="M28 34l6-18h52l6 18z"/><path d="M32 34v32h56V34"/><path d="M24 66h72"/><path d="M52 66V48h16v18" ${ACENTO}/>`,
  // Finanzas del negocio: las barras de los meses y la línea que sube.
  finanzas: `<path d="M24 66h72"/><path d="M34 66V52M50 66V44M66 66V48M82 66V34"/><path d="M30 38l18-12 16 8 22-18" ${ACENTO}/>`,
  // Marketing y clientes: una conversación con el cliente.
  marketing: `<path d="M30 16h60a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H52l-14 10V56h-8a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6z"/><path d="M46 36h.01M60 36h.01M74 36h.01" stroke-width="6" ${ACENTO}/>`,
  // Su equipo: dos personas, lado a lado.
  equipo: `<circle cx="44" cy="30" r="9"/><path d="M28 64a16 16 0 0 1 32 0"/><circle cx="78" cy="30" r="9" ${ACENTO}/><path d="M62 64a16 16 0 0 1 32 0" ${ACENTO}/>`,
  // Desarrollo Organizacional: una planta que crece.
  desarrollo: `<path d="M42 66h36"/><path d="M60 66V32"/><path d="M60 46c-12 0-20-7-20-18 12 0 20 7 20 18z"/><path d="M60 38c0-12 8-20 22-20 0 12-8 20-22 20z" ${ACENTO}/>`,
  // Buscar trabajo: el punto en el mapa de a dónde va la persona, con su camino.
  trabajo: `<path d="M60 12a16 16 0 0 1 16 16c0 12-16 28-16 28S44 40 44 28a16 16 0 0 1 16-16z"/><circle cx="60" cy="28" r="5" ${ACENTO}/><path d="M24 66h72"/><path d="M34 66h8M54 66h12M78 66h8" ${ACENTO}/>`,
};
