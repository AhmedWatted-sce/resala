import { QuoteCategory, QuoteItem, StudioBackdrop } from '../types';
import { resolveAssetPath } from '../utils/media';

export const CATEGORIES: ('الكل' | QuoteCategory)[] = [
  'الكل',
  'تفاؤل',
  'طمأنينة',
  'نجاح',
  'صبر',
  'حياة',
  'حب',
  'حكمة',
  'أدعية',
];

const PRINT_CATEGORY_ROTATION: QuoteCategory[] = [
  'أدعية',
  'تفاؤل',
  'طمأنينة',
  'نجاح',
  'صبر',
  'حياة',
  'حب',
  'حكمة',
];

const PRINT_CATEGORY_TITLES: Record<QuoteCategory, string[]> = {
  'أدعية': [
    'دعاء السكينة وبداية اليوم',
    'رجاء الخير والبركة',
    'مناجاة في أوقات الهدوء',
    'دعاء تيسير الأمور',
    'فتح أبواب الفرج',
    'حسن التوكل على الله',
  ],
  'تفاؤل': [
    'إشراقة أمل جديدة',
    'نور الغد القادم',
    'خطوة نحو الفرح',
    'بشائر الخير قريبة',
    'أفق واسع من الفرص',
    'ثقة بالقادم الأجمل',
  ],
  'طمأنينة': [
    'راحة البال وسكون النفس',
    'هدوء يلامس القلب',
    'تأمل في لحظة صفاء',
    'سلام داخلي متجدد',
    'الرضا مفتاح السكينة',
    'يقين يبدد القلق',
  ],
  'نجاح': [
    'إصرار يصنع الفارق',
    'خطوات واثقة للقمة',
    'استمرارية تصنع المجد',
    'شغف العمل والإتقان',
    'بداية صغيرة وإنجاز كبير',
    'قوة الانضباط اليومي',
  ],
  'صبر': [
    'ثبات في طريق الخير',
    'الصبر مفتاح الفرج',
    'هدوء الواثق بوعد الله',
    'ثمرة الانتظار الجميل',
    'التمهّل يصنع النضج',
    'صبرٌ جميل بلا ضجر',
  ],
  'حياة': [
    'بساطة تمنح المعنى',
    'لحظات تستحق الامتنان',
    'قيمة الوقت الحاضر',
    'توازن الخطى في الدرب',
    'أثر المواقف الصغيرة',
    'رحلة تعلّم لا تنتهي',
  ],
  'حب': [
    'المودة في التفاصيل الهادئة',
    'لطف الكلمة وبقائها',
    'رفقة طيبة تُهون الطريق',
    'الوفاء قيمة لا تشيخ',
    'دفء الاهتمام الصادق',
    'محبة تُحفظ بالفعل',
  ],
  'حكمة': [
    'حكمة من تجارب الحياة',
    'كلمة موجزة بمعنى عميق',
    'بصيرة تنير الطريق',
    'تأمل في قيمة الوقت',
    'أثر الكلمة الطيبة',
    'قيمة الهدوء عند القرار',
  ],
};

// 1) Original 44 curated photographic artwork prints (kept intact for backwards compatibility & visual richness)
const PRINT_QUOTES: QuoteItem[] = Array.from({ length: 44 }, (_, idx) => {
  const num = idx + 1;
  const category = PRINT_CATEGORY_ROTATION[idx % PRINT_CATEGORY_ROTATION.length];
  const titles = PRINT_CATEGORY_TITLES[category];
  const title = titles[Math.floor(idx / PRINT_CATEGORY_ROTATION.length) % titles.length];

  return {
    id: `quote-${num}`,
    index: idx,
    src: resolveAssetPath(`images/${num}.jpg`),
    category,
    title,
    text: title,
    sourceRef: 'مجموعة التأسيس المصوّرة',
    tags: [category, 'بطاقة مصورة', 'مجموعة التأسيس'],
    isCuratedPrint: true,
  };
});

