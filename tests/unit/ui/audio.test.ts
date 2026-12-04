// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { crearPronunciacion, crearReproductor, guardarAlSonar, urlDeAudio } from '../../../src/ui/audio';

// ADR-0036, regla 6: la grabación va primero y a velocidad normal; sin grabación, la voz local del
// sistema (ADR-0029); sin ninguna, nada. Si la grabación no se puede reproducir, cae a la voz.

const palabra = (audio?: string) => ({ simplified: '爱', level: 1 as const, ...(audio === undefined ? {} : { audio }) });

function dobles(p: { vozDisponible: boolean; falla?: boolean }) {
  const dichos: string[] = [];
  const reproducidos: string[] = [];
  const voz = { disponible: () => p.vozDisponible, decir: (t: string) => { dichos.push(t); } };
  const reproductor = {
    reproducir: (url: string) => {
      reproducidos.push(url);
      return p.falla === true ? Promise.reject(new Error('no se pudo')) : Promise.resolve();
    },
  };
  return { dichos, reproducidos, pronunciacion: crearPronunciacion({ voz, reproductor, base: '/' }) };
}

describe('urlDeAudio (ADR-0036)', () => {
  it('resuelve la ruta del paquete con la base y el nivel de la palabra', () => {
    expect(urlDeAudio('/memozi/', { level: 4, audio: 'audio/12.mp3' })).toBe('/memozi/content/hsk4/audio/12.mp3');
    expect(urlDeAudio('/', { level: 1 })).toBeNull();
  });
});

describe('pronunciación (ADR-0036)', () => {
  it('con grabación, la reproduce y no usa la voz', async () => {
    const d = dobles({ vozDisponible: true });
    expect(d.pronunciacion.fuente(palabra('audio/1.mp3'))).toBe('grabacion');
    await d.pronunciacion.decir(palabra('audio/1.mp3'));
    expect(d.reproducidos).toEqual(['/content/hsk1/audio/1.mp3']);
    expect(d.dichos).toEqual([]);
  });

  it('sin grabación, usa la voz local; sin voz, no hay fuente', async () => {
    const d = dobles({ vozDisponible: true });
    expect(d.pronunciacion.fuente(palabra())).toBe('voz');
    await d.pronunciacion.decir(palabra());
    expect(d.dichos).toEqual(['爱']);
    expect(dobles({ vozDisponible: false }).pronunciacion.fuente(palabra())).toBeNull();
  });

  it('si la grabación falla, cae a la voz local', async () => {
    const d = dobles({ vozDisponible: true, falla: true });
    await d.pronunciacion.decir(palabra('audio/1.mp3'));
    expect(d.dichos).toEqual(['爱']);
  });
});

describe('reproductor (ADR-0036)', () => {
  it('detiene la grabación anterior y reproduce a velocidad 1', async () => {
    const creados: { src: string; playbackRate: number; pause: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> }[] = [];
    const reproductor = crearReproductor((src) => {
      const a = { src, playbackRate: 0.5, pause: vi.fn(), play: vi.fn(() => Promise.resolve()) };
      creados.push(a);
      return a;
    });
    await reproductor.reproducir('/a.mp3');
    await reproductor.reproducir('/b.mp3');
    expect(creados.map((a) => a.src)).toEqual(['/a.mp3', '/b.mp3']);
    expect(creados[0]?.pause).toHaveBeenCalledOnce();
    expect(creados[1]?.playbackRate).toBe(1);
  });
});

describe('guardarAlSonar (ADR-0041, regla 2)', () => {
  function reproductorQueAnota() {
    const sonados: string[] = [];
    return { sonados, reproductor: { reproducir: (url: string) => { sonados.push(url); return Promise.resolve(); } } };
  }

  it('trae completa una grabación de HSK 4 a 6 antes de sonarla, para que el service worker la guarde', async () => {
    const { sonados, reproductor } = reproductorQueAnota();
    const traer = vi.fn((url: string) => Promise.resolve({ ok: url.length > 0 }));
    await guardarAlSonar(reproductor, traer).reproducir('/content/hsk5/audio/7.mp3');
    expect(traer).toHaveBeenCalledWith('/content/hsk5/audio/7.mp3');
    expect(sonados).toEqual(['/content/hsk5/audio/7.mp3']);
  });

  it('las de HSK 1 a 3 ya están en la precaché: suenan sin traerlas', async () => {
    const { sonados, reproductor } = reproductorQueAnota();
    const traer = vi.fn(() => Promise.resolve({ ok: true }));
    await guardarAlSonar(reproductor, traer).reproducir('/memozi/content/hsk1/audio/3.mp3');
    expect(traer).not.toHaveBeenCalled();
    expect(sonados).toEqual(['/memozi/content/hsk1/audio/3.mp3']);
  });

  it('sin conexión y sin guardar, falla sin sonar: la pronunciación cae a la voz del sistema', async () => {
    const { sonados, reproductor } = reproductorQueAnota();
    const sinRed = guardarAlSonar(reproductor, () => Promise.reject(new TypeError('Failed to fetch')));
    await expect(sinRed.reproducir('/content/hsk6/audio/1.mp3')).rejects.toThrow('Failed to fetch');
    const noEsta = guardarAlSonar(reproductor, () => Promise.resolve({ ok: false }));
    await expect(noEsta.reproducir('/content/hsk6/audio/1.mp3')).rejects.toThrow('/content/hsk6/audio/1.mp3');
    expect(sonados).toEqual([]);
  });
});
