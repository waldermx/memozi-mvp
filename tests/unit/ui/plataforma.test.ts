import { describe, expect, it, vi } from 'vitest';
import { registrarServiceWorker } from '../../../src/ui/plataforma';

// ADR-0033: el APK no registra el service worker; la PWA sí (ADR-0014).
describe('service worker según la plataforma', () => {
  it('en la PWA registra /sw.js con alcance /', () => {
    const register = vi.fn(() => Promise.resolve({} as ServiceWorkerRegistration));
    registrarServiceWorker({ nativo: false, sw: { register } });
    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
  });

  it('dentro del APK no lo registra', () => {
    const register = vi.fn(() => Promise.resolve({} as ServiceWorkerRegistration));
    registrarServiceWorker({ nativo: true, sw: { register } });
    expect(register).not.toHaveBeenCalled();
  });

  it('sin service worker en el navegador no falla', () => {
    expect(() => { registrarServiceWorker({ nativo: false, sw: undefined }); }).not.toThrow();
  });
});
