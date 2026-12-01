import js from '@eslint/js';
import { transformSync } from 'esbuild';
import * as espree from 'espree';
import reactHooks from 'eslint-plugin-react-hooks';

const esbuildTsParser = {
  meta: {
    name: 'esbuild-ts-espree-parser',
    version: '1.0.0',
  },
  parseForESLint(code, options = {}) {
    const filePath = options.filePath || 'file.ts';
    const isTsx = filePath.endsWith('.tsx') || filePath.endsWith('.jsx');
    const transformed = transformSync(code, {
      loader: isTsx ? 'tsx' : 'ts',
      jsx: 'automatic',
      format: 'esm',
      target: 'es2022',
      sourcefile: filePath,
    });

    const ast = espree.parse(transformed.code, {
      ecmaVersion: 2022,
      sourceType: 'module',
      ecmaFeatures: { jsx: false },
      loc: true,
      range: true,
      tokens: true,
      comment: true,
    });

    return { ast };
  },
};

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.playwright-cli/**',
      'coverage/**',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: esbuildTsParser,
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        fetch: 'readonly',
        AbortController: 'readonly',
        URL: 'readonly',
        Blob: 'readonly',
        File: 'readonly',
        FileReader: 'readonly',
        Image: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLVideoElement: 'readonly',
        HTMLElement: 'readonly',
        HTMLDivElement: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        describe: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        jest: 'readonly',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      eqeqeq: ['error', 'always'],
      'prefer-const': 'warn',
    },
  },
];
