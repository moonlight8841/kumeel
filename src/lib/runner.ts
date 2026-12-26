// Sends a reader's code to an isolated runtime worker (public/runtime/) and streams its output back.
// Workers are terminated on timeout, which is the only reliable way to stop an infinite loop.
export type RunEvent={type:'out'|'err'|'error'|'done'|'ready'|'timeout';text?:string}
type Lang='python'|'javascript'

const JS_TIMEOUT=5000,PY_LOAD_TIMEOUT=90000,PY_RUN_TIMEOUT=15000
let python:Worker|null=null,pythonReady=false
const pythonWorker=()=>python??=new Worker('/runtime/py-runner.mjs',{type:'module'})
function resetPython(){python?.terminate();python=null;pythonReady=false}

export function runCode(lang:Lang,code:string,emit:(event:RunEvent)=>void):()=>void{
 const worker=lang==='python'?pythonWorker():new Worker('/runtime/js-runner.js')
 let finished=false,timer=0
 const arm=(ms:number)=>{clearTimeout(timer);timer=window.setTimeout(()=>finish({type:'timeout'},true),ms)}
 const finish=(event:RunEvent,kill=false)=>{
  if(finished)return
  finished=true;clearTimeout(timer);worker.onmessage=null;worker.onerror=null;emit(event)
  if(lang==='javascript')worker.terminate()
  else if(kill)resetPython()
 }
 worker.onmessage=({data}:MessageEvent<RunEvent>)=>{
  if(data.type==='ready'){if(!pythonReady){pythonReady=true;emit(data)}arm(PY_RUN_TIMEOUT);return}
  if(data.type==='done'||data.type==='error')finish(data)
  else emit(data)
 }
 worker.onerror=()=>finish({type:'error',text:'تعذّر تشغيل البيئة.'},true)
 arm(lang==='python'?(pythonReady?PY_RUN_TIMEOUT:PY_LOAD_TIMEOUT):JS_TIMEOUT)
 worker.postMessage({code})
 return ()=>finish({type:'error',text:'أُوقف التشغيل.'},true)
}
