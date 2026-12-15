import tseslint from 'typescript-eslint';

export default tseslint.config(
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        project: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // The verifier core must stay free of AADM's domain so it can move into
    // its own package. Only src/verification/aadm (the adapter) may import it.
    files: ['src/verification/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/domain/**', '**/shared/**', '**/verification/aadm/**', '../aadm/**'],
              message: 'The verification core may not import AADM code. Translate in src/verification/aadm instead.',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ['dist/', 'node_modules/'],
  },
);
