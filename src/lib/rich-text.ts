// The site's rich writing format, produced only by the visual editor (RichEditor).
// Rich texts start with RICH_MARK (an invisible character). Everything published before the
// editor has no mark and keeps its old rendering exactly (see TextDocument), so old texts never
// change meaning. Nothing here produces HTML from user text except the *ToHtml helpers, which escape.
//
// Blocks (separated by a blank line): "## " "### " "#### " headings, "- " list, "N. " numbered,
// "> " quote, "---" separator, "^^ " prominent lead, ".. " small note; other lines are paragraphs.
// Inline: **bold**, ''italic'', __underline__, ==gold==, =+olive+=, =~copper~=, [text](link).
// A backslash makes the next character literal.

export const RICH_MARK='⁣'
export const isRich=(text:string)=>text.startsWith(RICH_MARK)
const body=(text:string)=>isRich(text)?text.slice(RICH_MARK.length):text

export type Tone='gold'|'olive'|'copper'
export type Span={text:string;bold?:true;italic?:true;underline?:true;tone?:Tone;link?:string}
type Marks=Omit<Span,'text'>
type Pair={open:string;close:string;apply:(m:Marks)=>Marks}

const pairs:Pair[]=[
 {open:'**',close:'**',apply:m=>({...m,bold:true})},
 {open:"''",close:"''",apply:m=>({...m,italic:true})},
 {open:'__',close:'__',apply:m=>({...m,underline:true})},
 {open:'==',close:'==',apply:m=>({...m,tone:'gold'})},
 {open:'=+',close:'+=',apply:m=>({...m,tone:'olive'})},
 {open:'=~',close:'~=',apply:m=>({...m,tone:'copper'})},
]

