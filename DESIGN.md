---
name: Academia Pequeños Pasos
description: El horario semanal de extraescolares de Primaria, leído como la hoja pegada en la nevera.
colors:
  tinta: "#1b1b1b"
  tinta-hover: "#3a3a3a"
  tinta-suave: "#4a4f57"
  papel: "#ffffff"
  papel-2: "#f3f5f8"
  filete: "#d5d9e0"
  fluor-robotica: "#ff9a2e"
  fluor-robotica-suave: "#ffe1c0"
  fluor-ingles: "#5cc8ff"
  fluor-ingles-suave: "#ceeeff"
  fluor-teatro: "#ff6ec7"
  fluor-teatro-suave: "#ffd4ee"
  fluor-ajedrez: "#6fe07a"
  fluor-ajedrez-suave: "#d4f6d7"
  error: "#b3261e"
  error-hover: "#8f1e18"
  error-fondo: "#fdeceb"
  aviso-fondo: "#fff4c2"
  ok: "#1d6b2a"
  ok-fondo: "#e6f6e8"
  seleccion: "#ffe45c"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 700
    lineHeight: 1.5
  codigo:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontFeature: "tnum"
rounded:
  esquina: "3px"
  trazo: "2px 5px 3px 6px"
  paso: "9999px"
spacing:
  margen-movil: "16px"
  margen: "24px"
  bloque: "24px"
  seccion-movil: "40px"
  seccion: "56px"
  objetivo-tactil: "44px"
components:
  button-primario:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    typography: "{typography.body}"
    rounded: "{rounded.esquina}"
    padding: "8px 16px"
    height: "44px"
  button-primario-hover:
    backgroundColor: "{colors.tinta-hover}"
  button-secundario:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.esquina}"
    padding: "8px 16px"
    height: "44px"
  button-secundario-hover:
    backgroundColor: "{colors.papel-2}"
  button-peligro:
    backgroundColor: "{colors.error}"
    textColor: "{colors.papel}"
    rounded: "{rounded.esquina}"
    padding: "8px 16px"
    height: "44px"
  button-peligro-hover:
    backgroundColor: "{colors.error-hover}"
  button-disabled:
    backgroundColor: "{colors.papel-2}"
    textColor: "{colors.tinta-suave}"
  campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.esquina}"
    padding: "8px 12px"
    height: "44px"
  campo-error:
    backgroundColor: "{colors.error-fondo}"
    textColor: "{colors.tinta}"
  panel:
    backgroundColor: "{colors.papel-2}"
    textColor: "{colors.tinta}"
    padding: "16px"
---

# Design System: Academia Pequeños Pasos

## Overview

**Creative North Star: "La hoja de la nevera"**

La semana se lee como la hoja de horario que una familia pega en la nevera: tinta casi negra sobre papel blanco, filetes de tabla y cada taller marcado con su rotulador fluorescente. Todo el sistema sale de ese objeto. No hay tarjetas flotantes ni sombras; la estructura la dan las reglas horizontales (gruesas para abrir, finas para separar) y el color solo aparece donde una mano lo pondría: detrás del nombre de un taller.

El fluorescente no es decoración, es información. La forma del trazo dice el estado de plazas (entero, a media altura, pálido y tachado), así que una familia con prisa lee el horario de un vistazo desde el móvil. Una sola familia tipográfica, Atkinson Hyperlegible, carga con toda la jerarquía solo con tamaño y peso.

Rechaza la web de academia infantil de tarjetas pastel, mascotas y letras de cera.

**Key Characteristics:**
- Papel blanco, tinta #1b1b1b, filetes de 1, 2 y 3 px; ninguna sombra.
- Cuatro fluorescentes, uno por taller, siempre de fondo detrás de tinta.
- El trazo del rotulador codifica el estado de plazas.
- Una tipografía, dos pesos (400 y 700), cifras tabulares en horas, precios y códigos.
- Esquinas de 3 px: rectangulares, no redondeadas.
- Objetivos táctiles de 44 px como mínimo en todo lo pulsable.

## Colors

Papel y tinta neutros con cuatro fluorescentes de rotulador que solo existen como fondo, más una terna de estados (error, aviso, correcto) en versión tinta y versión fondo.

