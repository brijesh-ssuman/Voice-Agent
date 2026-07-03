module.exports = {
  root: true,
  ignorePatterns: ['dist', 'build', 'coverage', 'node_modules'],
  env: {
    browser: true,
    node: true,
    es2022: true,
  },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: ['./server/tsconfig.json', './client/tsconfig.json'],
    tsconfigRootDir: __dirname,
  },
  plugins: ['@typescript-eslint', 'react-hooks', 'react-refresh'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended-type-checked',
    'plugin:react-hooks/recommended',
    'prettier',
  ],
  overrides: [
    {
      files: ['client/**/*.{ts,tsx}'],
      env: { browser: true },
      rules: {
        'react-refresh/only-export-components': 'warn',
      },
    },
    {
      files: ['server/**/*.{ts,tsx}'],
      env: { node: true },
    },
  ],
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/consistent-type-imports': 'error',
  },
};