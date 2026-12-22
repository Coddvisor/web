// Las reglas de las guías de Talento (/talento/guias/), sin Astro y sin leer archivos: funciones que reciben
// el encabezado y el HTML de una pieza y dicen si se publica, qué grado de revisión tiene, si sigue
// vigente y si su cuerpo salió limpio. Las usan el armado del sitio (src/talento/piezas.ts) y las pruebas
// (pruebas/talento-guias.test.mjs). Lo que dice y lo que decide cada cosa vive en src/datos/talento-guias.ts.
//
// Este archivo solo importa con la extensión `.ts` y solo usa lo que Node entiende sin compilar, porque las
// pruebas lo cargan tal cual.
import { camposDelEncabezado, estados, estadosConSello, estadosPublicables, revisiones, rotulos, seccion } from '../datos/talento-guias.ts';
import { destinosPendientes } from '../datos/talento-pendientes.ts';
import { yaVencio } from '../datos/vence.ts';
import { fechaLarga } from '../datos/herramientas.ts';
import { rutaInterna } from './rutas.ts';

export type Encabezado = Record<string, any>;
export type Pieza = { archivo: string; encabezado: Encabezado; html: string };

// ---------- Fechas ----------

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const FECHA_EN_TEXTO = /\b(\d{4}-\d{2}-\d{2})\b/;

// Astro entrega el encabezado de un .md ya pasado por JSON: una fecha de YAML sin comillas llega como
// «2026-12-15T00:00:00.000Z», no como Date.
const FECHA_DE_JSON = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;

/** Una fecha como texto AAAA-MM-DD. YAML vuelve Date una fecha escrita sin comillas (y Astro la entrega como «…T00:00:00.000Z»): aquí vuelve a ser texto. */
export function fechaIso(valor: unknown): string | undefined {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) return valor.toISOString().slice(0, 10);
  if (typeof valor === 'string' && ISO.test(valor)) return valor;
  if (typeof valor === 'string') return FECHA_DE_JSON.exec(valor)?.[1];
  return undefined;
}

/** El encabezado con toda fecha de YAML vuelta texto AAAA-MM-DD, a cualquier profundidad. */
export function normalizarEncabezado<T>(valor: T): T {
  if (valor instanceof Date) return (fechaIso(valor) ?? String(valor)) as T;
  if (typeof valor === 'string') return (fechaIso(valor) ?? valor) as T;
  if (Array.isArray(valor)) return valor.map(normalizarEncabezado) as T;
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, normalizarEncabezado(v)])) as T;
  return valor;
}

