import {L} from '../lib/locale-ui'
import {Fragment,useMemo,type ReactNode} from 'react'
import {isRich,parseBlocks,type Block,type Span} from '../lib/rich-text'

// Text written before the visual editor keeps this exact rendering, so nothing published
// changes meaning. Only text saved by the editor (it starts with RICH_MARK) uses the rich format.
function inline(text:string):ReactNode[]{return text.split(/(\*\*[^*]+\*\*)/g).map((part,i)=>part.startsWith('**')&&part.endsWith('**')?<L.strong key={i}>{part.slice(2,-2)}</L.strong>:part)}
function Legacy({text,format}:{text:string;format?:'plain'|'markdown'}){
 if(format!=='markdown')return <>{text.split('\n\n').map((p,i)=><L.p className="preserve-lines" key={i}>{p}</L.p>)}</>
 const blocks=text.split(/\n\s*\n/)
 return <>{blocks.map((block,i)=>{
  const lines=block.split('\n')
  if(lines.every(line=>/^[-*] /.test(line)))return <L.ul key={i}>{lines.map((line,j)=><L.li key={j}>{inline(line.slice(2))}</L.li>)}</L.ul>
  if(lines.every(line=>/^> /.test(line)))return <L.blockquote className="document-quote" key={i}>{lines.map((line,j)=><L.p key={j}>{inline(line.slice(2))}</L.p>)}</L.blockquote>
  return <L.div className="document-block" key={i}>{lines.map((line,j)=>/^## /.test(line)?<L.h2 key={j}>{inline(line.slice(3))}</L.h2>:/^### /.test(line)?<L.h3 key={j}>{inline(line.slice(4))}</L.h3>:<L.p className="document-line" key={j}>{inline(line)}</L.p>)}</L.div>
 })}</>
}

// Every mark becomes a React element; user text is never injected as HTML.
function spans(list:Span[]):ReactNode[]{
 return list.map((s,i)=>{
  let node:ReactNode=s.text
  if(s.underline)node=<L.u>{node}</L.u>
  if(s.italic)node=<L.em>{node}</L.em>
  if(s.bold)node=<L.strong>{node}</L.strong>
  if(s.tone)node=<L.mark className={`tone-${s.tone}`}>{node}</L.mark>
  if(s.link)node=s.link.startsWith('/')?<L.a href={s.link}>{node}</L.a>:<L.a href={s.link} target="_blank" rel="noopener noreferrer ugc">{node}</L.a>
  // Plain text stays a bare string, so the English edition can still translate whole lines.
  return typeof node==='string'?node:<Fragment key={i}>{node}</Fragment>
 })
}
function Rich({blocks}:{blocks:Block[]}){
 return <>{blocks.map((b,i)=>{
  if(b.kind==='hr')return <L.hr key={i} className="document-rule"/>
  if(b.kind==='ul')return <L.ul key={i}>{b.items.map((item,j)=><L.li key={j}>{spans(item)}</L.li>)}</L.ul>
  if(b.kind==='ol')return <L.ol key={i} start={b.start!==1?b.start:undefined}>{b.items.map((item,j)=><L.li key={j}>{spans(item)}</L.li>)}</L.ol>
  if(b.kind==='quote')return <L.blockquote className="document-quote" key={i}>{b.items.map((item,j)=><L.p key={j}>{spans(item)}</L.p>)}</L.blockquote>
  if(b.kind==='lead'||b.kind==='note')return <L.div key={i}>{b.items.map((item,j)=><L.p key={j} className={`document-${b.kind}`}>{spans(item)}</L.p>)}</L.div>
  return <L.div className="document-block" key={i}>{b.lines.map((line,j)=>line.kind==='h2'?<L.h2 key={j}>{spans(line.spans)}</L.h2>:line.kind==='h3'?<L.h3 key={j}>{spans(line.spans)}</L.h3>:line.kind==='h4'?<L.h4 key={j}>{spans(line.spans)}</L.h4>:<L.p className="document-line" key={j}>{spans(line.spans)}</L.p>)}</L.div>
 })}</>
}

export function TextDocument({text,format}:{text:string;format?:'plain'|'markdown'}){
 const rich=isRich(text)
 const blocks=useMemo(()=>rich?parseBlocks(text):null,[rich,text])
 return blocks?<Rich blocks={blocks}/>:<Legacy text={text} format={format}/>
}
