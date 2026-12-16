import { expect, test, type FrameLocator, type Page } from '@playwright/test';

type Ambito = Page | FrameLocator;

/** Cada prueba vigila errores de consola y, al final, el desbordamiento horizontal. */
test.beforeEach(async ({ page }, info) => {
  const errores: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message));
  info.annotations.push({ type: 'consola', description: '' });
  (page as Page & { errores?: string[] }).errores = errores;
});

test.afterEach(async ({ page }) => {
  const errores = (page as Page & { errores?: string[] }).errores ?? [];
  expect(errores, 'errores en consola').toEqual([]);
  const { ancho, visible } = await page.evaluate(() => ({ ancho: document.documentElement.scrollWidth, visible: document.documentElement.clientWidth }));
  expect(ancho, 'desbordamiento horizontal').toBeLessThanOrEqual(visible);
});

async function elegirEnHorario(p: Ambito, grupoId: string) {
  await p.locator(`#horario button[data-grupo="${grupoId}"]:visible`).first().click();
}

async function rellenar(p: Ambito, datos: { alumno: string; edad: string; tutor: string; email: string }) {
  // La casilla primero: un error que aparece al salir de un campo desplaza lo de debajo.
  await p.getByLabel('No he incluido diagnósticos ni datos de salud').check();
  await p.getByLabel('Nombre del niño o la niña').fill(datos.alumno);
  await p.getByLabel('Edad', { exact: true }).fill(datos.edad);
  await p.getByLabel('Tu nombre').fill(datos.tutor);
  await p.getByLabel('Tu email').fill(datos.email);
}

const guardadas = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('pequenos-pasos:v2') ?? '{"inscripciones":[]}').inscripciones.length as number);

