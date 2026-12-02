import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio } from './helpers';

// Pedido n.º 25 (decisión del autor, 2026-11-30): en el diccionario la rejilla es regular. Todas las
// celdas son cuadradas y del mismo tamaño; el hanzi va en una línea y se achica según tenga de 1 a 4
// caracteres; el pinyin también se encoge, sin bajar de un tamaño legible. RNF-04: la celda crece
// con el tamaño del texto (--mz-escala).
const BUSCAR = 'Buscar por carácter, pinyin o significado';
const PINYIN_MINIMO_PX = 11;

interface Medida {
  readonly ancho: number;
  readonly alto: number;
  readonly hanziLineas: number;
  readonly hanziDesborda: boolean;
  readonly pinyinDesborda: boolean;
  readonly pinyinPx: number;
  readonly texto: string;
}

async function medirCeldas(rejilla: Locator): Promise<Medida[]> {
  return rejilla.locator('.mz-casilla').evaluateAll((casillas) =>
    casillas.map((c) => {
      const caja = c.getBoundingClientRect();
      const hanzi = c.querySelector<HTMLElement>('.mz-casilla__hanzi');
      const pinyin = c.querySelector<HTMLElement>('.mz-casilla__pinyin');
      if (hanzi === null || pinyin === null) {
        throw new Error('casilla sin hanzi o pinyin');
      }
      const rango = document.createRange();
      rango.selectNodeContents(hanzi);
      const dentro = (e: HTMLElement): boolean => {
        const r = e.getBoundingClientRect();
        return r.left >= caja.left - 0.5 && r.right <= caja.right + 0.5;
      };
      return {
        ancho: caja.width,
        alto: caja.height,
        // Una caja por renglón: no depende de las métricas de la fuente china del sistema (en la CI de
        // GitHub, Noto Serif CJK SC hace la línea más alta que 1,5 veces el tamaño de la letra).
        hanziLineas: new Set([...rango.getClientRects()].map((r) => Math.round(r.top))).size,
        hanziDesborda: !dentro(hanzi) || hanzi.scrollWidth > hanzi.clientWidth + 1,
        pinyinDesborda: !dentro(pinyin) || pinyin.scrollWidth > pinyin.clientWidth + 1,
        pinyinPx: Number.parseFloat(getComputedStyle(pinyin).fontSize),
        texto: `${hanzi.textContent} ${pinyin.textContent}`,
      };
    }),
  );
}

async function buscarConLargas(page: Page): Promise<Locator> {
  await abrirDiccionario(page);
  // Las palabras más largas del paquete: 公共汽车 (HSK 2) y las de tres caracteres de HSK 1.
  // Los filtros se conservan al volver al diccionario: solo se enciende HSK 2 si está apagado.
  const hsk2 = page.getByRole('button', { name: 'HSK 2', exact: true });
  if ((await hsk2.getAttribute('aria-pressed')) !== 'true') {
    await hsk2.click();
  }
  await page.getByRole('searchbox', { name: BUSCAR }).fill('che');
  const rejilla = page.locator('.mz-rejilla').first();
  await expect(rejilla.getByRole('button', { name: /公共汽车/ })).toBeVisible();
  await expect(rejilla.getByRole('button', { name: /火车站/ })).toBeVisible();
  return rejilla;
}

function comprobarRegular(celdas: readonly Medida[]): void {
  expect(celdas.length).toBeGreaterThan(3);
  const [primera] = celdas;
  if (primera === undefined) {
    throw new Error('sin celdas');
  }
  for (const c of celdas) {
    // Todas del mismo tamaño y cuadradas (±1 px de redondeo).
    expect(Math.abs(c.ancho - primera.ancho), c.texto).toBeLessThanOrEqual(1);
    expect(Math.abs(c.alto - primera.alto), c.texto).toBeLessThanOrEqual(1);
    expect(Math.abs(c.ancho - c.alto), c.texto).toBeLessThanOrEqual(1);
    // El hanzi en una sola línea y dentro de la celda.
    expect(c.hanziLineas, c.texto).toBe(1);
    expect(c.hanziDesborda, c.texto).toBe(false);
    // El pinyin cabe en la celda y no baja del mínimo legible.
    expect(c.pinyinDesborda, c.texto).toBe(false);
    expect(c.pinyinPx, c.texto).toBeGreaterThanOrEqual(PINYIN_MINIMO_PX);
  }
}

test('pedido n.º 25: la rejilla del diccionario es regular y las palabras largas caben en su celda', async ({ page }) => {
  await abrirInicio(page);
  const rejilla = await buscarConLargas(page);
  comprobarRegular(await medirCeldas(rejilla));
});

test('pedido n.º 25 y RNF-04: con el texto «muy grande» las celdas crecen y siguen regulares', async ({ page }) => {
  await abrirInicio(page);
  const normal = await medirCeldas(await buscarConLargas(page));

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await page.getByRole('radio', { name: 'Muy grande' }).check();
  const grande = await medirCeldas(await buscarConLargas(page));

  comprobarRegular(grande);
  expect(grande[0]?.ancho ?? 0).toBeGreaterThan((normal[0]?.ancho ?? 0) * 1.1);
});
