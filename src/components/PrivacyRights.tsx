import {useState} from 'react'
import type {User} from '@supabase/supabase-js'
import {L} from '../lib/locale-ui'
import {supabase} from '../lib/cloud'
import {DELETE_PHRASE,buildExport} from '../lib/privacy'

export function AccountDeleted(){
 return <L.section className="wrap section member-login privacy-rights-panel" role="status"><L.h1>حُذف حسابك وكل بياناتك.</L.h1><L.p>شكرًا لأنك كنت معنا.</L.p><L.a className="text-link" href="/">العودة إلى الرئيسية ←</L.a></L.section>
}

// PDPL rights of access and erasure, self-service inside the member space.
export function PrivacyRights({user,onDeleted}:{user:User;onDeleted:()=>void}){
 const [confirming,setConfirming]=useState(false),[phrase,setPhrase]=useState('')
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('')

 async function download(){
  setBusy(true);setMessage('')
  try{
   const [subs,comments,responses,teacher,questions]=await Promise.all([
    supabase.from('kumeel_submissions').select('*').eq('author_id',user.id),
    supabase.from('kumeel_community_comments').select('*').eq('author_id',user.id),
    supabase.from('kumeel_writing_responses').select('*').eq('author_id',user.id),
    supabase.from('kumeel_teacher_applications').select('*').eq('user_id',user.id).maybeSingle(),
    supabase.from('kumeel_questions').select('id,idea_id,body,show_name,display_name,status,answer,created_at,answered_at').eq('author_id',user.id),
   ])
   // Writing responses exist only in the hosted database; elsewhere the table is simply absent.
   const absent=(e:{code?:string}|null)=>['42P01','PGRST205'].includes(e?.code??'')
   const error=subs.error??comments.error??(absent(responses.error)?null:responses.error)??teacher.error??(absent(questions.error)?null:questions.error)
   if(error)throw error
   const data=buildExport(user,{submissions:subs.data??[],comments:comments.data??[],writingResponses:responses.data??[],teacherApplication:teacher.data??null,questions:questions.data??[]},new Date())
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
   const link=Object.assign(document.createElement('a'),{href:url,download:'kumeel-my-data.json'})
   link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
   setMessage('نُزّلت بياناتك في ملف kumeel-my-data.json.')
  }catch{setMessage('تعذّر تجهيز بياناتك. حاول مجددًا أو راسلنا.')}
  finally{setBusy(false)}
 }

 async function remove(){
  if(phrase.trim()!==DELETE_PHRASE)return
  setBusy(true);setMessage('')
  try{
   const {data:{session}}=await supabase.auth.getSession()
   if(!session){setMessage('انتهت جلسة الدخول. سجّل الدخول مجددًا ثم أعد المحاولة.');return}
   // Dry run first: an owner account or a revoked session is refused before any chat history is erased.
   const check=await supabase.rpc('kumeel_delete_my_account',{p_confirm:DELETE_PHRASE,p_dry_run:true})
   if(check.error){setMessage(check.error.message.includes('PRIVACY_OWNER')?'حساب المالك لا يُحذف من هنا.':check.error.message.includes('PRIVACY_AUTH')?'انتهت جلسة الدخول. سجّل الدخول مجددًا ثم أعد المحاولة.':'تعذّر حذف الحساب. حاول مجددًا أو راسلنا لنحذفه يدويًا.');return}
   // Best effort: a chat-service outage must not block erasure; the server logs failures.
   await fetch('/api/stream-chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({action:'delete'})}).catch(()=>null)
   const {error}=await supabase.rpc('kumeel_delete_my_account',{p_confirm:DELETE_PHRASE})
   if(error)throw error
   // Report first: signing out unmounts this panel, so the parent shows the confirmation.
   onDeleted()
   await supabase.auth.signOut({scope:'local'}).catch(()=>null)
  }catch{setMessage('تعذّر حذف الحساب. حاول مجددًا أو راسلنا لنحذفه يدويًا.')}
  finally{setBusy(false)}
 }

 return <L.section className="privacy-rights-panel" aria-labelledby="privacy-rights-title">
  <L.h2 id="privacy-rights-title">بياناتك وحقوقك</L.h2>
  <L.p>يمكنك تنزيل نسخة من بياناتك (رسائل المجلس تُطلب بالبريد)، أو حذف حسابك نهائيًا. <L.a className="text-link" href="/privacy">سياسة الخصوصية</L.a></L.p>
  <L.div className="actions"><L.button disabled={busy} onClick={download}>نزّل بياناتي</L.button><L.button disabled={busy} aria-expanded={confirming} onClick={()=>setConfirming(!confirming)}>احذف حسابي</L.button></L.div>
  {confirming&&<L.div className="privacy-danger">
   <L.p><L.strong>الحذف نهائي ولا يمكن التراجع عنه.</L.strong> سيُحذف حسابك وكل مساهماتك وتعليقاتك، بما فيها المنشورة، وصفحتك كمعلم إن وُجدت، ورسائلك في المجلس.</L.p>
   <L.label htmlFor="privacy-delete-phrase">{`اكتب «${DELETE_PHRASE}» للتأكيد`}</L.label>
   <L.input id="privacy-delete-phrase" value={phrase} disabled={busy} autoComplete="off" onChange={e=>setPhrase(e.target.value)}/>
   <L.button className="primary" disabled={busy||phrase.trim()!==DELETE_PHRASE} onClick={remove}>{busy?'جارٍ الحذف…':'احذف حسابي نهائيًا'}</L.button>
  </L.div>}
  <L.p role="status" className="privacy-note">{message}</L.p>
 </L.section>
}
