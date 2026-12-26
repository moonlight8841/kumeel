// Splits a Markdown document into prose and fenced code, before prose is split on blank lines,
// so a code example may contain empty lines.
export type CodeLang='python'|'javascript'|'text'
export type DocBlock={kind:'text';text:string}|{kind:'code';lang:CodeLang;code:string}
export const runnable=(lang:CodeLang)=>lang!=='text'

const aliases:Record<string,CodeLang>={python:'python',py:'python',javascript:'javascript',js:'javascript'}
export function codeLang(tag:string):CodeLang{return aliases[tag.trim().toLowerCase()]??'text'}

export function parseDocument(text:string):DocBlock[]{
 const blocks:DocBlock[]=[]
 const lines=text.replace(/\r\n/g,'\n').split('\n')
 let prose:string[]=[]
 const flush=()=>{const chunk=prose.join('\n').trim();if(chunk)for(const part of chunk.split(/\n\s*\n/))if(part.trim())blocks.push({kind:'text',text:part});prose=[]}
 for(let i=0;i<lines.length;i++){
  const open=/^```\s*([\w-]*)\s*$/.exec(lines[i])
  if(!open){prose.push(lines[i]);continue}
  flush()
  const code:string[]=[]
  for(i++;i<lines.length&&!/^```\s*$/.test(lines[i]);i++)code.push(lines[i])
  blocks.push({kind:'code',lang:codeLang(open[1]),code:code.join('\n')})
 }
 flush()
 return blocks
}
