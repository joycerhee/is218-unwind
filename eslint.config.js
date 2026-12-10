// Lint rules: catch common mistakes (unused variables, undefined names, etc.).
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/', 'test-results/', 'playwright-report/', 'docs/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'test/**/*.js', 'scripts/**/*.js', '*.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  // Browser tests run some code inside the page (page.evaluate), so allow browser names there.
  { files: ['test/e2e/**/*.js'], languageOptions: { globals: { ...globals.browser } } },
  {
    files: ['public/js/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.browser,
        module: 'readonly',
        Api: 'writable', showMsg: 'writable', requireUser: 'writable', drawTopBar: 'writable',
        GAME_NAMES: 'writable', scoreText: 'writable', Games: 'writable',
        drawStressChart: 'writable', drawRoundChart: 'writable', escapeText: 'writable',
        savePendingRounds: 'writable',
      },
    },
    rules: { 'no-unused-vars': 'off', 'no-redeclare': 'off' },
  },
];
