import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const {render,initialContent,publicPaths}=await server.ssrLoadModule('/src/entry-server.tsx')
 const privacy=await server.ssrLoadModule('/src/lib/privacy.ts')
 const main=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>'))

 await test('Privacy: page renders with version, contact and every processor',()=>{
  const html=render(initialContent,'/privacy')
  for(const text of ['سياسة الخصوصية','2026-12-27','kumeelalnahab@gmail.com'])assert.ok(html.includes(text),text)
  assert.equal(privacy.processors.length,6)
  for(const p of privacy.processors)assert.ok(html.includes(p.name),p.name)
 })

 await test('Privacy: listed publicly and linked from the footer',()=>{
  const paths=publicPaths(initialContent)
  assert.ok(paths.includes('/privacy'))
  assert.ok(paths.includes('/en/privacy'))
  assert.ok(render(initialContent,'/').includes('href="/privacy"'))
 })

 await test('Privacy: English edition has no Arabic in the policy',()=>{
  const body=main(render(initialContent,'/en/privacy'))
  assert.ok(body.includes('Privacy Policy'))
  const arabic=body.replace(/<[^>]+>/g,' ').match(/[^\s<>]*[ء-ي][^\s<>]*/g)
  assert.equal(arabic,null,`Arabic left: ${arabic?.slice(0,5).join(' | ')}`)
 })

 await test('Privacy: rights and breach duty are stated',()=>{
  const html=render(initialContent,'/privacy')
  for(const text of ['30 يومًا','احذف حسابي','72 ساعة'])assert.ok(html.includes(text),text)
 })
 await test('Privacy: consent helpers',()=>{
  assert.equal(privacy.hasConsent(null),false)
  assert.equal(privacy.hasConsent({user_metadata:{}}),false)
  assert.equal(privacy.hasConsent({user_metadata:{privacy_consent_at:'2026-12-27T00:00:00.000Z'}}),true)
  assert.deepEqual(privacy.consentMetadata(new Date('2026-12-27T00:00:00Z')),{privacy_consent_at:'2026-12-27T00:00:00.000Z',privacy_version:'2026-12-27'})
 })

 await test('Privacy: signup and the member gate ask for unchecked consent',async()=>{
  for(const file of ['../src/components/LoginForm.tsx','../src/components/ConsentGate.tsx']){
   const source=await readFile(new URL(file,import.meta.url),'utf8')
   assert.match(source,/CONSENT_LABEL/,file)
   assert.match(source,/type="checkbox"/,file)
   assert.doesNotMatch(source,/defaultChecked|checked=\{true\}/,file)
  }
  const login=await readFile(new URL('../src/components/LoginForm.tsx',import.meta.url),'utf8')
  assert.match(login,/data:consentMetadata\(new Date\(\)\)/)
  const member=await readFile(new URL('../src/components/MemberSpace.tsx',import.meta.url),'utf8')
  assert.match(member,/!hasConsent\(user\)/,'Google and older accounts meet the consent gate')
 })

 await test('Privacy: data notices beside the reader chat and comment form',async()=>{
  const chat=await readFile(new URL('../src/components/ReaderChat.tsx',import.meta.url),'utf8')
  assert.match(chat,/Google Gemini/);assert.match(chat,/href="\/privacy"/)
  const community=await readFile(new URL('../src/components/CommunityPage.tsx',import.meta.url),'utf8')
  assert.match(community,/يظهر اسمك ونص تعليقك علنًا بعد المراجعة\./);assert.match(community,/href="\/privacy"/)
 })
 await test('Privacy: export bundles account and rows',()=>{
  const out=privacy.buildExport({id:'u1',email:'a@b.c',created_at:'x',user_metadata:{privacy_consent_at:'t'}},{submissions:[1],comments:[2],teacherApplication:null},new Date('2026-12-27T00:00:00Z'))
  assert.deepEqual(out,{exported_at:'2026-12-27T00:00:00.000Z',policy_version:'2026-12-27',account:{id:'u1',email:'a@b.c',created_at:'x',consent:'t'},submissions:[1],comments:[2],teacher_application:null})
  assert.deepEqual(privacy.buildExport({id:'u2'},{submissions:[],comments:[],teacherApplication:null},new Date(0)).account,{id:'u2',email:null,created_at:null,consent:null})
 })

 await test('Privacy: migration grants delete only to authenticated',async()=>{
  const sql=await readFile(new URL('../supabase/migrations/20261227120000_privacy_rights.sql',import.meta.url),'utf8')
  assert.match(sql,/security definer set search_path=''/)
  assert.match(sql,/grant execute on function public\.kumeel_delete_my_account\(text\) to authenticated/)
  assert.match(sql,/revoke all on function public\.kumeel_delete_my_account\(text\) from public, anon/)
  assert.ok(sql.includes(`'${privacy.DELETE_PHRASE}'`),'SQL and UI share the confirmation phrase')
 })

 await test('Privacy: member space offers export and deletion',async()=>{
  const member=await readFile(new URL('../src/components/MemberSpace.tsx',import.meta.url),'utf8')
  assert.match(member,/<PrivacyRights/)
  const rights=await readFile(new URL('../src/components/PrivacyRights.tsx',import.meta.url),'utf8')
  assert.match(rights,/kumeel_delete_my_account/);assert.match(rights,/action:'delete'/);assert.match(rights,/kumeel-my-data\.json/)
  assert.match(rights,/disabled=\{[^}]*DELETE_PHRASE/,'Delete stays disabled until the phrase is typed')
 })
}finally{await server.close()}
