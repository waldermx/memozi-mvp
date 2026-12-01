/**
 * Niveles HSK del contenido (RF-15). ADR-0041: los seis vienen desde la instalación; en la PWA, el
 * audio de HSK 4 a 6 se guarda la primera vez que suena.
 */

export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6;

export const ALL_LEVELS: readonly HskLevel[] = [1, 2, 3, 4, 5, 6];
