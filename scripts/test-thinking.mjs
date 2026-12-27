import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const {thoughtExperiments,thoughtExperimentCount}=await server.ssrLoadModule('/src/lib/thought-experiments.ts')
 const {render,initialContent}=await server.ssrLoadModule('/src/entry-server.tsx')

 await test('Thinking: the deck is complete, sourced and bilingual',()=>{
  assert.ok(thoughtExperimentCount>=16)
  for(const locale of ['ar','en'])for(const idea of thoughtExperiments(locale)){
   for(const key of ['title','text','counterpoint','question','source'])assert.ok(idea[key]?.trim(),`${idea.id}.${key} (${locale})`)
   assert.ok(idea.id.startsWith('te-'),'Deck ids never collide with the owner\'s ideas')
   if(locale==='en')assert.doesNotMatch(Object.values(idea).join(' ').replace('تجربة فكرية',''),/[ء-ي]/,idea.id)
  }
  const ids=thoughtExperiments('ar').map(i=>i.id);assert.equal(new Set(ids).size,ids.length)
 })

 await test('Thinking: "Move the idea" always has cards, with their source',()=>{
  const html=render({...initialContent,ideas:[]},'/observatory')
  assert.ok(html.includes('الرجل الطائر'),'With no owner ideas the deck still fills the exercise')
  assert.match(html,/class="idea-source"[^>]*>ابن سينا/)
 })
}finally{await server.close()}
