import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // design/penpot/exportar.js es el cuerpo de una función que ejecuta Penpot, no un módulo.
  { ignores: ['dist', 'coverage', 'node_modules', 'test-results', 'playwright-report', 'public/content', 'design/penpot/exportar.js', 'android'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/restrict-template-expressions': 'off',
    },
  },
  {
    // El núcleo no depende de nada del entorno: ni DOM ni Node.
    files: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
    languageOptions: { globals: {} },
  },
]);
