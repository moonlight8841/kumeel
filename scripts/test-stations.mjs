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
 const {publicPaths}=await server.ssrLoadModule('/src/lib/pages.ts')
 const main=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>'))

 await test('Stations: each station has a public page in both editions',()=>{
  const paths=publicPaths(initialContent)
  for(const p of ['/read','/think','/talk','/en/read','/en/think','/en/talk'])assert.ok(paths.includes(p),p)
 })

 await test('Stations: a station page lists its sections and where to start',()=>{
  const html=main(render(initialContent,'/think'))
  assert.ok(html.includes('فكّر وافهم'))
  for(const href of ['/observatory','/explore'])assert.ok(html.includes(`href="${href}"`),href)
  assert.match(html,/class="[^"]*station-start[^"]*" href="\/observatory"/,'Start here points to the first section')
  assert.match(html,/src="\/images\/two-minds\.webp"/)
 })

 await test('Stations: empty featured items are left out, never faked',()=>{
  const empty={...initialContent,writings:[],ideas:[],sessions:[]}
  for(const p of ['/read','/think','/talk'])assert.ok(!main(render(empty,p)).includes('station-featured'),p)
  const withWriting={...initialContent,writings:[{id:'w1',title:'نص مختار',category:'تأملات',text:'كلمات',publishedAt:'2026-12-01'}]}
  assert.match(main(render(withWriting,'/read')),/station-featured[\s\S]*?href="\/writings\/w1"/)
 })

 await test('Stations: English station pages are fully English',()=>{
  for(const p of ['/en/read','/en/think','/en/talk']){
   const text=main(render(initialContent,p)).replace(/<[^>]+>/g,' ')
   const arabic=text.match(/[^\s]*[ء-ي][^\s]*/g)
   assert.equal(arabic,null,`${p}: ${arabic?.slice(0,4).join(' | ')}`)
  }
 })
 const {withLibrary,validSite,defaultSite}=await server.ssrLoadModule('/src/site.ts')

 await test('Stations: a home saved before stations existed gains them right after the hero',()=>{
  const live=['hero','story','writings','explore','observatory','salon','quote','contact'].map(key=>({key,label:key,visible:true}))
  const site={...defaultSite,sections:live}
  assert.ok(validSite(site),'The owner\'s stored settings stay valid')
  const upgraded=withLibrary(site)
  assert.equal(upgraded.sections[1].key,'stations')
  assert.ok(validSite(upgraded))
 })

 await test('Stations: the home page offers the three journeys',()=>{
  const html=render(initialContent,'/')
  const block=html.slice(html.indexOf('class="home-stations'),html.indexOf('</section>',html.indexOf('class="home-stations')))
  for(const href of ['/read','/think','/talk'])assert.ok(block.includes(`href="${href}"`),href)
  assert.ok(block.includes('اختر رحلتك'))
 })
}finally{await server.close()}
