/** src → deploy/index.html 한 파일. file://로 바로 열린다. */
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const { outputFiles } = await build({
  entryPoints: ['src/app/main.ts'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
});
const [template, style] = await Promise.all([
  readFile('src/app/index.html', 'utf8'),
  readFile('src/ui/style.css', 'utf8'),
]);

/** 글 안의 $&나 </script>가 HTML을 깨지 않게 함수로 끼워 넣는다. */
const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = template.replace('/*STYLE*/', () => style).replace('/*SCRIPT*/', () => script);

await mkdir('deploy', { recursive: true });
await writeFile('deploy/index.html', html);
console.log(`deploy/index.html ${(html.length / 1024).toFixed(0)}KB`);
