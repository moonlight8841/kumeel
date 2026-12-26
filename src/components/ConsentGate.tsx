import {useState,type ReactNode} from 'react'
import {L} from '../lib/locale-ui'
import {supabase} from '../lib/cloud'
import {CONSENT_LABEL,consentMetadata} from '../lib/privacy'

// Accounts created through Google, or before the policy existed, have no recorded consent yet.
export function ConsentGate({onAccepted,decline}:{onAccepted:()=>void;decline?:ReactNode}){
 const [agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 async function accept(){
  setBusy(true);setMessage('')
  const {error}=await supabase.auth.updateUser({data:consentMetadata(new Date())})
  setBusy(false)
  if(error){setMessage('تعذّر حفظ موافقتك. حاول مجددًا.');return}
  onAccepted()
 }
 return <L.section className="wrap section member-login" aria-labelledby="consent-title">
  <L.span className="section-label">قبل أن تبدأ</L.span>
  <L.h1 id="consent-title">خصوصيتك أولًا.</L.h1>
  <L.p>نحتاج موافقتك الصريحة قبل أن نحفظ ما تكتبه في مساحة العضو. اقرأ ما نجمعه ولماذا وأين يُحفظ، ثم قرّر.</L.p>
  <L.p><L.a className="text-link" href="/privacy" target="_blank" rel="noopener">اقرأ سياسة الخصوصية ↗</L.a></L.p>
  <L.label className="consent-check"><L.input type="checkbox" checked={agreed} disabled={busy} onChange={e=>setAgreed(e.target.checked)}/><L.span>{CONSENT_LABEL}</L.span></L.label>
  <L.div className="editor-inline-actions"><L.button className="primary" disabled={!agreed||busy} onClick={accept}>{busy?'جارٍ الحفظ…':'أوافق وأتابع ←'}</L.button><L.button className="text-link" disabled={busy} onClick={()=>void supabase.auth.signOut()}>لا أوافق — تسجيل الخروج</L.button></L.div>
  {decline}
  <L.p role="status" className="privacy-note">{message}</L.p>
 </L.section>
}
