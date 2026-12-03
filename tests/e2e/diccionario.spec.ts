import { expect, test } from '@playwright/test';
import { abrirDiccionario, abrirInicio, sembrarUnRepaso } from './helpers';

const BUSCAR = 'Buscar por carácter, pinyin o significado';

// HU-10: buscar por carácter, pinyin sin tonos o español, y abrir la ficha con el orden de los trazos.
test('busca por pinyin sin tonos y abre la ficha de la palabra', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);

  await page.getByRole('searchbox', { name: BUSCAR }).fill('baba');
  await page.getByRole('button', { name: '爸爸 bà ba, Nuevo' }).click();

  // HU-10: pinyin, significado, orden de los trazos, próximo repaso y practicar.
  await expect(page.getByRole('heading', { name: 'bà ba' })).toBeVisible();
  await expect(page.getByText('papá', { exact: true })).toBeVisible();
  // Las miniaturas solo aparecen dentro de la ventana de trazos.
  await expect(page.getByRole('listitem', { name: '爸, trazo 8 de 8' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver trazos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver trazos' })).toHaveCSS('margin-bottom', '16px');
  await page.getByRole('button', { name: 'Ver trazos' }).click();
  const trazos = page.getByRole('dialog', { name: 'Trazos de 爸爸' });
  await expect(trazos.locator('.mz-presentacion__modelos')).toHaveCSS('margin-bottom', '20px');
  await expect(trazos.getByRole('listitem', { name: '爸, trazo 8 de 8' })).toHaveCount(2);
  await trazos.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('Todavía no la estudias')).toBeVisible();
  await expect(page.getByRole('button', { name: /Practicar/ })).toBeVisible();
  await page.getByRole('button', { name: 'Volver al diccionario' }).click();

  await page.getByRole('searchbox', { name: BUSCAR }).fill('zzz');
  await expect(page.getByText('Sin resultados. Prueba sin tonos o en español.')).toBeVisible();
});

