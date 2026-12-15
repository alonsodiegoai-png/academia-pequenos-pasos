---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface brief: página única (horario, talleres, inscripción, mis inscripciones, pie y modo revisor)

- Mode: operate. Audiencia: familias de Primaria en el móvil, con prisa; revisor de portfolio en escritorio.
- Trabajo: encontrar la tarde, inscribirse en 3 pasos, consultar/cambiar/cancelar; el revisor comprueba reglas.
- Prueba: horario con plazas reales calculadas; casos guiados ejecutados de verdad en el modo revisor.
- Restricciones: ver PRODUCT.md (AA, 44 px, 360 px sin desbordamiento, sin red, sin submit, localStorage propio).
- Decisiones de usuario: solo email muestra todo; semana entera en vertical en móvil.

## Direction contract

THESIS: La semana se lee como la hoja de horario pegada en la nevera de casa: una tabla en tinta casi negra sobre blanco donde cada taller está marcado con su fluorescente. Rechaza la web de academia infantil de tarjetas pastel, mascotas y letras de cera.

OWN-WORLD: Papel blanco (#ffffff) y un segundo blanco frío para paneles; tinta #1b1b1b; filetes de tabla de 1 px y 3 px. Cuatro fluorescentes solo como fondo detrás de tinta (Robótica naranja, Inglés azul cielo, Teatro rosa, Ajedrez verde) con una tinta oscura del mismo tono para bordes y texto en color. Atkinson Hyperlegible en una sola familia. Botones rectangulares de esquina pequeña, negro macizo el principal y contorno el secundario.

STORY: La familia ve qué hay cada tarde y si queda plaza, toca un grupo, rellena tres pasos y recibe un código grande; después gestiona con código y email. El revisor abre el pie y ve cada regla con su caso ejecutado.

FIRST VIEWPORT: Cabecera blanca con filete negro de 3 px, nombre, anclas y «Inscribirme» negro a la derecha. Debajo, título «El horario de la semana» y plazo; a continuación la tabla lunes–sábado por franjas ocupando el resto de la pantalla; en móvil, los días apilados. Cada grupo es un botón con su rótulo subrayado con fluorescente cuya forma dice el estado: subrayado entero con plazas, media altura en últimas plazas, tachado si está completo.

FORM: Candidata 1 de la lista ordenada (Horario de la nevera, IMPECCABLE'S PICK elegida por el usuario); seed:a98d87c1783bad36

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
