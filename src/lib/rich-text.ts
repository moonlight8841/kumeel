// The site's writing format: simple Markdown-like text that is safe to store and render.
// Shared by the renderer (TextDocument) and the visual editor (RichEditor), so what is saved
// reads back the same. Nothing here produces HTML from user text except markdownToHtml, which escapes.
//
// Blocks (separated by a blank line): "## " "### " "#### " headings, "- " list, "1. " numbered,
// "> " quote, "---" separator, "^^ " prominent lead, ".. " small note; other lines are paragraphs.
// Inline: **bold**, ''italic'', __underline__, ==gold==, =+olive+=, =~copper~=, [text](link).
// A backslash makes the next character literal.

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

// Only secure web links and links inside the site.
export function safeHref(href:string):string|null{
 const h=href.trim()
 if(/^https:\/\/[^\s<>"']+$/i.test(h))return h
 if(/^\/(?!\/)[^\s<>"']*$/.test(h))return h
 return null
}

// Finds the closer, skipping escapes and whole nested spans, so "==a=+b+===" closes correctly.
function findClose(src:string,close:string,from:number):number{
 for(let j=from;j<src.length;){
  if(src[j]==='\\'){j+=2;continue}
  if(src.startsWith(close,j))return j
  const nested=pairs.find(p=>src.startsWith(p.open,j))
  if(nested){const k=findClose(src,nested.close,j+nested.open.length);if(k>j+nested.open.length){j=k+nested.close.length;continue}}
  j++
 }
 return -1
}

function same(a:Marks,b:Marks){return a.bold===b.bold&&a.italic===b.italic&&a.underline===b.underline&&a.tone===b.tone&&a.link===b.link}

function parseInto(src:string,marks:Marks,out:Span[]){
 let buf=''
 const flush=()=>{if(!buf)return;const last=out[out.length-1];if(last&&same(last,marks))last.text+=buf;else out.push({text:buf,...marks});buf=''}
 for(let i=0;i<src.length;){
  const c=src[i]
  if(c==='\\'&&i+1<src.length){buf+=src[i+1];i+=2;continue}
  if(c==='['&&!marks.link){
   const end=src.indexOf('](',i+1),stop=end<0?-1:src.indexOf(')',end+2)
   const href=stop<0?null:safeHref(src.slice(end+2,stop))
   if(href&&end>i+1){flush();parseInto(src.slice(i+1,end),{...marks,link:href},out);i=stop+1;continue}
  }
  const pair=pairs.find(p=>src.startsWith(p.open,i))
  if(pair){
   const end=findClose(src,pair.close,i+pair.open.length)
   if(end>i+pair.open.length){flush();parseInto(src.slice(i+pair.open.length,end),pair.apply(marks),out);i=end+pair.close.length;continue}
  }
  buf+=c;i++
 }
 flush()
}
export function parseInline(src:string):Span[]{const out:Span[]=[];parseInto(src,{},out);return out}

export type Line={kind:'h2'|'h3'|'h4'|'p';spans:Span[]}
export type Block=
 |{kind:'lines';lines:Line[]}
 |{kind:'ul';items:Span[][]}|{kind:'ol';items:Span[][]}|{kind:'quote';items:Span[][]}
 |{kind:'lead';items:Span[][]}|{kind:'note';items:Span[][]}
 |{kind:'hr'}

export function parseBlocks(text:string):Block[]{
 return text.replace(/\r\n/g,'\n').split(/\n\s*\n/).filter(b=>b.trim()).map(block=>{
  const lines=block.split('\n')
  const all=(re:RegExp)=>lines.every(l=>re.test(l))
  const items=(cut:RegExp)=>lines.map(l=>parseInline(l.replace(cut,'')))
  if(block.trim()==='---')return {kind:'hr'}
  if(all(/^[-*] /))return {kind:'ul',items:items(/^[-*] /)}
  if(all(/^\d+\. /))return {kind:'ol',items:items(/^\d+\. /)}
  if(all(/^> /))return {kind:'quote',items:items(/^> /)}
  if(all(/^\^\^ /))return {kind:'lead',items:items(/^\^\^ /)}
  if(all(/^\.\. /))return {kind:'note',items:items(/^\.\. /)}
  return {kind:'lines',lines:lines.map(l=>{const h=/^(#{2,4}) /.exec(l);return h?{kind:(`h${h[1].length}`) as Line['kind'],spans:parseInline(l.slice(h[0].length))}:{kind:'p',spans:parseInline(l)}})}
 })
}

// ---- Editor → stored text ----
type JNode={type:string;text?:string;attrs?:Record<string,unknown>;marks?:{type:string;attrs?:Record<string,unknown>}[];content?:JNode[]}
const escapeText=(t:string)=>t.replace(/[\\*_=[\]+~]/g,'\\$&').replace(/''/g,"\\'\\'")
const markerStart=/^(#{2,4} |[-*] |\d+\. |> |---$|\^\^ |\.\. )/
const tokens:Record<string,[string,string]>={bold:['**','**'],italic:["''","''"],underline:['__','__'],gold:['==','=='],olive:['=+','+='],copper:['=~','~=']}

function inlineToText(nodes:JNode[]=[]):string{
 // Marks open in a fixed order and close in reverse, so nesting always reads back the same.
 let out='';const stack:string[]=[]
 const keysOf=(n:JNode)=>{
  const m=n.marks??[],keys:string[]=[]
  const link=m.find(x=>x.type==='link'),href=link?safeHref(String(link.attrs?.href??'')):null
  if(href)keys.push(`link:${href}`)
  const tone=m.find(x=>x.type==='tone')?.attrs?.tone
  if(tone==='gold'||tone==='olive'||tone==='copper')keys.push(tone)
  for(const k of ['bold','italic','underline'])if(m.some(x=>x.type===k))keys.push(k)
  return keys
 }
 const open=(k:string)=>k.startsWith('link:')?'[':tokens[k][0]
 const close=(k:string)=>k.startsWith('link:')?`](${k.slice(5)})`:tokens[k][1]
 for(const n of nodes){
  if(n.type==='hardBreak'){while(stack.length)out+=close(stack.pop()!);out+='\n';continue}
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
const paragraphText=(n:JNode)=>inlineToText(n.content).split('\n').map(guardStart).join('\n')

export function docToMarkdown(doc:JNode):string{
 const blocks:string[]=[]
 for(const n of doc.content??[]){
  const items=(prefix:(i:number)=>string)=>(n.content??[]).map((item,i)=>prefix(i)+inlineToText((item.content??[]).flatMap(c=>c.content??[]))).join('\n')
  if(n.type==='heading')blocks.push(`${'#'.repeat(Math.min(Math.max(Number(n.attrs?.level)||2,2),4))} ${inlineToText(n.content)}`)
  else if(n.type==='bulletList')blocks.push(items(()=>'- '))
  else if(n.type==='orderedList')blocks.push(items(i=>`${i+1}. `))
  else if(n.type==='blockquote')blocks.push((n.content??[]).map(p=>'> '+inlineToText(p.content)).join('\n'))
  else if(n.type==='horizontalRule')blocks.push('---')
  else if(n.type==='paragraph'){
   const text=paragraphText(n)
   if(!text.trim())continue
   const variant=n.attrs?.variant
   blocks.push(variant==='lead'?'^^ '+inlineToText(n.content):variant==='note'?'.. '+inlineToText(n.content):text)
  }
 }
 return blocks.join('\n\n')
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
export function markdownToHtml(text:string):string{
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
  if(b.kind==='ul'||b.kind==='ol')return `<${b.kind}>${b.items.map(i=>`<li><p>${spansToHtml(i)}</p></li>`).join('')}</${b.kind}>`
  if(b.kind==='quote')return `<blockquote>${b.items.map(i=>`<p>${spansToHtml(i)}</p>`).join('')}</blockquote>`
  return b.items.map(i=>`<p data-variant="${b.kind}">${spansToHtml(i)}</p>`).join('')
 }).join('')
}
