import {useEffect,useState} from 'react'
import {L} from '../lib/locale-ui'
import {supabase} from '../lib/cloud'
import {questionStatus,type Question} from '../lib/questions'

// The member's own questions and where each one stands. Only answered ones are public.
export function MyQuestions({userId}:{userId:string}){
 const [items,setItems]=useState<Question[]>([])
 useEffect(()=>{let active=true;supabase.from('kumeel_questions').select('id,idea_id,body,show_name,display_name,status,answer,revision,created_at,answered_at').eq('author_id',userId).order('created_at',{ascending:false}).limit(30).then(({data})=>{if(active)setItems((data??[]) as Question[])},()=>{/* The list is optional; the member space still works. */});return()=>{active=false}},[userId])
 if(!items.length)return null
 return <L.section className="my-questions" aria-labelledby="my-questions-title">
  <L.h2 id="my-questions-title">أسئلتي</L.h2>
  <L.ul>{items.map(q=><L.li key={q.id}><L.p>{q.body}</L.p><L.small>{questionStatus[q.status]}{' · '}{q.show_name?'باسمك':'دون اسم'}</L.small>{q.status==='answered'&&q.idea_id&&<L.a className="text-link" href={`/ideas/${encodeURIComponent(q.idea_id)}`}>اقرأ الجواب ←</L.a>}</L.li>)}</L.ul>
 </L.section>
}
