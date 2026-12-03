import type { Metadata } from 'next'
import Link from 'next/link'
import { TextPage } from '../../components/TextPage'
import { getT } from '../../i18n-server'

export const metadata: Metadata = { title: 'About' }

export default async function About() {
  const { locale } = await getT()
  if (locale === 'ar')
    return (
      <TextPage eyebrow="عن الموقع" title="موقع للتفكير البشري" lead="Human Intelligence هو المكان الذي تطلب فيه من شخص حقيقي أن يفكر في أمر ما معك، وحيث يكسب الناس عيشهم بفعل ذلك تمامًا.">
        <p>تستطيع الآلات إنتاج الكلمات في ثوانٍ. أما البشر فيفعلون شيئًا آخر: يلاحظون ويهتمون ويأخذون وقتهم. وُجد Human Intelligence ليكون لهذا النوع من التفكير مكان يعيش فيه وسعر عادل.</p>
        <h2>ثلاثة أجزاء، شجرة واحدة</h2>
        <p><Link href="/requests">الطلبات</Link> هي الجذع: أناس يسألون وأناس يجيبون. <Link href="/practices">الممارسات</Link> هي الجذور: العادات التي أبقت العقول حادة قبل زمن الشاشات بكثير. و<Link href="/journal">المجلة</Link> هي الأغصان: ما يصنعه الناس ويقرؤونه ويلاحظونه.</p>
        <h2>ما نؤمن به</h2>
        <ul><li>التفكير البطيء يستحق أن يُدفع ثمنه.</li><li>من حقك أن ترى كيف صُنع العمل.</li><li>نزهة وكتاب ورسالة ما زالت تتفوق على معظم التطبيقات.</li></ul>
        <p>اقرأ <Link href="/human-promise">الوعد البشري</Link> أو شاهد <Link href="/how-it-works">كيف يعمل الموقع</Link>.</p>
      </TextPage>
    )
  return (
    <TextPage eyebrow="About" title="A website for human thinking" lead="Human Intelligence is where you ask a real person to think something through, and where people earn by doing exactly that.">
      <p>Machines can produce words in seconds. People still do something else: they notice, they care, and they take their time. Human Intelligence exists so that kind of thinking has a place to live, and a fair price.</p>
      <h2>Three parts, one tree</h2>
      <p><Link href="/requests">Requests</Link> are the trunk: people asking, people answering. <Link href="/practices">Practices</Link> are the roots: the habits that kept minds sharp long before screens. The <Link href="/journal">Journal</Link> is the branches: what people are making, reading and noticing.</p>
      <h2>What we believe</h2>
      <ul><li>Slow thinking is worth paying for.</li><li>You should be able to see how work was made.</li><li>A walk, a book and a letter still beat most apps.</li></ul>
      <p>Read <Link href="/human-promise">the human promise</Link> or see <Link href="/how-it-works">how it works</Link>.</p>
    </TextPage>
  )
}