// Only secure web links and links inside the site. A backslash is refused anywhere, because
// browsers treat "/\host" as "//host" (another site).
export function safeHref(href:string):string|null{
 const h=href.trim()
 if(h.length>2000||h.includes('\\'))return null
 if(/^https:\/\/[^\s<>"']+$/i.test(h))return h
 if(/^\/(?!\/)[^\s<>"']*$/.test(h))return h
 return null
}

// Linear-time inline parsing: for every closer token, the next unescaped occurrence at each
// position is computed once, so no input can make the parser rescan the same text repeatedly.
function inlineIndex(src:string){
 const escaped=new Uint8Array(src.length)
 for(let i=0;i<src.length;i++)if(src[i]==='\\'&&!escaped[i]&&i+1<src.length)escaped[i+1]=1
 const nexts=new Map<string,Int32Array>()
 const next=(tok:string)=>{
  let arr=nexts.get(tok)
  if(!arr){
   arr=new Int32Array(src.length+1).fill(-1)
   for(let i=src.length-tok.length;i>=0;i--)arr[i]=src.startsWith(tok,i)&&!escaped[i]?i:arr[i+1]
   nexts.set(tok,arr)
  }
  return arr
 }
 return {next}
}
type Index=ReturnType<typeof inlineIndex>

function same(a:Marks,b:Marks){return a.bold===b.bold&&a.italic===b.italic&&a.underline===b.underline&&a.tone===b.tone&&a.link===b.link}
function parseRange(src:string,ix:Index,start:number,end:number,marks:Marks,out:Span[]){
 let buf=''
 const flush=()=>{if(!buf)return;const last=out[out.length-1];if(last&&same(last,marks))last.text+=buf;else out.push({text:buf,...marks});buf=''}
 for(let i=start;i<end;){
  const c=src[i]
  if(c==='\\'&&i+1<end){buf+=src[i+1];i+=2;continue}
  if(c==='['&&!marks.link){
   const mid=ix.next('](')[i+1],stop=mid<0||mid>=end?-1:ix.next(')')[mid+2]
   const href=stop<0||stop>=end?null:safeHref(src.slice(mid+2,stop))
   if(href&&mid>i+1){flush();parseRange(src,ix,i+1,mid,{...marks,link:href},out);i=stop+1;continue}
  }
  const pair=pairs.find(p=>src.startsWith(p.open,i))
  if(pair){
   const close=ix.next(pair.close)[i+pair.open.length]
   if(close>i+pair.open.length&&close+pair.close.length<=end){flush();parseRange(src,ix,i+pair.open.length,close,pair.apply(marks),out);i=close+pair.close.length;continue}
  }
  buf+=c;i++
 }
 flush()
}
export function parseInline(src:string):Span[]{const out:Span[]=[];parseRange(src,inlineIndex(src),0,src.length,{},out);return out}

export type Line={kind:'h2'|'h3'|'h4'|'p';spans:Span[]}
export type Block=
 |{kind:'lines';lines:Line[]}
 |{kind:'ul';items:Span[][]}|{kind:'ol';start:number;items:Span[][]}|{kind:'quote';items:Span[][]}
 |{kind:'lead';items:Span[][]}|{kind:'note';items:Span[][]}
 |{kind:'hr'}

export function parseBlocks(text:string):Block[]{
 return body(text).replace(/\r\n/g,'\n').split(/\n\s*\n/).filter(b=>b.trim()).map((block):Block=>{
  const lines=block.split('\n')
  const all=(re:RegExp)=>lines.every(l=>re.test(l))
  const items=(cut:RegExp)=>lines.map(l=>parseInline(l.replace(cut,'')))
  if(block.trim()==='---')return {kind:'hr'}
  if(all(/^- /))return {kind:'ul',items:items(/^- /)}
  if(all(/^\d+\. /))return {kind:'ol',start:Number(/^(\d+)/.exec(lines[0])![1]),items:items(/^\d+\. /)}
  if(all(/^> /))return {kind:'quote',items:items(/^> /)}
  if(all(/^\^\^ /))return {kind:'lead',items:items(/^\^\^ /)}
  if(all(/^\.\. /))return {kind:'note',items:items(/^\.\. /)}
  return {kind:'lines',lines:lines.map(l=>{const h=/^(#{2,4}) /.exec(l);return h?{kind:(`h${h[1].length}`) as Line['kind'],spans:parseInline(l.slice(h[0].length))}:{kind:'p',spans:parseInline(l)}})}
 })
}

// ---- Editor → stored text ----
type JNode={type:string;text?:string;attrs?:Record<string,unknown>;marks?:{type:string;attrs?:Record<string,unknown>}[];content?:JNode[]}
const escapeText=(t:string)=>t.replace(/[\\*_='[\]+~]/g,'\\$&')
const markerStart=/^(#{2,4} |- |\d+\. |> |---$|\^\^ |\.\. )/
const tokens:Record<string,[string,string]>={bold:['**','**'],italic:["''","''"],underline:['__','__'],gold:['==','=='],olive:['=+','+='],copper:['=~','~=']}
// Parentheses and spaces are percent-encoded so a link always ends at its own ")".
const encodeHref=(h:string)=>h.replace(/[()\s]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase().padStart(2,'0'))

function inlineToText(nodes:JNode[]=[],breakAs='\n'):string{
 // Marks open in a fixed order and close in reverse, so nesting always reads back the same.
 let out='';const stack:string[]=[]
 const keysOf=(n:JNode)=>{
  const m=n.marks??[],keys:string[]=[]
  const link=m.find(x=>x.type==='link'),href=link?safeHref(String(link.attrs?.href??'')):null
  if(href)keys.push(`link:${encodeHref(href)}`)
  const tone=m.find(x=>x.type==='tone')?.attrs?.tone
  if(tone==='gold'||tone==='olive'||tone==='copper')keys.push(tone)
  for(const k of ['bold','italic','underline'])if(m.some(x=>x.type===k))keys.push(k)
  return keys
 }
 const open=(k:string)=>k.startsWith('link:')?'[':tokens[k][0]
 const close=(k:string)=>k.startsWith('link:')?`](${k.slice(5)})`:tokens[k][1]
 for(const n of nodes){
  if(n.type==='hardBreak'){while(stack.length)out+=close(stack.pop()!);out+=breakAs;continue}
  if(n.type!=='text'||!n.text)continue
  const want=keysOf(n);let keep=0
  while(keep<stack.length&&stack[keep]===want[keep])keep++
  while(stack.length>keep)out+=close(stack.pop()!)
  for(const k of want.slice(keep)){out+=open(k);stack.push(k)}
  out+=escapeText(n.text)
 }
 while(stack.length)out+=close(stack.pop()!)
 return out
}
const guardStart=(line:string)=>markerStart.test(line)?'\\'+line:line
const paragraphsOf=(n:JNode)=>(n.content??[]).filter(c=>c.type==='paragraph')
// Prefixed blocks keep their prefix on every line, including lines made with Shift+Enter.
const prefixed=(prefix:string,text:string)=>text.split('\n').map(l=>prefix+l).join('\n')

export function docToMarkdown(doc:JNode):string{
 const blocks:string[]=[]
 for(const n of doc.content??[]){
  if(n.type==='heading')blocks.push(`${'#'.repeat(Math.min(Math.max(Number(n.attrs?.level)||2,2),4))} ${inlineToText(n.content,' ')}`)
  else if(n.type==='bulletList'||n.type==='orderedList'){
   const start=n.type==='orderedList'?Math.max(1,Number(n.attrs?.start)||1):0
   // An item's paragraphs and line breaks join with spaces: a list item is one line.
   const items=(n.content??[]).map(item=>paragraphsOf(item).map(p=>inlineToText(p.content,' ')).join(' ').trim()).filter(Boolean)
   if(items.length)blocks.push(items.map((t,i)=>(start?`${start+i}. `:'- ')+t).join('\n'))
  }
  else if(n.type==='blockquote'){const lines=paragraphsOf(n).map(p=>inlineToText(p.content)).filter(t=>t.trim());if(lines.length)blocks.push(prefixed('> ',lines.join('\n')))}
  else if(n.type==='horizontalRule')blocks.push('---')
  else if(n.type==='paragraph'){
   const text=inlineToText(n.content)
   if(!text.trim())continue
   const variant=n.attrs?.variant
   blocks.push(variant==='lead'?prefixed('^^ ',text):variant==='note'?prefixed('.. ',text):text.split('\n').map(guardStart).join('\n'))
  }
 }
 return blocks.length?RICH_MARK+blocks.join('\n\n'):''
}

// ---- Stored text → editor (escaped HTML for Tiptap to parse) ----
const esc=(t:string)=>t.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!)
function spansToHtml(spans:Span[]):string{
 return spans.map(s=>{
  let h=esc(s.text)
  if(s.underline)h=`<u>${h}</u>`
  if(s.italic)h=`<em>${h}</em>`
  if(s.bold)h=`<strong>${h}</strong>`
  if(s.tone)h=`<mark data-tone="${s.tone}">${h}</mark>`
  if(s.link)h=`<a href="${esc(s.link)}">${h}</a>`
  return h
 }).join('')
}
function richToHtml(text:string):string{
 return parseBlocks(text).map(b=>{
  if(b.kind==='hr')return '<hr>'
  if(b.kind==='lines'){
   // Consecutive lines share one paragraph with line breaks, so poems keep their shape.
   let html='',run:string[]=[]
   const flush=()=>{if(run.length)html+=`<p>${run.join('<br>')}</p>`;run=[]}
   for(const l of b.lines){if(l.kind==='p')run.push(spansToHtml(l.spans));else{flush();html+=`<${l.kind}>${spansToHtml(l.spans)}</${l.kind}>`}}
   flush()
   return html
  }
  if(b.kind==='ul')return `<ul>${b.items.map(i=>`<li><p>${spansToHtml(i)}</p></li>`).join('')}</ul>`
  if(b.kind==='ol')return `<ol${b.start!==1?` start="${b.start}"`:''}>${b.items.map(i=>`<li><p>${spansToHtml(i)}</p></li>`).join('')}</ol>`
  if(b.kind==='quote')return `<blockquote><p>${b.items.map(spansToHtml).join('<br>')}</p></blockquote>`
  return `<p data-variant="${b.kind}">${b.items.map(spansToHtml).join('<br>')}</p>`
 }).join('')
}
// Text written before the editor: plain text loads literally; the old Markdown subset
// (##, ###, - lists, > quotes, **bold**) loads with exactly the meaning it had when published.
function legacyToHtml(text:string,format?:string):string{
 const lines=(t:string)=>t.split('\n').map(esc).join('<br>')
 if(format!=='markdown')return text.split('\n\n').filter(p=>p.trim()).map(p=>`<p>${lines(p)}</p>`).join('')
 const bold=(t:string)=>t.split(/(\*\*[^*]+\*\*)/g).map(part=>part.startsWith('**')&&part.endsWith('**')&&part.length>4?`<strong>${esc(part.slice(2,-2))}</strong>`:esc(part)).join('')
 return text.split(/\n\s*\n/).filter(b=>b.trim()).map(block=>{
  const ls=block.split('\n')
  if(ls.every(l=>/^[-*] /.test(l)))return `<ul>${ls.map(l=>`<li><p>${bold(l.slice(2))}</p></li>`).join('')}</ul>`
  if(ls.every(l=>/^> /.test(l)))return `<blockquote><p>${ls.map(l=>bold(l.slice(2))).join('<br>')}</p></blockquote>`
  let html='',run:string[]=[]
  const flush=()=>{if(run.length)html+=`<p>${run.join('<br>')}</p>`;run=[]}
  for(const l of ls){if(/^### /.test(l)){flush();html+=`<h3>${bold(l.slice(4))}</h3>`}else if(/^## /.test(l)){flush();html+=`<h2>${bold(l.slice(3))}</h2>`}else run.push(bold(l))}
  flush()
  return html
 }).join('')
}
export function toEditorHtml(text:string,format?:string):string{return isRich(text)?richToHtml(text):legacyToHtml(text,format)}
export const markdownToHtml=(text:string)=>richToHtml(RICH_MARK+body(text))