// Luxury editorial card palettes matching the Resala stationery aesthetic
const CARD_STYLES = {
  alabaster: {
    backdropStyle: 'linear-gradient(160deg, #FBF9F5 0%, #EFE9DC 100%)',
    textColor: '#1B1917',
    accentColor: '#9A7B4F',
  },
  travertine: {
    backdropStyle: 'linear-gradient(165deg, #E9E2D4 0%, #DDD3C1 100%)',
    textColor: '#1B1917',
    accentColor: '#8B6D43',
  },
  sandstone: {
    backdropStyle: 'linear-gradient(155deg, #E4D8C5 0%, #D3C3AA 100%)',
    textColor: '#1F1A15',
    accentColor: '#765B35',
  },
  sagePaper: {
    backdropStyle: 'linear-gradient(160deg, #E6EAE3 0%, #D6DDD2 100%)',
    textColor: '#1D241E',
    accentColor: '#6D7A67',
  },
  obsidian: {
    backdropStyle: 'linear-gradient(160deg, #25221F 0%, #161412 100%)',
    textColor: '#F5EFE4',
    accentColor: '#C9AE86',
  },
  espresso: {
    backdropStyle: 'linear-gradient(160deg, #322820 0%, #1C1612 100%)',
    textColor: '#F5EFE4',
    accentColor: '#D4BA93',
  },
};

type TextSeed = {
  category: QuoteCategory;
  title: string;
  text: string;
  author?: string;
  sourceRef?: string;
  tags: string[];
  style: keyof typeof CARD_STYLES;
};

