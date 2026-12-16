# Academia Pequeños Pasos

[![Pruebas y publicación](https://github.com/alonsodiegoai-png/academia-pequenos-pasos/actions/workflows/pages.yml/badge.svg)](https://github.com/alonsodiegoai-png/academia-pequenos-pasos/actions/workflows/pages.yml)

**Ver la web:** https://alonsodiegoai-png.github.io/academia-pequenos-pasos/

Web de ejemplo para el portfolio de **Diego Alonso Frias**: inscripciones a extraescolares de Primaria en una academia **ficticia** (los datos de contacto son inventados). Tiene una sola página:

- un horario semanal interactivo en la portada;
- los talleres;
- una inscripción en tres pasos;
- «Mis inscripciones», donde se puede consultar, cambiar de grupo y cancelar;
- un pie con copia de datos y un **modo revisor** para comprobar las reglas, que también se abre desde la franja de arriba.

No hay servidor: los datos se guardan en el `localStorage` del navegador. Todas las reglas del negocio viven en `src/domain`, en TypeScript puro y probado. Ese núcleo se puede reutilizar en otros encargos.

**Stack:** React 19, TypeScript, Vite, Tailwind 4, Vitest y Playwright. Tipografía Atkinson Hyperlegible incrustada en el HTML: la web no hace **ninguna petición de red** al ejecutarse.

## Evalúalo en 60 segundos

![El horario de la semana en escritorio, con la franja «Proyecto de portfolio · Ver cómo está hecho» arriba](docs/capturas/horario-escritorio.png)

1. Abre [la web](https://alonsodiegoai-png.github.io/academia-pequenos-pasos/) y pulsa **«Ver cómo está hecho»**, en la franja oscura de arriba.
2. Pulsa **«Ejecutar casos guiados»**. Siete reglas del negocio se comprueban en tu navegador sobre una copia aislada de los datos, y cada caso dice qué se esperaba y qué pasó.
3. Abre el código de las reglas en [`src/domain/ejecutar.ts`](src/domain/ejecutar.ts) y la última ejecución fechada de las pruebas en [`docs/pruebas.md`](docs/pruebas.md).

| Qué demuestra | Dónde verlo |
|---|---|
| Reglas del negocio en TypeScript puro, con reloj e ids inyectados | [`src/domain`](src/domain), con sus pruebas `*.test.ts` al lado |
| Un doble clic no crea dos inscripciones (comandos idempotentes) | Caso guiado «Doble clic en Confirmar» y la primera prueba e2e |
| Lista de espera con promoción automática al cancelar o cambiar de grupo | Prueba e2e «cancelar una plaza promueve al primero en espera» y [conciliación manual](#conciliación-manual-cancelar-i-0001) |
| Los datos no se pierden: copia literal de datos dañados, migración v1 → v2, restauración todo o nada | [`almacen.ts`](src/domain/almacen.ts), [`migracion.ts`](src/domain/migracion.ts), [`copia.ts`](src/domain/copia.ts) |
| Accesibilidad: foco gestionado, errores anunciados, objetivos de 44 px, contraste AA | Prueba con teclado cualquier paso de la inscripción |
| Sin red y en un solo archivo; funciona dentro de un `<iframe sandbox="allow-scripts">` | [`vite.config.ts`](vite.config.ts) y la última prueba e2e |

<p>
  <img src="docs/capturas/horario-movil.png" width="240" alt="El horario a 360 px: un día debajo de otro">
  <img src="docs/capturas/casos-guiados.png" width="540" alt="Modo revisor: 7 de 7 casos guiados correctos">
</p>

## Cómo ejecutarlo

```powershell
npm install
```
```powershell
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en http://localhost:5173 |
| `npm run build` | Comprueba los tipos y genera `dist/index.html`, un solo archivo con el JS, el CSS y las fuentes dentro |
| `npm test` | Pruebas del dominio (Vitest) |
| `npm run e2e` | Pruebas en navegador a 360 y 1280 px (Playwright; la primera vez: `npx playwright install chromium`) |
| `npm run typecheck` | Solo tipos |

Cada push a `main` ejecuta en GitHub Actions los tipos, Vitest y Playwright (360 y 1280 px). Si todo pasa, publica `dist` en GitHub Pages ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)).

`dist/index.html` se puede abrir tal cual o servir desde cualquier sitio. También funciona dentro de un `<iframe sandbox="allow-scripts">`: ahí no hay `localStorage`, así que trabaja en memoria y lo avisa arriba.

## Cómo cambiar catálogo, plazas, precios o plazo

Todo está en **`src/domain/catalogo.ts`**, que es el único archivo de configuración.

| Qué | Dónde |
|---|---|
| Plazo de inscripción | `plazo: { desde, hasta }`, en fechas locales `AAAA-MM-DD`; los dos días incluidos |
| Umbral de «Últimas plazas» | `umbralUltimasPlazas` (hoy 3) |
| Talleres | `talleres`: nombre, descripción, `edadMin`/`edadMax` y `precioMensual` en euros enteros |
| Grupos | `grupos`: taller, días, `inicio`/`fin` y `plazas` |

Si cambias el catálogo de forma que los borradores antiguos dejen de valer, sube `version`. Un borrador hecho con otra versión se rechaza con un aviso en vez de inscribir en un grupo que ya no existe.

Catálogo actual:

| Taller | Edades | Precio | Grupos (plazas) |
|---|---|---|---|
| Robótica con LEGO | 8–12 | 38 €/mes | L y X 17:00–18:00 (10) · M y J 17:00–18:00 (10) |
| Inglés con juegos | 6–9 | 32 €/mes | L y X 16:00–17:00 (12) · M y J 16:00–17:00 (12) |
| Teatro y expresión | 6–12 | 30 €/mes | V 16:30–18:00 (12) · S 10:30–12:00 (12) |
| Ajedrez | 7–12 | 28 €/mes | X 17:30–18:30 (8) · V 17:30–18:30 (8) |

## Datos de ejemplo

Se cargan la primera vez, o con «Restablecer datos de ejemplo» en el modo revisor. Hay 19 inscripciones, de I-0001 a I-0019, y la siguiente será **I-0020**.

| Códigos | Grupo | Estado |
|---|---|---|
| I-0001 a I-0008 | Ajedrez, miércoles | Con plaza: el grupo está **completo** (8/8) |
| I-0009, I-0010 | Ajedrez, miércoles | En lista de espera, puestos 1 y 2 |
| I-0011 a I-0015 | Ajedrez, viernes | Con plaza: quedan **3, últimas plazas** |
| I-0016, I-0017 | Robótica, lunes y miércoles | Con plaza |
| I-0018 | Teatro, sábado | Con plaza |
| I-0019 | Inglés, martes y jueves | Cancelada |

Los grupos que no tienen ninguna inscripción salen como «Sin datos» en el resumen del revisor, nunca como 0.

**Emails útiles** para «Mis inscripciones»: `carmen.ruiz@example.com` (I-0001), `marta.delgado@example.com` (I-0009), `silvia.ramos@example.com` (I-0011) y `ana.garcia@example.com` (I-0016).

## Claves de almacenamiento

| Clave | Para qué |
|---|---|
| `pequenos-pasos:v2` | Los datos (inscripciones, eventos y comandos aplicados) |
| `pequenos-pasos:v2:respaldo` | Copia literal de unos datos dañados, guardada antes de mostrar los de ejemplo |
| `pequenos-pasos:v1` | Formato antiguo. Si existe y no hay v2, se migra; la clave v1 no se toca |
| `pequenos-pasos:prueba` | Escritura y lectura de prueba para saber si hay almacenamiento real |

El código solo usa `getItem` y `setItem`, nunca `removeItem` ni `clear`. Para empezar de cero, usa «Restablecer datos de ejemplo».

## Cómo probar un fallo de guardado

1. Abre **Modo revisor** en el pie y activa **Simular fallo de guardado**.
2. Haz una inscripción, un cambio de grupo o una cancelación.
3. Verás «No hemos podido guardar…». No cambia nada: ni el código, ni las plazas, ni lo guardado, y el formulario conserva lo que escribiste.
4. Desactiva el interruptor y pulsa **Reintentar**. Se aplica una sola vez, porque se usa el mismo id de comando.

## Recorrido para la demo (unos 5 minutos)

1. **Portada:** el horario de lunes a sábado. El trazo del fluorescente dice cómo van las plazas:
   - entero: hay plazas;
   - a media altura: últimas plazas;
   - tachado: completo.

   Toca *Robótica, martes y jueves*.
2. **Inscripción:**
   - El grupo ya está elegido.
   - Escribe «DNI 12345678Z» en el comentario: el DNI no entra.
   - Pon la edad 8.5 y pulsa «Revisar»: sale el error.
   - Corrígelo y revisa: «Tendrás plaza».
   - Haz doble clic en Confirmar: se crea **un solo** I-0020.
3. **Lista de espera:** inscribe a alguien en *Ajedrez, miércoles*. La revisión anuncia el puesto 3 y Listo lo confirma.
4. **Mis inscripciones:**
   - Busca `carmen.ruiz@example.com` + I-0001 y cancela.
   - La plaza pasa a la primera familia en espera.
   - Busca `marta.delgado@example.com`: I-0009 ya tiene plaza y la tarjeta lo explica.
5. **Cambio de grupo:** en I-0011, los grupos completos o de otra edad salen desactivados. El cambio se aplica entero o no se aplica.
6. **Modo revisor:**
   - Resumen por grupo con la línea de conciliación.
   - Historial de I-0016 y corrección del nombre «Lucia» → «Lucía». Se crea un `ajuste` y el registro original no cambia.
   - Fecha simulada 2027-06-16: el plazo se cierra.
   - **Ejecutar casos guiados:** 7 de 7.
7. **Copia de datos:** descarga el JSON, cambia un código por uno repetido y restáuralo. No se restaura nada y se lista el motivo.

## Conciliación manual: cancelar I-0001

I-0001 tiene plaza en *Ajedrez, miércoles* (8 plazas). Las cuentas de abajo están hechas a mano a partir de los datos de ejemplo. Las pruebas e2e comprueban el resultado: I-0009 pasa a «Con plaza».

| | Con plaza | En espera | Canceladas | Total | Libres |
|---|---|---|---|---|---|
| Ajedrez X, antes | 8 (I-0001…I-0008) | 2 (I-0009, I-0010) | 0 | 10 | 0 |
| Ajedrez X, después | 8 (I-0002…I-0009) | 1 (I-0010, ahora puesto 1) | 1 (I-0001) | 10 | 0 |
| Toda la academia, antes | 16 | 2 | 1 | 19 | — |
| Toda la academia, después | 16 | 1 | 2 | 19 | — |

- Se cancela una plaza y se promueve una inscripción, así que «con plaza» no cambia, «en espera» baja 1 y «canceladas» sube 1.
- El total sigue en 19 porque **nada se borra**.
- Cuadre: 16 + 1 + 2 = 19 = suma de los grupos = inscripciones guardadas.
- Quedan registrados dos eventos nuevos, `cancelada` (I-0001) y `promovida` (I-0009), y ambas inscripciones suben su revisión.

## Decisiones de diseño

- **«Horario de la nevera»:** la web se parece a la hoja de horarios que una familia pega en la nevera. Usa tinta casi negra, filetes y un fluorescente por taller. El estado de plazas va en la forma del trazo y **siempre** también en texto, para no depender del color.
- **Primero el móvil:** en móvil la semana va en vertical, con el nombre del día fijo bajo la cabecera. No hay desbordamiento horizontal a 360 px y todos los controles miden al menos 44 px.
- **Sin el evento submit:** todo funciona con botones `type="button"`, porque un iframe con `sandbox="allow-scripts"` bloquea el envío de formularios.
- **El dominio decide; la interfaz ayuda.** La interfaz avisa antes (DNI, edad, grupos completos desactivados), pero el dominio lo vuelve a comprobar todo.
- **Las decisiones propias** están documentadas en `docs/plan.md`:
  - revisión por inscripción;
  - orden de espera por fecha de creación y luego por código;
  - el borrador solo vive en memoria;
  - las comprobaciones de duplicados usan los nombres vigentes;
  - la fecha simulada sustituye al reloj;
  - los casos guiados se ejecutan sobre una copia.
- **Las reglas** están en [`docs/dominio.md`](docs/dominio.md). **Los resultados de las pruebas** están en [`docs/pruebas.md`](docs/pruebas.md).

## Limitaciones

- **Sin servidor:** cada navegador tiene sus propios datos. Si borras los datos del sitio, se pierden, salvo que hayas descargado una copia. Nadie recibe emails.
- **«Mis inscripciones» no es privado de verdad:** cualquiera que tenga acceso al navegador puede ver lo guardado en él. El email solo filtra.
- **Dos pestañas abiertas:** si cambias algo en las dos a la vez, gana la que guarda primero. La otra recibe un aviso de revisión desactualizada y tiene que repetir la acción.
- **Al recargar la página** se pierde la pantalla «Listo». La inscripción sí queda guardada y aparece en «Mis inscripciones».
