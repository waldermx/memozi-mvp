import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio, sembrarUnRepaso } from './helpers';

// ADR-0036 (HU-18, RF-16, pedido n.º 32): grabaciones humanas de audio-cmn. La grabación va antes
// que la voz del sistema y funciona sin ella (el APK y Chrome de escritorio no tienen voz).
// Un doble de HTMLMediaElement.play anota lo que suena; speechSynthesis queda sin voces.

async function conDobleDeAudio(page: Page, voces: { lang: string; localService: boolean }[] = []): Promise<void> {
  await page.addInitScript((lista) => {
    const sonados: string[] = [];
    const dichos: string[] = [];
    Object.assign(window, { sonados, dichos });
    HTMLMediaElement.prototype.play = function play(this: HTMLMediaElement) {
      sonados.push(new URL(this.src).pathname);
      return Promise.resolve();
    };
    const voices = lista.map((v) => ({ ...v, name: v.lang, voiceURI: v.lang, default: false }));
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => voices,
        speak: (u: { text: string }) => { dichos.push(u.text); },
        cancel: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      },
    });
  }, voces);
}

const sonados = (page: Page) => page.evaluate(() => (window as unknown as { sonados: string[] }).sonados);
const dichos = (page: Page) => page.evaluate(() => (window as unknown as { dichos: string[] }).dichos);

test('sin voz del sistema, la ficha y el repaso reproducen la grabación', async ({ page, request }) => {
  await conDobleDeAudio(page);
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: '爱 ài, Nuevo' }).click();
  await page.getByRole('button', { name: 'Escuchar la pronunciación' }).click();
  const [url] = await sonados(page);
  expect(url).toMatch(/^\/content\/hsk1\/audio\/\d+\.mp3$/);
  const mp3 = await request.get(url ?? '');
  expect(mp3.ok()).toBe(true);
  expect(mp3.headers()['content-type']).toBe('audio/mpeg');

  await sembrarUnRepaso(page, '八');
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect.poll(() => sonados(page)).toHaveLength(1);
  await page.getByRole('button', { name: 'Audio' }).click();
  await expect.poll(() => sonados(page)).toHaveLength(2);
  expect((await sonados(page)).at(-1)).toMatch(/^\/content\/hsk1\/audio\/\d+\.mp3$/);
});

test('con grabación y voz local, suena la grabación', async ({ page }) => {
  await conDobleDeAudio(page, [{ lang: 'zh-CN', localService: true }]);
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: '爱 ài, Nuevo' }).click();
  await page.getByRole('button', { name: 'Escuchar la pronunciación' }).click();
  expect(await sonados(page)).toHaveLength(1);
  expect(await dichos(page)).toEqual([]);
});

test('una palabra sin grabación ni voz no tiene botón', async ({ page }) => {
  await conDobleDeAudio(page);
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: /^北京 / }).click();
  await expect(page.getByRole('heading', { name: 'Běi jīng' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escuchar la pronunciación' })).toHaveCount(0);
});

// ADR-0036, regla 6: el interruptor se muestra si alguna palabra tiene audio, aunque no haya voz.
test('con grabaciones, Ajustes muestra el interruptor Audio sin voz, y apagado quita el botón', async ({ page }) => {
  await conDobleDeAudio(page);
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await page.getByRole('switch', { name: 'Audio' }).click();
  await expect(page.getByRole('switch', { name: 'Audio' })).toHaveAttribute('aria-checked', 'false');
  await abrirDiccionario(page);
  await page.getByRole('button', { name: '爱 ài, Nuevo' }).click();
  await expect(page.getByRole('heading', { name: 'ài' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escuchar la pronunciación' })).toHaveCount(0);
});

// ADR-0036, regla 7: el audio de HSK 1 a 3 va en la precaché, así suena sin conexión.
test('la precaché incluye las grabaciones de HSK 1 a 3', async ({ request }) => {
  const sw = await (await request.get('/sw.js')).text();
  expect(sw).toMatch(/content\/hsk1\/audio\/\d+\.mp3/);
  expect(sw).toMatch(/content\/hsk3\/audio\/\d+\.mp3/);
});
