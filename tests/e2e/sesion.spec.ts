import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, continuar, dibujarCaracter, lienzoDe, medianasDe, sembrarSoloNueva, sembrarUnRepaso, trazarMal } from './helpers';

async function empezarRepasoDe(page: Page, palabra: string): Promise<void> {
  await abrirInicio(page);
  await sembrarUnRepaso(page, palabra);
  await page.reload();
  await expect(page.getByText('1 repaso pendiente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.locator('.mz-lienzo__escritura svg')).toBeVisible();
}

// Recorrido de repaso (Figura 3): una palabra vencida, dibujada con sus trazos,
// termina con «bien», un resumen y el próximo repaso (HU-03, HU-04, HU-07).
test('repasa una palabra vencida, la califica desde los trazos y muestra el resumen', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  // HU-04: el repaso muestra pinyin y significado, no el carácter; se escribe de memoria.
  await expect(page.getByText('bā', { exact: true })).toBeVisible();
  await expect(page.locator('.mz-consigna__hanzi')).toHaveCount(0);
  await expect(page.getByText('De memoria', { exact: true })).toBeVisible();
  // Pedido n.º 10: la barra superior dice con texto que es un repaso.
  await expect(page.locator('.mz-barra-superior').getByText('Repaso', { exact: true })).toBeVisible();

  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  // Pedido n.º 9 y HU-04: la calificación y la fecha del próximo repaso, hasta pulsar «Continuar».
  await expect(page.getByRole('status')).toHaveText('Sin errores · valorado como «Bien»', { timeout: 15_000 });
  // Sin repasos previos, «bien» deja la tarjeta en aprendizaje: vuelve hoy, a una hora.
  await expect(page.getByText(/^Próximo repaso: hoy a las \d{1,2}:\d{2}/)).toBeVisible();
  await expect(page.getByRole('group', { name: 'Herramientas del lienzo' })).toHaveCount(0);
  await continuar(page);
  // HU-07 y Penpot «Resumen de sesión»: repasadas y nuevas por separado, aciertos y próximo repaso.
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('1 repasada', { exact: true })).toBeVisible();
  await expect(page.getByText('0 nuevas', { exact: true })).toBeVisible();
  await expect(page.getByText('1 acierto a la primera', { exact: true })).toBeVisible();
  await expect(page.getByRole('button')).toHaveText(['Volver al inicio']);
});

// HU-02 y ADR-0022: un trazo equivocado sale como mensaje fijo abajo al centro, sin mover el lienzo.
test('un trazo equivocado muestra el mensaje abajo sin mover el diseño', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const lienzo = lienzoDe(page);
  const antes = await lienzo.boundingBox();
  await trazarMal(page, lienzo);

  const mensaje = page.getByRole('status').filter({ hasText: 'Ese trazo no coincide. Inténtalo otra vez.' });
  await expect(mensaje).toBeVisible();
  // Una sola región role=status para los mensajes, fija: no entra en el flujo de la página.
  await expect(page.locator('.mz-mensajes')).toHaveCount(1);
  await expect(mensaje).toHaveCSS('position', 'fixed');
  // HU-02: el aviso es ámbar (fondo y borde de error del tema) y lleva el ícono de alerta.
  const ambar = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const probe = document.createElement('span');
    probe.style.color = css.getPropertyValue('--mz-error-bg');
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(mensaje).toHaveCSS('background-color', ambar);
  await expect(mensaje.locator('svg.mz-icono')).toBeVisible();

  const caja = await mensaje.boundingBox();
  const vista = page.viewportSize();
  expect(caja).not.toBeNull();
  expect(vista).not.toBeNull();
  if (caja !== null && vista !== null) {
    expect(Math.abs(caja.x + caja.width / 2 - vista.width / 2)).toBeLessThan(2);
    expect(caja.y).toBeGreaterThan(vista.height / 2);
  }
  expect(await lienzo.boundingBox()).toEqual(antes);
});

// HU-02: la pista aparece después de tres errores, no antes (la especificación manda sobre Penpot).
test('la pista aparece al tercer error del mismo trazo', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const lienzo = lienzoDe(page);
  await trazarMal(page, lienzo);
  await trazarMal(page, lienzo);
  await expect(page.getByText('Pista: el siguiente trazo')).toHaveCount(0);
  await trazarMal(page, lienzo);
  await expect(page.getByText('Pista: el siguiente trazo')).toBeVisible();
});

// ADR-0025, pedidos n.º 4, 5 y 7: en la etapa evaluada están Pista y Diccionario; ADR-0044: y «No me lo sé».
test('el repaso ofrece Pista, Diccionario y «No me lo sé», sin Ver trazos, Deshacer ni Pinyin', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const herramientas = page.getByRole('group', { name: 'Herramientas del lienzo' });
  // ADR-0036: 八 tiene grabación, así que también está «Audio».
  await expect(herramientas.getByRole('button')).toHaveText(['Pista', 'Diccionario', 'Audio', 'No me lo sé']);
});

