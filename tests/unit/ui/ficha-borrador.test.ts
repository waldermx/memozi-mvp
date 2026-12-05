// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { CharacterStrokes, ContentWord } from '../../../src/application/ports';
import { es } from '../../../src/i18n/es';
import { caracteresView, fichaSesionView, fichaView } from '../../../src/ui/diccionario';

// ADR-0051 y N-05 de la revisión del 2026-12-03: la ficha dice, junto al texto y sin esconderlo,
// qué contenido es un borrador escrito con IA. Es texto visible: el lector de pantalla lo lee en orden.
const propia: ContentWord = { id: '好', number: 1, level: 1, lesson: 1, simplified: '好', pinyin: 'hǎo', characters: ['好'], definition: 'bueno' };
const borrador: ContentWord = { ...propia, id: '吧', simplified: '吧', pinyin: 'ba', level: 2, definition: 'partícula', definitionDraft: true };
const DATOS: CharacterStrokes = { strokes: ['M 0 0'], medians: [[[0, 0]]], radical: '女', radicalMeaning: 'mujer', meaning: 'bueno' };
const nada = (): void => undefined;

function ficha(palabra: ContentWord, piezas: readonly { character: string; data: CharacterStrokes }[] = []): HTMLElement {
  return fichaView({
    palabra, piezas, estado: 'nuevo', proximo: { kind: 'sin-estudiar' }, relacionadas: [],
    onVolver: nada, onVerTrazos: nada, onPracticar: nada, onAbrir: nada, estudio: null, onAgregar: nada,
  }).view;
}

function tarjetaCon(view: HTMLElement, texto: string): HTMLElement | undefined {
  return [...view.querySelectorAll<HTMLElement>('.mz-tarjeta')].find((t) => t.textContent.includes(texto));
}

describe('marca de borrador escrito con IA en la ficha (ADR-0051, N-05)', () => {
  it('la definición en borrador lleva la nota en su propia tarjeta', () => {
    const card = tarjetaCon(ficha(borrador), 'partícula');
    expect(card?.textContent).toContain(es.ficha.definicionIa);
    expect(card?.querySelector('.mz-borrador-ia')?.textContent).toBe(es.ficha.definicionIa);
  });

  it('una definición propia (HSK 1) no lleva la nota', () => {
    expect(ficha(propia).textContent).not.toContain(es.ficha.definicionIa);
  });

  it('la tarjeta «Caracteres» siempre dice que sus notas son borrador', () => {
    const card = caracteresView([{ character: '好', data: DATOS }]);
    expect(card?.querySelector('.mz-borrador-ia')?.textContent).toBe(es.ficha.caracteresIa);
    expect(tarjetaCon(ficha(propia, [{ character: '好', data: DATOS }]), es.ficha.caracteres)?.textContent).toContain(es.ficha.caracteresIa);
  });

  it('sin datos del carácter no hay tarjeta ni nota', () => {
    expect(caracteresView([{ character: '好', data: { strokes: ['M 0 0'], medians: [[[0, 0]]] } }])).toBeNull();
  });

  it('la ficha de la sesión dice lo mismo junto a la definición', () => {
    const conNota = fichaSesionView({ palabra: borrador, piezas: [], proximo: { kind: 'sin-estudiar' }, relacionadas: [], onVerTrazos: nada, onVolver: nada, onAbrir: nada }).view;
    const acento = conNota.querySelector('.mz-tarjeta--acento');
    expect(acento?.querySelector('.mz-borrador-ia')?.textContent).toBe(es.ficha.definicionIa);
    const sinNota = fichaSesionView({ palabra: propia, piezas: [], proximo: { kind: 'sin-estudiar' }, relacionadas: [], onVerTrazos: nada, onVolver: nada, onAbrir: nada }).view;
    expect(sinNota.querySelector('.mz-borrador-ia')).toBeNull();
  });
});
