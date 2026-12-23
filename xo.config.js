/** @type {import('xo').FlatXoConfig} */
const xoConfig = [
  {
    ignores: [
      'vite.config.js',
      '.dependency-cruiser.cjs',
      'src/vite-env.d.ts',
      'src/classes/sfx.ts',
    ],
  },
  {
    space: true,
    // Formatting is done by Prettier (see .prettierrc.cjs), XO only turns off the rules that conflict with it
    prettier: 'compat',
  },
  {
    // Rules that do not fit the code style of this project
    rules: {
      '@stylistic/no-mixed-operators': 'off',
      'n/file-extension-in-import': 'off',
      curly: 'off',
      'capitalized-comments': 'off',
      'jsdoc/require-asterisk-prefix': 'off',
      'jsdoc/no-types': 'off',
      'jsdoc/tag-lines': 'off',
      'unicorn/prefer-global-this': 'off',
      'unicorn/consistent-boolean-name': 'off',
      'unicorn/prefer-class-fields': 'off',
      'unicorn/single-line-block-comment-style': 'off',
      'unicorn/consistent-class-member-order': 'off',
      'unicorn/prefer-early-return': 'off',
      'unicorn/prefer-continue': 'off',
      'unicorn/prefer-else-if': 'off',
      'unicorn/prefer-ternary': 'off',
      'unicorn/prefer-includes-over-repeated-comparisons': 'off',
      'unicorn/prefer-dom-node-html-methods': 'off',
      'unicorn/prefer-dom-node-replace-children': 'off',
      'unicorn/max-nested-calls': 'off',
      'require-unicode-regexp': 'off',
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/strict-boolean-expressions': 'off',
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'variable',
          format: ['camelCase', 'UPPER_CASE'],
        },
      ],
    },
  },
  {
    files: ['package.json'],
    rules: {
      'package-json/require-engines': 'off',
      'package-json/sort-properties': 'off',
    },
  },
  {
    files: ['**/*.html'],
    rules: {
      '@html-eslint/sort-attrs': 'off',
      '@html-eslint/head-order': 'off',
      '@html-eslint/require-open-graph-protocol': 'off',
    },
  },
];

export default xoConfig;
