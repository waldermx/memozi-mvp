# ADR-0027. Política de seguridad de contenido en index.html

- **Estado:** Aceptada por el autor (2026-11-30, al revisar los ADR después del sprint 5)
- **Fecha:** 2026-11-30 (sprint 4)

## Contexto
RNF-11 pide una «política de seguridad de contenido sin terceros» y que las definiciones se inserten como texto. La interfaz ya construía el DOM solo con `textContent` (`src/ui/dom.ts`), pero no había política ni una prueba de inyección. La trazabilidad dejaba las dos cosas para el sprint 4.

## Decisión
1. La política va en un `<meta http-equiv="Content-Security-Policy">` de `index.html`. Así rige igual en Netlify, en la PWA instalada y en el APK de Capacitor, que no leen las mismas cabeceras:

   `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`

2. **Sin `'unsafe-inline'` ni `'unsafe-eval'`.** Los estilos que cambian en tiempo de ejecución (la barra de progreso, el hueco del mensaje, Hanzi Writer) usan propiedades de CSSOM, que la política no bloquea.
3. **`data:` en `font-src`.** Vite incrusta como `data:` las fuentes recortadas de menos de 4 KB. No salen del origen ni hacen peticiones. La E2E lo detectó como violación antes de admitirlo.
4. **Pruebas.**
   - `tests/integration/csp.test.ts` exige la política y que ninguna directiva nombre a un tercero.
   - `tests/unit/ui/inyeccion.test.ts` pinta marcado malicioso en el diccionario, la ficha y el resumen, y comprueba que queda como texto.
   - `sin-conexion.spec.ts` recorre una sesión con el diálogo del diccionario y exige cero eventos `securitypolicyviolation`.

## Alternativas descartadas
- **Solo una cabecera de Netlify.** No llega a la PWA instalada sin red ni al APK.
- **Sacar las fuentes pequeñas del CSS** (`assetsInlineLimit`). Agrega peticiones sin ganar seguridad.

## Consecuencias
- `frame-ancestors` no funciona en un `<meta>`: la protección contra incrustación va como cabecera de Netlify con el sitio (HU-17, sprint 7).
- Cualquier recurso de un tercero que se agregue por error falla en la E2E antes de llegar a `main`.

## Revisión: el servidor de desarrollo (2026-11-30)
El autor notó que con `npm run dev` la app se veía sin estilos. La causa fue que este ADR solo pensó en la compilación final:
- En producción, Vite emite el CSS como archivo (`/assets/*.css`), que cumple `style-src 'self'`.
- En desarrollo, Vite lo inyecta como `<style>` en línea desde JS para recargarlo en caliente, y la política lo bloquea («Refused to apply inline style…»).

Las E2E no lo detectaron porque corren contra `vite preview`, es decir, contra la compilación.

**Decisión:** un plugin de Vite (`scripts/vite/csp-desarrollo.ts`, `apply: 'serve'`) agrega `'unsafe-inline'` a `style-src` solo en `vite serve`. La compilación conserva la política estricta, y los scripts siguen sin código en línea en los dos casos. `tests/integration/csp-desarrollo.test.ts` exige que el único cambio sea ese.
