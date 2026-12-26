import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const nav=await server.ssrLoadModule('/src/lib/navigation.ts')
 const {render,initialContent}=await server.ssrLoadModule('/src/entry-server.tsx')
 const header=html=>html.slice(html.indexOf('<header'),html.indexOf('</header>'))
 const footer=html=>html.slice(html.lastIndexOf('<footer'),html.lastIndexOf('</footer>'))

 await test('Stations: every section belongs to one station, detail pages included',()=>{
  assert.deepEqual(nav.stations.map(s=>[s.key,s.href,s.sign]),[['read','/read','✧'],['think','/think','✦'],['talk','/talk','★']])
  const cases={'/writings':'read','/writings/x':'read','/library':'read','/library/b':'read','/music':'read','/about':'read','/observatory':'think','/ideas/x':'think','/explore':'think','/salon':'talk','/community':'talk','/read':'read','/think':'think','/talk':'talk','/privacy':null,'/member':null,'/':null,'/missing':null}
  for(const [path,key] of Object.entries(cases))assert.equal(nav.stationFor(path),key,path)
 })

 await test('Stations: the journey cycles read → think → talk → read',()=>{
  assert.equal(nav.nextStation('read'),'think');assert.equal(nav.nextStation('think'),'talk');assert.equal(nav.nextStation('talk'),'read')
 })

 await test('Stations: the header has three doors and the footer keeps every section',()=>{
  const html=render(initialContent,'/writings')
  const doors=[...header(html).matchAll(/<a [^>]*class="station-door[^"]*"[^>]*href="([^"]+)"|<a [^>]*href="([^"]+)"[^>]*class="station-door/g)].map(m=>m[1]??m[2])
  assert.deepEqual(doors,['/read','/think','/talk'])
  for(const href of ['/writings','/library','/music','/about','/observatory','/explore','/salon','/community'])assert.ok(footer(html).includes(`href="${href}"`),href)
  assert.match(header(html),/class="station-door" href="\/read" aria-current="page"/,'The current station is marked')
  assert.doesNotMatch(header(html),/href="\/think" aria-current="page"/)
 })

 await test('Stations: internal pages show the journey crumb and the next station',()=>{
  const html=render(initialContent,'/writings')
  assert.match(html,/class="journey-crumb[^"]*"[\s\S]*?اقرأ[\s\S]*?الكتابات/)
  assert.match(html,/class="next-station[^"]*"[\s\S]*?href="\/think"/)
  const privacy=render(initialContent,'/privacy')
  assert.ok(!privacy.includes('journey-crumb'),'Pages outside the journey show no crumb')
 })
}finally{await server.close()}
