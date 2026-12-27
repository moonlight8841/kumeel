import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const rt=await server.ssrLoadModule('/src/lib/rich-text.ts')
 const {renderToString}=await import('react-dom/server')
 const {createElement}=await import('react')
 const {TextDocument}=await server.ssrLoadModule('/src/components/TextDocument.tsx')
 const M=rt.RICH_MARK
 const html=(text,format='markdown')=>renderToString(createElement(TextDocument,{text,format}))
 const t=(text,marks)=>marks?{type:'text',text,marks}:{type:'text',text}
 const p=(...content)=>({type:'paragraph',content})
 const doc=(...content)=>({type:'doc',content})

 await test('Rich text: inline marks nest and parse back',()=>{
  assert.deepEqual(rt.parseInline("عادي **عريض ''ومائل'' معًا** و==ذهبي== و=+زيتوني+= و=~نحاسي~= و__تحته خط__"),[
   {text:'عادي '},{text:'عريض ',bold:true},{text:'ومائل',bold:true,italic:true},{text:' معًا',bold:true},{text:' و'},
   {text:'ذهبي',tone:'gold'},{text:' و'},{text:'زيتوني',tone:'olive'},{text:' و'},{text:'نحاسي',tone:'copper'},{text:' و'},{text:'تحته خط',underline:true}])
  assert.deepEqual(rt.parseInline('[المرصد](/observatory) و[موقع](https://example.com)'),[{text:'المرصد',link:'/observatory'},{text:' و'},{text:'موقع',link:'https://example.com'}])
 })

 await test('Rich text: no input can make the parser slow (review C1)',()=>{
  for(const attack of ['=~a =+b '.repeat(4000),'=+a '.repeat(8000),'[a]('.repeat(6000),"**''__==".repeat(4000)]){
   const started=performance.now()
   rt.parseInline(attack);rt.parseBlocks(M+attack)
   assert.ok(performance.now()-started<500,`${attack.slice(0,12)}… took ${Math.round(performance.now()-started)}ms`)
  }
 })

 await test('Rich text: unsafe links become plain text, including /\\ (review I3)',()=>{
  for(const bad of ['javascript:alert(1)','data:text/html,x','//evil.com','http://plain.example','/\\evil.com','https://ok.com\\@evil.com'])
   assert.ok(rt.parseInline(`[x](${bad})`).every(span=>!span.link),bad)
  assert.equal(rt.safeHref('/\\evil.com'),null)
 })

 await test('Rich text: escaped markers stay literal',()=>{
  assert.deepEqual(rt.parseInline('2 \\* 3 \\= 6 و\\*\\*ليس عريضًا\\*\\*'),[{text:'2 * 3 = 6 و**ليس عريضًا**'}])
 })

 await test('Rich text: blocks, numbered lists keep their first number (review I1)',()=>{
  const blocks=rt.parseBlocks(M+'## عنوان\nسطر\n\n- أ\n- ب\n\n3. ثالث\n4. رابع\n\n> قول\n\n---\n\n^^ مقدمة بارزة\n\n.. حاشية صغيرة')
  assert.deepEqual(blocks.map(b=>b.kind),['lines','ul','ol','quote','hr','lead','note'])
  assert.deepEqual(blocks[0].lines.map(l=>l.kind),['h2','p'])
  assert.equal(blocks[2].start,3)
  assert.match(html(M+'3. ثالث\n4. رابع'),/<ol start="3"/)
 })

 await test('Rich text: the editor document saves and reads back the same',()=>{
  const md=rt.docToMarkdown(doc(
   {type:'heading',attrs:{level:2},content:[t('عنوان')]},
   p(t('عريض ',[{type:'bold'}]),t('ومائل',[{type:'bold'},{type:'italic'}]),t(' معًا',[{type:'bold'}])),
   {type:'paragraph',attrs:{variant:'lead'},content:[t('مقدمة')]},
   p(t('ذهبي',[{type:'tone',attrs:{tone:'gold'}}]),t(' و'),t('رابط',[{type:'link',attrs:{href:'/about'}}])),
   {type:'bulletList',content:[{type:'listItem',content:[p(t('أ'))]},{type:'listItem',content:[p(t('ب'))]}]},
   {type:'orderedList',attrs:{start:5},content:[{type:'listItem',content:[p(t('خامس'))]}]},
   {type:'blockquote',content:[p(t('قول'))]},
   {type:'horizontalRule'},
   p(t("نجمة * وعلامة = هنا")),
  ))
  assert.equal(md,M+"## عنوان\n\n**عريض ''ومائل'' معًا**\n\n^^ مقدمة\n\n==ذهبي== و[رابط](/about)\n\n- أ\n- ب\n\n5. خامس\n\n> قول\n\n---\n\nنجمة \\* وعلامة \\= هنا")
  assert.ok(rt.isRich(md),'Editor output is marked as rich')
 })

 await test('Rich text: structures the format cannot nest are kept, never lost (review C3)',()=>{
  const item=(...paras)=>({type:'listItem',content:paras})
  assert.equal(rt.docToMarkdown(doc({type:'bulletList',content:[item(p(t('واحد')),p(t('اثنان')))]})),M+'- واحد اثنان')
  const br={type:'hardBreak'}
  assert.equal(rt.docToMarkdown(doc({type:'blockquote',content:[p(t('أ'),br,t('ب'))]})),M+'> أ\n> ب')
  assert.equal(rt.docToMarkdown(doc({type:'paragraph',attrs:{variant:'lead'},content:[t('أ'),br,t('ب')]})),M+'^^ أ\n^^ ب')
  assert.equal(rt.docToMarkdown(doc({type:'heading',attrs:{level:3},content:[t('أ'),br,t('ب')]})),M+'### أ ب')
  assert.deepEqual(rt.parseBlocks(M+'> أ\n> ب').map(b=>b.kind),['quote'])
 })

 await test('Rich text: links with parentheses and apostrophes next to italic read back (review I4, I6)',()=>{
  const md=rt.docToMarkdown(doc(p(t('كانط',[{type:'link',attrs:{href:'https://en.wikipedia.org/wiki/Kant_(philosopher)'}}]))))
  assert.deepEqual(rt.parseInline(md.slice(1)),[{text:'كانط',link:'https://en.wikipedia.org/wiki/Kant_%28philosopher%29'}])
  const apos=rt.docToMarkdown(doc(p(t("students'",[{type:'italic'}]),t(" x'"))))
  assert.deepEqual(rt.parseInline(apos.slice(1)),[{text:"students'",italic:true},{text:" x'"}])
 })

 await test('Rich text: poem lines stay together through the editor',()=>{
  assert.equal(rt.toEditorHtml(M+'سطر أول\nسطر ثان\n## عنوان'),'<p>سطر أول<br>سطر ثان</p><h2>عنوان</h2>')
  assert.equal(rt.docToMarkdown(doc(p(t('سطر أول'),{type:'hardBreak'},t('سطر ثان')))),M+'سطر أول\nسطر ثان')
 })

 await test('Rich text: old texts open in the editor with exactly their published meaning (review C2, I2)',()=>{
  assert.equal(rt.toEditorHtml('**x** == y\n- z\n\nC:\\Users','plain'),'<p>**x** == y<br>- z</p><p>C:\\Users</p>')
  assert.equal(rt.toEditorHtml('## عنوان\n**عريض** و== و2020. سنة\n\n- أ','markdown'),'<h2>عنوان</h2><p><strong>عريض</strong> و== و2020. سنة</p><ul><li><p>أ</p></li></ul>')
  assert.ok(!rt.toEditorHtml('<b>x</b>','plain').includes('<b>'))
 })

 await test('Rich text: published texts without the mark render exactly as before',async()=>{
  const legacy=html('a == b و__c__ و\\d\n\n2020. كانت سنة\n\n.. ثم\n\n---')
  for(const s of ['<mark','<u>','<ol','<hr','document-note'])assert.ok(!legacy.includes(s),s)
  assert.ok(legacy.includes('2020. كانت سنة'));assert.ok(legacy.includes('\\d'))
 })

 await test('Rich text: the renderer shows every rich style, safely',()=>{
  const out=html(M+"^^ بارز\n\n**ع** ''م'' __خ__ ==ذ== [ر](https://example.com)\n\n1. أول\n\n---\n\n.. حاشية\n\n[سيئ](javascript:alert(1))",'plain')
  for(const s of ['class="document-lead"','<strong>ع</strong>','<em>م</em>','<u>خ</u>','<mark class="tone-gold">ذ</mark>','<ol','<hr','class="document-note"','rel="noopener noreferrer ugc"'])assert.ok(out.includes(s),s)
  assert.ok(!out.includes('href="javascript'),'No script links')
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

 await test('Rich editor: opening or locking never rewrites the text (review C2)',async()=>{
  const {readFile}=await import('node:fs/promises')
  const src=await readFile(new URL('../src/components/RichEditor.tsx',import.meta.url),'utf8')
  assert.match(src,/setEditable\(!disabled,false\)/)
  assert.match(src,/if\(!transaction\.docChanged\)return/)
  assert.match(src,/content:'paragraph'/,'List items hold one paragraph: no nesting to lose')
 })
}finally{await server.close()}