// HU-01 y Tabla 15, criterio 2: «Muestra las palabras organizadas en lecciones». RF-15: también
// las de HSK 2 y 3. Penpot: el diccionario abre con HSK 1 elegido.
test('lista las palabras de los tres niveles agrupadas por lección', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);

  const lecciones = page.locator('.mz-leccion');
  await expect(page.getByRole('button', { name: 'HSK 1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(lecciones).toHaveCount(15);
  const primera = lecciones.first();
  // ADR-0038: las lecciones siguen los temas del HSK Standard Course, cada una con su título.
  await expect(primera.getByRole('heading')).toHaveText('HSK 1 · Lección 1');
  await expect(primera.getByText('Saludos y disculpas', { exact: true })).toBeVisible();
  await expect(primera.getByRole('button', { name: '你 nǐ, Nuevo' })).toBeVisible();
  await expect(primera.getByRole('listitem')).toHaveCount(4);

  await page.getByRole('button', { name: 'HSK 2', exact: true }).click();
  await page.getByRole('button', { name: 'HSK 3', exact: true }).click();
  await expect(lecciones).toHaveCount(15 + 15 + 20);
  const ultima = lecciones.last();
  await expect(ultima.getByRole('heading')).toHaveText('HSK 3 · Lección 20');
  await expect(ultima.getByText('Calificaciones y problemas', { exact: true })).toBeVisible();
  await expect(ultima.getByRole('listitem')).toHaveCount(11);
});

// Penpot «Casilla del diccionario» y filtros de estado; HU-10: próximo repaso en la ficha.
test('filtra por estado y la ficha muestra el próximo repaso', async ({ page }) => {
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await page.reload();
  await abrirDiccionario(page);

  await page.getByRole('button', { name: 'Aprendido', exact: true }).click();
  // Todas las palabras sembradas están en repaso; 八 vence hoy y las demás en 30 días.
  await page.getByRole('button', { name: '八 bā, Aprendido' }).click();
  await expect(page.getByText('hoy', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Volver al diccionario' }).click();
  await page.getByRole('button', { name: '爱 ài, Aprendido' }).click();
  await expect(page.getByText('en 30 días')).toBeVisible();

  await page.getByRole('button', { name: 'Volver al diccionario' }).click();
  await page.getByRole('button', { name: 'Aprendido', exact: true }).click();
  await page.getByRole('button', { name: 'Nuevo', exact: true }).click();
  await expect(page.getByText('Ninguna palabra coincide con los filtros.')).toBeVisible();
});

test('las palabras relacionadas mantienen el hanzi y el pinyin en horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('searchbox', { name: BUSCAR }).fill('hao');
  await page.getByRole('button', { name: '好 hǎo, Nuevo', exact: true }).click();

  const relacionada = page.getByRole('button', { name: /正好 zhèng hǎo/ });
  await expect(relacionada).toBeVisible();
  await expect(relacionada.locator('.mz-fila__hanzi')).toHaveCSS('white-space', 'nowrap');
  const hanzi = await relacionada.locator('.mz-fila__hanzi').boundingBox();
  expect(hanzi?.height).toBeLessThan(45);
  expect(await relacionada.evaluate((fila) => fila.scrollWidth <= fila.clientWidth)).toBe(true);
});

// Pedido n.º 1: en 爸爸 la animación muestra un carácter y después el otro, no los dos a la vez.
test('la animación de una palabra de dos caracteres va uno por uno', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('searchbox', { name: BUSCAR }).fill('baba');
  await page.getByRole('button', { name: '爸爸 bà ba, Nuevo' }).click();
  await page.getByRole('button', { name: 'Ver trazos' }).click();
  const trazos = page.getByRole('dialog', { name: 'Trazos de 爸爸' });
  const [primero, segundo] = [trazos.locator('.mz-lienzo--modelo').nth(0), trazos.locator('.mz-lienzo--modelo').nth(1)];
  await expect(primero).toHaveAttribute('data-animando', 'true');
  await expect(segundo).not.toHaveAttribute('data-animando', 'true');
  // Pedido del autor (sprint 5): mientras se dibuja el primero, el segundo ya está despintado.
  await expect(segundo).toHaveAttribute('data-oculto', 'true');
  await expect(segundo).toHaveAttribute('data-animando', 'true', { timeout: 15_000 });
  await expect(primero).toHaveAttribute('data-animando', 'false');
});

// Pedido n.º 3: en el diccionario solo se desplaza la lista; el título, la búsqueda y los filtros
// se quedan fijos.
test('al desplazar el diccionario, la búsqueda y los filtros no se mueven', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirInicio(page);
  await abrirDiccionario(page);
  const buscar = page.getByRole('searchbox', { name: BUSCAR });
  const antes = await buscar.boundingBox();
  const lista = page.locator('.mz-diccionario__lista');
  await lista.hover();
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => lista.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await buscar.boundingBox()).toEqual(antes);
  await expect(page.getByRole('button', { name: 'HSK 1', exact: true })).toBeInViewport();
});

// ADR-0032: la ü como v; con una búsqueda, una sola lista ordenada por relevancia.
test('buscar «lv» encuentra 绿, y una búsqueda muestra los resultados ordenados en una lista', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  for (const n of [2, 3]) {
    await page.getByRole('button', { name: `HSK ${String(n)}` }).click();
  }
  await page.getByRole('searchbox', { name: BUSCAR }).fill('lv');
  await expect(page.getByRole('button', { name: /^绿 lǜ/ })).toBeVisible();
  await page.getByRole('searchbox', { name: BUSCAR }).fill('ba');
  await expect(page.getByRole('heading', { name: /^Resultados/ })).toBeVisible();
  await expect(page.getByText(/^HSK 1 · Lección/)).toHaveCount(0);
  await expect(page.locator('.mz-casilla').first()).toHaveAccessibleName(/^八 bā/);
});

// Tabla 7 y ADR-0032: «salvo que el estudiante la agregue a su estudio».
test('«Agregar a mi estudio» hace de la palabra la primera nueva de la siguiente sesión', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('searchbox', { name: BUSCAR }).fill('baba');
  await page.getByRole('button', { name: '爸爸 bà ba, Nuevo' }).click();
  await page.getByRole('button', { name: 'Agregar a mi estudio' }).click();
  await expect(page.getByText('Está en tu estudio: sale en tu siguiente sesión.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Agregar a mi estudio' })).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Inicio' }).click();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('img', { name: '爸爸' })).toBeVisible();
});
