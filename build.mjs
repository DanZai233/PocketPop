import { build } from 'esbuild'
import fs from 'node:fs'
const app = await build({
  entryPoints: ['main.jsx'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  outfile: 'bundle.js',
  loader: { '.woff2': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
})
const css = app.outputFiles.find((f) => f.path.endsWith('.css')).text
const js = app.outputFiles.find((f) => f.path.endsWith('.js')).text
const license = [
  '@fontsource-variable/space-grotesk',
  '@fontsource-variable/nunito',
  'react',
  'react-dom',
  'lucide-react',
  'scheduler',
  'midi-file',
]
  .map(
    (dir) =>
      dir +
      '\n' +
      fs.readFileSync('node_modules/' + dir + (dir === 'midi-file' ? '/LICENSE.md' : '/LICENSE'), 'utf8'),
  )
  .join('\n\n')
  .replaceAll('--', '—')
const icon =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#11b6ab"/><path d="M9 16v10m7-17v22m8-18v14m7-11v7" stroke="white" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="9" r="4" fill="#ff7dab"/></svg>',
  )
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/index.html',
  `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>PocketPop · 口袋音乐键盘</title><meta name="description" content="轻触琴键，切换音色与键盘皮肤，导入 MIDI 跟着光圈练习。"><link rel="icon" href="${icon}"><style>${css}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body><!-- ${license} --></html>`,
)
// Same UI for local file:// use and for the same-origin Worker API.
const html = fs.readFileSync('dist/index.html', 'utf8')
fs.mkdirSync('dist/.openai', { recursive: true })
if (fs.existsSync('.openai/hosting.json'))
  fs.copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json')
else fs.writeFileSync('dist/.openai/hosting.json', '{}')
await build({
  entryPoints: ['worker.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  outfile: 'dist/server/index.js',
  define: { __APP_HTML__: JSON.stringify(html) },
})
fs.mkdirSync('standalone', { recursive: true })
fs.renameSync('dist/index.html', 'standalone/PocketPop.html')

// Separate command-line tool for SSH administrators, outside the website bundle.
await build({
  entryPoints: ['scripts/publish-midi.mjs'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: 'standalone/publish-midi.mjs',
})
