import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';

/**
 * 🛡️ AI-BOS ESLint Configuration
 *
 * Simplified configuration focusing on essential rules.
 * Type safety and advanced TypeScript features are handled by Cursor rules.
 *
 * JavaScript Policy:
 * - ✅ ALLOWED: Configuration files, ESLint plugins, build scripts
 * - ⚠️  WARNED: Application logic in JavaScript (encourage TypeScript migration)
 * - ❌ FORBIDDEN: Unsafe JavaScript patterns (eval, console, etc.)
 */

export default [
  // 🎯 WORKSPACE STANDARDIZATION - ALL PACKAGES INHERIT
  js.configs.recommended,
  {
    ignores: ['**/dist/**', '**/build/**', '**/node_modules/**', '**/.next/**', '**/coverage/**'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        project: './tsconfig.workspace.json',
        tsconfigRootDir: import.meta.dirname,
        ecmaVersion: 2022,
        sourceType: 'module',
      },
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        global: 'readonly',
        // Node.js globals
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        NodeRequire: 'readonly',
        NodeModule: 'readonly',
        NodeJS: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        fetch: 'readonly',
        React: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
    },
    rules: {
      // Essential rules only - Cursor handles advanced type safety
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-console': 'warn',
      '@typescript-eslint/prefer-const': 'error',
      '@typescript-eslint/no-var-requires': 'error',

      // Basic code quality
      'no-undef': 'error',
      'no-unused-vars': 'off', // Use TypeScript version
      'prefer-const': 'off', // Use TypeScript version
      'no-var': 'error',
      'no-console': 'off', // Use TypeScript version
      'no-debugger': 'error',
      'no-alert': 'error',
      'no-eval': 'error',
      'require-await': 'error',
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: {
      // Relaxed rules for tests
      '@typescript-eslint/no-console': 'off',
      'no-console': 'off',
    },
  },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        global: 'readonly',
        // Node.js globals
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        NodeRequire: 'readonly',
        NodeModule: 'readonly',
        NodeJS: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
      },
    },
    rules: {
      // Basic JavaScript rules - encourage TypeScript migration
      'no-console': 'warn',
      'no-debugger': 'error',
      'no-alert': 'error',
      'no-eval': 'error',
      'no-unused-vars': 'warn',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  prettier,
];
