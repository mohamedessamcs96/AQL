// English and Arabic. The language is kept in a cookie so server pages can read it.
export type Locale = 'en' | 'ar'
export const LOCALE_COOKIE = 'lang'

const en = {
  skip: 'Skip to content',
  tagline: 'Powered by human intelligence',
  nav: { market: 'Market', community: 'Community', feed: 'News feed', requests: 'Requests', people: 'People', practices: 'Practices', news: 'News', journal: 'Journal', about: 'About', work: 'Your work', login: 'Log in', post: 'Post a request', menu: 'Menu', close: 'Close' },
  footer: { blurb: 'Real people think, write and plan for you, by hand.', ask: 'Ask', grow: 'Grow', know: 'Know', you: 'You', circles: 'Circles', how: 'How it works', promise: 'The human promise', fees: 'Fees', join: 'Join', made: 'Made by people' },
  hero: { banner: 'Every job is made by a verified human.', read: 'Read the promise', hire: 'Hire', work: 'Work', iwant: 'I want to', hTitle: 'Borrow a mind, not a machine.', hText: 'Real people think, write and plan for you, by hand. Ask a question, choose a person, and see how the work was made.', hFind: 'Find a person', wTitle: 'Get paid for thinking.', wText: 'Read a request, send an offer, and do the work your own way. Your name stays on everything you make.', wCta: 'Find requests', wMore: 'Join as a person' },
  home: { asking: 'What people are asking for', byHand: 'Made by hand', borrow: 'People you can borrow', practices: 'Practices from before the screens', promise: 'The human promise', promiseText: 'We don’t use AI detectors, because they are often wrong. Instead, every person shows how they made the work: handwritten notes, a voice note about their thinking, real drafts. You tell us if it felt human. If something looks off, a person on our team looks at it.', promiseLink: 'Read the promise', journal: 'From the journal', seeAll: 'See all', hours: 'hours of human thought shared this year.', orFind: 'or find a person', min: 'min', jobs: 'jobs', readMin: 'min read', by: 'Made by' },
  news: { eyebrow: 'News', title: 'What is happening on Human Intelligence', lead: 'Updates from us, the circles and the people doing the thinking.', topics: { All: 'All', Platform: 'Platform', Community: 'Community', 'Field notes': 'Field notes', Practices: 'Practices' } as Record<string, string>, empty: 'Nothing here yet.' },
  req: { eyebrow: 'Requests', title: 'Things people want a person to think about', lead: 'Pick one you know something about and send an offer.', own: 'Or post your own', search: 'Search requests', anyType: 'Any type', anyFormat: 'Any format', anyBudget: 'Any budget', upTo: 'Up to', count: 'requests', none: 'Nothing here yet. Try a wider search.', askedBy: 'asked by', offers: 'offers', due: 'due', summary: 'Summary', skills: 'Skills and expertise', activity: 'Activity on this request', posted: 'Posted this week', anywhere: 'Open to people anywhere', fixed: 'Fixed budget', dueL: 'Due', format: 'Delivery format', type: 'Type of help', soFar: 'So far', payment: 'Payment', held: 'Held until accepted', byHand: 'By hand', lastViewed: 'Last viewed by asker', today: 'today', status: 'Status', offersL: 'Offers', send: 'Send an offer', think: 'Think this through for', yours: 'Your request', safe: 'Payment is held safely until the work is accepted.', about: 'About the asker', underway: 'This job is underway', room: 'Open the job room', statuses: { Open: 'Open', Matched: 'Matched', 'In progress': 'In progress', 'In review': 'In review', Completed: 'Completed' } as Record<string, string> },
  people: { eyebrow: 'People', title: 'Real people, thinking for themselves', lead: 'Each person here does their own work. Read about them, then pick someone who feels right.', hour: 'hour' },
  lang: 'العربية',
}

