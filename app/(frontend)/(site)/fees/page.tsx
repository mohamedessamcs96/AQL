import type { Metadata } from 'next'
import { TextPage } from '../../components/TextPage'
import { getT } from '../../i18n-server'

export const metadata: Metadata = { title: 'Fees' }

export default async function Fees() {
  const { locale } = await getT()
  if (locale === 'ar')
    return (
      <TextPage eyebrow="الرسوم" title="الرسوم ببساطة" lead="ما دمنا ننمو، الأمر بسيط.">
        <ul><li>الطلب مجاني. تدفع السعر الذي اتفقت عليه.</li><li>يحتفظ الأشخاص بـ 90% من كل عمل، ونحتفظ نحن بـ 10%.</li><li>يُحفظ مبلغك بأمان ويُصرف عندما تقبل العمل.</li><li>يمكن للبذور المكتسبة من الممارسات أن تخفض نسبة الـ 10%.</li></ul>
      </TextPage>
    )
  return (
    <TextPage eyebrow="Fees" title="Fees, plainly" lead="While we grow, it is simple.">
      <ul><li>Asking is free. You pay the price you agreed.</li><li>People keep 90% of every job. We keep 10%.</li><li>Your payment is held safely and released when you accept the work.</li><li>Seeds from Practices can lower the 10%.</li></ul>
    </TextPage>
  )
}
