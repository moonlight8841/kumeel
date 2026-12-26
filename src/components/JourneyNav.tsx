import {L,useLocale} from '../lib/locale-ui'
import {nextStation,sectionFor,stationByKey,stationFor} from '../lib/navigation'

// "Read ✦ Writings": where the visitor is on the journey. Pages outside it show nothing.
export function JourneyCrumb({path}:{path:string}){
 const key=stationFor(path)
 if(!key)return null
 const station=stationByKey(key),section=sectionFor(path)
 return <L.nav className="journey-crumb wrap" aria-label="موقعك في الرحلة">
  <L.a href={station.href} aria-current={path===station.href?'page':undefined}><L.span className="station-sign" aria-hidden="true">{station.sign}</L.span> {station.label}</L.a>
  {section&&<><L.span className="journey-sep" aria-hidden="true">/</L.span><L.a href={section[0]} aria-current={path===section[0]?'page':undefined}>{section[1]}</L.a></>}
 </L.nav>
}

// Every page on the journey ends by pointing to the next station, so no visitor is left at a dead end.
export function NextStation({path}:{path:string}){
 const locale=useLocale()
 const key=stationFor(path)
 if(!key)return null
 const next=stationByKey(nextStation(key))
 return <L.aside className={`next-station wrap is-${next.key}`} aria-label="محطتك التالية">
  <L.span className="section-label">محطتك التالية</L.span>
  <L.a href={next.href}><L.span className="station-sign" aria-hidden="true">{next.sign}</L.span><L.strong>{next.title}</L.strong><L.span>{next.intro}</L.span><L.span className="text-link" aria-hidden="true">{locale==='en'?'→':'←'}</L.span></L.a>
 </L.aside>
}
