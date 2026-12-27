// Readers' questions to the Ideas Observatory. Limits mirror the checks in
// supabase/migrations/20261227150000_reader_questions.sql (a test keeps them in step).
import {supabase} from './cloud'

export const QUESTION_MIN=10,QUESTION_MAX=1000,NAME_MIN=2,NAME_MAX=60,ANSWER_MIN=10,ANSWER_MAX=4000,NOTE_MAX=1000
export type PublicQuestion={id:string;idea_id:string|null;display_name:string|null;body:string;answer:string;answered_at:string}
export type Question={id:string;idea_id:string|null;body:string;show_name:boolean;display_name:string|null;status:'pending'|'answered'|'rejected';answer:string;revision:number;created_at:string;answered_at:string|null}

export const questionStatus:Record<Question['status'],string>={pending:'بانتظار الجواب',answered:'أُجيب ونُشر',rejected:'لم يُنشر'}

export function questionError(error:unknown):string{
 const e=error as {code?:string;message?:string}
 const m=e?.message??''
 if(['PGRST205','PGRST202','42P01','42883'].includes(e?.code??''))return 'أسئلة القرّاء قيد التهيئة. احتفظ بسؤالك وحاول لاحقًا.'
 if(m.includes('PRIVACY_CONSENT'))return 'وافق على سياسة الخصوصية من مساحة العضو أولًا.'
 if(m.includes('COMMUNITY_AUTH'))return 'سجّل الدخول ببريد مؤكّد لتسأل.'
 if(m.includes('COMMUNITY_LIMIT'))return 'وصلت إلى الحد اليومي للأسئلة. حاول غدًا.'
 if(m.includes('QUESTION_NAME'))return 'اكتب الاسم الذي تريد إظهاره، أو ألغِ إظهار الاسم.'
 if(m.includes('QUESTION_CONTENT'))return `اكتب سؤالك في ${QUESTION_MIN} إلى ${QUESTION_MAX} حرف.`
 if(m.includes('QUESTION_ANSWER'))return `اكتب الجواب في ${ANSWER_MIN} إلى ${ANSWER_MAX} حرف.`
 if(m.includes('QUESTION_NOTE'))return `الملاحظة الخاصة حتى ${NOTE_MAX} حرف.`
 if(m.includes('QUESTION_DECISION'))return 'قرار غير معروف. حدّث الصفحة ثم أعد المحاولة.'
 if(m.includes('COMMUNITY_CONFLICT'))return 'تغيّر هذا السؤال في جلسة أخرى. حدّث القائمة ثم أعد المحاولة.'
 if(m.includes('COMMUNITY_FORBIDDEN'))return 'هذه العملية للمالك فقط، وتتطلب دخولًا بالتحقق الثنائي.'
 return 'تعذّر الاتصال. حاول مجددًا.'
}

export async function askQuestion(input:{ideaId:string|null;body:string;showName:boolean;name:string}):Promise<string>{
 const {data,error}=await supabase.rpc('kumeel_ask_question',{p_idea:input.ideaId,p_body:input.body.trim(),p_show_name:input.showName,p_name:input.showName?input.name.trim():null})
 if(error)throw error
 return data as string
}
export async function publicQuestions(ideaId:string|null,limit=20):Promise<PublicQuestion[]>{
 let query=supabase.from('kumeel_public_questions').select('id,idea_id,display_name,body,answer,answered_at').order('answered_at',{ascending:false}).limit(limit)
 if(ideaId)query=query.eq('idea_id',ideaId)
 const {data,error}=await query
 if(error)throw error
 return (data??[]) as PublicQuestion[]
}
export async function answerQuestion(q:Pick<Question,'id'|'revision'>,decision:'answered'|'rejected',text:string){
 const {error}=await supabase.rpc('kumeel_answer_question',{p_id:q.id,p_revision:q.revision,p_decision:decision,p_text:text})
 if(error)throw error
}
