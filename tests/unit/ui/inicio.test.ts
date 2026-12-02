// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { homeView } from '../../../src/ui/views';

// Revisión del autor al cerrar el sprint 4: Inicio no lleva la nota del diccionario ni el enlace
// «Ver el diccionario». El diccionario está en la barra inferior y su regla la explica el diálogo de
// confirmación (ADR-0025).
describe('Inicio (HU-03)', () => {
  const inicio = homeView({
    pendientes: 1,
    nuevas: 2,
    siguiente: null,
    puedeAprenderMas: false,
    onEmpezar: () => undefined,
    onAprenderMas: () => undefined, onDiccionario: () => undefined, racha: null, ultimos: [], onAbrir: () => undefined, respaldo: null,
  });

  it('muestra la tarjeta de hoy y «Empezar sesión»', () => {
    expect(inicio.textContent).toContain('1 repaso pendiente');
    expect(inicio.textContent).toContain('2 nuevas de hoy');
    expect([...inicio.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Empezar sesión']);
  });

  it('no repite la regla del diccionario ni enlaza al diccionario', () => {
    expect(inicio.textContent).not.toContain('diccionario');
  });
});
