-- La señal «Tocaron la invitación a Talento» (fase 0 del plan de tráfico hacia Coddvisor Talento, aprobada
-- por la fundadora el 22-dic-2026).
--
-- Qué cuenta. Cuántas veces, por día y por página, alguien tocó la invitación a Coddvisor Talento: la de las
-- herramientas y las guías de quien busca trabajo (InvitacionTalento) y el cierre del dueño en «Arme su aviso»
-- (InvitacionPublicar). public/contador.js la manda al tocar un enlace marcado con data-toque-talento.
-- Como las demás señales, sin persona, sin cookies y sin la dirección completa: solo la página, el día y si
-- es celular, tableta o computadora. Sirve para comparar, herramienta por herramienta, cuántos de quienes la
-- usan siguen hacia Talento.
--
-- Hoy no suma nada: esas invitaciones solo se pintan con la bandera de Talento prendida (src/datos/talento.ts,
-- `abierto: false`). Se agrega antes para que el día que se prenda se cuente desde la primera visita.
-- Si el sitio la manda antes de que esta migración esté aplicada, sitio_anotar_senal no la encuentra en el
-- catálogo y no hace nada: la base no falla y el sitio no se entera.
--
-- Solo agrega una fila al catálogo sitio.senales (una señal nueva es una fila, migración 20261128234500). No
-- cambia tablas, funciones ni permisos.
INSERT INTO sitio.senales (codigo, nombre, descripcion, unidad, minimo, tramos, nombres_tramos, de_una_pagina, orden) VALUES
  ('toque_talento', 'Tocaron la invitación a Talento', 'Tocó la invitación a Coddvisor Talento desde esta página: la de quien busca trabajo o el cierre del dueño en «Arme su aviso». Cada vez.', '', 0, '{}', '{}', true, 35)
ON CONFLICT (codigo) DO NOTHING;
