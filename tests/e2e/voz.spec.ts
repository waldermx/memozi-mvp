import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio, sembrarUnRepaso } from './helpers';

// HU-18 y RF-16 (Could): «Si el dispositivo tiene una voz en chino, la ficha y el repaso ofrecen un
// botón de audio; si no la tiene, el botón no aparece». ADR-0029: solo voces locales (RNF-05).
// Un doble de speechSynthesis fija las voces, para no depender de las de la máquina.

type Voz = { lang: string; localService: boolean };

async function conVoces(page: Page, voces: Voz[]): Promise<void> {
  await page.addInitScript((lista: Voz[]) => {
    const dichos: { text: string; lang: string }[] = [];
    (window as unknown as { dichos: typeof dichos }).dichos = dichos;
    class Enunciado {
      text: string;
      lang = '';
      rate = 1;
      voice: unknown = null;
      constructor(text: string) { this.text = text; }
    }
    const voices = lista.map((v) => ({ ...v, name: `voz ${v.lang}`, voiceURI: v.lang, default: false }));
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Enunciado, configurable: true });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => voices,
        speak: (u: Enunciado) => { dichos.push({ text: u.text, lang: u.lang }); },
        cancel: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      },
    });
  }, voces);
}

const dichos = (page: Page) => page.evaluate(() => (window as unknown as { dichos: { text: string; lang: string }[] }).dichos);

test('con una voz local en chino, la ficha y el repaso ofrecen el audio', async ({ page }) => {
  await conVoces(page, [{ lang: 'es-MX', localService: true }, { lang: 'zh-CN', localService: true }]);
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: '爱 ài, Nuevo' }).click();
  await page.getByRole('button', { name: 'Escuchar la pronunciación' }).click();
  expect(await dichos(page)).toEqual([{ text: '爱', lang: 'zh-CN' }]);

  await sembrarUnRepaso(page, '八');
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Audio' }).click();
  expect((await dichos(page)).at(-1)).toEqual({ text: '八', lang: 'zh-CN' });
});

// ADR-0029, alternativa descartada: usar una voz de red. La palabra saldría a un tercero (RNF-05).
test('con solo una voz de red en chino, no hay botón de audio', async ({ page }) => {
  await conVoces(page, [{ lang: 'zh-CN', localService: false }]);
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: '爱 ài, Nuevo' }).click();
  await expect(page.getByRole('heading', { name: 'ài' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escuchar la pronunciación' })).toHaveCount(0);
});

// ADR-0029, alternativa descartada: el botón desactivado. HU-18: «el botón no aparece».
test('sin voz en chino, ni la ficha ni el repaso muestran el audio', async ({ page }) => {
  await conVoces(page, [{ lang: 'es-MX', localService: true }]);
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('button', { name: 'Pista' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Audio' })).toHaveCount(0);
});

// ADR-0028 y ADR-0029: el interruptor Audio solo aparece con voz; apagado, el botón desaparece.
test('el ajuste Audio aparece solo con voz y, apagado, quita el botón de la ficha', async ({ page }) => {
  await conVoces(page, [{ lang: 'zh-CN', localService: true }]);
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

test('sin voz, Ajustes no muestra el interruptor Audio', async ({ page }) => {
  await conVoces(page, []);
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await expect(page.getByRole('switch', { name: 'Reducir movimiento' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Audio' })).toHaveCount(0);
});