// 2) Authentic searchable text-native Arabic messages covering all 8 categories
const TEXT_QUOTE_SEEDS: TextSeed[] = [
  // تفاؤل
  {
    category: 'تفاؤل',
    title: 'مع العسر يسر',
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    sourceRef: 'سورة الشرح · الآيتان 5–6',
    tags: ['أمل', 'يسر', 'قرآن', 'صباح'],
    style: 'alabaster',
  },
  {
    category: 'تفاؤل',
    title: 'جمال الغد',
    text: 'لا تظنّ أن ما تأخر قد ضاع؛ فالأقدار تُرتّب لك ما هو أعظم مما تمنّيت، وفي وقته الذي يليق بك.',
    sourceRef: 'رسالة اليوم',
    tags: ['أمل', 'توقيت', 'ثقة', 'صباح'],
    style: 'travertine',
  },
  {
    category: 'تفاؤل',
    title: 'بدايات جديدة',
    text: 'كل صباح فرصةٌ نظيفة لترتيب قلبك وخطواتك، فلا تحمل معه ثقل البارحة.',
    sourceRef: 'رسالة صباحية',
    tags: ['صباح', 'بداية', 'خفة'],
    style: 'alabaster',
  },
  {
    category: 'تفاؤل',
    title: 'الأثر الباقي',
    text: 'تفَاءل بما تهوى يكنْ، وازرع في طريقك كلمةً طيبة؛ فإنّ البذور الصادقة لا تخون أرضها.',
    sourceRef: 'قول مأثور',
    tags: ['أمل', 'كلمة طيبة', 'خير'],
    style: 'sandstone',
  },
  {
    category: 'تفاؤل',
    title: 'نور الفجر',
    text: 'مهما طال الليل، ليس بوسعه أن يؤخّر شروق الفجر دقيقةً واحدة.',
    sourceRef: 'حكمة عربية',
    tags: ['فجر', 'أمل', 'فرج'],
    style: 'obsidian',
  },

  // طمأنينة
  {
    category: 'طمأنينة',
    title: 'سكينة الذكر',
    text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    sourceRef: 'سورة الرعد · الآية 28',
    tags: ['ذكر', 'سكينة', 'قرآن', 'هدوء'],
    style: 'sagePaper',
  },
  {
    category: 'طمأنينة',
    title: 'طيب العيش في الرضا',
    text: 'الطمأنينة ليست أن يخلو يومك من المنغصات، بل أن يسكن قلبك يقينٌ بأن الخير فيما اختاره الله.',
    sourceRef: 'رسالة اليوم',
    tags: ['رضا', 'يقين', 'مساء'],
    style: 'alabaster',
  },
  {
    category: 'طمأنينة',
    title: 'هدوء لا يُشترى',
    text: 'أرح نفسك من سباق الإثبات؛ فمن عرف قدره واستقام على خطاه، سكن قلبه.',
    sourceRef: 'حكمة هادئة',
    tags: ['هدوء', 'قناعة', 'سلام'],
    style: 'travertine',
  },
  {
    category: 'طمأنينة',
    title: 'معية الله',
    text: 'لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا',
    sourceRef: 'سورة التوبة · الآية 40',
    tags: ['معية', 'قرآن', 'طمأنينة'],
    style: 'espresso',
  },
  {
    category: 'طمأنينة',
    title: 'استراحة المساء',
    text: 'ما كان لك سيأتيك ولو بين جبلين، وما لم يُكتب لك لن ينالك ولو بين كفّيك.',
    sourceRef: 'حكمة عربية',
    tags: ['رزق', 'توكل', 'مساء'],
    style: 'sandstone',
  },

  // نجاح
  {
    category: 'نجاح',
    title: 'الإتقان والدوام',
    text: 'أحبُّ الأعمال إلى الله أدومها وإن قلَّ؛ فالثبات الصغير يصنع ما تعجز عنه الاندفاعات المؤقتة.',
    sourceRef: 'معنى حديث نبوي شريف',
    tags: ['استمرارية', 'انضباط', 'عمل'],
    style: 'alabaster',
  },
  {
    category: 'نجاح',
    title: 'صمتُ الإنجاز',
    text: 'اعمل في هدوءٍ وتعلّم بصبر، ودع جودة ما تصنع تتحدث حين تكتمل الصورة.',
    sourceRef: 'رسالة اليوم',
    tags: ['إتقان', 'تركيز', 'إنجاز'],
    style: 'obsidian',
  },
  {
    category: 'نجاح',
    title: 'قيمة الخطوة الأولى',
    text: 'الهمّة العالية لا تنتظر الظروف الكاملة؛ تبدأ بما لديها وتصقل طريقها بالممارسة.',
    sourceRef: 'قول مأثور',
    tags: ['بداية', 'همة', 'مبادرة'],
    style: 'travertine',
  },
  {
    category: 'نجاح',
    title: 'مقياس النمو',
    text: 'قارن نفسك اليوم بما كنت عليه قبل عام؛ ذلك هو المقياس الأصدق للنجاح الحقيقي.',
    sourceRef: 'رسالة اليوم',
    tags: ['تطور', 'وعي', 'هدف'],
    style: 'sandstone',
  },
  {
    category: 'نجاح',
    title: 'التركيز الهادئ',
    text: 'لا يبلغ القمم من يتنازع انتباهه كل شيء؛ اختر هدفاً يستحق عمرك وأعطه صفاء ذهنك.',
    sourceRef: 'حكمة عملية',
    tags: ['تركيز', 'أهداف', 'وقت'],
    style: 'sagePaper',
  },

  // صبر
  {
    category: 'صبر',
    title: 'بشارة الصابرين',
    text: 'إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُم بِغَيْرِ حِسَابٍ',
    sourceRef: 'سورة الزمر · الآية 10',
    tags: ['صبر', 'أجر', 'قرآن'],
    style: 'alabaster',
  },
  {
    category: 'صبر',
    title: 'جميل الصبر',
    text: 'الصبر ليس انكساراً للانتظار، بل قوةٌ هادئة تمضي بك في الدرب دون أن تفقد اتزانك.',
    sourceRef: 'رسالة اليوم',
    tags: ['ثبات', 'قوة', 'توازن'],
    style: 'travertine',
  },
  {
    category: 'صبر',
    title: 'ثمار التمهّل',
    text: 'النضج يأخذ وقته؛ لا تستعجل قطف ثمرةٍ ما زالت السماء تسقيها وتُهيّئها لتطيب.',
    sourceRef: 'حكمة عربية',
    tags: ['نضج', 'تمهل', 'توقيت'],
    style: 'sandstone',
  },
  {
    category: 'صبر',
    title: 'لطفُ التدبير',
    text: 'وَمَا صَبْرُكَ إِلَّا بِاللَّهِ',
    sourceRef: 'سورة النحل · الآية 127',
    tags: ['عون', 'قرآن', 'صبر'],
    style: 'espresso',
  },
  {
    category: 'صبر',
    title: 'العقبى الحسنة',
    text: 'لولا ليالي الصبر الطوال، ما أدرك القلب لذة الوصول ولا قيمة ما حصد.',
    sourceRef: 'قول مأثور',
    tags: ['وصول', 'تجربة', 'صبر'],
    style: 'sagePaper',
  },

  // حياة
  {
    category: 'حياة',
    title: 'حلاوة البساطة',
    text: 'أجمل أيام العمر غالباً ما تكون أبسطها: فنجان هادئ، جلسة صادقة، وقلبٌ خالٍ من الضغينة.',
    sourceRef: 'رسالة اليوم',
    tags: ['بساطة', 'امتنان', 'حياة'],
    style: 'alabaster',
  },
  {
    category: 'حياة',
    title: 'الوقت أصلُ العمر',
    text: 'الوقت هو العملة الوحيدة التي لا تُسترد؛ فاصرفه في صحبةٍ تُغنيك، وعملٍ يبنيك، وذكرٍ يُحييك.',
    sourceRef: 'حكمة عربية',
    tags: ['وقت', 'أولويات', 'وعي'],
    style: 'travertine',
  },
  {
    category: 'حياة',
    title: 'خفّة الخطى',
    text: 'تعلم أن تترك ما استنفد معناه بلطف؛ فالمساحة الفارغة هي التي تتهيأ لاستقبال الأجمل.',
    sourceRef: 'رسالة اليوم',
    tags: ['بدايات', 'توازن', 'سلام'],
    style: 'sandstone',
  },
  {
    category: 'حياة',
    title: 'المرآة الصادقة',
    text: 'المواقف البسيطة تكشف المعادن كما لا تفعل الخطابات الطويلة.',
    sourceRef: 'قول مأثور',
    tags: ['مواقف', 'صدق', 'بصيرة'],
    style: 'obsidian',
  },
  {
    category: 'حياة',
    title: 'قيمة الحضور',
    text: 'عش اللحظة التي أنت فيها بكامل حضورك؛ فالكثير من القلق يولد حين نسكن في غدٍ لم يأتِ بعد.',
    sourceRef: 'تأمل يومي',
    tags: ['حضور', 'هدوء', 'حياة'],
    style: 'sagePaper',
  },

  // حب
  {
    category: 'حب',
    title: 'المودة في الأفعال',
    text: 'أصدقُ المحبة لا تُقاس بكثرة الكلام، بل بحضور القلب، وحفظ الغياب، ولطف المبادرة.',
    sourceRef: 'رسالة اليوم',
    tags: ['مودة', 'وفاء', 'صدق'],
    style: 'alabaster',
  },
  {
    category: 'حب',
    title: 'الدعاء أرقى هدية',
    text: 'من أحببتَه حقاً، أدخل اسمَه في دعائك سراً؛ فذلك وصلٌ لا ينقطع ولا تشوبه مصلحة.',
    sourceRef: 'قول مأثور',
    tags: ['دعاء', 'محبة', 'إخلاص'],
    style: 'sandstone',
  },
  {
    category: 'حب',
    title: 'رفقة السند',
    text: 'ليس كل من رافقك في الرخاء رفيقاً؛ الرفيقُ من إذا ثقلت الأيام خففها بوجوده وصدقه.',
    sourceRef: 'حكمة عربية',
    tags: ['رفقة', 'وفاء', 'سند'],
    style: 'travertine',
  },
  {
    category: 'حب',
    title: 'رقة الكلمة',
    text: 'الكلمة اللطيفة التي تُقال في وقتها تُرمّم أكثر مما تتخيّل وتبقى في الذاكرة سنوات.',
    sourceRef: 'رسالة اليوم',
    tags: ['لطف', 'كلمة طيبة', 'مودة'],
    style: 'espresso',
  },
  {
    category: 'حب',
    title: 'سعة القلب',
    text: 'المحبة الصافية تمنحك سعةً لا تُضيق على من تحب، وتحفظ كرامة الطرفين بودٍّ ووقار.',
    sourceRef: 'تأمل يومي',
    tags: ['وقار', 'مودة', 'احترام'],
    style: 'sagePaper',
  },

  // حكمة
  {
    category: 'حكمة',
    title: 'قوة الصمت',
    text: 'إذا لم تجد في كلامك زيادةً من خير، ففي الصمت سلامةٌ وهيبةٌ وراحةُ بال.',
    sourceRef: 'حكمة عربية',
    tags: ['صمت', 'هيبة', 'كلام'],
    style: 'obsidian',
  },
  {
    category: 'حكمة',
    title: 'ميزان القرار',
    text: 'لا تتخذ قراراً دائماً في لحظة انفعال عابرة؛ امنح نفسك ساعة سكون ثم اختر.',
    sourceRef: 'رسالة اليوم',
    tags: ['قرار', 'توازن', 'بصيرة'],
    style: 'alabaster',
  },
  {
    category: 'حكمة',
    title: 'السموّ بالتغافل',
    text: 'التغافل عن صغائر الأخطاء فنٌ لا يتقنه إلا أصحاب النفوس الكبيرة والقلوب المستقرة.',
    sourceRef: 'حكمة مأثورة',
    tags: ['تغافل', 'نبل', 'علاقات'],
    style: 'travertine',
  },
  {
    category: 'حكمة',
    title: 'السيرة العطرة',
    text: 'لا ترفع صوتك، بل ارفع قيمة فكرتك؛ فالمطر يُنبت الزهر لا الرعد.',
    sourceRef: 'قول مأثور',
    tags: ['فكر', 'هدوء', 'أثر'],
    style: 'sandstone',
  },
  {
    category: 'حكمة',
    title: 'بصيرة التجربة',
    text: 'العاقل يضيف كل درسٍ صعب إلى رصيد حكمته، لا إلى قائمة ندمه.',
    sourceRef: 'حكمة عربية',
    tags: ['تجربة', 'نضج', 'تعلم'],
    style: 'espresso',
  },

  // أدعية
  {
    category: 'أدعية',
    title: 'دعاء الهداية واليسر',
    text: 'اللهم يسّر لنا الخير حيث كان، وأرضنا به، واصرف عن قلوبنا ما يشغلها عمّا ينفعها.',
    sourceRef: 'دعاء مأثور',
    tags: ['دعاء', 'تيسير', 'خير', 'جمعة'],
    style: 'alabaster',
  },
  {
    category: 'أدعية',
    title: 'سؤال الثبات والعافية',
    text: 'اللهم إني أسألك العفو والعافية في الدنيا والآخرة، وطمأنينةً تسكن بها روحي، وبركةً في وقتي وعملي.',
    sourceRef: 'دعاء جامع',
    tags: ['عافية', 'بركة', 'صباح', 'دعاء'],
    style: 'sagePaper',
  },
  {
    category: 'أدعية',
    title: 'مناجاة الصدق',
    text: 'اللهم لا تكلني إلى نفسي طرفة عين، وأصلح لي شأني كله.',
    sourceRef: 'دعاء نبوي مأثور',
    tags: ['دعاء', 'توكل', 'صباح', 'مساء'],
    style: 'espresso',
  },
  {
    category: 'أدعية',
    title: 'نور يوم الجمعة',
    text: 'اللهم في هذا اليوم المبارك، اكتب لنا نصيباً من كل خير تقسمه، وفرجاً لكل هم، ونوراً لقلوبنا وخطانا.',
    sourceRef: 'دعاء ليوم الجمعة',
    tags: ['جمعة', 'بركة', 'فرج', 'دعاء'],
    style: 'travertine',
  },
  {
    category: 'أدعية',
    title: 'دعاء شرح الصدر',
    text: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي',
    sourceRef: 'سورة طه · الآيتان 25–26',
    tags: ['انشراح', 'تيسير', 'قرآن', 'دعاء'],
    style: 'sandstone',
  },
];

