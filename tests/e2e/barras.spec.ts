import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, sembrarSoloNueva } from './helpers';

// Pedidos n.º 26, 27 y 30 del autor, vistos en su teléfono (letra del sistema al 130 %). RNF-04:
// nada se encima ni se corta con el texto ampliado.

const nav = (page: Page) => page.getByRole('navigation', { name: 'Navegación principal' });

async function abrirAjustes(page: Page): Promise<void> {
  await nav(page).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
}

async function alFinal(page: Page): Promise<void> {
  await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
}

// Pedido n.º 27 (decisión del autor): la barra superior queda fija en la sesión y en las pantallas con
// título, y cada pantalla nueva empieza arriba (en el teléfono, la sesión heredaba el desplazamiento
// de Inicio y empezaba con la X fuera de la vista).
test('cada pantalla nueva empieza arriba y la barra con título queda fija al desplazarse', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 640 });
  await abrirInicio(page);
  await abrirAjustes(page);
  await alFinal(page);
  const barra = page.locator('.mz-barra-superior');
  await expect.poll(async () => Math.round((await barra.boundingBox())?.y ?? -1)).toBe(0);

  await page.getByRole('button', { name: 'Volver a la cuenta' }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('la barra de la sesión queda fija, y la guía no hereda el desplazamiento de la presentación', async ({ page }) => {
  // Bajo, para que la presentación tenga desplazamiento: «Empezar a trazar» queda abajo.
  await page.setViewportSize({ width: 375, height: 480 });
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('img', { name: 'Paso 1 de 4: Presentación' })).toBeVisible();
  await alFinal(page);
  const barra = page.locator('.mz-barra-superior');
  await expect.poll(async () => Math.round((await barra.boundingBox())?.y ?? -1)).toBe(0);
  await expect(page.getByRole('button', { name: 'Salir de la sesión' })).toBeInViewport();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(page.getByRole('img', { name: 'Paso 2 de 4: Trazos guía' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

// Pedido n.º 30: al llegar al final, Android estiraba la página y la barra inferior saltaba.
test('la página no se estira al pasar del borde, y las etiquetas de la barra no se enciman', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 640 });
  await abrirInicio(page);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe('none');
  await abrirAjustes(page);
  await page.getByRole('radio', { name: 'Muy grande' }).check();
  const cajas = await nav(page).getByRole('button').evaluateAll((botones) =>
    botones.map((b) => {
      const texto = [...b.querySelectorAll('span')].find((s) => s.textContent.trim() !== '') ?? b;
      const r = document.createRange();
      r.selectNodeContents(texto);
      const t = r.getBoundingClientRect();
      const c = b.getBoundingClientRect();
      return { izq: t.left, der: t.right, cIzq: c.left, cDer: c.right };
    }),
  );
  for (const [i, caja] of cajas.entries()) {
    // Cada etiqueta cabe en su botón, así que no puede pisar a la siguiente.
    expect(caja.izq).toBeGreaterThanOrEqual(caja.cIzq - 0.5);
    expect(caja.der).toBeLessThanOrEqual(caja.cDer + 0.5);
    const siguiente = cajas[i + 1];
    if (siguiente !== undefined) {
      expect(caja.der).toBeLessThanOrEqual(siguiente.izq + 0.5);
    }
  }
});

// Pedido n.º 26 (decisión del autor): en las etapas de aprendizaje, las palabras de varios caracteres
// se ven mal junto al pinyin. El recuadro contiene la palabra en una línea y crece con la letra.
for (const palabra of ['火车站', '公共汽车']) {
  test(`la consigna de ${palabra} cabe en su recuadro, también con la letra ampliada`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await abrirInicio(page);
    await sembrarSoloNueva(page, palabra);
    await page.reload();
    await page.getByRole('button', { name: 'Empezar sesión' }).click();
    await page.getByRole('button', { name: 'Empezar a trazar' }).click();
    const recuadro = page.locator('.mz-consigna__hanzi');
    await expect(recuadro).toHaveText(palabra);
    const medir = (): Promise<{ texto: number; caja: number; alto: number; ancho: number; anchoTexto: number; lineas: number; consignaDer: number; vw: number }> =>
      recuadro.evaluate((el) => {
        // El nodo de texto de la palabra: el rango da un rectángulo por línea.
        const nodo = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() ?? el;
        const r = document.createRange();
        r.selectNodeContents(nodo);
        const t = r.getBoundingClientRect();
        const c = el.getBoundingClientRect();
        const consigna = el.parentElement?.getBoundingClientRect();
        return { texto: t.height, caja: c.height, alto: c.height, ancho: c.width, anchoTexto: t.width, lineas: r.getClientRects().length, consignaDer: consigna?.right ?? 0, vw: document.documentElement.clientWidth };
      });
    for (const zoom of [1, 1.3]) {
      // Como la letra del sistema al 130 % en Android, que agranda cada tamaño de letra.
      await recuadro.evaluate((el, z) => { el.style.setProperty('zoom', String(z)); }, zoom);
      const m = await medir();
      expect(m.lineas).toBe(1);
      expect(m.anchoTexto).toBeLessThan(m.ancho);
      expect(m.texto).toBeLessThanOrEqual(m.caja);
      expect(m.consignaDer).toBeLessThanOrEqual(m.vw);
    }
  });
}

// Pedido n.º 31 (el autor deja la decisión a criterio, 2026-12-01): con el texto grande, la etiqueta
// en negritas de la pestaña activa cruzaba el borde curvo de su píldora. La píldora rodea solo el
// icono, como el indicador de Material 3, y la etiqueta va debajo, fuera de ella.
for (const ancho of [375, 412]) {
  test(`la píldora de la pestaña activa rodea el icono y la etiqueta queda fuera (${String(ancho)} px, texto muy grande)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 700 });
    await abrirInicio(page);
    await abrirAjustes(page);
    await page.getByRole('radio', { name: 'Muy grande' }).check();
    await nav(page).getByRole('button', { name: 'Diccionario' }).click();
    const activa = nav(page).locator('[aria-current="page"]');
    await expect(activa).toHaveAccessibleName('Diccionario');
    const medida = await activa.evaluate((b) => {
      const indicador = b.querySelector('.mz-navegacion__icono');
      const texto = b.querySelector('.mz-navegacion__texto');
      if (indicador === null || texto === null) {
        throw new Error('falta el icono o la etiqueta');
      }
      const r = document.createRange();
      r.selectNodeContents(texto);
      const t = r.getBoundingClientRect();
      const i = indicador.getBoundingClientRect();
      const c = b.getBoundingClientRect();
      return {
        fondoBoton: getComputedStyle(b).backgroundColor,
        bordeBoton: getComputedStyle(b).borderTopStyle,
        fondoIndicador: getComputedStyle(indicador).backgroundColor,
        texto: { izq: t.left, der: t.right, arriba: t.top },
        indicadorAbajo: i.bottom,
        boton: { izq: c.left, der: c.right },
      };
    });
    // El botón ya no lleva la píldora: la lleva el icono.
    expect(medida.fondoBoton).toBe('rgba(0, 0, 0, 0)');
    expect(medida.bordeBoton).toBe('none');
    expect(medida.fondoIndicador).not.toBe('rgba(0, 0, 0, 0)');
    // La etiqueta empieza debajo de la píldora y cabe en su botón.
    expect(medida.texto.arriba).toBeGreaterThanOrEqual(medida.indicadorAbajo - 0.5);
    expect(medida.texto.izq).toBeGreaterThanOrEqual(medida.boton.izq - 0.5);
    expect(medida.texto.der).toBeLessThanOrEqual(medida.boton.der + 0.5);
  });
}
