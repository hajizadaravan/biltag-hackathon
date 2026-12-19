import { copyFile, mkdir } from 'node:fs/promises'

const output = new URL('../public/pyodide/', import.meta.url)
const runtime = new URL('../node_modules/pyodide/', import.meta.url)
await mkdir(output, { recursive: true })
for (const file of [
  'pyodide.js',
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'pyodide-lock.json',
  'python_stdlib.zip',
]) {
  await copyFile(new URL(file, runtime), new URL(file, output))
}
