# Plan: Academia Pequeños Pasos

Plan de UX (`/impeccable shape`) y plan técnico por fases. No se escribe código hasta que lo apruebes.

## 1. Plan de UX

### Trabajo y público
- **Modo Operate**: la familia viene a hacer una tarea (encontrar una tarde, inscribirse, gestionar). Llega desde el móvil y con prisa. Debe saber dónde está todo antes de fijarse en el estilo.
- **Revisor de portfolio**: llega desde escritorio, va al pie, abre el modo revisor y ejecuta los casos guiados.

### Dirección elegida: «Horario de la nevera»
- **Mundo**: la hoja del horario semanal que se imprime y se pega en la nevera, con cada taller marcado con un fluorescente distinto. Papel blanco, tinta casi negra, filetes de tabla y un fluorescente por taller: Robótica naranja, Inglés azul, Teatro rosa y Ajedrez verde.
- **Lo que aporta el mundo**: tipografía, paleta, densidad y un gesto propio. La navegación, los formularios y los botones son los estándar de la web.
- **Tipografía**: Atkinson Hyperlegible incrustada con @fontsource, sin peticiones de red. Es muy legible, y la legibilidad importa a familias con prisa.
- **Color con oficio**: el fluorescente solo va de fondo detrás de texto casi negro (así se cumple AA). Para bordes y texto en color, cada taller tiene además una tinta oscura de su mismo tono. Fuera del horario, el fluorescente marca el taller en Talleres, en la inscripción y en Mis inscripciones.
- **Gesto propio, que sirve para algo**: el estado de plazas se lee también por la forma del trazo, no solo por el color ni solo por el texto:
  - con plazas, el rótulo va subrayado entero;
  - con últimas plazas, solo hay media altura de fluorescente y la etiqueta «Últimas plazas»;
  - completo, el rótulo va tachado a rotulador, con «Completo · N en espera».
  Esto viene del reto «Espectro» que descarté: el estado se ve por la forma.
- **Otros préstamos de los retos descartados**:
  - el grupo elegido se ve con su fluorescente a pleno, y el resto baja de tono;
  - cada inscripción de Mis inscripciones enseña su casilla en el horario;
  - en el modo revisor, cada regla va junto a su caso ejecutado.

### Secciones (una página con anclas)
1. **Cabecera fija y ligera**: nombre de la academia, anclas (Horario, Talleres, Inscripción, Mis inscripciones) y el botón «Inscribirme». En móvil las anclas van en una fila con scroll lateral dentro de la cabecera, sin menú hamburguesa, y la página no se desborda.
2. **Portada = horario**: título corto («El horario de la semana») y el plazo de inscripción.
   - En escritorio es una tabla de lunes a sábado por franjas (mañana del sábado, 16:00, 16:30, 17:00, 17:30).
   - En móvil, como decidiste, la semana va en vertical: un bloque por día con sus grupos por hora.
   - Cada grupo es un botón con el taller, la hora, los días del grupo («lun y mié») y el estado de plazas.
   - Al tocarlo, la página baja a Inscripción con ese grupo ya elegido, y el foco pasa al primer campo pendiente.
   - Fuera de plazo, el horario se sigue viendo y avisa: «Inscripciones cerradas».
3. **Talleres**: una ficha por taller, con su campo de fluorescente, descripción, edades, «38 €/mes» y sus dos grupos. Cada grupo lleva su estado y un botón «Elegir».
4. **Inscripción** (Datos → Revisión → Listo), con un indicador de paso visible y anunciado:
   - **Datos**: campos agrupados (grupo y alumno, tutor/a, permisos, comentario).
     - Errores por campo, al salir del campo y al intentar seguir, con `aria-invalid` y `aria-describedby`.
     - Al intentar seguir con errores, aparece un resumen arriba y el foco se lleva al primer error.
     - Contador del comentario («120/300»). Un DNI o NIE se bloquea al escribir y al pegar, con un mensaje que explica por qué.
     - Sin `<form onSubmit>`: los botones llaman a la acción directamente (así funciona dentro del iframe con sandbox).
   - **Revisión**: tabla de resumen con un «Cambiar» por fila, que vuelve a ese campo. Una línea destacada dice «Tendrás plaza» o «Quedarás en lista de espera, puesto N». Debajo, «Volver» (conserva todo) y «Confirmar inscripción».
   - **Listo**: el código muy grande (I-0020), el grupo y la plaza o el puesto de espera, con `role="status"`. Aquí van «Copiar código» y «Hacer otra inscripción».
   - **Fallo de guardado**: aviso en la propia revisión, el borrador intacto y «Reintentar».
