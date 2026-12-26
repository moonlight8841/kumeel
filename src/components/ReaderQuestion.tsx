import {L} from '../lib/locale-ui'
import type {Content} from '../content'
import {defaultSite} from '../site'
import {AskQuestion} from './AskQuestion'

// The question box at the foot of every page: asked inside the site and answered by Kumeel in public.
// WhatsApp stays as a choice for anyone who prefers a private conversation.
export function ReaderQuestion({content}:{content:Content}){
 const site=content.site??defaultSite
 const whatsapp=site.showWhatsapp&&site.whatsapp?`https://wa.me/${site.whatsapp}?text=${encodeURIComponent('سؤال لمنصة كميل:\n\nأرجو عدم نشر اسمي أو بياناتي دون موافقتي.')}`:null
 return <L.section className="reader-question wrap" aria-labelledby="reader-question-title">
  <L.div><L.span className="section-label">من سؤالك تبدأ فكرة</L.span><L.h2 id="reader-question-title">سؤال يؤرقك؟<L.br/>قناعة تود اختبارها؟</L.h2><L.p>اسأل هنا، وسيجيبك كميل أمام الجميع في مرصد الأفكار. لا يُنشر شيء قبل مراجعته.</L.p>
   {whatsapp&&<L.p className="reader-question-alt">تفضّل حديثًا خاصًا؟ <L.a className="text-link" href={whatsapp} target="_blank" rel="noopener noreferrer">أرسل سؤالك عبر واتساب ↗</L.a></L.p>}
  </L.div>
  <AskQuestion ideaId={null}/>
 </L.section>
}