// ADR-0023 y ADR-0025: la pista pedida muestra el siguiente trazo y la palabra queda «difícil»:
// avanza, no se repite en la sesión y no es un acierto a la primera.
test('pedir una pista califica «difícil» y la palabra no se repite', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  await page.getByRole('button', { name: 'Pista' }).click();
  await expect(page.getByText('Pista: el siguiente trazo')).toBeVisible();
  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  await expect(page.getByRole('status')).toHaveText('Con pista · valorado como «Difícil»', { timeout: 15_000 });
  await continuar(page);
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('0 aciertos a la primera', { exact: true })).toBeVisible();
});

// ADR-0023, regla 4, y pedido n.º 8: el diccionario en la etapa evaluada pide confirmación, se abre
// sobre el ejercicio, vuelve al mismo trazo y la palabra cuenta como no sabida («otra vez»).
test('abrir el diccionario en el repaso pide confirmación, vuelve al mismo trazo y califica «otra vez»', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const medianas = await medianasDe(page, '八');
  await dibujarCaracter(page, lienzoDe(page), medianas, 8, 0, 1);

  await page.getByRole('button', { name: 'Diccionario' }).click();
  const confirmar = page.getByRole('dialog', { name: '¿Abrir el diccionario?' });
  await expect(confirmar).toBeVisible();
  await expect(confirmar).toContainText('la palabra contará como no sabida');
  await confirmar.getByRole('button', { name: 'Seguir escribiendo' }).click();
  await expect(confirmar).toBeHidden();

  await page.getByRole('button', { name: 'Diccionario' }).click();
  await page.getByRole('dialog', { name: '¿Abrir el diccionario?' }).getByRole('button', { name: 'Abrir el diccionario' }).click();
  const ficha = page.getByRole('dialog', { name: 'Ficha de 八' });
  await expect(ficha).toBeVisible();
  await expect(ficha.getByText('ocho')).toBeVisible();
  await ficha.getByRole('button', { name: 'Volver al ejercicio' }).click();
  await expect(ficha).toBeHidden();

  // Pedido n.º 8: se vuelve al mismo trazo; basta el segundo para terminar 八.
  await dibujarCaracter(page, lienzoDe(page), medianas, 8, 1, 2);
  // Pedido n.º 9: «otra vez» no da fecha; la palabra vuelve en esta sesión.
  await expect(page.getByRole('status')).toHaveText('Con el diccionario · valorado como «Otra vez»', { timeout: 15_000 });
  await expect(page.getByText('Vuelve a practicarse en esta sesión.')).toBeVisible();
  await continuar(page);
  // Tabla 6: «otra vez» devuelve la palabra; §3.4: un repaso vuelve en blanco, sin contorno.
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 2 de 2' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('img', { name: 'Paso 1 de 1: De memoria' })).toBeVisible();
});

// ADR-0023: en el contorno el diccionario no se califica, así que no pregunta.
test('en el contorno el diccionario se abre sin confirmación', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  const herramientas = page.getByRole('group', { name: 'Herramientas del lienzo' });
  // Pedido n.º 5: en la guía se ve el orden de los trazos; la guía ya marca el siguiente.
  // ADR-0036: 八 tiene grabación, así que también está «Audio».
  await expect(herramientas.getByRole('button')).toHaveText(['Ver trazos', 'Diccionario', 'Audio']);
  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  await expect(page.getByRole('img', { name: 'Paso 3 de 4: Contorno' })).toBeVisible({ timeout: 15_000 });
  await expect(herramientas.getByRole('button')).toHaveText(['Ver trazos', 'Pista', 'Diccionario', 'Audio']);
  await herramientas.getByRole('button', { name: 'Diccionario' }).click();
  await expect(page.getByRole('dialog', { name: '¿Abrir el diccionario?' })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Ficha de 八' })).toBeVisible();
});