5. **Mis inscripciones**:
   - Formulario con email (obligatorio) y código (opcional). Con código + email, se ve esa inscripción. Con solo el email, se ven todas las de ese email completas, como decidiste; el README explica que en producción esto iría con un enlace por correo.
   - Si el código existe pero no coincide con el email, la respuesta es la misma que si no existe: «No encontramos ninguna inscripción con esos datos». Así no se filtra si el código existe.
   - Cada inscripción muestra su estado, su casilla en el horario y dos acciones:
     - «Cambiar de grupo»: un selector con los grupos con plaza y edad compatible, y una confirmación en pantalla.
     - «Cancelar»: una confirmación en línea («¿Cancelar I-0016? Esta plaza pasará a la siguiente familia en espera.»), con «Sí, cancelar» y «No».
6. **Pie**:
   - datos de la academia, con la nota «Academia ficticia: los datos de contacto son inventados»;
   - Copia de datos: copiar, descargar `.json` y restaurar desde archivo o pegando el texto;
   - la autoría (nombre y enlace pendientes);
   - el botón «Modo revisor».
7. **Modo revisor**: un panel que se despliega en el pie (no es un modal) con:
   - fecha simulada;
   - el interruptor «Simular fallo de guardado»;
   - la tabla de resumen por grupo (plazas, ocupadas, libres, en espera, canceladas) y la línea de conciliación;
   - el historial por código, con un formulario para corregir nombres;
   - «Ejecutar casos guiados» (esperado, observado y ✔/✘);
   - «Restablecer datos de ejemplo», con confirmación.
8. **Avisos globales** arriba: navegador sin almacenamiento, datos dañados recuperados del respaldo y cambios hechos en otra pestaña.

### Estados que hay que cubrir
- Con plazas, últimas plazas o completo.
- Fuera de plazo (antes o después).
- Grupo sin elegir.
- Edad fuera de rango o decimal.
- Duplicado.
- DNI/NIE.
- Comentario al límite.
- Inscripción no encontrada.
- Sin inscripciones para un email.
- Cancelada (sin acciones).
- En espera (muestra el puesto).
- Revisión desactualizada: «Esta inscripción ha cambiado (revisión 3). Vuelve a cargarla».
- Fallo de guardado.
- Sin almacenamiento.
- Datos corruptos.
- Copia inválida, con la lista de motivos.
- Resumen sin datos: «Sin datos».
- Error inesperado: error boundary con «Restablecer datos de ejemplo».

### Lo que haría que estuviera mal aunque quedase bonito
- Que parezca infantiloide: nada de letras de cera, mascotas ni globos.
- Que el horario deje de leerse como un horario.
- Que el fluorescente lleve texto blanco o falle el contraste.
- Que haya desbordamiento a 360 px o botones de menos de 44 px.

## 2. Plan técnico por fases (un commit pequeño por paso)

**F0 · Base.**
- Vite + React + TypeScript + Tailwind CSS v4 + Vitest + Playwright.
- @fontsource/atkinson-hyperlegible, para que la fuente vaya incrustada.
- `.gitignore`.
- PRODUCT.md, que ya está escrito.

**F1 · Dominio con TDD** (`src/domain`, TypeScript puro; reloj e ids inyectados como `ctx = { ahora(): Date, nuevoId(): string }`).
1. `catalogo.ts`: el único archivo de configuración (talleres, grupos, plazas, precios, plazo, umbral 3, versión 2).
2. `fechas.ts`: dentro de plazo según la fecha local (`AAAA-MM-DD` local, no UTC).
3. `validacion.ts`:
   - edad entera dentro del rango;
   - email;
   - nombres;
   - detector de DNI/NIE, con casos positivos y negativos («612345678», «tiene 8 años»);
   - comentario de 300 como máximo;
   - «recoge otra persona».
