import {L} from '../lib/locale-ui'
import {stations} from '../lib/navigation'

export function SiteFooter(){
 return <L.footer className="footer wrap site-footer"><L.div className="footer-brand"><L.a href="/" className="wordmark">كميل<L.span className="wordmark-star" aria-hidden="true">✦</L.span></L.a><L.p>كميل ال نهاب · مساحة للفكر والعلم والحوار</L.p></L.div><L.nav className="footer-stations" aria-label="روابط التذييل">{stations.map(s=><L.div key={s.key}><L.a className="footer-station" href={s.href}><L.span aria-hidden="true">{s.sign}</L.span> {s.title}</L.a>{s.sections.map(([href,label])=><L.a key={href} href={href}>{label}</L.a>)}</L.div>)}<L.div><L.a href="/privacy">الخصوصية</L.a></L.div></L.nav><L.a className="editor-link" href="/admin">لوحة الإدارة ↗</L.a></L.footer>
}
