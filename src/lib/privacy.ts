// Single source of truth for what the privacy policy says. Keep it in step with the code:
// docs/privacy/processing-records.md mirrors these lists.
export const POLICY_VERSION='2026-12-27'
export const PRIVACY_EMAIL='kumeelalnahab@gmail.com'
export const CONSENT_LABEL='قرأت سياسة الخصوصية وأوافق على معالجة بياناتي كما وردت فيها.'
export const DELETE_PHRASE='احذف حسابي'

export type Processor={name:string;purpose:string;data:string;location:string}
export const processors:Processor[]=[
 {name:'Supabase',purpose:'الحسابات وتسجيل الدخول وحفظ المساهمات والتعليقات وطلبات المعلمين.',data:'البريد الإلكتروني وكلمة المرور المشفّرة وما تكتبه في الموقع.',location:'خوادم سحابية قد تقع خارج المملكة.'},
 {name:'Stream',purpose:'محادثة المجلس المباشرة للأعضاء.',data:'معرّف حسابك والاسم الذي تختاره ورسائلك في المجلس.',location:'الولايات المتحدة.'},
 {name:'Google Gemini',purpose:'توليد ردود محاور الكتابات.',data:'نص الأسئلة التي تكتبها في المحادثة فقط، دون اسم أو بريد.',location:'خوادم Google خارج المملكة.'},
 {name:'Cloudflare',purpose:'استضافة الموقع وحمايته، والتحقق من أن الزائر إنسان (Turnstile)، وتوليد ردود المحاور احتياطيًا (Workers AI).',data:'عنوان IP وبيانات المتصفح التقنية، ونص أسئلة المحاور حين يُستعمل احتياطيًا.',location:'شبكة عالمية.'},
 {name:'Vercel',purpose:'استضافة بعض خدمات الموقع.',data:'عنوان IP وبيانات الطلب التقنية.',location:'الولايات المتحدة.'},
 {name:'hCaptcha',purpose:'التحقق من أن من ينشئ الحساب إنسان.',data:'بيانات المتصفح التقنية أثناء التحقق.',location:'الولايات المتحدة.'},
]

export const dataCollected:{what:string;why:string;where:string;kept:string}[]=[
 {what:'البريد الإلكتروني وكلمة المرور',why:'إنشاء حسابك وتسجيل دخولك.',where:'Supabase',kept:'حتى تحذف حسابك.'},
 {what:'المساهمات والتعليقات والاسم الظاهر',why:'مراجعتها ونشرها في المجتمع إن قُبلت.',where:'Supabase',kept:'حتى تحذفها أو تحذف حسابك.'},
 {what:'طلب المعلم ومؤهلاته',why:'مراجعة الطلب ونشر صفحتك التعريفية.',where:'Supabase',kept:'حتى تحذف حسابك.'},
 {what:'رسائل المجلس',why:'المحادثة المباشرة بين الأعضاء.',where:'Stream',kept:'حتى تحذف حسابك.'},
 {what:'أسئلة محاور الكتابات',why:'الرد على سؤالك من كتابات الموقع.',where:'Google Gemini أو Cloudflare Workers AI',kept:'لا نحفظ نصها.'},
 {what:'بصمة مشفّرة لعنوان IP',why:'منع الإفراط في استخدام المحاور.',where:'Supabase',kept:'سجل يومي للحدّ من الاستخدام.'},
]

type MaybeUser={user_metadata?:Record<string,unknown>}|null|undefined
// Consent is recorded once per account in Supabase user_metadata. api/stream-chat.mjs mirrors this check.
export function hasConsent(user:MaybeUser):boolean{return typeof user?.user_metadata?.privacy_consent_at==='string'}
export function consentMetadata(now:Date):{privacy_consent_at:string;privacy_version:string}{return {privacy_consent_at:now.toISOString(),privacy_version:POLICY_VERSION}}

type ExportUser={id:string;email?:string;created_at?:string;user_metadata?:Record<string,unknown>}
type ExportRows={submissions:unknown[];comments:unknown[];teacherApplication:unknown|null}
// The PDPL right of access: everything the member can see about themselves, in one portable file.
export function buildExport(user:ExportUser,rows:ExportRows,now:Date){
 return {
  exported_at:now.toISOString(),policy_version:POLICY_VERSION,
  account:{id:user.id,email:user.email??null,created_at:user.created_at??null,consent:user.user_metadata?.privacy_consent_at??null},
  submissions:rows.submissions,comments:rows.comments,teacher_application:rows.teacherApplication,
 }
}