4. `calculos.ts`: plazas libres, puestos de espera y resumen por grupo, todo derivado de las inscripciones. Con cero datos, el resumen dice «Sin datos».
5. `ejecutar.ts`: `ejecutar(estado, comando, ctx)` → `{ ok: true, estado, efecto } | { ok: false, codigo, mensaje }`.
   - Comandos: `confirmar`, `cambiar_grupo`, `cancelar` y `ajustar`.
   - El estado de entrada se congela en las pruebas, para demostrar que no se modifica.
   - Idempotencia: el estado guarda `comandos[id] = huella de los datos + resultado`. Mismo id con la misma huella da el mismo resultado sin efecto nuevo; con otra huella, un rechazo `id_reutilizado`.
   - Revisión por inscripción: sube con cada evento que la toca. Un rechazo `revision_desactualizada` nombra la actual.
   - Borrador: `{ idTemporal, versionCatalogo, actualizado, datos }`. Con una versión antigua, rechazo `catalogo_desactualizado`.
   - Promoción del primero en espera al cancelar o cambiar de grupo una plaza.
   - Cambio de grupo atómico, que revalida plaza, edad y duplicados en el destino.
   - Códigos: mayor guardado + 1. Un rechazo nunca gasta código.
6. `historial.ts`: eventos que solo se añaden (`creada`, `cambio_grupo`, `cancelada`, `promovida`, `ajuste` con `corrige: idEvento`, `migrada`). Los nombres «vigentes» se calculan aplicando los ajustes, sin reescribir el original.
7. `semilla.ts`: los 19 registros deterministas.
8. `migracion.ts`: de v1 a v2 (de «espera» a `en_espera`), conservando ids y códigos, con un evento `migrada` por inscripción.
9. `copia.ts`: exportar y validar todo o nada, con todas las comprobaciones del brief y una lista de motivos legible.

**F2 · Persistencia** (`src/domain/almacen`, también puro y con adaptadores inyectados).
- Adaptadores `localStorage`, `memoria` y `falla`. Ninguno usa `removeItem` ni `clear`.
- `repositorio.aplicar(comando)`: relee lo guardado, ejecuta, escribe y, si la escritura falla, devuelve el estado de partida.
- Detección real del almacenamiento: escribe y lee una clave de prueba propia, que se sobrescribe y nunca se borra.
- Carga en este orden: v2 válida, luego v1 migrada, luego la semilla. Si hay datos corruptos o incoherentes, el texto se copia en `pequenos-pasos:v2:respaldo` y se muestra la semilla con aviso; la clave principal no se toca hasta la siguiente acción.
- Escucha del evento `storage`.

**F3 · Interfaz** (React; la lógica de interfaz queda fina).
- Por este orden: estructura, cabecera y error boundary; horario de portada (después, `/impeccable critique`); talleres; inscripción (`critique`); Mis inscripciones (`critique`); pie, copia de datos y modo revisor (`critique`).
- Se aplica lo que proponga cada crítica si mejora la experiencia, y anoto qué cambió.

**F4 · Cierre.**
- `/impeccable harden`, `adapt` (360 px), `clarify`, `audit` y `polish`.
- Playwright a 360 y 1280 px con todos los recorridos del brief, más el iframe con `sandbox="allow-scripts"`, y comprobación de que no hay desbordamiento ni errores en consola.
- `/impeccable document` para escribir DESIGN.md.
- README, `docs/dominio.md` y `docs/pruebas.md`, con la fecha y los resultados reales de la ejecución.

**F5 · Solo con tu permiso**: repositorio de GitHub, Actions (pruebas y build) y Pages. Aviso: en esta máquina no está instalado `gh`.

## 3. Decisiones que he tomado yo (corrígeme si alguna no encaja)
1. **Revisión por inscripción**, no global: así, que otra familia se inscriba no invalida tu pantalla.
2. **Cambio de grupo**: «solo con plaza» lo entiendo como que el destino debe tener plaza libre (nunca te pasa a lista de espera). También puede cambiar quien está en espera, y obtiene plaza en el destino.
3. **Orden de espera**: por momento de creación, y a igualdad, por código.
4. **El borrador vive en memoria**, no en localStorage. Sobrevive a un fallo de guardado, pero no a recargar la página.
5. **Los duplicados se comparan con los nombres vigentes**, es decir, después de aplicar los ajustes.
6. **La fecha simulada** del revisor sustituye al reloj de `ctx` en toda la página mientras está activa.
7. **Los casos guiados** se ejecutan sobre una copia en memoria, con el adaptador correspondiente, y no tocan tus datos.