test('inscripción con doble clic en Confirmar crea un solo I-0020', async ({ page }) => {
  await page.goto('./');
  await elegirEnHorario(page, 'rob-mj');
  await expect(page.locator('#f-grupo')).toHaveValue('rob-mj');
  await rellenar(page, { alumno: 'Hugo Sanz', edad: '10', tutor: 'Irene Sanz', email: 'irene.sanz@example.com' });
  await page.getByRole('button', { name: 'Revisar inscripción' }).click();
  await expect(page.getByText('Tendrás plaza.')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar inscripción' }).dblclick();
  await expect(page.locator('[data-codigo]')).toHaveText('I-0020');
  expect(await guardadas(page)).toBe(20);
  await page.getByRole('button', { name: 'Ver en Mis inscripciones' }).click();
  await expect(page.locator('#mis-inscripciones li[data-codigo]')).toHaveCount(1);
});

test('el comentario bloquea un DNI al escribir y un NIE al pegar', async ({ page, context }) => {
  await page.goto('./');
  const com = page.getByLabel('Comentario para el profesorado (opcional)');
  await com.click();
  await com.pressSequentially('Tiene 8 años. DNI 12345678');
  await com.press('Z');
  await expect(com).toHaveValue('Tiene 8 años. DNI 12345678');
  await expect(page.getByText('Hemos quitado un DNI o NIE del comentario')).toBeVisible();
  await expect(com).toHaveAttribute('aria-invalid', 'true');
  await com.fill('Llamar al 612345678');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await com.evaluate((el: HTMLTextAreaElement) => {
    const dt = new DataTransfer();
    dt.setData('text', ' x-1234567-l');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  // El NIE no entra; el teléfono y el resto del texto se conservan.
  await expect(com).toHaveValue('Llamar al 612345678 ');
});

test('una edad de 8.5 sigue marcada como error después de editarla', async ({ page }) => {
  await page.goto('./');
  await elegirEnHorario(page, 'rob-mj');
  await rellenar(page, { alumno: 'Hugo Sanz', edad: '8.5', tutor: 'Irene Sanz', email: 'irene' });
  await page.getByRole('button', { name: 'Revisar inscripción' }).click();
  const edad = page.getByLabel('Edad', { exact: true });
  await expect(edad).toHaveAttribute('aria-invalid', 'true');
  await expect(edad).toBeFocused();
  await expect(page.getByLabel('Tu email')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Revisa 2 campos antes de seguir')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Revisa tu inscripción' })).toHaveCount(0);
});

test('nombres y comentarios largos sin espacios no ensanchan la página', async ({ page }) => {
  await page.goto('./');
  await elegirEnHorario(page, 'tea-s');
  const largo = 'Maximilianoalejandrodelossantos'.repeat(4);
  await rellenar(page, { alumno: largo, edad: '9', tutor: largo, email: `${'a'.repeat(60)}@example.com` });
  await page.getByLabel('Comentario para el profesorado (opcional)').fill('x'.repeat(300));
  await page.getByRole('button', { name: 'Revisar inscripción' }).click();
  await page.getByRole('button', { name: 'Confirmar inscripción' }).click();
  await page.getByRole('button', { name: 'Ver en Mis inscripciones' }).click();
  await expect(page.locator('#mis-inscripciones li[data-codigo="I-0020"]')).toBeVisible();
  // El desbordamiento lo comprueba afterEach.
});

test('lista de espera: tercer puesto en el Ajedrez del miércoles', async ({ page }) => {
  await page.goto('./');
  await elegirEnHorario(page, 'aje-x');
  await rellenar(page, { alumno: 'Íñigo Lasa', edad: '9', tutor: 'Mar Lasa', email: 'mar.lasa@example.com' });
  await page.getByRole('button', { name: 'Revisar inscripción' }).click();
  await expect(page.getByText('quedarás en lista de espera, en el puesto 3')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar inscripción' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'puesto 3' })).toBeVisible();
});

async function buscar(page: Page, email: string, codigo: string) {
  await page.locator('#mi-email').fill(email);
  await page.locator('#mi-codigo').fill(codigo);
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
}

test('cambio de grupo: rechazado si cambió en otra pestaña y aplicado al repetirlo', async ({ page, context }) => {
  await page.goto('./');
  await buscar(page, 'silvia.ramos@example.com', 'I-0011');
  const tarjeta = page.locator('li[data-codigo="I-0011"]');
  await tarjeta.getByRole('button', { name: 'Cambiar de grupo' }).click();
  const select = tarjeta.getByLabel('Nuevo grupo para I-0011');
  // Un grupo completo no se puede elegir.
  await expect(select.locator('option[value="aje-x"]')).toBeDisabled();
  await select.selectOption('rob-mj');

  // Mientras tanto, la misma familia la cambia desde otra pestaña.
  const otra = await context.newPage();
  await otra.goto('./');
  await buscar(otra, 'silvia.ramos@example.com', 'I-0011');
  const enOtra = otra.locator('li[data-codigo="I-0011"]');
  await enOtra.getByRole('button', { name: 'Cambiar de grupo' }).click();
  await enOtra.getByLabel('Nuevo grupo para I-0011').selectOption('tea-v');
  await enOtra.getByRole('button', { name: 'Confirmar cambio' }).click();
  await expect(otra.getByText('I-0011 ahora está en Teatro')).toBeVisible();
  await otra.close();

  await tarjeta.getByRole('button', { name: 'Confirmar cambio' }).click();
  await expect(tarjeta.getByRole('alert')).toContainText('ha cambiado mientras la mirabas');
  await expect(tarjeta).toContainText('Teatro');
  await tarjeta.getByRole('button', { name: 'No cambiar' }).click();
  await expect(tarjeta.getByRole('button', { name: 'Cambiar de grupo' })).toBeFocused();
  await tarjeta.getByRole('button', { name: 'Cambiar de grupo' }).click();
  await tarjeta.getByLabel('Nuevo grupo para I-0011').selectOption('rob-mj');
  await tarjeta.getByRole('button', { name: 'Confirmar cambio' }).click();
  await expect(page.getByText('I-0011 ahora está en Robótica con LEGO')).toBeVisible();
  await expect(tarjeta).toContainText('Martes y jueves');
});

test('cancelar una plaza promueve al primero en espera', async ({ page }) => {
  await page.goto('./');
  await buscar(page, 'carmen.ruiz@example.com', 'I-0001');
  const tarjeta = page.locator('li[data-codigo="I-0001"]');
  await tarjeta.getByRole('button', { name: 'Cancelar inscripción' }).click();
  await tarjeta.getByRole('button', { name: 'Sí, cancelar I-0001' }).click();
  await expect(tarjeta.getByText('I-0001 cancelada. Tu plaza pasa a la primera familia de la lista de espera.')).toBeFocused();
  await buscar(page, 'marta.delgado@example.com', 'I-0009');
  await expect(page.locator('li[data-codigo="I-0009"]')).toContainText('Con plaza');
  await expect(page.locator('li[data-codigo="I-0009"]')).toContainText('Salió de la lista de espera');
});

test('un fallo de guardado conserva el borrador y se puede reintentar', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Modo revisor' }).click();
  await page.getByRole('switch').check();
  await elegirEnHorario(page, 'tea-v');
  await rellenar(page, { alumno: 'Leire Gómez', edad: '7', tutor: 'Ane Gómez', email: 'ane.gomez@example.com' });
  await page.getByRole('button', { name: 'Revisar inscripción' }).click();
  await page.getByRole('button', { name: 'Confirmar inscripción' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'No hemos podido guardar' })).toBeVisible();
  await expect(page.locator('#inscripcion')).toContainText('Leire Gómez');
  expect(await guardadas(page)).toBe(19);
  await page.getByRole('switch').uncheck();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('[data-codigo]')).toHaveText('I-0020');
});

