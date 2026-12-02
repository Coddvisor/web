<!--
Plantilla de toda solicitud de revisión del sitio. Llene cada sección o diga por qué
no aplica. Desde la terminal, `gh pr create --body` no usa esta plantilla: copie este
archivo, llénelo y páselo con `gh pr create --body-file`.
-->

## Qué cambia

<!-- En palabras de dueño de negocio: qué cambia para quien visita el sitio, y por qué. -->

## Qué decide quien aprueba

<!-- Una casilla por decisión, con la opción que se recomienda y lo que pasa si no responde.
Si no hay ninguna, escriba: «Nada: solo revisar y unir». -->

## Trabajo relacionado

<!-- Antes de abrir la solicitud: git fetch y gh pr list --state all --search "<tema>", aquí
y en Coddvisor/coddvisor. Diga qué encontró, o «Nada del tema». Si esta solicitud corrige
algo ya unido, nombre la solicitud que corrige. -->

## Cómo se comprobó

<!-- El resumen de `npm run verificar`, y dónde se miró (celular, computadora, dirección
de prueba). Diga también lo que no se pudo comprobar. -->

## Revisión independiente

<!-- Si otra sesión o un revisor intentó romper el cambio: cuántos problemas encontró,
cuántos se corrigieron y cuáles se descartaron, con su motivo. Si no hubo, escriba «No hubo». -->

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa (pruebas, reglas de texto y armado).
- [ ] «Acuerdos con el sistema» pasa: lo que el sistema lee del sitio sigue
      calzando con el `main` de Coddvisor/coddvisor.

## Lo que responde una persona

**Contenido** (reglas de `LEEME.md`)
- [ ] ¿Promete algo que todavía no existe? Entonces va marcado «En desarrollo».
- [ ] ¿Nombra, pone de ejemplo o compara a otra empresa? Solo se nombra una
      plataforma o un medio de pago para explicar cómo usarlo.
- [ ] ¿Trata de usted y escribe los soles como `S/ 4,820.50`?
- [ ] ¿Toda maqueta dice «Maqueta con datos inventados; no es una captura.»?

**Nada fijo**
- [ ] ¿Quedó un texto, enlace, color o monto copiado en dos lugares?
- [ ] ¿Las reglas que dependen de una ley se leen con su fecha?

**Datos**
- [ ] ¿Hay datos personales nuevos? ¿Los nombra el aviso de privacidad?
- [ ] ¿Algo se borra que debería archivarse?
- [ ] Si hay una migración nueva, ¿su fecha va después de la última de `main`?

**Para la persona que lo lee**
- [ ] ¿Se probó en un teléfono de gama baja y en una computadora?
- [ ] ¿Cada error dice qué pasó y qué hacer?

**Las reglas**
- [ ] ¿Alguna regla impidió una forma mejor? Entonces esta solicitud propone cambiarla.
