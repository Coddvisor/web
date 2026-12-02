# Sitio de Coddvisor: instrucciones para toda sesión de trabajo

Este repositorio es el sitio público www.coddvisor.com: Astro, publicado por
Cloudflare Pages, con una base propia en Supabase. El sistema de gestión vive
en `Coddvisor/coddvisor`, junto con las bases de arquitectura, que valen
también aquí. Dice lo que se decidió hasta hoy y por qué. No es la última
palabra.

## Cómo se usan estas reglas

Las reglas se escribieron con lo que se sabía en su momento. Son el punto de
partida, no un límite. En el camino aparecen herramientas y formas mejores, y
una regla que en su momento pareció bien no puede impedirlas.

- **Se recomienda por mérito.** Primero, qué escala mejor (cien mil visitas al
  día, un equipo grande, un millón de filas) con lo que hay hoy. Después, la
  regla que existe, como contexto. «Ya se decidió así» o «la regla lo pide»
  nunca es el argumento: se busca por qué se escribió y se comprueba si sigue
  valiendo.
- **Si una regla estorba una mejora, se cambia la regla**, en la misma
  solicitud que trae la mejora, como dice `06-antes-de-unir.md` de
  Coddvisor/coddvisor.
- **Lo que revisa una máquina no se salta a escondidas.** Se cambia a la
  vista, con su revisión y su prueba, para que nadie se sorprenda.
- **Las protecciones del repositorio, de la base real y de la ley** (las
  llaves fuera del repositorio, nada de SQL a mano en una base real, quién une
  a `main`, lo que el sitio promete al público) se cumplen mientras existan.
  También se puede proponer cambiarlas.

## Antes de escribir código

Lea `LEEME.md`: qué es cada carpeta, por qué está así y las reglas de
contenido. Para la base del sitio y para lo que no se escribe fijo valen
`arquitectura/bases/` de Coddvisor/coddvisor (en especial `02-base-de-datos.md`,
`03-nada-fijo-en-el-codigo.md` y `04-experiencia.md`).

## Las reglas de hoy

1. **Todo se piensa para crecer.** Antes de escribir algo, pregúntese qué pasa
   con cien mil visitas al día, un segundo país y un millón de filas.
2. **Nada fijo en el código.** Un texto, un enlace, un monto o una regla que
   puede variar vive en un solo lugar (`src/datos/`, `servidor/` o una fila de
   la base), nunca copiado en dos.
3. **Nada se borra.** Se archiva o se anula.
4. **Las migraciones de `supabase/migraciones/` solo agregan** y no se editan
   después de aceptadas. Nadie ejecuta SQL a mano en una base real.
5. **Antes de dar un cambio por terminado**, corra `npm run verificar` y
   muestre el resultado. Si falla, no está terminado.
6. **Las piezas que lee el sistema** (`LEEME.md`, «Este repositorio y el del
   sistema») no cambian de forma sin avisar: si un cambio las toca, primero se
   une el lado que acepta la forma vieja y la nueva.
7. **Una regla que estorba se cambia, no se salta en silencio.** Vea «Cómo
   se usan estas reglas», arriba. (Cambio del 2-dic-2026.)

## Idioma y trato

- Todo en español: documentos, nombres de tablas y columnas, mensajes de
  cambio. En el código, inglés para lo técnico y los términos del glosario
  para el negocio.
- El sitio trata a la persona de **usted** y habla como el dueño de un
  negocio, sin jerga contable ni técnica.
- No se usa el punto medio como separador (lo revisa `pruebas/textos.test.mjs`).
- Coddvisor es una empresa independiente: el sitio no habla en nombre de otro
  negocio, no lo pone de ejemplo, no lo compara ni usa sus cifras, logos o
  testimonios. Única excepción: se puede nombrar una plataforma o un medio de
  pago cuando hace falta para explicar cómo usarlo (por ejemplo, Yape, WhatsApp
  o Google Maps), sin opinar de él ni compararlo. Las ideas de otras empresas
  pueden inspirar un texto, pero no se nombran. (Cambio aprobado por la
  fundadora el 22-nov-2026.)

## El repositorio es público

- Nunca suba llaves, contraseñas ni documentos privados. Van en `.env` o en
  archivos `*.local.md`, que el repositorio ignora.
- No contrate ni compre nada (planes, dominios, servicios, proyectos de base
  de datos) sin que lo pida un administrador del repositorio.
- `main` es lo que el público ve. Cada cambio va en su rama y se une por
  solicitud de revisión que aprueba cualquier administrador del repositorio,
  también quien la abrió. Quién es administrador y qué más aprueba está en
  `arquitectura/bases/06-antes-de-unir.md` de Coddvisor/coddvisor, «Quién
  aprueba». (Cambio del 2-dic-2026: antes aprobaba solo el fundador.)
