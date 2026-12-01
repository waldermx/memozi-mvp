// RNF-02, RNF-03 y HU-14 en el teléfono (docs/mediciones/rnf-02-03-telefono.md).
//
// Requisitos: el teléfono por USB con la depuración activada y el APK de depuración instalado
// (`npm run apk:debug`; appId com.gotreowen.memozi.depuracion, que convive con el de publicación).
// Uso: `npm run medir:telefono` (RONDAS=10 y CPUS=1,4,6 por omisión).
//
// - Arranque en frío: `am start -W` (TotalTime), cinco veces.
// - Trazo: se dibuja 八 con `adb shell input motionevent`, que pasa por la entrada real de Android.
//   La latencia va del timeStamp del pointerup a la marca memozi:resultado-trazo («decisión») y al
//   fotograma siguiente («fotograma»), como en tests/e2e/latencia.spec.ts.
// - Interfaz: del clic al fotograma en que la pantalla nueva ya está en el DOM.
// - Freno de CPU: Emulation.setCPUThrottlingRate sobre el WebView, por CDP.
//
// La base de la versión de depuración se modifica (se siembran tarjetas): no usarla con datos reales.
import { execFileSync } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';

const PKG = 'com.gotreowen.memozi.depuracion';
const ACTIVIDAD = `${PKG}/com.gotreowen.memozi.MainActivity`;
const RONDAS = Number(process.env['RONDAS'] ?? '10');
const CPUS = (process.env['CPUS'] ?? '1,4,6').split(',').map(Number);
const MARCA = 'memozi:resultado-trazo';
const CARACTER = '八';
const PUERTO = 9223;

interface Medida {
  up: number | null;
  decision: number[];
  fotograma: number[];
}
interface Ventana {
  __mz: Medida;
  __tr: number | null;
  __toque: { x: number; y: number } | null;
}

const adb = (...args: string[]): string => execFileSync('adb', args, { encoding: 'utf8' }).trim();
const esperar = (s: number): void => { execFileSync('sleep', [String(s)]); };

function percentil(valores: readonly number[], p: number): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.min(ordenados.length - 1, Math.floor(p * ordenados.length))] ?? Number.NaN;
}
const resumen = (v: readonly number[]): string =>
  `p50 ${percentil(v, 0.5).toFixed(0)} ms, p95 ${percentil(v, 0.95).toFixed(0)} ms, máx ${Math.max(...v).toFixed(0)} ms (n=${String(v.length)})`;

// --- RNF-03: arranque en frío ---
const arranques: number[] = [];
for (let i = 0; i < 5; i++) {
  adb('shell', 'am', 'force-stop', PKG);
  esperar(1);
  const total = /TotalTime: (\d+)/.exec(adb('shell', 'am', 'start', '-W', '-n', ACTIVIDAD))?.[1];
  if (total !== undefined) {
    arranques.push(Number(total));
  }
}
console.log(`arranque en frío (am start -W, hasta el primer fotograma de la actividad): ${resumen(arranques)}`);
esperar(2);

adb('forward', `tcp:${String(PUERTO)}`, `localabstract:webview_devtools_remote_${adb('shell', 'pidof', PKG)}`);
const browser = await chromium.connectOverCDP(`http://localhost:${String(PUERTO)}`);
const page: Page | undefined = browser.contexts()[0]?.pages()[0];
if (page === undefined) {
  throw new Error('El WebView de la app no está abierto');
}
const cdp = await page.context().newCDPSession(page);

const fcp = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null);
console.log(`first-contentful-paint del WebView en el último arranque: ${fcp === null ? '—' : fcp.toFixed(0)} ms desde el inicio de la navegación`);

async function irAInicio(p: Page): Promise<void> {
  await p.goto('https://localhost/');
  const saltar = p.getByRole('button', { name: 'Saltar' });
  if (await saltar.waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false)) {
    await saltar.click();
  }
  await p.getByRole('heading', { name: 'Hola de nuevo' }).waitFor();
}

await irAInicio(page);

