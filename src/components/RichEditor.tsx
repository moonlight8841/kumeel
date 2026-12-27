import {useEffect,useMemo,useRef} from 'react'
import {EditorContent,useEditor,useEditorState} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {Mark,mergeAttributes} from '@tiptap/core'
import Paragraph from '@tiptap/extension-paragraph'
import {docToMarkdown,markdownToHtml,safeHref,type Tone} from '../lib/rich-text'
import {englishText,useLocale} from '../lib/locale-ui'

// A visual editor whose output is the site's simple, safe text format (see rich-text.ts).
// Tools follow the site's identity: paragraph styles instead of free sizes, three identity tones
// instead of free colours. Loaded on demand, only in the admin panel and the member space.

const Tones=Mark.create({
 name:'tone',
 addAttributes(){return {tone:{default:'gold',parseHTML:el=>el.getAttribute('data-tone'),renderHTML:a=>({'data-tone':a.tone,class:`tone-${a.tone}`})}}},
 parseHTML(){return [{tag:'mark[data-tone]'}]},
 renderHTML({HTMLAttributes}){return ['mark',mergeAttributes(HTMLAttributes),0]},
})
// Paragraphs carry an optional style: a prominent lead or a small note.
const StyledParagraph=Paragraph.extend({
 addAttributes(){return {variant:{default:null,parseHTML:el=>el.getAttribute('data-variant'),renderHTML:a=>a.variant?{'data-variant':a.variant,class:`document-${a.variant}`}:{}}}},
})

type Style='p'|'h2'|'h3'|'h4'|'lead'|'note'
const styles:[Style,string][]=[['p','نص عادي'],['h2','عنوان رئيسي'],['h3','عنوان فرعي'],['h4','عنوان صغير'],['lead','مقدمة بارزة'],['note','حاشية صغيرة']]
const tones:[Tone,string][]=[['gold','ذهبي'],['olive','زيتوني'],['copper','نحاسي']]

