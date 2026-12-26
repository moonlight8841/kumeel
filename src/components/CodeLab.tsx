import {useState} from 'react'
import {L} from '../lib/locale-ui'
import {CodeBlock} from './CodeBlock'

const starters={
 python:{label:'Python',code:"# مساحة الدائرة: غيّر نصف القطر ثم اضغط شغّل\nimport math\n\nr = 3\nprint('المساحة =', round(math.pi * r ** 2, 2))"},
 javascript:{label:'JavaScript',code:"// متتالية فيبوناتشي: ماذا يحدث لو غيّرت 10؟\nlet a = 0, b = 1\nfor (let i = 0; i < 10; i++) {\n  console.log(a)\n  ;[a, b] = [b, a + b]\n}"},
} as const
type Lang=keyof typeof starters

// A free bench for programming and engineering. Code runs in the reader's browser and is kept only there.
export function CodeLab(){
 const [lang,setLang]=useState<Lang>('python')
 return <L.section className="wrap section code-lab" aria-labelledby="lab-title">
  <L.span className="section-label">مختبر البرمجة والهندسة</L.span>
  <L.h1 id="lab-title">جرّب الفكرة بيدك.</L.h1>
  <L.p className="publication-lead">اكتب الكود وشغّله مباشرة. يعمل كل شيء داخل متصفحك، ولا يُرسل ما تكتبه إلى أي خادم، ويُحفظ على جهازك فقط.</L.p>
  <L.div className="tabs" role="tablist" aria-label="لغة البرمجة">{(Object.keys(starters) as Lang[]).map(key=><L.button key={key} role="tab" aria-selected={lang===key} onClick={()=>setLang(key)}>{starters[key].label}</L.button>)}</L.div>
  <CodeBlock key={lang} lang={lang} code={starters[lang].code} storageKey={`kumeel-lab-${lang}`}/>
  <L.p className="privacy-note">نصيحة: «أعد الأصل» يعيد المثال الأول، و«أوقف» يوقف أي حلقة لا تنتهي.</L.p>
 </L.section>
}
