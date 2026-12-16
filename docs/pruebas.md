# Pruebas: resultados de una ejecución real

**Fecha:** 16/12/2026, 18:21 (hora peninsular, UTC+1).
**Entorno:** Windows 11, Node 26.13.1, Vitest 5.1, Playwright 1.66 con Chromium.

Todos los números de este documento salen de esa ejecución. Los comandos se lanzaron uno tras otro y los cuatro terminaron con código 0.

| Comando | Resultado |
|---|---|
| `npm run typecheck` (`tsc -b`) | Sin errores |
| `npx vitest run` | **96 de 96** pruebas superadas, en 10 archivos |
| `npx playwright test` | **26 de 26** pruebas superadas (13 recorridos × 2 anchos), en 21,9 s |
| `npm run build` | `dist/index.html`, un solo archivo de 380,6 kB (135,9 kB con gzip), sin ninguna URL externa en `src` ni `href` |

**Red:** `dist/index.html` no tiene ningún atributo `src` ni `href` con `http(s)://`. Las fuentes van incrustadas en woff2.

## Dominio (Vitest, `src/domain/*.test.ts`)

| Archivo | Pruebas | Qué cubre |
|---|---|---|
| `ejecutar.test.ts` | 23 | Alta con plaza y en espera, siguiente código, plazo con los dos extremos incluidos, edad, duplicados (hermanos sí), DNI/NIE, versión de catálogo, idempotencia (repetido e id reutilizado), revisión desactualizada, cambio de grupo (completo, edad, mismo grupo, promoción en origen), cancelación con promoción, ajuste sin tocar el registro original, estado de entrada congelado |
| `validacion.test.ts` | 19 | DNI y NIE con espacios, puntos y guiones; teléfonos que no son DNI; quitar el documento sin perder el resto; edad 8.5 o vacía; email; comentario de 300 caracteres |
| `almacen.test.ts` | 15 | Carga de v2, migración desde v1 sin tocar la clave v1, datos de ejemplo, datos dañados copiados tal cual a `:respaldo`, relectura antes de aplicar, fallo de guardado sin cambios, almacenamiento lleno, restaurar y restablecer, comprobación de almacenamiento real |
| `copia.test.ts` | 15 | Exportar y restaurar todo; texto que no es JSON; 12 copias dañadas que se rechazan enteras: fecha inválida, grupo inexistente, edad decimal o fuera de rango, código repetido o mal formado, id de evento repetido, más plazas ocupadas que plazas, espera con plazas libres, evento huérfano, ajuste a un registro inexistente y estado desconocido |
| `semilla.test.ts` | 6 | Datos deterministas, de I-0001 a I-0019 (siguiente I-0020), Ajedrez del miércoles completo con 2 en espera, últimas plazas el viernes, «Lucia Pérez» sin tilde, I-0019 cancelada e historial de creación |
| `calculos.test.ts` | 5 | Puesto de espera, umbral leído de la configuración, resumen por grupo, «Sin datos» (null, nunca 0) y conciliación |
| `catalogo.test.ts` | 4 | 4 talleres y 8 grupos con sus plazas, plazo y umbral desde la configuración, relación grupo–taller, precios («38 €/mes») y días en español |
| `casos.test.ts` | 3 | Los 7 casos del encargo, en orden; todos dan el resultado esperado; dos ejecuciones dan lo mismo |
| `fechas.test.ts` | 3 | Fecha local (no UTC), los dos extremos del plazo incluidos, fecha larga y antes/después del plazo |
| `migracion.test.ts` | 3 | v1 → v2 conservando ids y códigos, «espera» → `en_espera` y un evento `migrada` por inscripción; orden de espera y numeración; un v1 roto o incoherente no se migra |

## Navegador (Playwright, `e2e/academia.spec.ts`)

Cada recorrido se ejecuta dos veces, en el proyecto `movil-360` (360 × 780) y en `escritorio-1280` (1280 × 900). Las pruebas se hacen contra el build de producción (`vite preview`). Después de **cada** prueba se comprueba automáticamente que:
- no ha habido ningún error en la consola ni en la página;
- `scrollWidth ≤ clientWidth`, es decir, no hay desbordamiento horizontal.

| Recorrido | 360 | 1280 |
|---|---|---|
| Inscripción con **doble clic** en Confirmar: se crea un solo I-0020 y hay 20 inscripciones guardadas | ✓ | ✓ |
| **DNI bloqueado** al escribir (la tecla que lo completa no entra) y **NIE** quitado al pegar, conservando el resto del texto | ✓ | ✓ |
| Edad 8.5: sigue marcada como error después de editarla y no deja pasar a la revisión | ✓ | ✓ |
| Nombres y comentarios largos sin espacios no ensanchan la página | ✓ | ✓ |
| **Lista de espera:** puesto 3 en el Ajedrez del miércoles, anunciado en la revisión y en Listo | ✓ | ✓ |
| **Cambio de grupo:** los grupos completos salen desactivados; un cambio hecho en otra pestaña provoca el **rechazo** por revisión desactualizada; al repetirlo **se aplica** | ✓ | ✓ |
| **Cancelación con promoción:** I-0001 se cancela, I-0009 pasa a «Con plaza» y su tarjeta lo explica | ✓ | ✓ |
| **Fallo de guardado:** el borrador se conserva, siguen 19 inscripciones y «Reintentar» crea I-0020 una sola vez | ✓ | ✓ |
| **Copia inválida** (un código repetido): no se restaura nada y se muestra el motivo | ✓ | ✓ |
| Copia válida: pide confirmación antes de sustituir los datos | ✓ | ✓ |
| Casos guiados del modo revisor: 7 de 7 | ✓ | ✓ |
| «Ver cómo está hecho», en la franja de portfolio: abre el modo revisor y deja el foco en su título, visible en pantalla | ✓ | ✓ |
| Dentro de un **iframe con `sandbox="allow-scripts"`**: aviso de que no hay almacenamiento, inscripción completa en memoria, búsqueda en Mis inscripciones, sin desbordamiento | ✓ | ✓ |

## Fiabilidad

Durante el desarrollo, la batería e2e se ejecutó también con `--repeat-each=3` (60 de 60) y con `--repeat-each=2` (40 y 44 de 44). Esas repeticiones descubrieron una prueba inestable: un clic llegaba en plena animación de desplazamiento. Se corrigió en dos pasos:
- las pruebas se ejecutan con `reducedMotion: 'reduce'`;
- la casilla de salud se marca antes de rellenar los campos de texto.

## Lo que estas pruebas no cubren

- No se ha probado con un lector de pantalla real (NVDA, VoiceOver). Las regiones vivas, el foco y los nombres accesibles se comprobaron en el DOM y en el árbol de accesibilidad.
- Solo se ha probado en Chromium; no en Firefox, en Safari ni en un móvil físico. El ancho de 360 px es una emulación de viewport.
- La descarga del `.json` dentro de un iframe con sandbox se revisó leyendo el código, no en un navegador.
