import {useEffect,useState} from 'react'
import {L} from '../lib/locale-ui'
import type {Content} from '../content'
import {stationByKey,type StationKey} from '../lib/navigation'
import {sortedWritings} from '../lib/writings'
import {salonSchedule} from '../lib/salon'

// Each station has its own image from the owner's identity; Talk is drawn as a night sky in CSS.
const art:Partial<Record<StationKey,{src:string;alt:string}>>={
 read:{src:'/images/voyage.webp',alt:'سفينة شراعية تبحر وسط المطر والضباب بين الجبال'},
 think:{src:'/images/two-minds.webp',alt:'وجهان متقابلان: رأس من خلايا جامدة، ورأس تنمو فيه أغصان ذهبية'},
}

function Featured({station,content}:{station:StationKey;content:Content}){
 // Session times depend on the clock, so they appear after mount to keep SSR and hydration equal.
 const [now,setNow]=useState<number|null>(null)
 useEffect(()=>setNow(Date.now()),[])
 if(station==='read'){
  const w=sortedWritings(content.writings)[0]
  if(!w)return null
  return <L.a className="station-featured" href={`/writings/${encodeURIComponent(w.id)}`}><L.span className="section-label">أحدث ما كُتب</L.span><L.strong>{w.title}</L.strong><L.span>{w.category}</L.span></L.a>
 }
 if(station==='think'){
  const idea=(content.ideas??[]).find(i=>!i.sample)
  if(!idea)return null
  return <L.a className="station-featured" href={`/ideas/${encodeURIComponent(idea.id)}`}><L.span className="section-label">فكرة من المرصد</L.span><L.strong>{idea.title}</L.strong><L.span>{idea.question}</L.span></L.a>
 }
 if(now===null)return null
 const schedule=salonSchedule(content.sessions??[],now),next=schedule.live??schedule.next
 if(!next)return null
 return <L.a className="station-featured" href="/salon"><L.span className="section-label">{schedule.live?'يجري الآن في المجلس':'اللقاء القادم'}</L.span><L.strong>{next.title}</L.strong><L.span>{next.question}</L.span></L.a>
}

export function StationPage({station:key,content}:{station:StationKey;content:Content}){
 const station=stationByKey(key),image=art[key]
 const [first]=station.sections
 return <L.section className={`station-page is-${key}`} aria-labelledby="station-title">
  <L.header className="station-hero">
   {image&&<L.img className="station-art" src={image.src} alt={image.alt} width={1600} height={900} loading="eager"/>}
   <L.div className="station-hero-copy wrap">
    <L.span className="station-time"><L.span className="station-sign" aria-hidden="true">{station.sign}</L.span> {station.time}</L.span>
    <L.h1 id="station-title">{station.title}</L.h1>
    <L.p className="publication-lead">{station.intro}</L.p>
    {first&&<L.a className="primary station-start" href={first[0]}>ابدأ من هنا ←</L.a>}
   </L.div>
  </L.header>
  <L.div className="wrap station-body">
   <L.ul className="station-sections-grid">{station.sections.map(([href,label,description])=><L.li key={href}><L.a href={href}><L.strong>{label}</L.strong><L.span>{description}</L.span></L.a></L.li>)}</L.ul>
   <Featured station={key} content={content}/>
  </L.div>
 </L.section>
}