/** Las líneas del encabezado (el texto entre los dos ---) con una fecha AAAA-MM-DD sin comillas: YAML las vuelve Date. */
export function fechasSinComillas(yaml: string): string[] {
  return yaml.split('\n').filter((l) => /^\s*(?:- )?\w+:\s+\d{4}-\d{2}-\d{2}\s*(?:#.*)?$/.test(l)).map((l) => l.trim());
}

/** La primera fecha AAAA-MM-DD de un texto («2027-06-30, o antes si…» → «2027-06-30»). */
export const primeraFecha = (texto: unknown): string | undefined => FECHA_EN_TEXTO.exec(String(texto ?? ''))?.[1];

/** «cierto_hasta» como lo lee la persona: su primera fecha en palabras («2027-06-30, o antes si…» → «30 de junio de 2027, o antes si…»). */
export function ciertoHastaTexto(e: Encabezado): string {
  const texto = String(e.cierto_hasta ?? '');
  const fecha = primeraFecha(texto);
  return fecha ? texto.replace(fecha, fechaLarga(fecha)) : texto;
}

/** Si lo que dice la pieza ya dejó de ser cierto: su «cierto_hasta» pasó. Sin fecha no hay quién la vigile: cuenta como vencida. */
export function vencida(encabezado: Encabezado, hoy: string): boolean {
  const hasta = primeraFecha(encabezado.cierto_hasta);
  return !hasta || yaVencio(hasta, hoy);
}

/** El armado de producción se detiene si una pieza que se publica ya pasó su «cierto_hasta». */
export function verificarVigencia(pieza: { archivo: string; encabezado: Encabezado }, hoy: string): void {
  if (!esPublicable(pieza.encabezado)) return;
  if (!vencida(pieza.encabezado, hoy)) return;
  throw new Error(
    `${pieza.archivo}: su «cierto_hasta» (${pieza.encabezado.cierto_hasta}) ya pasó o no trae una fecha AAAA-MM-DD. `
    + 'Léala de nuevo con sus fuentes y ponga la fecha nueva, o quítela de las publicadas (estado: borrador).');
}

// ---------- Estado y revisión ----------

/** Por qué una pieza no se publica, o null si se publica. Una pieza que pide abogado o contador no sale sin su firma. */
export function motivoNoPublicable(e: Encabezado): string | null {
  if (!estadosPublicables.includes(e.estado)) return `su estado es «${e.estado}»`;
  if (e.revision !== 'ninguna' && !(estadosConSello.includes(e.estado) && e.revisor && fechaIso(e.revisado))) {
    return `pide revisión de ${e.revision} y falta su revisor y la fecha (campos «revisor» y «revisado»)`;
  }
  return null;
}
export const esPublicable = (e: Encabezado): boolean => motivoNoPublicable(e) === null;

/** El grado de revisión tal como es: lo que dice la plantilla, nunca «Verificada contra la norma». */
export function grado(e: Encabezado): { texto: string; externa: boolean } {
  if (e.estado === 'borrador') return { texto: rotulos.grado.borrador, externa: false };
  const sello = estadosConSello.includes(e.estado) && e.revision !== 'ninguna' && e.revisor && fechaIso(e.revisado);
  if (sello) {
    const quien = e.revision === 'abogado y contador' ? rotulos.grado.revisionLegalYContable : rotulos.grado.revisionLegal;
    return { texto: `${quien} ${e.revisor}, el ${fechaLarga(fechaIso(e.revisado)!)}.`, externa: true };
  }
  const conFuentes = Array.isArray(e.fuentes) && e.fuentes.length > 0;
  return { texto: conFuentes ? rotulos.grado.sinRevision : rotulos.grado.sinRevisionSinFuentes, externa: false };
}

// ---------- Rutas y encabezado ----------

export const slugDeArchivo = (archivo: string): string => archivo.replace(/^.*\//, '').replace(/\.md$/, '');
export const rutaDeSlug = (slug: string): string => `${seccion.ruta}${slug}/`;

/** Lo que está mal en el encabezado de una pieza (lista vacía si está bien). `ruta` debe ser la dirección armada con el nombre del archivo. */
export function problemasDeEncabezado(e: Encabezado, archivo: string): string[] {
  const salida: string[] = [];
  for (const campo of camposDelEncabezado) {
    if (e[campo] === undefined || e[campo] === null || e[campo] === '') salida.push(`falta el campo «${campo}»`);
  }
  if (e.estado !== undefined && !estados.includes(e.estado)) salida.push(`«estado» dice «${e.estado}»: debe ser ${estados.join(', ')}`);
  if (e.revision !== undefined && !revisiones.includes(e.revision)) salida.push(`«revision» dice «${e.revision}»: debe ser ${revisiones.join(', ')}`);
  if (e.publico !== undefined && e.publico !== 'persona') salida.push(`«publico» dice «${e.publico}»: las guías son para «persona»; lo de «negocio» va en el blog`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slugDeArchivo(archivo))) salida.push('el nombre del archivo debe ir en minúsculas, sin tildes y con guiones');
  if (e.ruta !== undefined && e.ruta !== rutaDeSlug(slugDeArchivo(archivo))) {
    salida.push(`«ruta» dice ${e.ruta} y la dirección armada es ${rutaDeSlug(slugDeArchivo(archivo))}`);
  }
  for (const campo of ['redactado', 'revisado']) {
    if (e[campo] !== undefined && !fechaIso(e[campo])) salida.push(`«${campo}» no es una fecha AAAA-MM-DD`);
  }
  if (e.cierto_hasta !== undefined && !primeraFecha(e.cierto_hasta)) salida.push('«cierto_hasta» no trae una fecha AAAA-MM-DD');
  if (e.estado === 'con revisor' || e.estado === 'publicado en www') {
    if (e.revision === 'ninguna') salida.push(`«estado» dice «${e.estado}» y «revision» dice «ninguna»: ¿quién la revisó?`);
    else if (!e.revisor || !fechaIso(e.revisado)) salida.push(`«estado» dice «${e.estado}» y falta el revisor (campo «revisor») o su fecha (campo «revisado»)`);
  }
  if (e.datos !== undefined && !Array.isArray(e.datos)) salida.push('«datos» debe ser una lista (vacía si no hay cifras de ley)');
  if (e.fuentes !== undefined && !Array.isArray(e.fuentes)) salida.push('«fuentes» debe ser una lista');
  return salida;
}

// ---------- El cuerpo armado ----------

/** Lo que no debe quedar en el cuerpo de una pieza que se muestra. */
export function problemasDeCuerpo(html: string): string[] {
  const salida: string[] = [];
  if (/\[POR CONFIRMAR/i.test(html)) salida.push('«[POR CONFIRMAR]» a la vista');
  if (/\{dato=/.test(html)) salida.push('«{dato=» sin resolver');
  if (/<!--/.test(html)) salida.push('un comentario HTML');
  if (/<h1[\s>]/.test(html)) salida.push('un título «# » en el cuerpo: el título lo pone la página');
  return salida;
}

const DATO_EN_HTML = /<span data-dato="([^"]+)">([\s\S]*?)<\/span>/g;
/** Las claves de dato que usa un cuerpo armado, ordenadas y sin repetir. */
export const clavesUsadas = (html: string): string[] => [...new Set([...html.matchAll(DATO_EN_HTML)].map((m) => m[1]))].sort();
/** Para cada clave, lo que se lee en la página (el texto entre corchetes). */
export function textosPorClave(html: string): Map<string, Set<string>> {
  const salida = new Map<string, Set<string>>();
  for (const m of html.matchAll(DATO_EN_HTML)) {
    const texto = m[2].replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&#x2F;|&#47;/g, '/');
    salida.set(m[1], (salida.get(m[1]) ?? new Set()).add(texto));
  }
  return salida;
}

/** Minutos de lectura: unas 200 palabras por minuto, mínimo uno. */
export function minutosDeLectura(html: string): number {
  const palabras = html.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palabras / 200));
}