const TEXT_QUOTES: QuoteItem[] = TEXT_QUOTE_SEEDS.map((seed, i) => {
  const styleObj = CARD_STYLES[seed.style];
  const idx = PRINT_QUOTES.length + i;
  return {
    id: `text-${i + 1}`,
    index: idx,
    category: seed.category,
    title: seed.title,
    text: seed.text,
    author: seed.author,
    sourceRef: seed.sourceRef,
    tags: seed.tags,
    backdropStyle: styleObj.backdropStyle,
    textColor: styleObj.textColor,
    accentColor: styleObj.accentColor,
    isCuratedPrint: false,
  };
});

// Interleave text-native quotes first after the daily anchor so search/copy/remix shine immediately
export const QUOTES_DATA: QuoteItem[] = [...TEXT_QUOTES, ...PRINT_QUOTES].map((q, idx) => ({
  ...q,
  index: idx,
}));

// Luxury stationery palette replacing old dark-only gradients
export const STUDIO_GRADIENTS: StudioBackdrop[] = [
  {
    id: 'grad-alabaster',
    label: 'عاجي نقي',
    type: 'gradient',
    value: 'linear-gradient(160deg, #FCFBF7 0%, #EFE9DC 100%)',
    recommendedTextColor: '#1B1917',
  },
  {
    id: 'grad-travertine',
    label: 'حجر دافئ',
    type: 'gradient',
    value: 'linear-gradient(160deg, #E8E0D1 0%, #D8CEBC 100%)',
    recommendedTextColor: '#1B1917',
  },
  {
    id: 'grad-sand-silk',
    label: 'حرير رملي',
    type: 'gradient',
    value: 'linear-gradient(155deg, #E6D8C3 0%, #CDBAA0 100%)',
    recommendedTextColor: '#1F1A15',
  },
  {
    id: 'grad-sage-linen',
    label: 'كتان زيتوني',
    type: 'gradient',
    value: 'linear-gradient(160deg, #E6EAE2 0%, #CFD8C9 100%)',
    recommendedTextColor: '#1D241E',
  },
  {
    id: 'grad-espresso-ink',
    label: 'إسبريسو فاخر',
    type: 'gradient',
    value: 'linear-gradient(155deg, #332920 0%, #1B1612 100%)',
    recommendedTextColor: '#F5EFE4',
  },
  {
    id: 'grad-obsidian-brass',
    label: 'فحمي وبرونز',
    type: 'gradient',
    value: 'linear-gradient(160deg, #272320 0%, #141311 60%, #241D15 100%)',
    recommendedTextColor: '#F5EFE4',
  },
];

