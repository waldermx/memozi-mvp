// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { HEATMAP_WEEKS } from '../../../src/domain/progress-stats';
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
    onAprenderMas: () => undefined, onDiccionario: () => undefined, racha: null, respaldo: null,
  });

  it('muestra la tarjeta de hoy y «Empezar sesión»', () => {
    expect(inicio.textContent).toContain('1 repaso pendiente');
    expect(inicio.textContent).toContain('2 nuevas de hoy');
    expect([...inicio.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Empezar sesión']);
  });

  it('no repite la regla del diccionario ni enlaza al diccionario', () => {
    expect(inicio.textContent).not.toContain('diccionario');
  });

  it('la racha es un mapa de calor de lunes a domingo, sin número visible', () => {
    const mapa = Array.from({ length: HEATMAP_WEEKS }, () =>
      Array.from({ length: 7 }, (_, dia) => ({ dia: `2026-11-${23 + dia}`, repasos: 0, futuro: false })),
    );
    const ultimaSemana = mapa[HEATMAP_WEEKS - 1];
    if (!ultimaSemana) throw new Error('Falta la última semana');
    ultimaSemana[4] = { dia: '2026-11-27', repasos: 3, futuro: false };
    const vista = homeView({
      pendientes: 0, nuevas: 0, siguiente: null, puedeAprenderMas: false, onEmpezar: () => undefined, onAprenderMas: () => undefined,
      onDiccionario: () => undefined, racha: { dias: 3, mapa }, respaldo: null,
    });
    const racha = vista.querySelector('.mz-mapa:not(.mz-mapa--semana)') as HTMLElement;
    expect([...racha.querySelectorAll('.mz-mapa__dia')].map((n) => n.textContent)).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
    expect(racha.querySelectorAll('.mz-mapa__celda')).toHaveLength(HEATMAP_WEEKS * 7);
    expect(vista.querySelector('.mz-mapa__celda[data-nivel="1"]')).not.toBeNull();
    expect(racha.getAttribute('aria-label')).toBe('Racha de 3 días. 1 día con repasos en las últimas 13 semanas.');
    // Pedido del autor: la tarjeta semanal cubre la semana en curso, de lunes a viernes.
    const semana = vista.querySelector('.mz-mapa--semana') as HTMLElement;
    expect([...semana.querySelectorAll('.mz-mapa__dia')].map((n) => n.textContent)).toEqual(['L', 'M', 'M', 'J', 'V']);
    expect(semana.querySelectorAll('.mz-mapa__celda')).toHaveLength(5);
    expect(semana.getAttribute('aria-label')).toBe('Esta semana: 1 de 5 días con repasos.');
  });
});

// H-25 de la revisión del 2026-12-03: «Hola de nuevo» salía también la primera vez.
describe('saludo de Inicio (H-25)', () => {
  const base = { pendientes: 0, nuevas: 3, siguiente: null, puedeAprenderMas: false, onEmpezar: () => undefined, onAprenderMas: () => undefined, onDiccionario: () => undefined, racha: null, respaldo: null };
  const titulo = (vista: HTMLElement): string | null | undefined => vista.querySelector('h1')?.textContent;

  it('la primera vez, sin repasos, saluda sin «de nuevo»', () => {
    expect(titulo(homeView({ ...base, primeraVez: true }))).toBe('Hola');
  });

  it('con repasos ya hechos, «Hola de nuevo»', () => {
    expect(titulo(homeView({ ...base, primeraVez: false }))).toBe('Hola de nuevo');
  });
});
