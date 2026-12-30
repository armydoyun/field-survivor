import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** 이 폴더에서 import하면 안 되는 폴더들. 의존 방향: data ← sim ← (render, ui, audio) ← app */
function layer(folder, forbidden) {
  return {
    files: [`src/${folder}/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: forbidden.map((name) => ({
            group: [`**/${name}/**`],
            message: `${folder}는 ${name}를 import하지 않는다(ARCHITECTURE.md 3절).`,
          })),
        },
      ],
    },
  };
}

export default tseslint.config(
  { ignores: ['deploy/**', 'node_modules/**', 'test-results/**'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      'max-statements-per-line': ['error', { max: 1 }],
      'max-lines': ['error', { max: 300 }],
      eqeqeq: 'error',
      curly: ['error', 'multi-line'],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  { files: ['src/**/*.ts'], rules: { 'max-lines-per-function': ['error', { max: 70 }] } },
  { files: ['tools/**/*.mjs'], languageOptions: { globals: { ...globals.node } } },
  // page.evaluate 안쪽은 브라우저에서 돈다.
  {
    files: ['tools/play-check.mjs', 'tools/first-minute.mjs'],
    languageOptions: {
      globals: { document: 'readonly', window: 'readonly', requestAnimationFrame: 'readonly' },
    },
  },
  layer('data', ['sim', 'render', 'ui', 'audio', 'app']),
  layer('sim', ['render', 'ui', 'audio', 'app']),
  layer('render', ['ui', 'audio', 'app']),
  layer('ui', ['render', 'audio', 'app']),
  layer('audio', ['render', 'ui', 'app']),
  {
    // 결정성: sim의 난수는 state.rng, 시간은 state.time만 쓴다. 수치는 data/에 둔다.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'state.rng를 쓴다.' },
        { object: 'Date', property: 'now', message: 'state.time을 쓴다.' },
        { object: 'performance', property: 'now', message: 'state.time을 쓴다.' },
      ],
      '@typescript-eslint/no-magic-numbers': [
        'error',
        { ignore: [-1, 0, 1, 2], ignoreTypeIndexes: true, ignoreNumericLiteralTypes: true },
      ],
    },
  },
);
