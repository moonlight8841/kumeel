import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import vm from 'node:vm'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const {parseDocument}=await server.ssrLoadModule('/src/lib/code-blocks.ts')
 const {render,initialContent,publicPaths}=await server.ssrLoadModule('/src/entry-server.tsx')
 const {runtimeHeaders}=await import('../worker/runtime-headers.mjs')

 await test('Code lab: fenced blocks survive blank lines and keep their language',()=>{
  const blocks=parseDocument('مقدمة\n\n```python\nx = 1\n\nprint(x)\n```\n\nخاتمة')
  assert.deepEqual(blocks,[{kind:'text',text:'مقدمة'},{kind:'code',lang:'python',code:'x = 1\n\nprint(x)'},{kind:'text',text:'خاتمة'}])
  assert.deepEqual(parseDocument('```js\nconsole.log(1)\n```'),[{kind:'code',lang:'javascript',code:'console.log(1)'}])
  assert.deepEqual(parseDocument('```\nplain\n```'),[{kind:'code',lang:'text',code:'plain'}],'Unknown languages display without running')
  assert.deepEqual(parseDocument('```python\nprint(1)'),[{kind:'code',lang:'python',code:'print(1)'}],'An unclosed fence runs to the end')
 })

 await test('Code lab: writings render code as left-to-right, runnable blocks',()=>{
  const content={...initialContent,writings:[{id:'code-test',title:'حلقة',category:'علوم',format:'markdown',text:'شرح\n\n```python\nfor i in range(3):\n    print(i < 2)\n```'},...initialContent.writings]}
  const html=render(content,'/writings/code-test')
  assert.match(html,/<pre[^>]*dir="ltr"/)
  assert.match(html,/data-lang="python"/)
  assert.ok(html.includes('print(i &lt; 2)'),'Code is escaped, never injected')
  assert.ok(html.includes('شغّل'))
 })

 await test('Code lab: the JavaScript runner captures output and errors in isolation',async()=>{
  const source=await readFile(new URL('../public/runtime/js-runner.js',import.meta.url),'utf8')
  const run=code=>new Promise(resolve=>{
   const messages=[];const self={postMessage:m=>{messages.push(m);if(m.type==='done'||m.type==='error')resolve(messages)}}
   vm.runInNewContext(source,{self,console:{},setTimeout,Promise})
   self.onmessage({data:{code}})
  })
  const ok=await run("console.log(1+1, 'أ'); console.log({a:1})")
  assert.deepEqual(ok.filter(m=>m.type==='out').map(m=>m.text),['2 أ','{"a":1}'])
  assert.equal(ok.at(-1).type,'done')
  const bad=await run('throw new Error("خطأ")')
  assert.equal(bad.at(-1).type,'error');assert.match(bad.at(-1).text,/خطأ/)
 })

 await test('Code lab: Python runs locally with captured output',async()=>{
  const {loadPyodide}=await import('pyodide')
  const {runPython}=await import('../public/runtime/py-core.mjs')
  const pyodide=await loadPyodide()
  const out=[];await runPython(pyodide,'for i in range(3):\n    print(i * 2)',text=>out.push(text))
  assert.deepEqual(out,['0','2','4'])
  const err=[];await assert.rejects(runPython(pyodide,'1/0',t=>err.push(t)),/ZeroDivisionError/)
 })

 await test('Code lab: runtimes get their own narrow security policy',()=>{
  const js=runtimeHeaders('/runtime/js-runner.js')
  assert.match(js,/connect-src 'none'/);assert.match(js,/'unsafe-eval'/)
  const py=runtimeHeaders('/runtime/py-runner.mjs')
  assert.match(py,/'wasm-unsafe-eval'/);assert.match(py,/connect-src 'self'/);assert.doesNotMatch(py,/https?:/,'Python never reaches another site')
  assert.equal(runtimeHeaders('/'),null)
  assert.equal(runtimeHeaders('/runtimex/js-runner.js'),null)
 })

 await test('Code lab: the lab page is public in both editions',()=>{
  const paths=publicPaths(initialContent)
  assert.ok(paths.includes('/lab'));assert.ok(paths.includes('/en/lab'))
  const html=render(initialContent,'/lab')
  assert.ok(html.includes('مختبر'));assert.match(html,/data-lang="python"/)
 })

 await test('Code lab: the admin notebook can insert a code block',async()=>{
  const editor=await readFile(new URL('../src/components/NotebookEditor.tsx',import.meta.url),'utf8')
  assert.ok(editor.includes("'```python"),'Notebook toolbar inserts a Python block')
 })

 await test('Code lab: Python is self-hosted in the build',async()=>{
  for(const file of ['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']){
   const info=await stat(new URL(`../dist/runtime/pyodide/${file}`,import.meta.url)).catch(()=>null)
   assert.ok(info?.size>0,`dist/runtime/pyodide/${file} missing — run npm run build`)
   assert.ok(info.size<25*1024*1024,`${file} exceeds the Workers asset limit`)
  }
 })
}finally{await server.close()}
