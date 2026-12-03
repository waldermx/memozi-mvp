import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts', 'tests/architecture/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      // El umbral rige el dominio y la aplicación. Los adaptadores y la UI se reportan aparte, sin
      // umbral, con `npm run test:coverage:capas` (H-26); la UI la cubren sobre todo las pruebas E2E.
      include: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
      thresholds: { lines: 90, functions: 90, statements: 90 },
    },
  },
});
