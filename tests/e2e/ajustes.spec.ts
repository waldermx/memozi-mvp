import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, sembrarUnRepaso } from './helpers';

// HU-11, RF-13 y Tabla 7: ajustes que se guardan al instante, persisten y no borran el progreso.
// ADR-0028: pantalla «Ajustes» de Penpot (tema y modo, ritmo, audio y reducir movimiento) más el
// tamaño del texto y restablecer; el nivel de las nuevas se quitó con el ADR-0042. El «nivel de ayuda» se quitó al
// revisar el ADR (decisión del autor, 2026-11-30).

async function abrirAjustes(page: Page): Promise<void> {
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
}

test('tema y modo por separado: Pop en oscuro persiste, y «Sistema» sigue al dispositivo', async ({ page }) => {
  await abrirInicio(page);
  await abrirAjustes(page);
  // HU-11: cada ajuste ofrece como máximo tres opciones.
  await expect(page.getByRole('group', { name: 'Tema' }).getByRole('radio')).toHaveCount(3);
  await expect(page.getByRole('group', { name: 'Modo' }).getByRole('radio')).toHaveCount(3);
  await page.getByRole('radio', { name: 'Pop' }).check();
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'pop-oscuro');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'pop-oscuro');

  await page.emulateMedia({ colorScheme: 'dark' });
  await abrirAjustes(page);
  await page.getByRole('radio', { name: 'Té' }).check();
  await page.getByRole('radio', { name: 'Sistema' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'te-oscuro');
  // ADR-0028: «Sistema» sigue el cambio del dispositivo sin recargar.
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'te');
});

test('el ritmo cambia la siguiente sesión, y Ajustes ya no tiene el nivel de las nuevas (ADR-0042)', async ({ page }) => {
  await abrirInicio(page);
  await abrirAjustes(page);
  await expect(page.getByRole('radio', { name: /^HSK/ })).toHaveCount(0);
  await expect(page.getByText('Palabras nuevas · nivel')).toHaveCount(0);
  await page.getByRole('radio', { name: /^Relajado/ }).check();
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Inicio' }).click();
  // ADR-0028: ritmo relajado, 5 palabras nuevas por día.
  await expect(page.getByText('5 nuevas de hoy')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  // ADR-0038 y ADR-0042: con HSK 1 en práctica, la primera nueva es la de su lección 1 (对不起), en la guía.
  await expect(page.getByRole('img', { name: '对不起' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(page.getByRole('img', { name: 'Paso 2 de 4: Trazos guía' })).toBeVisible();
});

test('la mano dominante, los recordatorios y el nivel de ayuda no son ajustes (ADR-0028)', async ({ page }) => {
  await abrirInicio(page);
  await abrirAjustes(page);
  await expect(page.getByText('Mano dominante')).toHaveCount(0);
  await expect(page.getByText(/nivel de ayuda/i)).toHaveCount(0);
  await expect(page.getByText('Recordatorios')).toHaveCount(0);
});

test('reducir movimiento se aplica a toda la interfaz', async ({ page }) => {
  await abrirInicio(page);
  await abrirAjustes(page);
  const interruptor = page.getByRole('switch', { name: 'Reducir movimiento' });
  await expect(interruptor).toHaveAttribute('aria-checked', 'false');
  await interruptor.click();
  await expect(interruptor).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'reducido');
});

// Tabla 7: «restablecer valores»; «ninguna opción borra el progreso». ADR-0028, regla 8.
test('restablecer pide confirmación, vuelve a los predeterminados y conserva el progreso', async ({ page }) => {
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await abrirAjustes(page);
  await page.getByRole('radio', { name: 'Té' }).check();
  await page.getByRole('radio', { name: /^Intensivo/ }).check();

  await page.getByRole('button', { name: 'Restablecer valores' }).click();
  const dialogo = page.getByRole('dialog', { name: '¿Restablecer los ajustes?' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await dialogo.getByRole('button', { name: 'Restablecer' }).click();

  await expect(page.getByRole('radio', { name: 'Calma' })).toBeChecked();
  await expect(page.getByRole('radio', { name: /^Estándar/ })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'calma');
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Inicio' }).click();
  await expect(page.getByText('1 repaso pendiente', { exact: true })).toBeVisible();
});

// Penpot «Cuenta»: el respaldo vive en la cuenta, sin datos personales (HU-08), y «Acerca de y
// licencias» atribuye los datos y las fuentes (RNF-09).
test('la cuenta no pide datos personales, tiene el respaldo y las licencias', async ({ page }) => {
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Exportar datos' })).toBeVisible();
  await expect(page.getByText('Importar datos')).toBeVisible();
  await page.getByRole('button', { name: /^Acerca de y licencias/ }).click();
  await expect(page.getByRole('heading', { name: 'Acerca de y licencias', level: 1 })).toBeVisible();
  await expect(page.getByText('CC BY-SA 4.0').first()).toBeVisible();
  await expect(page.getByText('Arphic Public License')).toBeVisible();
  await expect(page.getByText('SIL Open Font License 1.1')).toBeVisible();
  // H-05: la licencia del código se nombra como AGPL-3.0-only, sin «o posterior».
  await expect(page.getByText(/AGPL-3\.0-only/).first()).toBeVisible();
  // ADR-0051: el contenido escrito con IA se declara.
  await expect(page.getByRole('heading', { name: 'Contenido escrito con IA' })).toBeVisible();
});