### Primary
- **Tinta** (#1b1b1b): texto, botón principal macizo, bordes de controles, filetes gruesos y anillo de foco. Hover del botón principal en **Tinta gastada** (#3a3a3a).
- **Tinta suave** (#4a4f57): texto secundario (entradillas, horas, ayudas, pasos inactivos, placeholder).

### Secondary
- **Fluorescentes de taller**: Robótica naranja (#ff9a2e), Inglés azul cielo (#5cc8ff), Teatro rosa (#ff6ec7), Ajedrez verde (#6fe07a). Se aplican mediante `data-taller`, que expone `--fluor` en el elemento. Cada uno tiene su **versión pálida** (#ffe1c0, #ceeeff, #ffd4ee, #d4f6d7, expuesta como `--fluor-suave`) para el grupo elegido, el taller sin estado de plazas y el estado completo.
- **Amarillo subrayador** (#ffe45c): solo para `::selection`.

### Neutral
- **Papel** (#ffffff): fondo de página, de cabecera y de botón secundario.
- **Papel frío** (#f3f5f8): paneles, pie, avisos leves, hover del botón secundario y botón desactivado.
- **Filete** (#d5d9e0): reglas finas entre filas, borde de controles desactivados y pasos pendientes.

### Estados
- **Error** (#b3261e, hover #8f1e18, fondo #fdeceb): botón de peligro, campo inválido, cajas de confirmación destructiva y «Completo» en el horario.
- **Aviso** (fondo #fff4c2): plazo cerrado, banda de fecha simulada y avisos graves.
- **Correcto** (#1d6b2a, fondo #e6f6e8): confirmación de una acción hecha y copia restaurada.

### Named Rules
**The Rotulador Detrás Rule.** Un fluorescente nunca es color de texto ni de borde: siempre va de fondo, detrás de tinta. Si un color de taller aparece como `color:` o `border-color:`, está mal.

**The Un Color Por Taller Rule.** Cada taller tiene exactamente un fluorescente y su pálido, y se usa igual en horario, talleres, inscripción y Mis inscripciones; no se presta a otros fines.

## Typography

**Body Font:** Atkinson Hyperlegible (ui-sans-serif, system-ui, sans-serif), incrustada en woff2 solo 400 y 700, subconjunto latino, sin peticiones de red. Es la única familia: diseñada para legibilidad, distingue bien 1/l/I y 0/O, lo que importa en códigos y horas.

### Hierarchy
- **Display** (700, 2rem en móvil y 2.75rem desde 640 px, interlineado 1.1): el título de portada, «El horario de la semana». Uno por página.
- **Headline** (700, 1.75rem en móvil y 2rem desde 640 px, interlineado 1.25): títulos de sección; el modo revisor usa 1.75rem fijo.
- **Title** (700, 1.375rem, interlineado 1.25): nombre de taller, título de paso, bloques del pie. Un subnivel de 1.25rem titula los bloques del modo revisor y 1.125rem las leyendas de fieldset y la entradilla de portada.
- **Body** (400, 1.0625rem, interlineado 1.5, medida 60–65ch): texto corrido; `text-wrap: pretty` en párrafos y listas.
- **Label** (700 o 400, 0.95rem): metadatos del horario, ayudas, leyenda, navegación móvil y tablas del revisor. El texto más pequeño de uso común es 0.875rem, solo para días abreviados y la copia JSON.
- **Código** (700, 3rem en móvil y 4rem desde 640 px, interlineado 1, tracking −0.025em, cifras tabulares): el código I-NNNN al terminar la inscripción. En la ficha de Mis inscripciones baja a 1.5rem.

### Named Rules
**The Un Solo Lápiz Rule.** Una familia y dos pesos. La jerarquía se hace con tamaño y 700; no se añaden cursivas, pesos intermedios ni una segunda familia de titulares.

**The Cifras En Columna Rule.** Horas, precios, plazas, edades y códigos llevan `.num` (cifras tabulares) para que se alineen en la tabla.

## Layout

Contenedor centrado de 72rem (1152 px) con margen lateral de 16 px en móvil y 24 px desde 640 px. Las secciones se separan con 40 px arriba y abajo en móvil y 56 px desde 640 px; el bloque de contenido arranca 24 px bajo el título. Los formularios se limitan a 42rem y la ficha de Mis inscripciones a 48rem; el texto corrido, a 60–65ch.

Puntos de corte de Tailwind sin cambios: 640, 768 y 1024 px. Desde 1024 px el horario es una tabla de columnas fijas (días × hora de inicio, primera columna de 6rem); por debajo, la semana se apila en vertical por días, en una columna y en dos desde 640 px, con el nombre del día pegajoso bajo la cabecera. Las tardes van primero y las franjas de mañana al final. Talleres pasa a dos columnas desde 768 px.

La cabecera es pegajosa y publica su altura en `--alto-cabecera`, que usan las anclas (`scroll-margin-top`) y los días pegajosos; con altura de ventana de 500 px o menos deja de ser pegajosa. Nada desborda en horizontal a 360 px: `overflow-wrap: anywhere` en texto de usuario y la tabla del revisor desplaza dentro de su caja.

## Elevation & Depth

Plano. No hay ni un `box-shadow` en el sistema. La profundidad se marca con filetes y tono:

- **Filete grueso** (3 px tinta): borde inferior de la cabecera, borde superior de cada sección y del pie, cabecera de la tabla, día pegajoso, ficha de inscripción y línea del historial.
- **Filete medio** (2 px tinta): controles, paneles, encabezado de ficha y fieldsets.
- **Filete fino** (1 px #d5d9e0): separación entre filas y entre grupos.
- **Tono**: Papel frío (#f3f5f8) para paneles y pie sobre papel blanco.

### Named Rules
**The Filete No Sombra Rule.** Para separar o agrupar se usa una regla de la hoja (1, 2 o 3 px) o un panel de papel frío, nunca una sombra.

## Shapes

Esquina pequeña de 3 px en botones, campos, grupos del horario, cabecera de taller y casillas de días: se lee rectangular. El trazo del rotulador tiene una esquina deliberadamente irregular (2px 5px 3px 6px) para parecer hecho a mano, con `box-decoration-break: clone` para que cada línea partida conserve su trazo. El único círculo es el número de paso de la inscripción. Paneles, fichas y cajas de aviso van con esquina viva (0).

## Components

### Botones
*Rectangulares, de borde 2 px y peso 700.* Altura mínima 44 px, relleno 8 × 16 px, esquina 3 px, transición solo de color en 150 ms.
- **Primario**: tinta maciza con texto papel; hover a #3a3a3a. Uno por zona («Inscribirme» en la cabecera, avanzar en el formulario).
- **Secundario**: papel con contorno tinta; hover a papel frío. Acciones repetidas como «Elegir».
- **Peligro**: error macizo con borde error; hover a #8f1e18. Solo para confirmar algo destructivo.
- **Texto**: sin caja, subrayado de 2 px que pasa a 4 px en hover; altura mínima 44 px.
- **Desactivado**: borde filete, fondo papel frío, texto tinta suave, cursor no permitido.
- **Foco** (global): contorno de 3 px tinta separado 3 px.

### Campos
*Caja blanca de borde tinta, igual de firme que un botón secundario.* Borde 2 px, esquina 3 px, relleno 8 × 12 px, altura mínima 44 px. Etiqueta encima en 700; ayuda debajo en 0.95rem tinta suave. Con `aria-invalid="true"` el borde pasa a error y el fondo a #fdeceb, y el mensaje de error va debajo en 700 color error con icono de alerta.

### Rótulo (componente distintivo)
*El gesto propio: el nombre del taller subrayado con su fluorescente.* `.rotulo` dentro de un `data-taller`; texto en 700 con 0.2em de relleno lateral. El atributo `data-plazas` cambia el trazo:
- **libre**: banda del 6 % al 94 % de la altura, fluorescente pleno.
- **ultimas**: banda solo en la mitad inferior (52 %–96 %), como un subrayado corto.
- **completo**: banda pálida y texto tachado con línea tinta de 3 px.
- **neutro**: banda pálida sin estado de plazas; marca el taller donde las plazas no importan (Mis inscripciones).

### Grupo del horario
*Cada grupo es un botón a ancho completo.* Esquina 3 px, borde 2 px transparente, relleno 8 px; hover a papel frío. Elegido: borde tinta, fondo pálido del taller y marca «Elegido» con icono. Dentro: rótulo, horas y días/edades en 0.95rem tinta suave y el texto de plazas en 700 tinta; el estado completo lo dice el tachado del nombre y el texto, nunca el color de error.

### Cabecera de taller
Filete de tinta de 3 px encima y el nombre en title con un rótulo pleno que cuelga 0.2em a la izquierda (el texto alinea, el trazo sobresale); debajo, edades y precio en 700 con cifras tabulares. Sin bloques de color: el fluorescente solo va detrás del nombre. En la lista de grupos, «Completo · N en espera» va en texto 700 sin tachar, para que se lea.

### Paneles y avisos
Borde 2 px y relleno de 12 a 16 px, sin esquina. Neutro: tinta sobre papel frío. Destructivo o fallo: error sobre #fdeceb. Hecho: borde inferior ok sobre #e6f6e8. Avisos globales: bandas a todo el ancho con borde inferior de 2 px tinta, sobre papel frío o sobre aviso (#fff4c2) si son graves.

### Navegación
Cabecera blanca pegajosa con filete inferior de 3 px. Marca de cuatro trazos fluorescentes, nombre en 700 y enlaces de anclas en 700 con subrayado de 2 px en hover. Por debajo de 1024 px los enlaces bajan a una fila de 0.95rem con Talleres, Inscripción y Mis inscripciones (la marca ya lleva al horario), que cabe entera a 360 px. Con altura menor de 500 px (móvil en horizontal) la cabecera deja de ser pegajosa.

### Franja de portfolio
Banda de tinta (#1b1b1b) con texto en papel, encima de la cabecera y no pegajosa: se va al hacer scroll. Separa la capa de portfolio de la academia ficticia. Texto a 0.95rem; por debajo de 640 px solo quedan «Proyecto de portfolio de Diego Alonso Frias.» y el botón de texto «Ver cómo está hecho», que abre el modo revisor y lleva el foco a su título. El anillo de foco dentro de la banda es de papel.

### Pasos de la inscripción
Círculos de 32 px con número en cifras tabulares: el actual macizo en tinta, los hechos con borde tinta y check, los pendientes con borde filete y etiqueta en tinta suave.

### Ficha de inscripción
Caja con borde 3 px tinta; encabezado con el código a 1.5rem y el estado, separado por un filete de 2 px; casillas de días de 36 px con fluorescente pleno si está activa o pálido tachado si está cancelada.

## Do's and Don'ts

### Do:
- **Do** pon cada fluorescente de taller solo de fondo detrás de tinta #1b1b1b, a través de `data-taller` y `--fluor` / `--fluor-suave`.
- **Do** expresa el estado de plazas con la forma del trazo del `.rotulo` (libre, ultimas, completo) y repítelo en texto: el color nunca va solo.
- **Do** separa con filetes de 3 px tinta (secciones), 2 px tinta (controles y paneles) y 1 px #d5d9e0 (filas).
- **Do** mantén todo lo pulsable en 44 px de alto como mínimo y el foco en contorno tinta de 3 px separado 3 px.
- **Do** usa `.num` en horas, precios, plazas, edades y códigos.
- **Do** usa esquina de 3 px en botones y campos, y esquina viva en paneles.

### Don't:
- **Don't** uses tarjetas pastel, mascotas ni letras de cera: es lo que esta web rechaza.
- **Don't** añadas sombras; la profundidad es filete o papel frío (#f3f5f8).
- **Don't** uses un fluorescente como color de texto o de borde, ni lo apliques a algo que no sea un taller.
- **Don't** añadas una segunda familia, cursivas ni pesos fuera de 400 y 700.
- **Don't** redondees botones o campos más allá de 3 px; el círculo queda reservado al número de paso.
- **Don't** pongas rótulos pequeños en mayúsculas sobre los títulos; las mayúsculas espaciadas solo nombran los días de la semana en el horario.
