// Minimal ESLint flat-config. Focus is the security plugin —
// React-specific lint rules are intentionally NOT enabled (TS strict
// + the App smoke test already catch most React mistakes worth catching
// at this scale). Extend when the codebase grows.

import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import security from 'eslint-plugin-security';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'dist-electron/',
      'release/',
      'node_modules/',
      'build/icon.*',
      'build/THIRD-PARTY-*.txt',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  security.configs.recommended,
  {
    // Project-wide rule tuning.
    // Two security rules have famously high false-positive rates and don't
    // add real signal in a TypeScript codebase where index keys are
    // type-checked: any[i] flags every numeric loop, RANGES[field] flags
    // every keyof-constrained access. Disabling them keeps the rest of
    // the security ruleset (eval, child_process, regex, buffer, etc.)
    // actionable instead of drowning real findings in noise.
    rules: {
      'security/detect-object-injection': 'off',
      'security/detect-non-literal-fs-filename': 'off',
    },
  },
  {
    // Renderer TS/TSX runs in the browser
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.es2024 },
    },
  },
  {
    // Vitest globals for test files
    files: ['src/**/*.{test,spec}.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.es2024, ...globals.node } },
  },
  {
    // Electron main + preload + build scripts run in Node
    files: ['electron/**/*.cjs', 'build/**/*.cjs', '*.config.{js,ts}'],
    languageOptions: {
      globals: { ...globals.node },
      sourceType: 'commonjs',
    },
    rules: {
      // CommonJS Node scripts legitimately use require/module/__dirname
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
);
