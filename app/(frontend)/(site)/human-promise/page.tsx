import type { Metadata } from 'next'
import { TextPage } from '../../components/TextPage'
import { getT } from '../../i18n-server'

export const metadata: Metadata = { title: 'The human promise' }

export default async function Promise_() {
  const { locale } = await getT()
  if (locale === 'ar')
    return (
      <TextPage eyebrow="الوعد البشري" title="صُنع بيد إنسان، وبوسعك أن ترى كيف" lead="كل عمل على Human Intelligence ينجزه عقل بشري. إليك كيف نُبقي ذلك صحيحًا.">
        <h2>لا نستخدم كواشف الذكاء الاصطناعي</h2>
        <p>فهي غير موثوقة، وتتهم أشخاصًا حقيقيين ظلمًا. نفضّل أن نثق بالدليل لا بدرجة.</p>
        <h2>العملية، لا النسب المئوية</h2>
        <p>يشارك الناس كيف صنعوا العمل: صور ملاحظات مكتوبة بخط اليد، ومقطعًا صوتيًا قصيرًا عن تفكيرهم، ومسودات حقيقية فيها شطب. سترى ذلك شريطًا صغيرًا على كل عمل منجز: <em>ملاحظات ← مسودة ← نسخة نهائية</em>.</p>
        <h2>أنت من يقرر إن بدا بشريًا</h2>
        <p>عندما يصلك العمل تخبرنا إن كان بدا بشريًا. هذا يبني سجل الشخص، ويظهر في ملفه: «إنسان موثَّق · 42 عملًا».</p>
        <h2>شخص ينظر في المشكلات</h2>
        <p>إن بدا شيء خاطئًا، يقرأ أحد أعضاء فريقنا الطرفين ويقرر. يبقى مبلغك محجوزًا حتى ذلك الحين.</p>
      </TextPage>
    )
  return (
    <TextPage eyebrow="The human promise" title="Made by a person, and you can see how" lead="Every job on Human Intelligence is done by a human brain. Here is how we keep that true.">
      <h2>We don’t use AI detectors</h2>
      <p>They are unreliable, and they wrongly accuse real people. We would rather trust evidence than a score.</p>
      <h2>Process, not percentages</h2>
      <p>People share how they made the work: photos of handwritten notes, a short voice note about their thinking, real drafts with crossings-out. You will see these as a small strip on every finished piece: <em>notes → draft → final</em>.</p>
      <h2>You decide if it felt human</h2>
      <p>When work arrives you tell us whether it felt human. That builds a person’s record, which shows on their profile as “Verified human · 42 jobs”.</p>
      <h2>A person looks at problems</h2>
      <p>If something looks wrong, a member of our team reads both sides and decides. Your payment stays held until then.</p>
    </TextPage>
  )
}
