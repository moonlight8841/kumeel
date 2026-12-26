import {useEffect,useState} from 'react'
import {supabase} from '../lib/cloud'
import {answerQuestion,questionError,questionStatus,ANSWER_MAX,ANSWER_MIN,type Question} from '../lib/questions'

// The owner's desk for readers' questions: answer in public, or decline with a private note.
// The questioner's name appears only if they chose to show it; their account stays private.
export function QuestionReview(){
 const [filter,setFilter]=useState<Question['status']>('pending')
 const [items,setItems]=useState<Question[]>([]),[selected,setSelected]=useState<Question|null>(null)
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[version,setVersion]=useState(0)
 useEffect(()=>{
  let active=true;setBusy(true);setMessage('')
  supabase.from('kumeel_questions').select('id,idea_id,body,show_name,display_name,status,answer,review_note,revision,created_at,answered_at').eq('status',filter).order('created_at').limit(50)
   .then(({data,error})=>{if(!active)return;if(error)setMessage(questionError(error));else setItems((data??[]) as Question[]);setBusy(false)})
  return ()=>{active=false}
 },[filter,version])
 function open(q:Question){setSelected(q);setText(q.status==='answered'?q.answer:'');setMessage('')}
 async function decide(decision:'answered'|'rejected'){
  if(!selected||busy)return
  if(decision==='answered'&&text.trim().length<ANSWER_MIN){setMessage(`اكتب الجواب في ${ANSWER_MIN} أحرف على الأقل.`);return}
  if(!window.confirm(decision==='answered'?'نشر السؤال وجوابك للناس؟':'عدم نشر هذا السؤال؟ لن يرى أحد ملاحظتك.'))return
  setBusy(true)
  try{await answerQuestion(selected,decision,text);setSelected(null);setText('');setMessage(decision==='answered'?'نُشر الجواب في المرصد.':'لن يُنشر هذا السؤال.');setVersion(v=>v+1)}
  catch(error){setMessage(questionError(error))}
  finally{setBusy(false)}
 }
 return <section className="community-review question-review">
  <h2>أسئلة القرّاء</h2>
  <p>كل سؤال تجيب عنه يُنشر مع جوابك في المرصد، تحت فكرته إن كان عن فكرة. يظهر اسم السائل فقط إن اختار إظهاره.</p>
  <div className="tabs" role="tablist" aria-label="حالة الأسئلة">{(Object.keys(questionStatus) as Question['status'][]).map(s=><button key={s} role="tab" aria-selected={filter===s} onClick={()=>{setFilter(s);setSelected(null)}}>{questionStatus[s]}</button>)}</div>
  <p role="status" className="admin-muted">{busy?'جارٍ التحميل…':message}</p>
  {!busy&&!items.length&&<p className="admin-empty">لا توجد أسئلة في هذه القائمة.</p>}
  <ol className="admin-list">{items.map(q=><li key={q.id}><button type="button" aria-pressed={selected?.id===q.id} onClick={()=>open(q)}>
   <strong>{q.body.length>120?q.body.slice(0,120)+'…':q.body}</strong>
   <small>{q.idea_id?`حول الفكرة: ${q.idea_id}`:'سؤال عام'} · {q.show_name?`باسم: ${q.display_name}`:'دون اسم'} · {new Date(q.created_at).toLocaleDateString('ar-SA',{calendar:'gregory'})}</small>
  </button></li>)}</ol>
  {selected&&<div className="admin-card question-answer">
   <h3>السؤال</h3><p className="preserve-lines">{selected.body}</p>
   <label>{filter==='rejected'?'ملاحظة خاصة (لا تُنشر)':'جوابك (يُنشر مع السؤال)'}
    <textarea rows={8} maxLength={ANSWER_MAX} value={text} disabled={busy} onChange={e=>setText(e.target.value)}/>
   </label>
   <small>{text.length} / {ANSWER_MAX} · يمكنك استخدام **عريض** وفقرات منفصلة بسطر فارغ.</small>
   <div className="editor-inline-actions"><button className="primary" disabled={busy} onClick={()=>decide('answered')}>{selected.status==='answered'?'تحديث الجواب المنشور':'انشر الجواب'}</button><button disabled={busy} onClick={()=>decide('rejected')}>لا يُنشر</button><button type="button" disabled={busy} onClick={()=>setSelected(null)}>إغلاق</button></div>
  </div>}
 </section>
}
