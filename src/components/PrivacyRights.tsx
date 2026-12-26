import {useState} from 'react'
import type {User} from '@supabase/supabase-js'
import {L} from '../lib/locale-ui'
import {supabase} from '../lib/cloud'
import {DELETE_PHRASE,buildExport} from '../lib/privacy'

// PDPL rights of access and erasure, self-service inside the member space.
export function PrivacyRights({user,startOpen=false}:{user:User;startOpen?:boolean}){
 const [confirming,setConfirming]=useState(startOpen),[phrase,setPhrase]=useState('')
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[deleted,setDeleted]=useState(false)

 async function download(){
  setBusy(true);setMessage('')
  try{
   const [subs,comments,teacher]=await Promise.all([
    supabase.from('kumeel_submissions').select('*').eq('author_id',user.id),
    supabase.from('kumeel_community_comments').select('*').eq('author_id',user.id),
    supabase.from('kumeel_teacher_applications').select('*').eq('user_id',user.id).maybeSingle(),
   ])
   const error=subs.error??comments.error??teacher.error
   if(error)throw error
   const data=buildExport(user,{submissions:subs.data??[],comments:comments.data??[],teacherApplication:teacher.data??null},new Date())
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
   // Best effort: a chat-service outage must not block erasure; the server logs failures.
   if(session)await fetch('/api/stream-chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({action:'delete'})}).catch(()=>null)
   const {error}=await supabase.rpc('kumeel_delete_my_account',{p_confirm:DELETE_PHRASE})
   if(error)throw error
   setDeleted(true)
   await supabase.auth.signOut().catch(()=>null)
  }catch{setMessage('تعذّر حذف الحساب. حاول مجددًا أو راسلنا لنحذفه يدويًا.')}
  finally{setBusy(false)}
 }

 if(deleted)return <L.section className="privacy-rights-panel" role="status"><L.h2>حُذف حسابك وكل بياناتك.</L.h2><L.p>شكرًا لأنك كنت معنا.</L.p></L.section>
 return <L.section className="privacy-rights-panel" aria-labelledby="privacy-rights-title">
  <L.h2 id="privacy-rights-title">بياناتك وحقوقك</L.h2>
  <L.p>يمكنك تنزيل نسخة من كل ما نحفظه عنك، أو حذف حسابك نهائيًا. <L.a className="text-link" href="/privacy">سياسة الخصوصية</L.a></L.p>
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
