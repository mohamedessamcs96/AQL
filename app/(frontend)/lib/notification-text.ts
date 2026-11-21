// Turns a notification's kind + data into a sentence in the reader's language.
import type { Locale } from '../i18n'
import type { Notification } from './types'
import { stages } from './format'

const stageAr = ['تمت المطابقة', 'التفكير', 'التحسين', 'التسليم']

export function notificationText(n: Notification, l: Locale): string {
  const d = n.data
  const name = String(d.name ?? '')
  const title = `“${d.title ?? ''}”`
  const ar = l === 'ar'
  switch (n.kind) {
    case 'offer': return ar ? `أرسل ${name} عرضًا بقيمة €${d.price} على ${title}` : `${name} sent an offer of €${d.price} on ${title}`
    case 'accepted': return ar ? `قبل ${name} عرضك على ${title}. يمكنك البدء.` : `${name} accepted your offer on ${title}. You can start.`
    case 'declined': return ar ? `اختار صاحب الطلب شخصًا آخر لـ ${title}` : `The asker chose someone else for ${title}`
    case 'stage': return ar ? `نقل ${name} ${title} إلى مرحلة «${stageAr[Number(d.stage)] ?? ''}»` : `${name} moved ${title} to ${stages[Number(d.stage)] ?? 'a new stage'}`
    case 'delivered': return ar ? `سلّم ${name} ${title}. اطّلع عليه ووافق عليه.` : `${name} delivered ${title}. Have a look and approve it.`
    case 'approved': return ar ? `وافق ${name} على ${title} وحوّل لك €${d.amount}` : `${name} approved ${title} and released €${d.amount} to you`
    case 'disputed': return ar ? `فتح ${name} نزاعًا على ${title}. سيتواصل معك فريقنا.` : `${name} opened a dispute on ${title}. Our team will be in touch.`
    case 'message': return ar ? `رسالة جديدة من ${name} حول ${title}` : `New message from ${name} about ${title}`
    case 'leaf': return ar ? `منح ${name} منشورك ورقة` : `${name} gave your post a leaf`
    default: return ar ? 'تحديث جديد' : 'Something new happened'
  }
}
