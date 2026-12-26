// Python in the reader's browser via Pyodide, served from this site only (/runtime/pyodide/).
// Its CSP allows 'self' connections, so nothing reaches another server.
import {loadPyodide} from '/runtime/pyodide/pyodide.mjs'
import {runPython} from '/runtime/py-core.mjs'

const ready=loadPyodide({indexURL:'/runtime/pyodide/'})
self.onmessage=async event=>{
 try{
  const pyodide=await ready
  self.postMessage({type:'ready'})
  await runPython(pyodide,event.data?.code,text=>self.postMessage({type:'out',text}),text=>self.postMessage({type:'err',text}))
  self.postMessage({type:'done'})
 }catch(error){
  const text=String(error?.message??error).trim().split('\n').filter(Boolean)
  // Pyodide tracebacks are long; the last line names the error the reader needs.
  self.postMessage({type:'error',text:text.at(-1)??'Error'})
 }
}
