import {L} from '../lib/locale-ui'
import {Fragment,type ReactNode} from 'react'
import {parseBlocks,type Span} from '../lib/rich-text'

// Every mark becomes a React element; user text is never injected as HTML.
function spans(list:Span[]):ReactNode[]{
 return list.map((s,i)=>{
  let node:ReactNode=s.text
  if(s.underline)node=<L.u>{node}</L.u>
  if(s.italic)node=<L.em>{node}</L.em>
  if(s.bold)node=<L.strong>{node}</L.strong>
  if(s.tone)node=<L.mark className={`tone-${s.tone}`}>{node}</L.mark>
  if(s.link)node=s.link.startsWith('/')?<L.a href={s.link}>{node}</L.a>:<L.a href={s.link} target="_blank" rel="noopener noreferrer">{node}</L.a>
  // Plain text stays a bare string, so the English edition can still translate whole lines.
  return typeof node==='string'?node:<Fragment key={i}>{node}</Fragment>
 })
}

export function TextDocument({text,format}:{text:string;format?:'plain'|'markdown'}){
 if(format!=='markdown')return <>{text.split('\n\n').map((p,i)=><L.p className="preserve-lines" key={i}>{p}</L.p>)}</>
 return <>{parseBlocks(text).map((b,i)=>{
  if(b.kind==='hr')return <L.hr key={i} className="document-rule"/>
  if(b.kind==='ul')return <L.ul key={i}>{b.items.map((item,j)=><L.li key={j}>{spans(item)}</L.li>)}</L.ul>
  if(b.kind==='ol')return <L.ol key={i}>{b.items.map((item,j)=><L.li key={j}>{spans(item)}</L.li>)}</L.ol>
  if(b.kind==='quote')return <L.blockquote className="document-quote" key={i}>{b.items.map((item,j)=><L.p key={j}>{spans(item)}</L.p>)}</L.blockquote>
  if(b.kind==='lead'||b.kind==='note')return <L.div key={i}>{b.items.map((item,j)=><L.p key={j} className={`document-${b.kind}`}>{spans(item)}</L.p>)}</L.div>
  return <L.div className="document-block" key={i}>{b.lines.map((line,j)=>line.kind==='h2'?<L.h2 key={j}>{spans(line.spans)}</L.h2>:line.kind==='h3'?<L.h3 key={j}>{spans(line.spans)}</L.h3>:line.kind==='h4'?<L.h4 key={j}>{spans(line.spans)}</L.h4>:<L.p className="document-line" key={j}>{spans(line.spans)}</L.p>)}</L.div>
 })}</>
}