test('una copia inválida no se restaura', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Pegar o ver el texto' }).click();
  const copia = await page.evaluate(() => {
    const datos = JSON.parse(localStorage.getItem('pequenos-pasos:v2')!);
    datos.inscripciones[1].codigo = 'I-0001';
    return JSON.stringify({ app: 'pequenos-pasos', version: 2, exportada: new Date().toISOString(), datos });
  });
  await page.getByLabel('Texto de la copia (JSON)').fill(copia);
  await page.getByRole('button', { name: 'Restaurar este texto' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'No se ha restaurado nada' })).toContainText('código repetido');
  expect(await guardadas(page)).toBe(19);
});

test('restaurar una copia válida pide confirmación antes de sustituir nada', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Pegar o ver el texto' }).click();
  const copia = await page.evaluate(() => {
    const datos = JSON.parse(localStorage.getItem('pequenos-pasos:v2')!);
    datos.inscripciones = datos.inscripciones.filter((i: { codigo: string }) => i.codigo === 'I-0018');
    datos.eventos = datos.eventos.filter((e: { inscripcionId: string }) => datos.inscripciones.some((i: { id: string }) => i.id === e.inscripcionId));
    datos.comandos = {};
    return JSON.stringify({ app: 'pequenos-pasos', version: 2, exportada: '2026-12-01T10:00:00.000Z', datos });
  });
  await page.getByLabel('Texto de la copia (JSON)').fill(copia);
  await page.getByRole('button', { name: 'Restaurar este texto' }).click();
  await expect(page.getByText('La copia es válida: 1 inscripción')).toBeFocused();
  expect(await guardadas(page)).toBe(19);
  await page.getByRole('button', { name: 'Sí, restaurar la copia' }).click();
  await expect(page.getByText('Copia restaurada: 1 inscripción.')).toBeVisible();
  expect(await guardadas(page)).toBe(1);
});

test('los casos guiados del modo revisor salen todos correctos', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Modo revisor' }).click();
  await page.getByRole('button', { name: 'Ejecutar casos guiados' }).click();
  await expect(page.locator('[data-casos-resumen]')).toHaveText('7 de 7 casos correctos.');
});

test('«Ver cómo está hecho» abre el modo revisor y lleva el foco a su título', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Ver cómo está hecho' }).click();
  await expect(page.getByRole('button', { name: 'Cerrar el modo revisor' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#revisor-titulo')).toBeFocused();
  await expect(page.locator('#revisor-titulo')).toBeInViewport();
});

test('dentro de un iframe con sandbox="allow-scripts" funciona en memoria', async ({ page, baseURL }) => {
  await page.setContent(`<!DOCTYPE html><html><body style="margin:0">
    <iframe id="f" sandbox="allow-scripts" src="${baseURL}" style="border:0;width:100vw;height:100vh"></iframe></body></html>`);
  const f = page.frameLocator('#f');
  await expect(f.locator('[data-aviso="sin_almacenamiento"]')).toBeVisible();
  await elegirEnHorario(f, 'rob-mj');
  await rellenar(f, { alumno: 'Hugo Sanz', edad: '10', tutor: 'Irene Sanz', email: 'irene.sanz@example.com' });
  await f.getByRole('button', { name: 'Revisar inscripción' }).click();
  await f.getByRole('button', { name: 'Confirmar inscripción' }).dblclick();
  await expect(f.locator('[data-codigo]')).toHaveText('I-0020');
  await f.locator('#mi-email').fill('irene.sanz@example.com');
  await f.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(f.locator('#mis-inscripciones li[data-codigo]')).toHaveCount(1);
  const anchoFrame = await page.frames()[1].evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(anchoFrame).toBeLessThanOrEqual(0);
});
