import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const rt=await server.ssrLoadModule('/src/lib/rich-text.ts')
 const {renderToString}=await import('react-dom/server')
 const {createElement}=await import('react')
 const {TextDocument}=await server.ssrLoadModule('/src/components/TextDocument.tsx')
 const html=(text,format='markdown')=>renderToString(createElement(TextDocument,{text,format}))
 const t=(text,marks)=>marks?{type:'text',text,marks}:{type:'text',text}
 const p=(...content)=>({type:'paragraph',content})

 await test('Rich text: inline marks nest and parse back',()=>{
  assert.deepEqual(rt.parseInline('عادي **عريض \'\'ومائل\'\' معًا** و==ذهبي== و=+زيتوني+= و=~نحاسي~= و__تحته خط__'),[
   {text:'عادي '},{text:'عريض ',bold:true},{text:'ومائل',bold:true,italic:true},{text:' معًا',bold:true},{text:' و'},
   {text:'ذهبي',tone:'gold'},{text:' و'},{text:'زيتوني',tone:'olive'},{text:' و'},{text:'نحاسي',tone:'copper'},{text:' و'},{text:'تحته خط',underline:true}])
  assert.deepEqual(rt.parseInline('[المرصد](/observatory) و[موقع](https://example.com)'),[{text:'المرصد',link:'/observatory'},{text:' و'},{text:'موقع',link:'https://example.com'}])
 })

 await test('Rich text: unsafe links become plain text',()=>{
  for(const bad of ['javascript:alert(1)','data:text/html,x','//evil.com','http://plain.example'])
   assert.deepEqual(rt.parseInline(`[x](${bad})`),[{text:`[x](${bad})`}],bad)
 })

 await test('Rich text: escaped markers stay literal',()=>{
  assert.deepEqual(rt.parseInline('2 \\* 3 \\= 6 و\\*\\*ليس عريضًا\\*\\*'),[{text:'2 * 3 = 6 و**ليس عريضًا**'}])
 })

 await test('Rich text: blocks keep the existing format and add the new ones',()=>{
  const blocks=rt.parseBlocks('## عنوان\nسطر\n\n- أ\n- ب\n\n1. أول\n2. ثان\n\n> قول\n\n---\n\n^^ مقدمة بارزة\n\n.. حاشية صغيرة')
  assert.deepEqual(blocks.map(b=>b.kind),['lines','ul','ol','quote','hr','lead','note'])
  assert.deepEqual(blocks[0].lines.map(l=>l.kind),['h2','p'])
 })

 await test('Rich text: the editor document saves to the simple format and reads back the same',()=>{
  const doc={type:'doc',content:[
   {type:'heading',attrs:{level:2},content:[t('عنوان')]},
   p(t('عريض ',[{type:'bold'}]),t('ومائل',[{type:'bold'},{type:'italic'}]),t(' معًا',[{type:'bold'}])),
   {type:'paragraph',attrs:{variant:'lead'},content:[t('مقدمة')]},
   p(t('ذهبي',[{type:'tone',attrs:{tone:'gold'}}]),t(' و'),t('رابط',[{type:'link',attrs:{href:'/about'}}])),
   {type:'bulletList',content:[{type:'listItem',content:[p(t('أ'))]},{type:'listItem',content:[p(t('ب'))]}]},
   {type:'orderedList',content:[{type:'listItem',content:[p(t('أول'))]}]},
   {type:'blockquote',content:[p(t('قول'))]},
   {type:'horizontalRule'},
   p(t('نجمة * وعلامة = هنا')),
  ]}
  const md=rt.docToMarkdown(doc)
  assert.equal(md,'## عنوان\n\n**عريض \'\'ومائل\'\' معًا**\n\n^^ مقدمة\n\n==ذهبي== و[رابط](/about)\n\n- أ\n- ب\n\n1. أول\n\n> قول\n\n---\n\nنجمة \\* وعلامة \\= هنا')
  assert.deepEqual(rt.parseInline('**عريض \'\'ومائل\'\' معًا**'),[{text:'عريض ',bold:true},{text:'ومائل',bold:true,italic:true},{text:' معًا',bold:true}])
  assert.deepEqual(rt.parseInline('نجمة \\* وعلامة \\= هنا'),[{text:'نجمة * وعلامة = هنا'}])
 })

 await test('Rich text: loading into the editor escapes everything',()=>{
  const out=rt.markdownToHtml('## <script>x</script>\n\n**عريض** [رابط](/a?b=1&c=2)\n\n^^ مقدمة')
  assert.ok(!out.includes('<script>'));assert.ok(out.includes('&lt;script&gt;'))
  assert.ok(out.includes('<h2>'));assert.ok(out.includes('<strong>عريض</strong>'));assert.ok(out.includes('href="/a?b=1&amp;c=2"'))
  assert.ok(out.includes('<p data-variant="lead">مقدمة</p>'))
 })

 await test('Rich text: the renderer shows every style, safely',()=>{
  const out=html('^^ بارز\n\n**ع** \'\'م\'\' __خ__ ==ذ== [ر](https://example.com)\n\n1. أول\n\n---\n\n.. حاشية\n\n[سيئ](javascript:alert(1))')
  for(const s of ['class="document-lead"','<strong>ع</strong>','<em>م</em>','<u>خ</u>','<mark class="tone-gold">ذ</mark>','<ol','<hr','class="document-note"','rel="noopener noreferrer"'])assert.ok(out.includes(s),s)
  assert.ok(!out.includes('href="javascript'),'No script links')
  assert.ok(html('سطر *واحد*','plain').includes('سطر *واحد*'),'Plain texts are untouched')
 })
 await test('Rich text: poem lines stay together through the editor',()=>{
  assert.equal(rt.markdownToHtml('سطر أول\nسطر ثان\n## عنوان'),'<p>سطر أول<br>سطر ثان</p><h2>عنوان</h2>')
  const doc={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'سطر أول'},{type:'hardBreak'},{type:'text',text:'سطر ثان'}]}]}
  assert.equal(rt.docToMarkdown(doc),'سطر أول\nسطر ثان')
 })
 await test('Rich text: the editor never weighs down public pages',async()=>{
  const {readdir,readFile}=await import('node:fs/promises')
  const files=await readdir(new URL('../dist/assets/',import.meta.url))
  const entry=files.find(f=>/^index-.*\.js$/.test(f))
  assert.ok(entry,'build first')
  const main=await readFile(new URL(`../dist/assets/${entry}`,import.meta.url),'utf8')
  assert.doesNotMatch(main,/prosemirror|ProseMirror/,'Tiptap must load on demand')
  assert.ok(files.some(f=>/^RichEditor-.*\.js$/.test(f)),'The editor has its own chunk')
 })
}finally{await server.close()}
