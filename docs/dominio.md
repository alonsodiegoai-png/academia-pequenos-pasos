# Dominio: reglas de «Academia Pequeños Pasos»

Todo el núcleo vive en `src/domain`. Es TypeScript puro, sin React ni APIs del navegador, y recibe el reloj y los ids por inyección (`ctx = { ahora(), nuevoId() }`). Por eso las pruebas pueden fijar la fecha y obtener siempre el mismo resultado.

## Entidades

| Entidad | Dónde | Qué es |
|---|---|---|
| **Catálogo** | `catalogo.ts` | El único archivo de configuración. Incluye: versión (2), plazo (`desde`/`hasta`, fecha local), umbral de «Últimas plazas» (3), talleres y grupos. |
| **Taller** | catálogo | La actividad: nombre, descripción, edades (`edadMin`–`edadMax`), precio mensual en euros enteros y color. |
| **Grupo** | catálogo | Un taller en unos días y a una hora, con un número de plazas. Pertenece a un solo taller. |
| **Borrador** | `tipos.ts` | Lo que se está rellenando: `idTemporal`, `versionCatalogo`, `actualizado` y los datos tal cual (texto y casillas). No ocupa plaza ni gasta código, y no se guarda. |
| **Inscripción** | `tipos.ts` | El registro original: `id`, `codigo` (I-NNNN), `grupoId`, `estado`, `revision`, `creada`, alumno (nombre y edad), tutor (nombre y email), fotos, quién recoge (`null` si nadie) y comentario. |
| **Evento** | `tipos.ts` | El historial, que solo crece: `creada`, `migrada`, `cambio_grupo`, `cancelada`, `promovida` y `ajuste`. Cada evento apunta a su inscripción (`inscripcionId`) y, si viene de un comando, al id de ese comando (`comandoId`). |
| **Comando** | `tipos.ts` | `confirmar`, `cambiar_grupo`, `cancelar` y `ajustar`. Cada uno lleva un `id` para la idempotencia. Los tres últimos llevan además la `revision` que se mostró. |
| **Estado guardado** | `tipos.ts` | `{ version: 2, versionCatalogo, inscripciones, eventos, comandos }`. `comandos` recuerda, por id, la huella de los datos y el efecto de cada comando aplicado. |

### Relaciones

- Taller 1 — N Grupo.
- Grupo 1 — N Inscripción.
- Inscripción 1 — N Evento. Cada inscripción tiene exactamente un evento de alta, `creada` o `migrada`.
- Un `ajuste` enlaza (`corrige`) con el registro que corrige: el último ajuste de ese mismo campo o, si no lo hay, el evento de alta.
- Un comando aplicado deja una entrada en `comandos` y sus eventos llevan su `comandoId`.

## Estados de una inscripción

| Estado | Ocupa plaza | Cómo se llega | Puede pasar a |
|---|---|---|---|
| `confirmada` | Sí | Alta con plaza libre; promoción; cambio de grupo | `cancelada` (al cancelar). Si cambia de grupo, sigue `confirmada` en el destino. |
| `en_espera` | No | Alta en un grupo completo | `confirmada` (por promoción, o al cambiarse a un grupo con plaza) o `cancelada` |
| `cancelada` | No | Al cancelar | Ninguno: es final |

En los datos v1, «espera» se migra a `en_espera`.

## Unidades y formatos

- **Fechas de calendario:** `AAAA-MM-DD` en hora **local**. El plazo se compara como texto con la fecha local de `ctx.ahora()`, nunca en UTC, y los dos extremos están incluidos.
- **Instantes:** ISO 8601 (`toISOString()`) en `creada` y en la fecha de cada evento.
- **Precio:** euros enteros por mes. Se muestra como «38 €/mes».
- **Edad:** años, número entero. «8.5» o un campo vacío son errores.
- **Código:** `I-` seguido de cuatro cifras.
- **Comentario:** 300 caracteres como máximo.

## Reglas de cálculo (nada calculado se guarda)

- **Con plaza** de un grupo = número de inscripciones `confirmada` en él.
- **Libres** = `plazas − con plaza`, nunca menos de 0.
- **Estado de plazas:**
  - `completo` si libres = 0;
  - `ultimas` si 0 < libres ≤ umbral (el umbral se lee del catálogo);
  - `libre` en el resto de casos.
- **Lista de espera** = inscripciones `en_espera` del grupo, ordenadas por `creada` y, a igualdad, por código. El **puesto** es la posición en esa lista, contando desde 1.
- **Siguiente código** = el mayor código guardado más 1. Un rechazo nunca crea una inscripción, así que nunca gasta código.
- **Resumen por grupo:** con plaza, en espera, canceladas, total y libres. Si el grupo no tiene ninguna inscripción guardada, los recuentos son `null`, que se muestra como «Sin datos» y nunca como 0.
- **Conciliación:**
  - la suma de los totales de los grupos debe ser igual al número de inscripciones guardadas;
  - con plaza + en espera + canceladas debe ser igual a esa suma.
