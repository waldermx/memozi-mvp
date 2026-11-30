import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findViolations } from './dependency-rule';

// RNF-07 y ADR-0003: el dominio y los casos de uso no dependen de la interfaz,
// de los adaptadores ni de librerías externas. La regla se comprueba en cada prueba.
// Espec. §4.2, Figura 6: la interfaz (con el lienzo que envuelve Hanzi Writer) depende de los
// casos de uso; los adaptadores de salida implementan puertos. Solo src/main.ts conoce ambos lados.
const ROOT = join(import.meta.dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith('.ts') ? [path] : [];
  });
}

describe('regla de dependencias', () => {
  it('detecta que el dominio importa una librería externa', () => {
    const v = findViolations('src/domain/card.ts', "import { fsrs } from 'ts-fsrs';");
    expect(v).toHaveLength(1);
  });

  it('detecta que el dominio importa la capa de aplicación', () => {
    const v = findViolations('src/domain/queue.ts', "import type { Scheduler } from '../application/ports';");
    expect(v).toHaveLength(1);
  });

  it('detecta que la aplicación importa un adaptador', () => {
    const v = findViolations('src/application/replay.ts', "import { x } from '../adapters/scheduling/ts-fsrs-scheduler';");
    expect(v).toHaveLength(1);
  });

  it('detecta que la aplicación importa la interfaz', () => {
    const v = findViolations('src/application/session.ts', "import { App } from '../ui/App';");
    expect(v).toHaveLength(1);
  });

  it('permite que la aplicación use el dominio y sus propios puertos', () => {
    expect(findViolations('src/application/replay.ts', "import type { Review } from '../domain/review';")).toEqual([]);
    expect(findViolations('src/application/replay.ts', "import type { Scheduler } from './ports';")).toEqual([]);
  });

  it('detecta que la interfaz importa un adaptador de salida (Figura 6)', () => {
    const v = findViolations('src/ui/app.ts', "import { openProgressStore } from '../adapters/storage/indexeddb-progress';");
    expect(v).toHaveLength(1);
  });

  it('detecta que un adaptador de salida importa la interfaz (Figura 6)', () => {
    const v = findViolations('src/adapters/storage/x.ts', "import { h } from '../../ui/dom';");
    expect(v).toHaveLength(1);
  });

  it('permite que la interfaz use casos de uso, dominio, textos y librerías de interfaz', () => {
    const source = [
      "import { prepareSession } from '../application/study';",
      "import type { Review } from '../domain/review';",
      "import { es } from '../i18n/es';",
      "import HanziWriter from 'hanzi-writer';",
    ].join('\n');
    expect(findViolations('src/ui/app.ts', source)).toEqual([]);
  });

  it('el código real de src (salvo la composición en main.ts) no viola la regla', () => {
    const files = sourceFiles(join(ROOT, 'src')).filter((f) => !f.endsWith(join('src', 'main.ts')));
    expect(files.length).toBeGreaterThan(0);
    const violations = files.flatMap((file) => {
      const rel = relative(ROOT, file);
      return findViolations(rel, readFileSync(file, 'utf8'));
    });
    expect(violations).toEqual([]);
  });
});