const ar: typeof en = {
  skip: 'انتقل إلى المحتوى',
  tagline: 'بذكاء بشري حقيقي',
  nav: { market: 'السوق', community: 'المجتمع', feed: 'تغذية الأخبار', requests: 'الطلبات', people: 'الأشخاص', practices: 'الممارسات', news: 'الأخبار', journal: 'المجلة', about: 'عن الموقع', work: 'أعمالك', login: 'تسجيل الدخول', post: 'انشر طلبًا', menu: 'القائمة', close: 'إغلاق' },
  footer: { blurb: 'أشخاص حقيقيون يفكرون ويكتبون ويخططون لك بأيديهم.', ask: 'اطلب', grow: 'انمُ', know: 'اعرف', you: 'حسابك', circles: 'الحلقات', how: 'كيف يعمل', promise: 'الوعد البشري', fees: 'الرسوم', join: 'انضم', made: 'صُنع بأيدي بشر' },
  hero: { banner: 'كل عمل ينجزه إنسان موثَّق.', read: 'اقرأ الوعد', hire: 'وظّف', work: 'اعمل', iwant: 'أريد أن', hTitle: 'استعِر عقلًا، لا آلة.', hText: 'أشخاص حقيقيون يفكرون ويكتبون ويخططون لك بأيديهم. اطرح سؤالك، واختر شخصًا، وشاهد كيف أُنجز العمل.', hFind: 'ابحث عن شخص', wTitle: 'احصل على أجر مقابل تفكيرك.', wText: 'اقرأ طلبًا، وقدّم عرضك، وأنجز العمل بطريقتك. يبقى اسمك على كل ما تصنعه.', wCta: 'تصفّح الطلبات', wMore: 'انضم كشخص' },
  home: { asking: 'ما يطلبه الناس', byHand: 'صُنع باليد', borrow: 'أشخاص يمكنك الاستعانة بهم', practices: 'ممارسات من زمن ما قبل الشاشات', promise: 'الوعد البشري', promiseText: 'لا نستخدم كواشف الذكاء الاصطناعي لأنها تخطئ كثيرًا. بدلًا من ذلك، يُظهر كل شخص كيف أنجز عمله: ملاحظات مكتوبة بخط اليد، ومقطعًا صوتيًا عن تفكيره، ومسودات حقيقية. أخبرنا إن بدا لك العمل بشريًا. وإن بدا شيء غريبًا، يراجعه شخص من فريقنا.', promiseLink: 'اقرأ الوعد', journal: 'من المجلة', seeAll: 'عرض الكل', hours: 'ساعة من التفكير البشري شاركها الناس هذا العام.', orFind: 'أو ابحث عن شخص', min: 'دقيقة', jobs: 'عملًا', readMin: 'دقائق قراءة', by: 'بقلم' },
  news: { eyebrow: 'الأخبار', title: 'ماذا يحدث في Human Intelligence', lead: 'مستجدات منّا ومن الحلقات ومن الأشخاص الذين يفكرون.', topics: { All: 'الكل', Platform: 'المنصة', Community: 'المجتمع', 'Field notes': 'ملاحظات', Practices: 'الممارسات' }, empty: 'لا شيء هنا بعد.' },
  req: { eyebrow: 'الطلبات', title: 'أمور يريد الناس أن يفكر فيها شخص ما', lead: 'اختر طلبًا تعرف عنه شيئًا وأرسل عرضك.', own: 'أو انشر طلبك', search: 'ابحث في الطلبات', anyType: 'أي نوع', anyFormat: 'أي صيغة', anyBudget: 'أي ميزانية', upTo: 'حتى', count: 'طلبات', none: 'لا شيء هنا بعد. جرّب بحثًا أوسع.', askedBy: 'طلب من', offers: 'عروض', due: 'الموعد', summary: 'الملخص', skills: 'المهارات والخبرة', activity: 'النشاط على هذا الطلب', posted: 'نُشر هذا الأسبوع', anywhere: 'مفتوح للجميع في أي مكان', fixed: 'ميزانية ثابتة', dueL: 'الموعد', format: 'صيغة التسليم', type: 'نوع المساعدة', soFar: 'حتى الآن', payment: 'الدفع', held: 'محجوز حتى القبول', byHand: 'باليد', lastViewed: 'آخر اطلاع من صاحب الطلب', today: 'اليوم', status: 'الحالة', offersL: 'العروض', send: 'أرسل عرضًا', think: 'فكّر في هذا مقابل', yours: 'طلبك', safe: 'يُحفظ المبلغ بأمان حتى يُقبل العمل.', about: 'عن صاحب الطلب', underway: 'العمل جارٍ', room: 'افتح غرفة العمل', statuses: { Open: 'مفتوح', Matched: 'تمت المطابقة', 'In progress': 'قيد التنفيذ', 'In review': 'قيد المراجعة', Completed: 'مكتمل' } },
  people: { eyebrow: 'الأشخاص', title: 'أشخاص حقيقيون يفكرون بأنفسهم', lead: 'كل شخص هنا ينجز عمله بنفسه. اقرأ عنهم ثم اختر من ترتاح له.', hour: 'ساعة' },
  lang: 'English',
}

export const dict = { en, ar }
export type Dict = typeof en

export const peopleAr: Record<string, string> = {
  maya: 'مايا تشن', idris: 'إدريس بيلو', sofia: 'صوفيا ليند', ari: 'آري مينسا', june: 'جون لي', yusuf: 'يوسف قايا', nora: 'نورا آدامز',
}

export const typeAr: Record<string, string> = {
  'Ideas & strategy': 'أفكار واستراتيجية', 'A plan': 'خطة', 'Book summary': 'تلخيص كتاب', Research: 'بحث', 'Feedback & critique': 'ملاحظات ونقد',
  'Letters & speeches': 'رسائل وخطب', Tutoring: 'دروس خصوصية', 'Decision help': 'مساعدة في قرار', 'Talk it through': 'لنتحدث في الأمر',
}

export const formatAr: Record<string, string> = { Written: 'مكتوب', 'Handwritten scan': 'مسح ضوئي لخط اليد', 'Voice note': 'مقطع صوتي', 'Video call': 'مكالمة فيديو' }

