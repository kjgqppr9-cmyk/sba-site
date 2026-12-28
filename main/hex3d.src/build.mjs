import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const license = (await readFile('node_modules/three/LICENSE', 'utf8')).trim()
const { outputFiles: [result] } = await build({
  entryPoints: ['index.js'],
  outfile: '../hex3d.js',
  write: false,
  bundle: true,
  minify: true,
  charset: 'utf8',
  format: 'iife',
  target: 'es2020',
  legalComments: 'inline',
  banner: { js: '/*! three.js\n' + license + '\n*/' }
})
// three.js 내장 셰이더에 있는 줄 끝의 공백만 정리한다.
const bundle = Buffer.from(result.text.replace(/[ \t]+(?=\r?\n)/g, ''))
const bytes = gzipSync(bundle).byteLength
console.log('묶음', bundle.length, '바이트 · gzip', bytes, '바이트')
if (bytes > 260000) throw new Error('260 KB 한도를 넘었습니다.')
await writeFile(result.path, bundle)
