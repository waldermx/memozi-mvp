import { expect, test, type Page } from '@playwright/test';
import { continuar, dibujarCaracter, medianasDe, sembrarUnRepaso, abrirInicio } from './helpers';

// HU-14: «Existe una medición documentada del tiempo entre el fin del trazo y su resultado».
// RNF-02: resultado del trazo en 100 ms o menos en el teléfono de gama baja de referencia.
//
// Método: el lienzo marca performance.mark('memozi:resultado-trazo') cuando Hanzi Writer decide
// si el trazo es correcto o un error. La prueba toma el timeStamp del pointerup (la hora del
// evento de entrada) y espera el siguiente fotograma después de la marca, cuando el resultado
// ya está listo para pintarse. En Chromium se repite con la CPU frenada 4 y 6 veces, como
// aproximación a un teléfono de gama baja hasta medir en el dispositivo físico (Tabla 14).

const MARCA = 'memozi:resultado-trazo';
const CARACTER = '八';
// Tres rondas en CI; MEMOZI_RONDAS amplía la muestra para la medición documentada.
const RONDAS = Number(process.env.MEMOZI_RONDAS ?? '3');

interface Medicion {
  readonly decision: number[];
  readonly fotograma: number[];
}

function percentil(valores: readonly number[], p: number): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.min(ordenados.length - 1, Math.floor(p * ordenados.length))] ?? Number.NaN;
}

async function instrumentar(page: Page): Promise<void> {
  await page.evaluate((marca) => {
    const w = window as unknown as { __mz: { up: number | null; decision: number[]; fotograma: number[] } };
    w.__mz = { up: null, decision: [], fotograma: [] };
    window.addEventListener('pointerup', (e) => { w.__mz.up = e.timeStamp; }, true);
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries()) {
        const up = w.__mz.up;
        if (entrada.name !== marca || up === null) {
          continue;
        }
        w.__mz.up = null;
        w.__mz.decision.push(entrada.startTime - up);
        requestAnimationFrame(() => { w.__mz.fotograma.push(performance.now() - up); });
      }
    }).observe({ type: 'mark' });
  }, MARCA);
}

async function medir(page: Page): Promise<Medicion & { trazos: number }> {
  let trazos = 0;
  for (let ronda = 0; ronda < RONDAS; ronda++) {
    await abrirInicio(page);
    const medianas = await medianasDe(page, CARACTER);
    trazos += medianas.length;
    await sembrarUnRepaso(page, CARACTER);
    await page.reload();
    await page.getByRole('button', { name: 'Empezar sesión' }).click();
    await expect(page.locator('.mz-lienzo__escritura svg')).toBeVisible();
    await instrumentar(page);
    await dibujarCaracter(page, page.locator('.mz-lienzo'), medianas);
    await continuar(page);
    await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 30_000 });
    const parcial = await page.evaluate(() => (window as unknown as { __mz: Medicion }).__mz);
    acumulado.decision.push(...parcial.decision);
    acumulado.fotograma.push(...parcial.fotograma);
  }
  return { ...acumulado, trazos };
}

let acumulado: { decision: number[]; fotograma: number[] } = { decision: [], fotograma: [] };

function informar(testInfo: { project: { name: string }; annotations: { type: string; description?: string }[] }, cpu: number, m: Medicion): void {
  const linea = `latencia del trazo · ${testInfo.project.name} · CPU ×${String(cpu)} · ${String(m.fotograma.length)} trazos · ` +
    `decisión p50 ${percentil(m.decision, 0.5).toFixed(1)} ms, p95 ${percentil(m.decision, 0.95).toFixed(1)} ms · ` +
    `fotograma p50 ${percentil(m.fotograma, 0.5).toFixed(1)} ms, p95 ${percentil(m.fotograma, 0.95).toFixed(1)} ms`;
  testInfo.annotations.push({ type: 'latencia', description: linea });
  console.log(linea);
}

test.beforeEach(() => {
  acumulado = { decision: [], fotograma: [] };
});

test('HU-14: mide la latencia del trazo sin freno de CPU', async ({ page }, testInfo) => {
  test.setTimeout(60_000 + RONDAS * 30_000);
  const m = await medir(page);
  informar(testInfo, 1, m);
  // Un trazo por cada línea media del carácter y ronda: cada uno produjo su resultado.
  expect(m.fotograma.length).toBe(m.trazos);
  expect(percentil(m.fotograma, 0.95)).toBeLessThanOrEqual(100);
});

for (const cpu of [4, 6]) {
  test(`HU-14: mide la latencia del trazo con la CPU frenada ×${String(cpu)}`, async ({ page, browserName }, testInfo) => {
    test.skip(browserName !== 'chromium', 'El freno de CPU solo existe en Chromium (CDP)');
    test.setTimeout(60_000 + RONDAS * 60_000);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const m = await medir(page);
    informar(testInfo, cpu, m);
    expect(m.fotograma.length).toBe(m.trazos);
  });
}