export const ARABIC_FONTS = [
  { value: 'Amiri', label: 'أميري (كلاسيكي)' },
  { value: 'IBM Plex Sans Arabic', label: 'آي بي إم (حديث وراقٍ)' },
  { value: 'Scheherazade New', label: 'شهرزاد (نسخ تراثي)' },
  { value: 'Markazi Text', label: 'مركزي (أدبي هادئ)' },
  { value: 'Aref Ruqaa', label: 'عارف رقعة (خط فني)' },
  { value: 'Reem Kufi', label: 'ريم كوفي (هندسي)' },
  { value: 'Noto Kufi Arabic', label: 'نوتو كوفي (متوازن)' },
  { value: 'Tajawal', label: 'تجوال (عصري)' },
  { value: 'Cairo', label: 'كايرو (واضح)' },
  { value: 'Almarai', label: 'المراعي (بسيط)' },
  { value: 'Changa', label: 'تشانجا (مميز)' },
  { value: 'Lalezar', label: 'لاله زار (بارز)' },
];

export const STUDIO_COLORS = [
  { value: '#1B1917', label: 'حبر فحمي' },
  { value: '#F9F7F2', label: 'عاجي صافي' },
  { value: '#9A7B4F', label: 'برونز معتّق' },
  { value: '#C9AE86', label: 'شامبين ذهبي' },
  { value: '#5C554B', label: 'رمادي حجري' },
  { value: '#9F332E', label: 'قرمزي ختم' },
  { value: '#3E5245', label: 'أخضر داكن' },
  { value: '#FFFFFF', label: 'أبيض ناصع' },
];

export function getDailyQuoteIndex(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  // Anchor daily message to text-native searchable quotes so copy/search/remix always shines
  const textCount = TEXT_QUOTES.length;
  return (date.getFullYear() * 17 + dayOfYear) % textCount;
}

export function formatArabicDates(date: Date = new Date()): {
  greeting: string;
  gregorian: string;
  hijri: string;
} {
  const hour = date.getHours();
  let greeting = 'مساء الطمأنينة';
  if (hour >= 5 && hour < 12) greeting = 'صباح التفاؤل';
  else if (hour >= 12 && hour < 18) greeting = 'طاب يومك بكل خير';

  const gregorian = date.toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  let hijri = '';
  try {
    hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    hijri = '';
  }

  return { greeting, gregorian, hijri };
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
