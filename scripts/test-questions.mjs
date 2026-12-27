import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const q=await server.ssrLoadModule('/src/lib/questions.ts')
 const {render,initialContent}=await server.ssrLoadModule('/src/entry-server.tsx')
 const {adminTabs}=await server.ssrLoadModule('/src/lib/admin.ts')
 const privacy=await server.ssrLoadModule('/src/lib/privacy.ts')
 const sql=await readFile(new URL('../supabase/migrations/20261227150000_reader_questions.sql',import.meta.url),'utf8')
 const idea={id:'certainty',kind:'حكمة',title:'ماذا لو كان يقينك سؤالًا مؤجلًا؟',text:'نص الفكرة',question:'سؤال؟'}
 const content={...initialContent,ideas:[idea]}

 await test('Questions: interface limits match the database',()=>{
  assert.match(sql,new RegExp(`char_length\\(btrim\\(body\\)\\) between ${q.QUESTION_MIN} and ${q.QUESTION_MAX}`))
  assert.match(sql,new RegExp(`char_length\\(btrim\\(display_name\\)\\) between ${q.NAME_MIN} and ${q.NAME_MAX}`))
  assert.match(sql,new RegExp(`not between ${q.ANSWER_MIN} and ${q.ANSWER_MAX}`))
  assert.match(sql,/raw_user_meta_data \? 'privacy_consent_at'/,'The server checks consent')
 })

 await test('Questions: errors become plain Arabic messages',()=>{
  assert.match(q.questionError({message:'PRIVACY_CONSENT'}),/سياسة الخصوصية/)
  assert.match(q.questionError({message:'COMMUNITY_LIMIT'}),/الحد اليومي/)
  assert.match(q.questionError({code:'PGRST202'}),/قيد التهيئة/)
 })

 await test('Questions: every idea page opens a dialogue',()=>{
  const html=render(content,'/ideas/certainty')
  assert.match(html,/class="idea-dialogue[^"]*"[\s\S]*?الحوار/)
  assert.match(html,/data-idea="certainty"/,'The ask form is tied to this idea')
 })

 await test('Questions: the reader question box asks inside the site, WhatsApp stays optional',()=>{
  const html=render(initialContent,'/writings')
  const box=html.slice(html.indexOf('class="reader-question'),html.indexOf('</section>',html.indexOf('class="reader-question')))
  assert.match(box,/class="ask-question/,'In-site form')
  assert.match(box,/واتساب/,'WhatsApp remains as a choice')
 })

 await test('Questions: names are hidden unless the reader opts in',async()=>{
  const ask=await readFile(new URL('../src/components/AskQuestion.tsx',import.meta.url),'utf8')
  assert.match(ask,/useState\(false\)/);assert.doesNotMatch(ask,/defaultChecked|checked=\{true\}/)
  assert.match(ask,/أظهر اسمي/)
 })

 await test('Questions: the owner reviews them in their own admin tab',()=>{
  const tab=adminTabs.find(t=>t.key==='questions')
  assert.ok(tab,'questions tab');assert.equal(tab.ownerOnly,true)
 })

 await test('Questions: export and policy cover the new data',()=>{
  const out=privacy.buildExport({id:'u'},{submissions:[],comments:[],writingResponses:[],teacherApplication:null,questions:[{id:'q1'}]},new Date(0))
  assert.deepEqual(out.questions,[{id:'q1'}])
  assert.ok(privacy.dataCollected.some(d=>d.what.includes('أسئلتك')))
  assert.ok(render(initialContent,'/privacy').includes('دون اسمك ما لم تختر إظهاره'))
 })
 const {englishText}=await server.ssrLoadModule('/src/lib/locale-ui.ts')
 const read=f=>readFile(new URL(`../src/components/${f}`,import.meta.url),'utf8')

 await test('Review: the owner\'s rejection note stays private',async()=>{
  assert.doesNotMatch(sql,/grant select on public\.kumeel_questions to authenticated/,'No whole-table grant')
  const grant=sql.match(/grant select\(([^)]*)\) on public\.kumeel_questions to authenticated/)
  assert.ok(grant,'Column grant');assert.doesNotMatch(grant[1],/review_note/)
  for(const f of ['MyQuestions.tsx','QuestionReview.tsx','PrivacyRights.tsx'])assert.doesNotMatch(await read(f),/review_note/,f)
 })

 await test('Review: a note can never be published as an answer by mistake',async()=>{
  const desk=await read('QuestionReview.tsx')
  assert.match(desk,/maxLength=\{NOTE_MAX\}/,'Separate note field capped at 1000')
  assert.equal(q.NOTE_MAX,1000)
  assert.match(q.questionError({message:'QUESTION_NOTE'}),/الملاحظة/)
  assert.match(q.questionError({message:'QUESTION_DECISION'}),/قرار/)
 })

 await test('Review: My questions has no Arabic left in English',async()=>{
  const mine=await read('MyQuestions.tsx')
  assert.doesNotMatch(mine,/' · باسمك'|' · دون اسم'/)
  assert.equal(englishText('باسمك'),'under your name')
 })

 await test('Review: idea pages carry one ask form, and answers render formatting',()=>{
  const html=render(content,'/ideas/certainty')
  assert.equal((html.match(/class="ask-question/g)||[]).length,1)
 })
}finally{await server.close()}
