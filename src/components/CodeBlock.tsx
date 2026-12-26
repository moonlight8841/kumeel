import {Suspense,lazy,useEffect,useRef,useState} from 'react'
import {L} from '../lib/locale-ui'
import {runnable,type CodeLang} from '../lib/code-blocks'
import type {RunEvent} from '../lib/runner'

const CodeEditor=lazy(()=>import('./CodeEditor'))
const names:Record<CodeLang,string>={python:'Python',javascript:'JavaScript',text:'نص'}
type Line={kind:'out'|'err';text:string}

// A code example the reader can edit and run. Code text is rendered with plain <pre>/<code>,
// never through L.*, so Arabic strings inside code are not "translated" in the English edition.
export function CodeBlock({lang,code:original,storageKey}:{lang:CodeLang;code:string;storageKey?:string}){
 const [code,setCode]=useState(original),[editing,setEditing]=useState(false),[version,setVersion]=useState(0)
 const [lines,setLines]=useState<Line[]>([]),[status,setStatus]=useState(''),[running,setRunning]=useState(false)
 const stop=useRef<(()=>void)|null>(null)
 useEffect(()=>{if(!storageKey)return;try{const saved=localStorage.getItem(storageKey);if(saved!==null)setCode(saved)}catch{/* Storage is optional. */}},[storageKey])
 useEffect(()=>()=>stop.current?.(),[])
 function update(next:string){setCode(next);if(storageKey)try{localStorage.setItem(storageKey,next)}catch{/* Storage is optional. */}}
 async function run(){
  if(!runnable(lang)||running)return
  setRunning(true);setLines([]);setStatus(lang==='python'?'جارٍ تجهيز Python… قد يستغرق ذلك لحظات في المرة الأولى.':'جارٍ التشغيل…')
  const {runCode}=await import('../lib/runner')
  stop.current=runCode(lang as 'python'|'javascript',code,(event:RunEvent)=>{
   if(event.type==='ready')setStatus('جارٍ التشغيل…')
   else if(event.type==='out'||event.type==='err')setLines(prev=>[...prev.slice(-199),{kind:event.type as Line['kind'],text:event.text??''}])
   else{
    setRunning(false);stop.current=null
    setStatus(event.type==='done'?'انتهى التشغيل.':event.type==='timeout'?'توقّف التشغيل لأنه استغرق وقتًا طويلًا. هل في الكود حلقة لا تنتهي؟':'')
    if(event.type==='error')setLines(prev=>[...prev,{kind:'err',text:event.text??''}])
   }
  })
 }
 function reset(){update(original);setVersion(v=>v+1);setLines([]);setStatus('')}
 const plain=<pre className="code-source" dir="ltr"><code>{code}</code></pre>
 return <L.figure className="code-block" data-lang={lang}>
  <L.figcaption className="code-head"><L.span className="code-lang">{names[lang]}</L.span>{runnable(lang)&&<L.div className="code-actions">
   <L.button type="button" className="primary" disabled={running} onClick={run}>{running?'يعمل…':'شغّل ▶'}</L.button>
   {running&&<L.button type="button" onClick={()=>stop.current?.()}>أوقف</L.button>}
   <L.button type="button" aria-pressed={editing} onClick={()=>setEditing(!editing)}>{editing?'أغلق المحرر':'عدّل'}</L.button>
   {code!==original&&<L.button type="button" onClick={reset}>أعد الأصل</L.button>}
  </L.div>}</L.figcaption>
  {editing&&runnable(lang)?<Suspense fallback={plain}><CodeEditor key={version} value={code} lang={lang as 'python'|'javascript'} label={`محرر ${names[lang]}`} onChange={update}/></Suspense>:plain}
  {(lines.length>0||status)&&<L.div className="code-output" role="status" aria-live="polite">
   {lines.length>0&&<pre dir="ltr">{lines.map((line,i)=><span key={i} className={line.kind==='err'?'is-error':undefined}>{line.text}{'\n'}</span>)}</pre>}
   {status&&<L.p className="code-status">{status}</L.p>}
  </L.div>}
 </L.figure>
}
