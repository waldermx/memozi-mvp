import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Release 0.1.0-alpha.1 (2026-12-05): la versión vive en package.json; el APK la lee de ahí
// (android/app/build.gradle) y el CHANGELOG y las notas de release la nombran igual.
const raiz = join(import.meta.dirname, '..', '..');
const leerJson = (archivo: string): Record<string, unknown> => JSON.parse(readFileSync(join(raiz, archivo), 'utf8')) as Record<string, unknown>;
const paquete = leerJson('package.json');
const lock = leerJson('package-lock.json');
const version = String(paquete.version);

describe('versión de la app', () => {
  it('es la versión alpha 0.1.0-alpha.1 (SemVer con prelanzamiento)', () => {
    expect(version).toBe('0.1.0-alpha.1');
  });

  it('package-lock.json dice la misma versión', () => {
    expect(lock.version).toBe(version);
    const raizLock = (lock.packages as Record<string, { version?: string }>)[''];
    expect(raizLock?.version).toBe(version);
  });

  it('el APK toma la versión de package.json', () => {
    const gradle = readFileSync(join(raiz, 'android', 'app', 'build.gradle'), 'utf8');
    expect(gradle).toMatch(/versionName paquete\.version/u);
  });

  it('el CHANGELOG tiene su sección y las notas de release existen', () => {
    const changelog = readFileSync(join(raiz, 'CHANGELOG.md'), 'utf8');
    expect(changelog).toContain(`## [${version}] - `);
    expect(existsSync(join(raiz, 'docs', `release-${version}.md`))).toBe(true);
  });
});
