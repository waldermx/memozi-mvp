import { describe, expect, it } from 'vitest';
import { asignarAudio, audioPackagePath, audioSourceUrl, parseAudioManifest, parseAudioRevision, revisarAudio } from '../../../content/scripts/lib/audio';

// ADR-0036: el manifiesto fija el SHA-256 de cada grabación; la revisión puede descartar una
// palabra, que entonces queda sin grabación (regla 4).
const SHA = 'a'.repeat(64);

describe('manifiesto de audio-cmn (ADR-0036)', () => {
  it('lee hanzi, SHA-256, bytes, duración y pico, e ignora comentarios', () => {
    const { entries, errors } = parseAudioManifest(`# cabecera\n爱|${SHA}|6000|720|-3.1\n`);
    expect(errors).toEqual([]);
    expect(entries.get('爱')).toEqual({ hanzi: '爱', sha256: SHA, bytes: 6000, duracionMs: 720, picoDb: -3.1 });
  });

  it('rechaza un hash mal formado y una palabra repetida', () => {
    expect(parseAudioManifest('爱|xyz|1|1|1').errors).toEqual(['audio-cmn.psv:1: línea mal formada']);
    expect(parseAudioManifest(`爱|${SHA}|1|1|1\n爱|${SHA}|1|1|1`).errors).toEqual(['audio-cmn.psv:2: 爱 repetido']);
  });

  it('la URL fija el commit y la carpeta 64k, y codifica el hanzi', () => {
    expect(audioSourceUrl('爱')).toBe('https://raw.githubusercontent.com/hugolpz/audio-cmn/f759a0f18f27690742957619e1248ed91e9b3f2c/64k/hsk/cmn-%E7%88%B1.mp3');
  });

  it('en el paquete, cada grabación se nombra por el número de la palabra', () => {
    expect(audioPackagePath(12)).toBe('audio/12.mp3');
  });
});

describe('revisión de las grabaciones (ADR-0036, regla 4)', () => {
  it('lee el veredicto y exige quién escuchó si no está pendiente', () => {
    const { revision, errors } = parseAudioRevision('的|partícula|pendiente|\n长|dos lecturas|descartar|autor\n好|dos lecturas|bien|');
    expect(revision.get('的')?.veredicto).toBe('pendiente');
    expect(revision.get('长')).toEqual({ hanzi: '长', motivo: 'dos lecturas', veredicto: 'descartar', escucho: 'autor' });
    expect(errors).toEqual(['audio-revision.psv:3: 好 tiene veredicto sin quién la escuchó']);
  });

  it('rechaza un veredicto desconocido', () => {
    expect(parseAudioRevision('的|x|quizá|').errors[0]).toMatch(/veredicto desconocido/);
  });

  it('la comprobación automática marca lo muy corto, lo muy largo y el silencio', () => {
    expect(revisarAudio({ caracteres: 1, duracionMs: 700, picoDb: -2 })).toBeNull();
    expect(revisarAudio({ caracteres: 1, duracionMs: 200, picoDb: -2 })).toMatch(/muy corto/);
    expect(revisarAudio({ caracteres: 1, duracionMs: 2000, picoDb: -2 })).toMatch(/muy largo/);
    expect(revisarAudio({ caracteres: 4, duracionMs: 4000, picoDb: -2 })).toBeNull();
    expect(revisarAudio({ caracteres: 2, duracionMs: 900, picoDb: -45 })).toMatch(/silencio/);
  });
});

describe('asignarAudio (ADR-0036)', () => {
  const manifest = parseAudioManifest(`爱|${SHA}|1|700|-2\n长|${SHA}|1|700|-2\n的|${SHA}|1|700|-2`).entries;
  const revision = parseAudioRevision('长|dos lecturas|descartar|autor\n的|partícula|pendiente|').revision;

  it('asigna la grabación por número; la descartada y la que falta quedan sin audio, la pendiente la conserva', () => {
    const words = [
      { number: 1, simplified: '爱' },
      { number: 2, simplified: '长' },
      { number: 3, simplified: '北京' },
      { number: 4, simplified: '的' },
    ];
    expect(asignarAudio(words, manifest, revision)).toEqual([
      { number: 1, hanzi: '爱', ruta: 'audio/1.mp3', sha256: SHA },
      { number: 4, hanzi: '的', ruta: 'audio/4.mp3', sha256: SHA },
    ]);
  });
});