/** Una frase para comparar: sin tildes, sin mayúsculas, sin signos y con un solo espacio. */
export const frase = (texto: string): string =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Frases de «busca» que dos páginas se disputan: entre piezas o dentro del título de un artículo. */
export function choquesDeConsulta(
  piezas: { archivo: string; encabezado: Encabezado }[],
  articulos: { ruta: string; titulo: string }[],
): string[] {
  const salida: string[] = [];
  const dueño = new Map<string, string>();
  for (const p of piezas) {
    for (const f of (p.encabezado.busca ?? []) as string[]) {
      const clave = frase(f);
      const otro = dueño.get(clave);
      if (otro && otro !== p.archivo) salida.push(`«${f}» la buscan ${otro} y ${p.archivo}`);
      dueño.set(clave, p.archivo);
      for (const a of articulos) {
        if (` ${frase(a.titulo)} `.includes(` ${clave} `)) salida.push(`«${f}» (${p.archivo}) está dentro del título de ${a.ruta}`);
      }
    }
  }
  return salida;
}

// ---------- Enlaces ----------

/** Las direcciones internas de un HTML armado, resueltas contra la ruta de la pieza: sin # ni ?, sin repetir. */
export function enlacesInternos(html: string, rutaDeLaPieza: string): string[] {
  return destinosDe([...html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)].map((m) => m[1]), rutaDeLaPieza);
}

/** Lo mismo, leído del markdown de una pieza (antes de que el plugin deje sin enlace lo que aún no existe). */
export function enlacesDelMarkdown(markdown: string, rutaDeLaPieza: string): string[] {
  const cuerpo = markdown.split(/^## Para quien revisa\s*$/m)[0].replace(/<!--[\s\S]*?-->/g, '');
  return destinosDe([...cuerpo.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]), rutaDeLaPieza);
}

function destinosDe(hrefs: string[], rutaDeLaPieza: string): string[] {
  const salida: string[] = [];
  for (const h of hrefs) {
    const ruta = rutaInterna(h, rutaDeLaPieza);
    if (ruta && !salida.includes(ruta)) salida.push(ruta);
  }
  return salida;
}

/** Si una dirección interna lleva a algo que existe o a algo que la lista de pendientes dice que todavía no existe. */
export function destinoConocido(destino: string, { rutas, pendientes = destinosPendientes }: { rutas: Set<string>; pendientes?: string[] }): boolean {
  return rutas.has(destino) || pendientes.includes(destino);
}

// ---------- Elegir qué se arma ----------

export type Elegidas = { armadas: (Pieza & { ruta: string; publicable: boolean; motivo: string | null })[]; publicables: string[]; indiceEnMapa: boolean };

/**
 * De todas las piezas, las que se arman. En producción, solo las que su estado deja publicar; con
 * `verBorradores` (la vista previa: TALENTO_VER_BORRADORES=1), todas. Una pieza que se publica no puede
 * haber pasado su «cierto_hasta» ni enlazar a otra guía que no se publica. El índice entra al mapa del sitio
 * solo si hay una pieza publicable y ninguna de las que arma es un borrador.
 */
export function elegir(piezas: Pieza[], { verBorradores, hoy }: { verBorradores: boolean; hoy: string }): Elegidas {
  const conRuta = piezas.map((p) => ({ ...p, ruta: rutaDeSlug(slugDeArchivo(p.archivo)), motivo: motivoNoPublicable(p.encabezado), publicable: esPublicable(p.encabezado) }));
  const publicables = conRuta.filter((p) => p.publicable);
  for (const p of publicables) verificarVigencia(p, hoy);
  const rutasPublicas = new Set(publicables.map((p) => p.ruta));
  for (const p of publicables) {
    for (const destino of enlacesInternos(p.html, p.ruta)) {
      if (destino.startsWith(seccion.ruta) && destino !== seccion.ruta && !rutasPublicas.has(destino)) {
        throw new Error(`${p.archivo} enlaza a ${destino}, que no se publica (es un borrador, no existe o falta su revisor). Publíquelas juntas.`);
      }
    }
  }
  const armadas = verBorradores ? conRuta : publicables;
  return {
    armadas,
    publicables: publicables.map((p) => p.ruta),
    indiceEnMapa: publicables.length > 0 && armadas.every((p) => p.publicable),
  };
}