export const requestAr: Record<string, { title: string; brief: string; due: string }> = {
  'creative-act': { title: 'تلخيص كتاب «الفعل الإبداعي»', brief: 'أريد ملخصًا من صفحتين لكتاب ريك روبين، مع الأفكار الثلاث الأنفع لمن يدير متجرًا صغيرًا. يُرجى قراءة النسخة الورقية.', due: 'غدًا' },
  'ceramics-launch': { title: 'خطة إطلاق لمتجر الخزف الخاص بي', brief: 'أصنع أكوابًا وأوعية، وأريد خطة بسيطة وهادئة لأول ثلاثة أشهر. بلا حيل تسويقية ولا قمع مبيعات.', due: 'الجمعة' },
  'wedding-speech': { title: 'ساعدوني في كتابة كلمة زفاف أخي', brief: 'خمس دقائق، طريفة ودافئة. سأحكي لك قصصًا عنا في مكالمة.', due: 'بعد 9 أيام' },
  'decision-move': { title: 'هل أنتقل إلى مدينة أخرى من أجل وظيفة؟', brief: 'أحتاج من يفكر معي في الأمر لمدة ساعة. حوارًا حقيقيًا، لا قائمة إيجابيات وسلبيات.', due: 'هذا الأسبوع' },
  'maths-tutor': { title: 'مدرّس أسبوعي للحساب الذهني لابنتي (11 سنة)', brief: 'ثلاثون دقيقة أسبوعيًا، بلا تطبيقات ولا آلات حاسبة. بالورقة والقلم. نحن في منطقة زمنية قريبة من أوروبا.', due: 'مستمر' },
  'research-bread': { title: 'بحث: كيف كانت القرى تخبز قبل الكهرباء؟', brief: 'لكتاب طبخ مجتمعي. سيكون إجراء مقابلات مع كبار السن رائعًا.', due: 'بعد أسبوعين' },
}

export const newsAr: Record<string, { title: string; summary: string; ago: string }> = {
  'n-verified': { title: 'شارة «إنسان موثَّق» تعرض الآن الخطوات خلف كل عمل منجز', summary: 'يمكن أن يرافق كل تسليم صور للملاحظات ومقطع صوتي والمسودات، لترى كيف صُنع العمل.', ago: 'قبل ساعتين' },
  'n-readers': { title: 'قرّاء الأحد أنهوا 100 صفحة لكل منهم', summary: 'قرأ 112 عضوًا الكتاب الورقي نفسه هذا الشهر والتقوا يوم الأحد للحديث عنه.', ago: 'قبل 5 ساعات' },
  'n-walk': { title: 'المشي بلا سماعات: 3,400 مشية سُجّلت هذا الأسبوع', summary: 'أصبحت الممارسة الأشهر على الموقع. تشاركنا جون ما تلاحظه عند الكيلومتر الثالث.', ago: 'أمس' },
  'n-memory': { title: 'لماذا ننسى أرقام الهواتف (ولماذا يهم ذلك)', summary: 'تاريخ موجز للذاكرة، وما نسلّمه للآلات دون أن ننتبه.', ago: 'أمس' },
  'n-letters': { title: 'كتّاب الرسائل أرسلوا 12 من 20 رسالة', summary: 'تطلب آري ثمانية أشخاص آخرين ليكتبوا لمن لم يكلموه منذ عام.', ago: 'قبل يومين' },
  'n-fees': { title: 'يبقى المبلغ محجوزًا حتى تقبل العمل', summary: 'إيصال أوضح يشرح وجهة كل يورو، بما في ذلك رسوم المنصة الصغيرة.', ago: 'قبل 3 أيام' },
  'n-ring': { title: 'صوفيا أنهت حلقتها الرابعة في الشجرة', summary: 'عشرون عملًا منجزًا كلها باليد. مكالماتها لاختيار الأسماء محجوزة حتى نهاية الشهر.', ago: 'قبل 3 أيام' },
  'n-hand': { title: 'ماذا تفعل الكتابة اليدوية بالفكرة', summary: 'أيدٍ أبطأ وذاكرة أعمق. ما تُظهره الدراسات فعلًا وما لا تُظهره.', ago: 'قبل 4 أيام' },
  'n-garden': { title: 'حدائق صغيرة تبادلت 60 قصاصة نبات', summary: 'من حواف النوافذ إلى المزارع: معرض صور لما نبت من التبادل.', ago: 'الأسبوع الماضي' },
}

export const pn = (l: Locale, p: { id: string; name: string }) => (l === 'ar' ? peopleAr[p.id] ?? p.name : p.name)
export const tType = (l: Locale, v: string) => (l === 'ar' ? typeAr[v] ?? v : v)
export const tFormat = (l: Locale, v: string) => (l === 'ar' ? formatAr[v] ?? v : v)

import { arPhrases } from './i18n-phrases'
export const makeTr = (l: Locale) => (s: string): string => (l === 'ar' ? arPhrases[s] ?? s : s)
export type Tr = ReturnType<typeof makeTr>