// Revisión del ADR-0025 por el autor (2026-11-30, regla 7): en el contorno, «Ver trazos» avisa antes.
// Si se confirma, la palabra se termina como práctica, la etapa no se pasa y vuelve en la misma
// etapa; el botón sigue disponible con el mismo aviso. Pedido n.º 28: en la guía, la primera vez que
// se escribe la palabra, la animación no avisa ni repite la etapa.
test('ver los trazos en la guía no avisa y la etapa cuenta', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(page.getByRole('img', { name: 'Paso 2 de 4: Trazos guía' })).toBeVisible();
  await page.getByRole('group', { name: 'Herramientas del lienzo' }).getByRole('button', { name: 'Ver trazos' }).click();
  await expect(page.getByRole('dialog', { name: '¿Ver los trazos?' })).toHaveCount(0);
  await expect(page.locator('[data-animando="true"]')).toHaveCount(1);
  await expect(page.locator('[data-animando="true"]')).toHaveCount(0, { timeout: 15_000 });
  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  await expect(page.getByRole('status')).toHaveText('Sin errores');
  await expect(page.getByRole('img', { name: 'Paso 3 de 4: Contorno' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 2 de 3' })).toBeVisible();
});

test('ver los trazos en el contorno pide confirmación y la palabra vuelve en el contorno', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  const medianas = await medianasDe(page, '八');
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('img', { name: 'Paso 3 de 4: Contorno' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 2 de 3' })).toBeVisible();
  const herramientas = page.getByRole('group', { name: 'Herramientas del lienzo' });
  const aviso = page.getByRole('dialog', { name: '¿Ver los trazos?' });

  // Escape cancela: no hay animación y la etapa sigue valiendo.
  await herramientas.getByRole('button', { name: 'Ver trazos' }).click();
  await expect(aviso).toBeVisible();
  await expect(aviso.getByRole('button', { name: 'Seguir escribiendo' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(aviso).toHaveCount(0);
  await expect(page.locator('[data-animando="true"]')).toHaveCount(0);

  await herramientas.getByRole('button', { name: 'Ver trazos' }).click();
  await aviso.getByRole('button', { name: 'Ver trazos' }).click();
  await expect(page.locator('[data-animando="true"]')).toHaveCount(1);
  await expect(page.locator('[data-animando="true"]')).toHaveCount(0, { timeout: 15_000 });
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('status')).toHaveText('Viste los trazos: esta etapa se repite más adelante');

  // Con una sola palabra vuelve enseguida, en el contorno y con un ejercicio más.
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 3 de 4' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('img', { name: 'Paso 3 de 4: Contorno' })).toBeVisible();
  await expect(herramientas.getByRole('button', { name: 'Ver trazos' })).toBeVisible();
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('img', { name: 'Paso 4 de 4: En blanco' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 4 de 4' })).toBeVisible();
});

// HU-02, RF-04, Tabla 6 y ADR-0021: presentación y tres etapas; sin errores en el lienzo, «bien».
test('una palabra nueva pasa por la presentación, guía, contorno y lienzo en blanco', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await expect(page.getByText('1 nueva de hoy', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();

  await expect(page.getByRole('img', { name: 'Paso 1 de 4: Presentación' })).toBeVisible();
  await expect(page.locator('.mz-barra-superior').getByText('Aprendizaje', { exact: true })).toBeVisible();
  await expect(page.getByRole('listitem', { name: '八, trazo 2 de 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();

  const medianas = await medianasDe(page, '八');
  for (const [i, etapa] of ['Trazos guía', 'Contorno', 'En blanco'].entries()) {
    await expect(page.getByRole('img', { name: `Paso ${String(i + 2)} de 4: ${etapa}` })).toBeVisible({ timeout: 15_000 });
    // Pedido del autor al cerrar el sprint 5: en blanco, la consigna no muestra el carácter.
    await expect(page.locator('.mz-consigna__hanzi')).toHaveCount(etapa === 'En blanco' ? 0 : 1);
    await dibujarCaracter(page, lienzoDe(page), medianas);
    if (i < 2) {
      // Pedido n.º 9: en la guía y el contorno el mensaje no califica y la sesión sigue sola.
      await expect(page.getByRole('status')).toHaveText('Sin errores');
    }
  }
  await expect(page.getByRole('status')).toHaveText('Sin errores · valorado como «Bien»', { timeout: 15_000 });
  await continuar(page);
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('0 repasadas', { exact: true })).toBeVisible();
  await expect(page.getByText('1 nueva', { exact: true })).toBeVisible();
  await expect(page.getByText('1 acierto a la primera', { exact: true })).toBeVisible();
  // Penpot: «Caracteres nuevos de hoy» con la palabra aprendida.
  await expect(page.getByRole('list', { name: 'Palabras nuevas de hoy' }).getByText('八')).toBeVisible();
});

// ADR-0044: en un repaso, «No me lo sé» califica «otra vez», muestra la palabra y sigue sin escribirla.
test('«No me lo sé» en un repaso califica «otra vez» y la palabra vuelve en blanco', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const herramientas = page.getByRole('group', { name: 'Herramientas del lienzo' });
  await expect(herramientas.getByRole('button').last()).toHaveAccessibleName('No me lo sé');
  await herramientas.getByRole('button', { name: 'No me lo sé' }).click();
  await expect(page.getByRole('status')).toHaveText('No te la sabías · valorado como «Otra vez»', { timeout: 15_000 });
  await expect(page.getByText('Vuelve a practicarse en esta sesión.')).toBeVisible();
  await continuar(page);
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 2 de 2' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('img', { name: 'Paso 1 de 1: De memoria' })).toBeVisible();
});

test('«No me lo sé» no aparece en una palabra nueva', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(page.getByRole('group', { name: 'Herramientas del lienzo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'No me lo sé' })).toHaveCount(0);
});

// ADR-0044, regla 2: en una palabra de dos caracteres, el lienzo muestra la palabra completa.
test('«No me lo sé» en el primer carácter de 爸爸 muestra los dos caracteres', async ({ page }) => {
  await empezarRepasoDe(page, '爸爸');
  await page.getByRole('button', { name: 'No me lo sé' }).click();
  await expect(page.getByRole('status')).toHaveText('No te la sabías · valorado como «Otra vez»', { timeout: 15_000 });
  const palabra = page.getByRole('img', { name: '爸爸' });
  await expect(palabra).toBeVisible();
  await expect(palabra.locator('.mz-lienzo--modelo .mz-lienzo__escritura svg')).toHaveCount(2);
});

