# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript + Vite + Tailwind CSS, pruebas con Vitest (dominio) y Playwright (extremo a extremo). Sin backend: los datos viven en localStorage. Sin peticiones de red en ejecución (tipografía incrustada o del sistema). Fijado por el cliente.

## Users

- **Familias con hijos en Primaria** (6–12 años) que eligen qué tarde de la semana encaja a sus hijos en una extraescolar. Suelen mirar desde el móvil, con prisa, comparando horarios con el resto de su semana. Su trabajo: ver qué hay cada tarde, saber si queda plaza, inscribir y después consultar, cambiar de grupo o cancelar.
- **Quien revisa el portfolio** (público secundario): un cliente o técnico de Kodarvia que evalúa al desarrollador. Necesita comprobar por sí mismo, desde el modo revisor, que las reglas del bloque técnico se cumplen de verdad.

## Product Purpose

Web de ejemplo de una academia ficticia de extraescolares, «Academia Pequeños Pasos». Hace dos cosas a la vez:

1. Para la familia: inscribirse en un taller y gestionar sus inscripciones sin llamar a nadie.
2. Para el portfolio: demostrar el bloque técnico que piden los encargos avanzados de Kodarvia (borrador y revisión antes de confirmar, comandos idempotentes, rechazo por revisión desactualizada, guardado que falla sin perder nada, migración v1→v2, copia JSON que se restaura entera o no se restaura, historial que solo se añade y suite de pruebas reproducible). El núcleo de reglas (`src/domain`) debe poder reutilizarse como base en cada encargo.

Éxito: una familia completa una inscripción en el móvil sin dudas, y un revisor comprueba cada regla desde el modo revisor y ve los casos guiados en verde, sacados de una ejecución real.

## Positioning

El horario semanal es la portada y la puerta de entrada: la familia piensa en «qué tarde tenemos libre», no en «qué taller». Detrás, un núcleo de reglas puro y verificable que el propio sitio deja auditar desde dentro (modo revisor con casos guiados), algo que una web de academia corriente no enseña.

## Operating Context

- Una sola página con anclas: horario (portada), talleres, inscripción en 3 pasos (Datos → Revisión → Listo), Mis inscripciones y pie (datos de la academia, copia de datos, modo revisor).
- Se usa sobre todo en el móvil (mínimo 360 px) y también en escritorio cuando lo revisa el evaluador.
- Puede abrirse en varias pestañas a la vez, en un iframe sin almacenamiento o con el almacenamiento desactivado; debe seguir funcionando y avisar.
- Catálogo en un único archivo de configuración: 4 talleres, 8 grupos, plazo del 2026-09-01 al 2027-06-15 (fecha local), umbral de «Últimas plazas» = 3, versión de catálogo 2.
- Datos de ejemplo deterministas I-0001…I-0019; la siguiente inscripción nueva es I-0020.

## Capabilities and Constraints

- Reglas de negocio y bloque técnico tal como los define el encargo (ver README y `docs/dominio.md` cuando existan): estados confirmada / en_espera / cancelada; promoción automática de la lista de espera; cambio de grupo atómico; código I-NNNN sin huecos por rechazos; bloqueo de DNI/NIE en el comentario; duplicados por email + nombre del alumno en un grupo; edad entera dentro del rango.
- `ejecutar(estado, comando, ctx)` puro, con reloj e ids inyectados; comandos confirmar, cambiar_grupo, cancelar y ajustar, con idempotencia por id y control de revisión.
- Claves de almacenamiento: `pequenos-pasos:v2` (principal), `pequenos-pasos:v2:respaldo` (datos corruptos), `pequenos-pasos:v1` (origen de la migración). Nunca `removeItem` ni `clear`.
- Privacidad: nadie ve datos de otra familia adivinando un código (consulta con código + email, o solo email). El comentario no admite diagnósticos ni datos de salud.
- Terminología: «taller» (la actividad), «grupo» (un taller en unos días y una hora), «plaza», «lista de espera», «puesto», «inscripción», «código», «tutor/a», «alumno/a».
- Decisiones abiertas: nombre y enlace del autor para el pie y el README (el cliente quiere autoría visible; falta el dato concreto). Repositorio de GitHub y despliegue en Pages: pendientes de permiso.

## Brand Commitments

- Nombre: «Academia Pequeños Pasos». Academia ficticia, y se dice en el pie.
- Voz: español de España, tuteo, cercana y clara, propia de una academia infantil sin caer en lo infantiloide. Precios con el formato «38 €/mes».
- Un color por taller, usado de forma coherente en toda la interfaz.
- Datos de contacto ficticios (delegado: inventados por el desarrollador y marcados como ficticios): Calle del Almendro 14, 50008 Zaragoza; teléfono 600 000 000; hola@example.com; atención de lunes a viernes de 16:00 a 19:30.
- Autoría visible en el pie y en el README (nombre y enlace pendientes).

## Evidence on Hand

- Catálogo, plazas, precios, plazo y datos de ejemplo exactos: los define el encargo; no se inventan otros.
- No hay fotos, logotipos, testimonios ni reseñas reales. No se fabrican testimonios, cifras de alumnos ni premios.

## Product Principles

1. **El horario manda**: la familia decide por tarde; todo lo demás nace de tocar un grupo del horario.
2. **Nada se pierde y nada se aplica a medias**: cada operación se confirma entera o se rechaza entera, y un fallo de guardado conserva el borrador.
3. **Lo calculado no se guarda**: plazas, puestos y resúmenes salen siempre de las inscripciones guardadas.
4. **La historia no se reescribe**: las correcciones son eventos nuevos enlazados.
5. **Comprobable desde dentro**: cualquier regla que se prometa debe poder verse en el modo revisor o en una prueba ejecutada de verdad.

## Accessibility & Inclusion

WCAG 2.2 AA: contraste AA, etiqueta en cada campo, errores con `aria-invalid` y `aria-describedby`, confirmaciones con `role="status"`, foco visible, objetivos táctiles de al menos 44 px, respeto a `prefers-reduced-motion`, sin desbordamiento horizontal a 360 px. Debe funcionar sin depender del evento `submit` (iframe con `sandbox="allow-scripts"`).
