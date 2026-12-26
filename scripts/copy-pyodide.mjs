// Self-host Pyodide (Python in the browser) so readers' browsers never contact a third-party CDN.
// Only the core runtime ships; extra packages are not bundled.
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
const source=new URL('../node_modules/pyodide/',import.meta.url)
const target=new URL('../dist/runtime/pyodide/',import.meta.url)
const files=['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']
await mkdir(target,{recursive:true})
for(const file of files)await copyFile(new URL(file,source),new URL(file,target))
const {version}=JSON.parse(await readFile(new URL('package.json',source),'utf8'))
await writeFile(new URL('NOTICE.txt',target),`Pyodide ${version} — Mozilla Public License 2.0. Source: https://github.com/pyodide/pyodide\n`)
console.log(`Pyodide ${version} copied to dist/runtime/pyodide (${files.length} files).`)