// Calibración: de CSS px del WebView a px físicos, con un toque real sobre la tarjeta «Hoy».
const dpr = await page.evaluate(() => devicePixelRatio);
const titulo = await page.getByRole('heading', { name: 'Hola de nuevo' }).boundingBox();
if (titulo === null) {
  throw new Error('No se ve Inicio');
}
await page.evaluate(() => {
  (window as unknown as Ventana).__toque = null;
  window.addEventListener('pointerdown', (e) => { (window as unknown as Ventana).__toque = { x: e.clientX, y: e.clientY }; }, { once: true, capture: true });
});
const fx = Math.round((titulo.x + 10) * dpr);
const fy = Math.round((titulo.y + titulo.height / 2) * dpr) + 400;
adb('shell', 'input', 'tap', String(fx), String(fy));
await page.waitForFunction(() => (window as unknown as Ventana).__toque !== null, null, { timeout: 10_000 });
const toque = await page.evaluate(() => (window as unknown as Ventana).__toque);
if (toque === null) {
  throw new Error('No llegó el toque de calibración');
}
const desplazamiento = { x: fx / dpr - toque.x, y: fy / dpr - toque.y };
console.log(`dpr ${String(dpr)}; el WebView empieza en ${desplazamiento.x.toFixed(1)}, ${desplazamiento.y.toFixed(1)} CSS px de la pantalla`);

const medianas = await page.evaluate(async (ch) => {
  const json = (await (await fetch('/content/hsk1/caracteres.json')).json()) as { characters: Record<string, { medians: number[][][] }> };
  return json.characters[ch]?.medians ?? [];
}, CARACTER);

/** Todas las palabras programadas a futuro menos 八, que vence ahora (como sembrarRepasos en las E2E). */
async function sembrar(p: Page): Promise<void> {
  await p.evaluate(async (vencida) => {
    const words: { id: string }[] = [];
    for (const n of [1, 2, 3]) {
      words.push(...((await (await fetch(`/content/hsk${String(n)}/palabras.json`)).json()) as { words: { id: string }[] }).words);
    }
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('memozi');
      req.onerror = () => { reject(req.error ?? new Error('IndexedDB')); };
      req.onsuccess = () => {
        const tx = req.result.transaction('cards', 'readwrite');
        const ahora = Date.now();
        for (const w of words) {
          tx.objectStore('cards').put({
            wordId: w.id, stage: 'review', stability: 3, difficulty: 5,
            dueMs: w.id === vencida ? ahora - 3_600_000 : ahora + 30 * 86_400_000,
            lastReviewMs: ahora - 86_400_000, reps: 2, lapses: 0, scheduledDays: 1, learningSteps: 0,
          });
        }
        tx.oncomplete = () => { req.result.close(); resolve(); };
        tx.onerror = () => { reject(tx.error ?? new Error('tx')); };
      };
    });
  }, CARACTER);
}

async function instrumentar(p: Page): Promise<void> {
  await p.evaluate((marca) => {
    const v = (window as unknown as Ventana);
    v.__mz = { up: null, decision: [], fotograma: [] };
    window.addEventListener('pointerup', (e) => { v.__mz.up = e.timeStamp; }, true);
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries()) {
        const up = v.__mz.up;
        if (entrada.name !== marca || up === null) {
          continue;
        }
        v.__mz.up = null;
        v.__mz.decision.push(entrada.startTime - up);
        requestAnimationFrame(() => { v.__mz.fotograma.push(performance.now() - up); });
      }
    }).observe({ type: 'mark' });
  }, MARCA);
}

/** Dibuja el carácter con eventos táctiles reales de Android, punto por punto de cada mediana. */
async function dibujar(p: Page): Promise<void> {
  await p.waitForFunction(() => document.querySelector('.mz-lienzo')?.getAttribute('data-listo') === 'true');
  const caja = await p.locator('.mz-lienzo .mz-lienzo__escritura svg').first().boundingBox();
  if (caja === null) {
    throw new Error('El lienzo no está visible');
  }
  const relleno = Math.round(caja.width * 0.06);
  const escala = (caja.width - 2 * relleno) / 1024;
  const fisico = ([x = 0, y = 0]: number[]): [number, number] => [
    Math.round((caja.x + relleno + x * escala + desplazamiento.x) * dpr),
    Math.round((caja.y + relleno + (900 - y) * escala + desplazamiento.y) * dpr),
  ];
  for (const trazo of medianas) {
    const puntos = trazo.map(fisico);
    const [primero, ...resto] = puntos;
    const ultimo = puntos.at(-1);
    if (primero === undefined || ultimo === undefined) {
      continue;
    }
    const ordenes = [`input motionevent DOWN ${String(primero[0])} ${String(primero[1])}`];
    for (const [x, y] of resto) {
      ordenes.push(`input motionevent MOVE ${String(x)} ${String(y)}`);
    }
    ordenes.push(`input motionevent UP ${String(ultimo[0])} ${String(ultimo[1])}`);
    adb('shell', ordenes.join('; '));
    await p.waitForTimeout(400);
  }
}

