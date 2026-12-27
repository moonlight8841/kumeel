// Single source of truth for what the privacy policy says. Keep it in step with the code:
// docs/privacy/processing-records.md mirrors these lists.
export const POLICY_VERSION='2026-12-27'
export const PRIVACY_EMAIL='kumeelalnahab@gmail.com'
export const CONSENT_LABEL='قرأت سياسة الخصوصية وأوافق على معالجة بياناتي كما وردت فيها.'
export const DELETE_PHRASE='احذف حسابي'

// Services are disclosed by role and region, as the law asks; vendor names live only in the
// internal record (docs/privacy/processing-records.md).
export type Processor={name:string;purpose:string;data:string;location:string}
export const processors:Processor[]=[
 {name:'قاعدة البيانات والحسابات',purpose:'الحسابات وتسجيل الدخول وحفظ المساهمات والتعليقات وطلبات المعلمين.',data:'البريد الإلكتروني وكلمة المرور المشفّرة وما تكتبه في الموقع.',location:'اليابان.'},
 {name:'الدخول بحساب خارجي',purpose:'تسجيل الدخول بحساب Google لمن يختاره.',data:'البريد والاسم والصورة من ذلك الحساب.',location:'خارج المملكة.'},
 {name:'المحادثة المباشرة',purpose:'محادثة المجلس المباشرة للأعضاء.',data:'معرّف حسابك والاسم الذي تختاره ورسائلك في المجلس.',location:'الولايات المتحدة.'},
 {name:'الذكاء الاصطناعي',purpose:'توليد ردود محاور الكتابات.',data:'نص الأسئلة التي تكتبها في المحادثة فقط، دون اسم أو بريد.',location:'خارج المملكة.'},
 {name:'المقاطع المرئية',purpose:'عرض المقاطع المضمّنة في الصفحات.',data:'عنوان IP وبيانات المتصفح التقنية حين تُعرض صفحة فيها مقطع.',location:'خارج المملكة.'},
 {name:'الاستضافة والحماية',purpose:'تشغيل الموقع وحمايته، والتحقق من أن الزائر إنسان.',data:'عنوان IP وبيانات المتصفح التقنية.',location:'شبكة عالمية، والولايات المتحدة.'},
]

export const dataCollected:{what:string;why:string;kept:string}[]=[
 {what:'البريد الإلكتروني وكلمة المرور',why:'إنشاء حسابك وتسجيل دخولك.',kept:'حتى تحذف حسابك.'},
 {what:'الاسم والصورة من حساب Google (إن دخلت به)',why:'تسجيل الدخول.',kept:'حتى تحذف حسابك.'},
 {what:'المساهمات والتعليقات والاسم الظاهر',why:'مراجعتها ونشرها في المجتمع إن قُبلت.',kept:'حتى تحذف حسابك أو تطلب حذفها بالبريد.'},
 {what:'طلب المعلم ومؤهلاته',why:'مراجعة الطلب ونشر صفحتك التعريفية.',kept:'حتى تحذف حسابك.'},
 {what:'رسائل المجلس',why:'المحادثة المباشرة بين الأعضاء.',kept:'حتى تحذف حسابك.'},
 {what:'أسئلتك للمرصد',why:'مراجعتها والإجابة عنها علنًا في مرصد الأفكار.',kept:'حتى تحذف حسابك.'},
 {what:'أسئلة محاور الكتابات',why:'الرد على سؤالك من كتابات الموقع.',kept:'لا نحفظ نصها.'},
 {what:'بصمة مشفّرة لعنوان IP',why:'منع الإفراط في استخدام المحاور.',kept:'لم تُحدَّد مدة لحذفها بعد، ولا تكشف عنوانك.'},
]

type MaybeUser={user_metadata?:Record<string,unknown>}|null|undefined
// Consent is recorded once per account in Supabase user_metadata. api/stream-chat.mjs mirrors this check.
export function hasConsent(user:MaybeUser):boolean{return typeof user?.user_metadata?.privacy_consent_at==='string'}
export function consentMetadata(now:Date):{privacy_consent_at:string;privacy_version:string}{return {privacy_consent_at:now.toISOString(),privacy_version:POLICY_VERSION}}

type ExportUser={id:string;email?:string;created_at?:string;user_metadata?:Record<string,unknown>;identities?:{provider:string}[]}
type ExportRows={submissions:unknown[];comments:unknown[];writingResponses:unknown[];teacherApplication:unknown|null;questions?:unknown[]}
// The PDPL right of access: everything the member can see about themselves, in one portable file.
export function buildExport(user:ExportUser,rows:ExportRows,now:Date){
 return {
  exported_at:now.toISOString(),policy_version:POLICY_VERSION,
  account:{id:user.id,email:user.email??null,created_at:user.created_at??null,consent:user.user_metadata?.privacy_consent_at??null,
   profile:user.user_metadata??{},sign_in_providers:(user.identities??[]).map(i=>i.provider)},
  submissions:rows.submissions,comments:rows.comments,writing_responses:rows.writingResponses,teacher_application:rows.teacherApplication,questions:rows.questions??[],
  not_included:`رسائل المجلس محفوظة لدى Stream؛ اطلبها بالبريد ${PRIVACY_EMAIL}.`,
 }
}
