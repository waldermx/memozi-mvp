// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../../../../src/i18n/es';
import { format } from '../../../../src/i18n/format';
import { confirmar, pedirPalabrasExtra, ventanaTrazos } from '../../../../src/ui/controladores/dialogos';
import { botonCon, dialogoAbierto, esperarPromesas, montarFalso, palabra, prepararDom, TRAZOS } from './ayudas';

const PREGUNTA = { titulo: '¿Seguro?', texto: 'Texto', cancelar: 'No', aceptar: 'Sí' };

// ADR-0025 (H-13 y ADR-0052): las confirmaciones devuelven si se aceptó; Escape cancela.
describe('diálogo de confirmación (ADR-0025)', () => {
  beforeEach(prepararDom);

  it('devuelve verdadero al aceptar y retira el diálogo', async () => {
    const respuesta = confirmar(PREGUNTA);
    botonCon(dialogoAbierto(), 'Sí').click();
    expect(await respuesta).toBe(true);
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('devuelve falso al cancelar', async () => {
    const respuesta = confirmar(PREGUNTA);
    botonCon(dialogoAbierto(), 'No').click();
    expect(await respuesta).toBe(false);
  });

  it('cerrar sin elegir (Escape o el Atrás del sistema) cuenta como «no»', async () => {
    const respuesta = confirmar(PREGUNTA);
    dialogoAbierto().close();
    expect(await respuesta).toBe(false);
  });

  it('lleva el título como nombre accesible', async () => {
    const respuesta = confirmar(PREGUNTA);
    const d = dialogoAbierto();
    expect(d.getAttribute('aria-label') ?? d.querySelector('h2')?.textContent).toContain('¿Seguro?');
    d.close();
    await respuesta;
  });
});

// ADR-0050: el aprendizaje extra pide la cantidad y avisa de los repasos que generará.
describe('cantidad del aprendizaje extra (ADR-0050)', () => {
  beforeEach(prepararDom);

  const entrada = (): HTMLInputElement => {
    const e = dialogoAbierto().querySelector('input');
    if (e === null) throw new Error('Missing input');
    return e;
  };
  const enviar = (): void => { dialogoAbierto().querySelector('form')?.requestSubmit(); };

  it('propone las sugeridas, sin pasar de las disponibles, y muestra el aviso', async () => {
    const respuesta = pedirPalabrasExtra(3, 10);
    expect(entrada().value).toBe('3');
    expect(entrada().max).toBe('3');
    expect(dialogoAbierto().textContent).toContain(es.inicio.aprendizajeExtraAviso);
    expect(dialogoAbierto().textContent).toContain(format(es.inicio.aprendizajeExtraDisponibles, { n: 3 }));
    dialogoAbierto().close();
    await respuesta;
  });

  it('devuelve la cantidad elegida', async () => {
    const respuesta = pedirPalabrasExtra(20, 10);
    entrada().value = '7';
    enviar();
    expect(await respuesta).toBe(7);
  });

  it('no acepta una cantidad fuera del rango y el diálogo sigue abierto', async () => {
    const respuesta = pedirPalabrasExtra(20, 10);
    entrada().value = '0';
    enviar();
    await esperarPromesas();
    expect(document.querySelector('dialog[open]')).not.toBeNull();
    botonCon(dialogoAbierto(), es.comun.cancelar).click();
    expect(await respuesta).toBeNull();
  });

  it('«Cancelar» devuelve null', async () => {
    const respuesta = pedirPalabrasExtra(20, 10);
    botonCon(dialogoAbierto(), es.comun.cancelar).click();
    expect(await respuesta).toBeNull();
  });
});

// ADR-0043: los trazos en una ventana, con «Repetir».
describe('ventana de trazos (ADR-0043)', () => {
  beforeEach(prepararDom);

  it('monta un modelo por carácter y los anima al abrir', async () => {
    const m = montarFalso();
    const cerrada = ventanaTrazos(palabra('爸爸'), [{ character: '爸', data: TRAZOS }, { character: '爸', data: TRAZOS }], m.montar, true);
    expect(m.montados).toEqual(['爸', '爸']);
    expect(m.animados).toEqual(['爸', '爸']);
    expect(dialogoAbierto().textContent).toContain(format(es.sesion.trazosDe, { palabra: '爸爸' }));
    botonCon(dialogoAbierto(), es.sesion.cerrar).click();
    await cerrada;
  });

  it('con movimiento reducido no anima al abrir, pero «Repetir» sí', async () => {
    const m = montarFalso();
    const cerrada = ventanaTrazos(palabra('爱'), [{ character: '爱', data: TRAZOS }], m.montar, false);
    expect(m.animados).toEqual([]);
    botonCon(dialogoAbierto(), es.sesion.repetir).click();
    expect(m.animados).toEqual(['爱']);
    dialogoAbierto().close();
    await cerrada;
  });
});
