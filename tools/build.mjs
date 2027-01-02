/** src → deploy/index.html 한 파일. file://로 바로 열린다. */
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { letteringCss } from './font-face.mjs';

const { outputFiles } = await build({
  entryPoints: ['src/app/main.ts'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
});
/** 뒤의 것이 앞의 것을 덮으므로 순서가 뜻이 있다. */
const STYLES = [
  'base',
  'hud',
  'note',
  'practice',
  'loadout',
  'screens',
  'cards',
  'title',
  'cover',
  'menus',
  'select',
  'owned',
  'options',
  'book',
  'penned',
  'boil',
  'touch',
];
const [template, ...styles] = await Promise.all(
  ['src/app/index.html', ...STYLES.map((name) => `src/ui/${name}.css`)].map((path) =>
    readFile(path, 'utf8'),
  ),
);

const lettering = await letteringCss();

/** 글 안의 $&나 </script>가 HTML을 깨지 않게 함수로 끼워 넣는다. */
const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = template
  .replace('/*STYLE*/', () => [...styles, lettering].join('\n'))
  .replace('/*SCRIPT*/', () => script);

await mkdir('deploy', { recursive: true });
await writeFile('deploy/index.html', html);
console.log(`deploy/index.html ${(html.length / 1024).toFixed(0)}KB`);
