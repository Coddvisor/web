# Sitio público de Coddvisor

El sitio de [coddvisor.com](https://www.coddvisor.com): qué es Coddvisor, las herramientas
gratis y las guías para micro y pequeñas empresas del Perú.

> Repositorio **público**: todo lo que se registra aquí lo puede leer
> cualquiera en internet, para siempre (también en el historial). No contiene
> llaves, contraseñas ni documentos privados del negocio, y nunca debe
> contenerlos.

El sistema de gestión, la marca y las bases de arquitectura viven en
[Coddvisor/coddvisor](https://github.com/Coddvisor/coddvisor). El sitio estuvo en
su carpeta `web/` hasta el 2-dic-2026 y trae toda su historia.

## Verlo en la computadora

Con Node 24 (lo dice `.nvmrc`):

```bash
npm ci
npm run dev
```

Y abrir `http://localhost:4321`.

## Cómo se trabaja

- **`main` es la vitrina.** Cloudflare Pages publica `main` en www.coddvisor.com
  y cada rama en una dirección de prueba. Nadie escribe directo en `main`.
- **Cada cambio va en su propia rama** y entra por una solicitud de revisión
  (*pull request*) que aprueba un administrador del repositorio. Puede ser
  también quien la abrió (`arquitectura/bases/06-antes-de-unir.md` de
  Coddvisor/coddvisor, «Quién aprueba»).
- **Antes de dar un cambio por terminado:** `npm run verificar` (pruebas y
  armado). La revisión automática de cada solicitud corre lo mismo y, además,
  «Acuerdos con el sistema»: que el sistema siga leyendo bien lo que toma del
  sitio.

`LEEME.md` es la guía completa: qué es cada carpeta, por qué está así y cómo se
publica. `CLAUDE.md` resume las reglas para los asistentes que trabajan aquí.
