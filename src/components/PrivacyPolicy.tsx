import {L} from '../lib/locale-ui'
import {POLICY_VERSION,PRIVACY_EMAIL,dataCollected,processors} from '../lib/privacy'

// Every statement here must stay true of the code; see docs/privacy/processing-records.md.
export function PrivacyPolicy(){
 return <L.article className="about-page privacy-page wrap section">
  <L.h1>سياسة الخصوصية</L.h1>
  <L.p className="privacy-updated"><L.span>آخر تحديث:</L.span> <L.time dateTime={POLICY_VERSION}>{POLICY_VERSION}</L.time></L.p>
  <L.p className="publication-lead">نحترم خصوصيتك ونجمع أقل ما نحتاجه فقط. توضّح هذه الصفحة ما نجمعه ولماذا وأين يُحفظ، وحقوقك وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية.</L.p>

  <L.section className="about-purpose"><L.h2>من نحن</L.h2>
   <L.p>جهة التحكم في البيانات هي كميل ال نهاب، صاحب هذه المنصة. لأي سؤال أو طلب يخص بياناتك راسلنا على:</L.p>
   <L.p><L.a className="text-link" href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</L.a></L.p>
  </L.section>

  <L.section className="about-purpose"><L.h2>ما نجمعه ولماذا</L.h2>
   <L.p>تصفّح الموقع وقراءته لا يتطلبان أي بيانات شخصية. نجمع البيانات فقط حين تنشئ حسابًا أو تكتب أو تشارك:</L.p>
   <L.div className="privacy-table-wrap"><L.table className="privacy-table">
    <L.thead><L.tr><L.th scope="col">البيانات</L.th><L.th scope="col">الغرض</L.th><L.th scope="col">مدة الحفظ</L.th></L.tr></L.thead>
    <L.tbody>{dataCollected.map(d=><L.tr key={d.what}><L.td>{d.what}</L.td><L.td>{d.why}</L.td><L.td>{d.kept}</L.td></L.tr>)}</L.tbody>
   </L.table></L.div>
   <L.p>أساس المعالجة موافقتك الصريحة التي تعطيها عند إنشاء الحساب، ويمكنك سحبها في أي وقت بحذف حسابك.</L.p>
  </L.section>

  <L.section className="about-purpose"><L.h2>الخدمات الخارجية ونقل البيانات خارج المملكة</L.h2>
   <L.p>نستعين بخدمات لتشغيل الموقع، وبعضها يعالج البيانات خارج المملكة. لا نبيع بياناتك ولا نشاركها لأغراض إعلانية. ونعمل على حماية بياناتك وخصوصيتك.</L.p>
   <L.ul className="privacy-processors">{processors.map(p=><L.li key={p.name}><L.strong>{p.name}</L.strong><L.p>{p.purpose}</L.p><L.p><L.span>البيانات:</L.span> {p.data}</L.p><L.p><L.span>الموقع:</L.span> {p.location}</L.p></L.li>)}</L.ul>
  </L.section>

  <L.section className="about-purpose"><L.h2>ملفات تعريف الارتباط</L.h2>
   <L.p>لا نستخدم ملفات تعريف ارتباط للتتبع أو الإعلانات. يحفظ متصفحك جلسة تسجيل الدخول وتفضيلاتك محليًا فقط. المقاطع المرئية المضمّنة تُحمَّل من مزوّدها، فيصل إليه عنوان IP حين تعرض صفحة فيها مقطع.</L.p>
  </L.section>

  <L.section className="about-purpose"><L.h2>حقوقك</L.h2>
   <L.ul className="privacy-rights">
    <L.li>أن تعرف كيف تُعالج بياناتك ولماذا.</L.li>
    <L.li>أن تحصل على نسخة من بياناتك: زر «نزّل بياناتي» في مساحة العضو.</L.li>
    <L.li>أن تصحّح بياناتك أو تكملها من مساحة العضو أو بمراسلتنا.</L.li>
    <L.li>أن تطلب حذف بياناتك: زر «احذف حسابي» في مساحة العضو يحذف حسابك وكل ما كتبته نهائيًا.</L.li>
    <L.li>أن تسحب موافقتك في أي وقت.</L.li>
   </L.ul>
   <L.p>نرد على الطلبات المرسلة بالبريد خلال 30 يومًا. ويحق لك تقديم شكوى إلى الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا).</L.p>
  </L.section>

  <L.section className="about-purpose"><L.h2>النشر العام</L.h2>
   <L.p>المساهمات والتعليقات وصفحات المعلمين تُنشر بعد المراجعة مع الاسم الذي تختاره، ويراها جميع الزوار. لا يُنشر بريدك الإلكتروني أبدًا.</L.p>
   <L.p>وأسئلتك للمرصد تُنشر مع جواب كميل دون اسمك ما لم تختر إظهاره.</L.p>
  </L.section>

  <L.section className="about-purpose"><L.h2>حماية البيانات والتسرّب</L.h2>
   <L.p>نقيّد الوصول إلى البيانات بصلاحيات في قاعدة البيانات، ولا تحفظ جداولنا عنوان IP إلا بصمةً مشفّرة، أما سجلات خدمات الاستضافة وتسجيل الدخول فتحتفظ به وفق سياساتها. إن وقع تسرّب قد يضرّ بك فسنبلغ سدايا خلال 72 ساعة من علمنا به، ونبلغك دون تأخير.</L.p>
  </L.section>

  <L.section className="about-purpose"><L.h2>تحديث هذه السياسة</L.h2>
   <L.p>إن غيّرنا هذه السياسة تغييرًا جوهريًا فسنحدّث تاريخها أعلاه ونُعلم الأعضاء بذلك.</L.p>
  </L.section>
 </L.article>
}
