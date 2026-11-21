import type { Metadata } from 'next'
import { TextPage } from '../../components/TextPage'
import { getT } from '../../i18n-server'

export const metadata: Metadata = { title: 'How it works' }

export default async function HowItWorks() {
  const { locale } = await getT()
  if (locale === 'ar')
    return (
      <TextPage eyebrow="كيف يعمل" title="أشخاص يفكرون لأجل أشخاص">
        <h2>إذا كنت تطلب</h2>
        <ol><li>اكتب ما تحتاجه بكلماتك.</li><li>اختر كيف تريده: مكتوبًا أو بخط اليد أو صوتًا أو مكالمة.</li><li>قارن العروض من أشخاص حقيقيين واختر واحدًا.</li><li>يُحفظ مالك حتى ترضى عن العمل.</li><li>قل إن كان العمل بدا بشريًا، واترك تقييمًا.</li></ol>
        <h2>إذا كنت «عقلًا»</h2>
        <ol><li>تصفّح الطلبات التي تناسب ما تعرفه.</li><li>أرسل ملاحظة قصيرة عن كيف ستنجز العمل.</li><li>أنجز العمل بيدك وبصوتك الخاص.</li><li>شارك عمليتك: المسودات والملاحظات ومقطعًا صوتيًا.</li><li>احصل على أجرك، وشاهد شجرتك تنمو حلقة جديدة.</li></ol>
      </TextPage>
    )
  return (
    <TextPage eyebrow="How it works" title="People thinking for people">
      <h2>If you’re asking</h2>
      <ol><li>Write what you need in your own words.</li><li>Choose how you want it: written, handwritten, voice or a call.</li><li>Compare offers from real people and pick one.</li><li>Your money is held until you are happy.</li><li>Say whether it felt human, and leave a review.</li></ol>
      <h2>If you’re a Brain</h2>
      <ol><li>Browse requests that match what you know.</li><li>Send a short note on how you would do it.</li><li>Do the work by hand, in your own voice.</li><li>Share your process: drafts, notes, a voice note.</li><li>Get paid, and watch your tree grow a ring.</li></ol>
    </TextPage>
  )
}