export default function RichEditor({value,onChange,label,maxLength=50000,placeholder,disabled=false}:{value:string;onChange:(next:string)=>void;label:string;maxLength?:number;placeholder?:string;disabled?:boolean}){
 const locale=useLocale(),t=(ar:string)=>locale==='en'?englishText(ar):ar
 const change=useRef(onChange)
 useEffect(()=>{change.current=onChange},[onChange])
 const last=useRef(value)
 const extensions=useMemo(()=>[
  StarterKit.configure({paragraph:false,heading:{levels:[2,3,4]},code:false,codeBlock:false,strike:false,
   link:{openOnClick:false,autolink:false,isAllowedUri:url=>Boolean(safeHref(url))}}),
  StyledParagraph,Tones,
 ],[])
 const editor=useEditor({
  extensions,
  content:markdownToHtml(value),
  immediatelyRender:false,
  editorProps:{attributes:{'aria-label':label,'aria-multiline':'true',role:'textbox',class:'rich-editor-surface','data-placeholder':placeholder??''}},
  onUpdate:({editor})=>{const md=docToMarkdown(editor.getJSON());if(md.length>maxLength)return;last.current=md;change.current(md)},
 })
 useEffect(()=>{editor?.setEditable(!disabled)},[editor,disabled])
 // Outside changes (another draft opened, a reset) replace the content; our own edits do not.
 useEffect(()=>{if(editor&&value!==last.current){last.current=value;editor.commands.setContent(markdownToHtml(value),{emitUpdate:false})}},[editor,value])
 const state=useEditorState({editor,selector:({editor:e})=>e?{
  style:(e.isActive('heading',{level:2})?'h2':e.isActive('heading',{level:3})?'h3':e.isActive('heading',{level:4})?'h4':e.isActive('paragraph',{variant:'lead'})?'lead':e.isActive('paragraph',{variant:'note'})?'note':'p') as Style,
  bold:e.isActive('bold'),italic:e.isActive('italic'),underline:e.isActive('underline'),link:e.isActive('link'),
  bullet:e.isActive('bulletList'),ordered:e.isActive('orderedList'),quote:e.isActive('blockquote'),
  tone:(e.getAttributes('tone').tone as Tone|undefined)??null,
  words:e.getText().trim()?e.getText().trim().split(/\s+/).length:0,
  canUndo:e.can().undo(),canRedo:e.can().redo(),
 }:null})
 if(!editor||!state)return <div className="rich-editor is-loading" aria-busy="true">{t('جارٍ تجهيز المحرر…')}</div>
 const chain=()=>editor.chain().focus()
 function setStyle(s:Style){
  if(s==='h2'||s==='h3'||s==='h4')chain().setHeading({level:Number(s[1]) as 2|3|4}).run()
  else chain().setParagraph().updateAttributes('paragraph',{variant:s==='p'?null:s}).run()
 }
 function link(){
  if(state?.link){chain().unsetLink().run();return}
  const url=window.prompt('الرابط (يبدأ بـ https:// أو / لصفحة داخل الموقع):','https://')
  if(url===null)return
  const href=safeHref(url)
  if(!href){window.alert('الرابط غير مقبول. استخدم https:// أو مسارًا يبدأ بـ /');return}
  chain().extendMarkRange('link').setLink({href}).run()
 }
 const tool=(pressed:boolean,title:string,run:()=>void,text:string,cls='')=><button type="button" className={`rich-tool ${cls}`} aria-pressed={pressed} title={title} aria-label={title} onMouseDown={e=>e.preventDefault()} onClick={run}>{text}</button>
 return <div className={`rich-editor${disabled?' is-disabled':''}`}>
  <div className="rich-toolbar" role="toolbar" aria-label={t('أدوات الكتابة')} hidden={disabled}>
   <select aria-label={t('نمط الفقرة')} value={state.style} onChange={e=>setStyle(e.target.value as Style)}>{styles.map(([k,l])=><option key={k} value={k}>{t(l)}</option>)}</select>
   <span className="rich-group">
    {tool(state.bold,t('عريض'),()=>chain().toggleBold().run(),'B','is-bold')}
    {tool(state.italic,t('مائل'),()=>chain().toggleItalic().run(),'I','is-italic')}
    {tool(state.underline,t('تحته خط'),()=>chain().toggleUnderline().run(),'U','is-underline')}
   </span>
   <span className="rich-group">
    {tool(state.bullet,t('قائمة نقطية'),()=>chain().toggleBulletList().run(),'•≡')}
    {tool(state.ordered,t('قائمة مرقّمة'),()=>chain().toggleOrderedList().run(),'1.')}
    {tool(state.quote,t('اقتباس'),()=>chain().toggleBlockquote().run(),'❝')}
    {tool(false,t('فاصل'),()=>chain().setHorizontalRule().run(),'—')}
    {tool(state.link,t(state.link?'إزالة الرابط':'رابط'),link,'🔗')}
   </span>
   <span className="rich-group" aria-label="تمييز بلون">
    {tones.map(([k,l])=><button key={k} type="button" className={`rich-tool rich-tone tone-${k}`} aria-pressed={state.tone===k} title={t(`تمييز ${l}`)} aria-label={t(`تمييز ${l}`)} onMouseDown={e=>e.preventDefault()} onClick={()=>state.tone===k?chain().unsetMark('tone').run():chain().setMark('tone',{tone:k}).run()}>A</button>)}
   </span>
   <span className="rich-group">
    {tool(false,t('تراجع'),()=>chain().undo().run(),'↶')}
    {tool(false,t('إعادة'),()=>chain().redo().run(),'↷')}
   </span>
   <span className="rich-count" aria-live="polite">{locale==='en'?`${state.words} words`:`${state.words.toLocaleString('ar-SA')} كلمة`}</span>
  </div>
  <EditorContent editor={editor} className="document-body"/>
 </div>
}