- **Nombres vigentes** = el nombre del registro original con los `ajuste` aplicados en orden.
- **Duplicado:** en un mismo grupo no puede haber dos inscripciones no canceladas con el mismo email y el mismo nombre vigente del alumno. Ambos se comparan quitando los espacios y en minúsculas. Por eso dos hermanos sí pueden apuntarse con el mismo email.

## Operaciones: por qué se confirman o se rechazan enteras

`ejecutar(estado, comando, ctx)` nunca modifica el estado de entrada; las pruebas lo congelan para demostrarlo. Hace todas las comprobaciones **antes** de construir nada. Después devuelve un **estado nuevo completo**, o un rechazo con código y mensaje y ningún estado nuevo. No existe un camino intermedio en el que se haya aplicado solo una parte.

Antes de mirar el tipo de comando, se comprueba la **idempotencia**:
- si `comandos[id]` existe con la misma huella de datos, se devuelve el mismo efecto con `repetido: true` y el mismo estado;
- si existe con otra huella, rechazo `id_reutilizado`.

| Comando | Se rechaza si… (en este orden) | Si se aplica, en un solo paso… |
|---|---|---|
| `confirmar` | La versión del catálogo del borrador no es la actual (`catalogo_desactualizado`).<br>El comentario contiene un DNI o NIE, comprobado otra vez aunque la interfaz ya lo bloquee (`documento_en_comentario`).<br>Hay datos inválidos, con un error por campo (`datos_invalidos`).<br>La fecha está fuera de plazo (`fuera_de_plazo`).<br>Es un duplicado (`duplicado`). | Crea la inscripción (`confirmada` si hay plaza, `en_espera` si no) con el siguiente código y su evento `creada`. |
| `cambiar_grupo` | No existe la inscripción.<br>La revisión no coincide (`revision_desactualizada`, que nombra la actual).<br>Está cancelada.<br>El grupo no existe o es el mismo.<br>La fecha está fuera de plazo.<br>La edad no encaja en el destino.<br>Es un duplicado en el destino.<br>El destino no tiene plaza (`grupo_completo`). | Mueve la inscripción como `confirmada` (revisión + 1) y registra `cambio_grupo`. Si antes tenía plaza, promueve al primero en espera del origen (`promovida`, revisión + 1). |
| `cancelar` | No existe la inscripción.<br>La revisión no coincide.<br>Ya está cancelada. | La marca como `cancelada` (revisión + 1) y registra `cancelada`. Si tenía plaza, promueve al primero en espera. |
| `ajustar` | No existe la inscripción.<br>La revisión no coincide.<br>El nombre está vacío o es igual al vigente.<br>Es un duplicado en su grupo. | Añade un evento `ajuste` enlazado y sube la revisión. **El registro original no cambia.** |

**Por qué la revisión va por inscripción.** Que otra familia se inscriba no invalida la pantalla de la tuya. Solo la invalida un cambio en tu propia inscripción, por ejemplo uno hecho desde otra pestaña.

## Persistencia (`almacen.ts`)

- **Adaptadores intercambiables:** `localStorage`, memoria, y un envoltorio que falla a propósito mientras `fallar()` sea verdadero. Solo se usan `getItem` y `setItem`, nunca `removeItem` ni `clear`.
- **`aplicarComando`:** relee lo guardado, ejecuta y escribe.
  - Si la escritura falla, devuelve `guardado_fallido` y el estado de partida, y la interfaz conserva el borrador.
  - Al releer, dos pestañas no se pisan: la segunda parte de lo que guardó la primera.
- **Carga:**
  1. Si hay v2 válida, se usa.
  2. Si no, se migra v1 y se guarda en v2, sin tocar la clave v1.
  3. Si no hay nada, se cargan los datos de ejemplo y se guardan.
  4. Si los datos están dañados o son incoherentes, se copia el texto tal cual en `pequenos-pasos:v2:respaldo` y se muestran los datos de ejemplo con un aviso. La clave principal no se toca hasta la siguiente acción.
- **Sin almacenamiento:** se escribe y se relee un valor único en `pequenos-pasos:prueba`. Si falla, se trabaja en memoria y se avisa arriba.
- **Copia JSON** (`copia.ts`): `validarEstado` comprueba:
  - la estructura;
  - las fechas;
  - los grupos inexistentes;
  - las edades;
  - los códigos e ids repetidos;
  - más inscripciones con plaza que plazas;
  - familias en espera con plazas libres;
  - los eventos huérfanos;
  - los ajustes que apuntan a registros inexistentes;
  - las inscripciones sin evento de alta.

  Si hay un solo motivo, no se restaura nada. Si la validación pasa pero la escritura falla, tampoco cambia nada.

## Formato v1 (origen de la migración)

`{ version: 1, inscripciones: [{ id, codigo, grupo, alumno, edad, tutor, email, fotos, recoge, comentario, estado: 'confirmada' | 'espera' | 'cancelada', fecha }] }`. La migración conserva `id` y `codigo` y añade un evento `migrada` por inscripción. Si el resultado no supera `validarEstado`, no se migra nada.
