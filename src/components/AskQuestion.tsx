import {useEffect,useState,type FormEvent} from 'react'
import type {User} from '@supabase/supabase-js'
import {L} from '../lib/locale-ui'
import {supabase} from '../lib/cloud'
import {hasConsent} from '../lib/privacy'
import {askQuestion,questionError,NAME_MAX,QUESTION_MAX,QUESTION_MIN} from '../lib/questions'

// A reader's question, answered by Kumeel in public. Anonymous unless the reader opts in to their name.
export function AskQuestion({ideaId}:{ideaId:string|null}){
 const [user,setUser]=useState<User|null>(null),[ready,setReady]=useState(false)
 const [body,setBody]=useState(''),[showName,setShowName]=useState(false),[name,setName]=useState('')
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[sent,setSent]=useState(false)
 useEffect(()=>{
  let active=true
  supabase.auth.getSession().then(({data})=>{if(active){setUser(data.session?.user??null);setReady(true)}}).catch(()=>{if(active)setReady(true)})
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(active)setUser(session?.user??null)})
  return ()=>{active=false;subscription.unsubscribe()}
 },[])
 async function submit(e:FormEvent){
  e.preventDefault()
  if(busy)return
  setBusy(true);setMessage('')
  try{await askQuestion({ideaId,body,showName,name});setSent(true);setBody('')}
  catch(error){setMessage(questionError(error))}
  finally{setBusy(false)}
 }
 const member=Boolean(user?.email_confirmed_at)&&hasConsent(user)
 return <L.div className="ask-question" data-idea={ideaId??''}>
  {!ready?<L.p className="privacy-note" role="status">جارٍ التحقق من حسابك…</L.p>
  :sent?<L.p className="ask-sent" role="status">{ideaId?'وصل سؤالك. سيظهر هنا مع جواب كميل بعد مراجعته.':'وصل سؤالك. سيظهر مع جواب كميل في مرصد الأفكار بعد مراجعته.'} <L.button type="button" className="text-link" onClick={()=>setSent(false)}>اسأل سؤالًا آخر</L.button></L.p>
  :!member?<L.p className="ask-signin">{user?'وافق على سياسة الخصوصية وأكّد بريدك لتسأل.':'الأسئلة للأعضاء، ليبقى الحوار جادًّا وآمنًا.'} <L.a className="text-link" href="/member">{user?'مساحة العضو ←':'سجّل الدخول لتسأل ←'}</L.a></L.p>
  :<L.form onSubmit={submit}>
   <L.label htmlFor={`ask-${ideaId??'general'}`}>سؤالك</L.label>
   <L.textarea id={`ask-${ideaId??'general'}`} rows={4} required minLength={QUESTION_MIN} maxLength={QUESTION_MAX} value={body} disabled={busy} onChange={e=>setBody(e.target.value)} placeholder="ما الذي يشغلك في هذه الفكرة؟"/>
   <L.label className="consent-check"><L.input type="checkbox" checked={showName} disabled={busy} onChange={e=>setShowName(e.target.checked)}/><L.span>أظهر اسمي مع السؤال</L.span></L.label>
   {showName&&<L.input aria-label="الاسم الظاهر" required minLength={2} maxLength={NAME_MAX} value={name} disabled={busy} onChange={e=>setName(e.target.value)} placeholder="الاسم الذي يظهر للقرّاء"/>}
   <L.button className="primary" disabled={busy||body.trim().length<QUESTION_MIN}>{busy?'جارٍ الإرسال…':'أرسل السؤال ←'}</L.button>
   <L.p className="privacy-note">يُنشر سؤالك مع الجواب دون اسمك ما لم تختر إظهاره، ولا يُنشر شيء قبل مراجعة كميل. <L.a href="/privacy">سياسة الخصوصية</L.a></L.p>
  </L.form>}
  {message&&<L.p className="ask-error" role="alert">{message}</L.p>}
 </L.div>
}