/** RNF-03: del clic al fotograma en que el selector de la pantalla nueva ya está en el DOM. */
async function transicion(p: Page, accion: () => Promise<void>, destino: string): Promise<number> {
  await p.evaluate((selector) => {
    const v = (window as unknown as Ventana);
    v.__tr = null;
    window.addEventListener('click', (e) => {
      const inicio = e.timeStamp;
      // Sin funciones con nombre: tsx les agrega __name(), que no existe en la página.
      if (document.querySelector(selector) !== null) {
        requestAnimationFrame(() => { v.__tr = performance.now() - inicio; });
        return;
      }
      const observador = new MutationObserver(() => {
        if (document.querySelector(selector) !== null) {
          observador.disconnect();
          requestAnimationFrame(() => { v.__tr = performance.now() - inicio; });
        }
      });
      observador.observe(document.body, { childList: true, subtree: true, attributes: true });
    }, { once: true, capture: true });
  }, destino);
  await accion();
  await p.waitForFunction(() => (window as unknown as Ventana).__tr !== null, null, { timeout: 15_000 });
  return p.evaluate(() => (window as unknown as Ventana).__tr ?? Number.NaN);
}

for (const cpu of CPUS) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const trazos: { decision: number[]; fotograma: number[] } = { decision: [], fotograma: [] };
  const pantallas = new Map<string, number[]>();
  const anotar = (nombre: string, ms: number): void => { pantallas.set(nombre, [...(pantallas.get(nombre) ?? []), ms]); };
  for (let ronda = 0; ronda < RONDAS; ronda++) {
    await irAInicio(page);
    await sembrar(page);
    await page.reload();
    await page.getByRole('heading', { name: 'Hola de nuevo' }).waitFor();
    anotar('Inicio → lienzo (Empezar sesión)', await transicion(page, () => page.getByRole('button', { name: 'Empezar sesión' }).first().click(), '.mz-lienzo__escritura svg'));
    await instrumentar(page);
    await dibujar(page);
    anotar('Continuar → resumen', await transicion(page, () => page.getByRole('button', { name: 'Continuar' }).click({ timeout: 15_000 }), 'h1, h2'));
    await page.getByRole('heading', { name: '¡Buena sesión!' }).waitFor({ timeout: 30_000 });
    const medida = await page.evaluate(() => (window as unknown as Ventana).__mz);
    trazos.decision.push(...medida.decision);
    trazos.fotograma.push(...medida.fotograma);
    if (ronda < 3) {
      await irAInicio(page);
      const nav = page.getByRole('navigation', { name: 'Navegación principal' });
      anotar('pestaña Diccionario', await transicion(page, () => nav.getByRole('button', { name: 'Diccionario' }).click(), '.mz-rejilla'));
      anotar('pestaña Avances', await transicion(page, () => nav.getByRole('button', { name: 'Avances' }).click(), '.mz-avances__tarjetas'));
      anotar('pestaña Inicio', await transicion(page, () => nav.getByRole('button', { name: 'Inicio' }).click(), '.mz-inicio'));
    }
  }
  console.log(`\n== CPU ×${String(cpu)} ==`);
  console.log(`trazo, decisión: ${resumen(trazos.decision)}`);
  console.log(`trazo, fotograma: ${resumen(trazos.fotograma)}`);
  for (const [nombre, valores] of pantallas) {
    console.log(`${nombre}: ${resumen(valores)}`);
  }
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await browser.close().catch(() => undefined);
adb('forward', '--remove', `tcp:${String(PUERTO)}`);
