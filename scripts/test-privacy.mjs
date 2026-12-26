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
}finally{await server.close()}
