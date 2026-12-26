import {useEffect,useRef} from 'react'
import {EditorView,basicSetup} from 'codemirror'
import {python} from '@codemirror/lang-python'
import {javascript} from '@codemirror/lang-javascript'

// Loaded on demand (React.lazy), so readers who never edit code never download the editor.
export default function CodeEditor({value,lang,label,onChange}:{value:string;lang:'python'|'javascript';label:string;onChange:(next:string)=>void}){
 const host=useRef<HTMLDivElement>(null)
 const change=useRef(onChange)
 useEffect(()=>{change.current=onChange},[onChange])
 useEffect(()=>{
  const view=new EditorView({parent:host.current!,doc:value,extensions:[
   basicSetup,lang==='python'?python():javascript(),
   EditorView.contentAttributes.of({'aria-label':label,dir:'ltr'}),
   EditorView.updateListener.of(update=>{if(update.docChanged)change.current(update.state.doc.toString())}),
  ]})
  view.focus()
  return ()=>view.destroy()
  // The editor owns the text after mount; resets remount it through a new key.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[lang])
 return <div ref={host} className="code-editor" dir="ltr"/>
}
