// The visitor's journey: read and enjoy → think and understand → talk and take part.
// One structure drives the header, footer, journey crumb, next-station link and station pages.
import {TEACHERS_PUBLIC} from './features'

export type StationKey='read'|'think'|'talk'
export type Section=readonly [href:string,label:string,description:string]
export type Station={key:StationKey;href:string;label:string;title:string;sign:string;time:string;intro:string;sections:readonly Section[]}

// Every section, hidden ones included; `stations` is what visitors see.
const allStations:readonly Station[]=[
 {key:'read',href:'/read',label:'اقرأ',title:'اقرأ واستمتع',sign:'✧',time:'الفجر',intro:'هنا تبدأ الرحلة: كلمات كُتبت على مهل، وكتب تستحق الصحبة، وموسيقى ترافق القراءة.',sections:[
  ['/writings','الكتابات','تأملات وشعر وفلسفة بقلم كميل.'],
  ['/library','المكتبة','كتب مختارة ورفّ قراءة شخصي.'],
  ['/music','الموسيقى والفيديو','ما يرافق القراءة ويهدّئ الفكر.'],
  ['/about','عن كميل','من يكتب هنا، ولماذا.'],
 ]},
 {key:'think',href:'/think',label:'فكّر',title:'فكّر وافهم',sign:'✦',time:'الظهيرة',intro:'حين يشتد الضوء يتضح الطريق: أفكار نختبرها، واعتراضات ننصفها، وفهم نصل إليه بأنفسنا.',sections:[
  ['/observatory','مرصد الأفكار','فكرة واعتراض وسؤال، ومختبر لاختبار قناعتك.'],
  ['/explore','اكتشف','معارف قصيرة وأسئلة تقيس ما بقي منها.'],
 ]},
 {key:'talk',href:'/talk',label:'حاور',title:'حاور وشارك',sign:'★',time:'الليل',intro:'في الليل يجتمع الرحّالة حول النار: صوتك مسموع هنا، وفكرك يُقرأ ويُحاوَر.',sections:[
  ['/salon','مجلس الحوار','لقاءات مباشرة حول سؤال واحد.'],
  ['/teachers','مجلس التعلّم','معلمون يساعدونك على الفهم.'],
  ['/community','المجتمع','مساهمات القرّاء ونقاشاتهم بعد المراجعة.'],
 ]},
]
export const stations:readonly Station[]=allStations.map(s=>({...s,sections:s.sections.filter(([href])=>TEACHERS_PUBLIC||href!=='/teachers')}))

// Detail pages that live under another section's station.
const detail:Record<string,string>={'/ideas':'/observatory','/media':'/observatory'}
const clean=(path:string)=>path.split(/[?#]/)[0].replace(/\/+$/,'')||'/'
const resolve=(path:string)=>{const p=clean(path);const prefix=Object.keys(detail).find(d=>p.startsWith(`${d}/`));return prefix?detail[prefix]:p}
const within=(path:string,href:string)=>path===href||path.startsWith(`${href}/`)

export function sectionFor(path:string):Section|null{
 const p=resolve(path)
 for(const s of stations)for(const section of s.sections)if(within(p,section[0]))return section
 return null
}
export function stationFor(path:string):StationKey|null{
 const p=resolve(path)
 return stations.find(s=>p===s.href||s.sections.some(([href])=>within(p,href)))?.key??null
}
export const stationByKey=(key:StationKey)=>stations.find(s=>s.key===key)!
export function nextStation(key:StationKey):StationKey{return stations[(stations.findIndex(s=>s.key===key)+1)%stations.length].key}

// Flat lists kept for older callers and tests, in journey order.
export const fullSiteNav:readonly (readonly [string,string])[]=[['/','الرئيسية'],...allStations.flatMap(s=>s.sections.map(([href,label])=>[href,label] as const))]
export const siteNav=fullSiteNav.filter(([href])=>TEACHERS_PUBLIC||href!=='/teachers')

export function isCurrentPath(href:string,current?:string){
 if(!current)return false
 if(href==='/')return current==='/'
 const station=stations.find(s=>s.href===href)
 if(station)return stationFor(current)===station.key
 return within(resolve(current),href)
}
