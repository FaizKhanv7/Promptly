// Hand-written translations for the navigation and key headings. The rest of
// the page, lessons included, is translated on the device by pageTranslator.ts
// where the browser supports it.

export type Language = 'en' | 'es' | 'zh' | 'hi';

export const LANGUAGES: { code: Language; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export type TranslationKey =
  | 'nav.home'
  | 'nav.modules'
  | 'nav.tour'
  | 'nav.calendar'
  | 'nav.practice'
  | 'nav.teachers'
  | 'nav.companion'
  | 'nav.challenges'
  | 'nav.leaderboard'
  | 'nav.reference'
  | 'nav.arena'
  | 'nav.lab'
  | 'nav.dashboard'
  | 'hero.line1'
  | 'hero.line2'
  | 'hero.line3'
  | 'hero.subtitle'
  | 'hero.startLearning'
  | 'hero.takeTour'
  | 'hero.goToDashboard'
  | 'hero.free'
  | 'hero.noAccount'
  | 'hero.sourced'
  | 'news.heading'
  | 'pro.eyebrow'
  | 'pro.line1'
  | 'pro.line2'
  | 'pro.line3'
  | 'pro.subtitle'
  | 'pro.continue'
  | 'pro.openLab'
  | 'pro.replayIntro'
  | 'settings.title'
  | 'settings.subtitle'
  | 'settings.accessibility'
  | 'settings.lightMode'
  | 'settings.lightModeHint'
  | 'settings.highContrast'
  | 'settings.highContrastHint'
  | 'settings.alwaysOn'
  | 'settings.language'
  | 'settings.screenReader'
  | 'settings.screenReaderGuideLink';

const DICT: Record<TranslationKey, Record<Language, string>> = {
  'nav.home': { en: 'Home', es: 'Inicio', zh: '首页', hi: 'होम' },
  'nav.modules': { en: 'Modules', es: 'Módulos', zh: '模块', hi: 'मॉड्यूल' },
  'nav.tour': { en: 'AI Tour', es: 'Tour de IA', zh: 'AI 之旅', hi: 'एआई टूर' },
  'nav.calendar': { en: 'Study planner', es: 'Planificador', zh: '学习计划', hi: 'अध्ययन योजना' },
  'nav.practice': { en: 'Practice', es: 'Práctica', zh: '练习', hi: 'अभ्यास' },
  'nav.teachers': { en: 'Teachers', es: 'Docentes', zh: '教师', hi: 'शिक्षक' },
  'nav.companion': { en: 'Companion', es: 'Compañero', zh: 'AI 伙伴', hi: 'साथी' },
  'nav.challenges': { en: 'Challenges', es: 'Desafíos', zh: '挑战', hi: 'चुनौतियाँ' },
  'nav.leaderboard': { en: 'Leaderboard', es: 'Clasificación', zh: '排行榜', hi: 'लीडरबोर्ड' },
  'nav.reference': { en: 'Reference', es: 'Referencia', zh: '参考资料', hi: 'संदर्भ' },
  'nav.arena': { en: 'Driftfall', es: 'Driftfall', zh: 'Driftfall', hi: 'Driftfall' },
  'nav.lab': { en: 'Lab', es: 'Laboratorio', zh: '实验室', hi: 'लैब' },
  'nav.dashboard': { en: 'My dashboard', es: 'Mi panel', zh: '我的仪表板', hi: 'मेरा डैशबोर्ड' },

  'hero.line1': { en: 'Understand AI.', es: 'Comprende la IA.', zh: '理解人工智能。', hi: 'एआई को समझें।' },
  'hero.line2': { en: 'Use it wisely.', es: 'Úsala con sabiduría.', zh: '明智地使用它。', hi: 'इसका समझदारी से उपयोग करें।' },
  'hero.line3': { en: 'Think critically.', es: 'Piensa críticamente.', zh: '批判性思考。', hi: 'आलोचनात्मक रूप से सोचें।' },
  'hero.subtitle': {
    en: 'A free, hands-on AI course for high schoolers. No coding needed.',
    es: 'Un curso de IA gratuito y práctico para estudiantes de secundaria. No necesitas programar.',
    zh: '面向高中生的免费实践 AI 课程,无需编程。',
    hi: 'हाई स्कूल के छात्रों के लिए एक मुफ़्त, व्यावहारिक एआई कोर्स। कोडिंग की ज़रूरत नहीं।',
  },
  'hero.takeTour': { en: 'Take the AI tour', es: 'Haz el tour de IA', zh: '开启 AI 之旅', hi: 'एआई टूर शुरू करें' },
  'hero.startLearning': { en: 'Start learning', es: 'Empezar a aprender', zh: '开始学习', hi: 'सीखना शुरू करें' },
  'hero.goToDashboard': { en: 'Go to dashboard', es: 'Ir al panel', zh: '前往仪表板', hi: 'डैशबोर्ड पर जाएँ' },
  'hero.free': { en: 'Free and open', es: 'Gratis y abierto', zh: '免费开放', hi: 'मुफ़्त और खुला' },
  'hero.noAccount': { en: 'No account needed', es: 'Sin necesidad de cuenta', zh: '无需注册账号', hi: 'खाते की ज़रूरत नहीं' },
  'hero.sourced': { en: 'Sourced and non-profit', es: 'Con fuentes y sin fines de lucro', zh: '有据可查 · 非营利', hi: 'स्रोत-आधारित और गैर-लाभकारी' },
  'news.heading': { en: 'AI in the news', es: 'La IA en las noticias', zh: '人工智能新闻', hi: 'ख़बरों में एआई' },

  'pro.eyebrow': { en: 'Professional track', es: 'Ruta profesional', zh: '专业课程', hi: 'प्रोफ़ेशनल ट्रैक' },
  'pro.line1': { en: 'How LLMs work,', es: 'Cómo funcionan los LLM,', zh: '大语言模型如何运作,', hi: 'एलएलएम कैसे काम करते हैं,' },
  'pro.line2': { en: 'how they learn,', es: 'cómo aprenden,', zh: '它们如何学习,', hi: 'वे कैसे सीखते हैं,' },
  'pro.line3': { en: 'and how they ship.', es: 'y cómo se lanzan.', zh: '以及如何发布。', hi: 'और कैसे लॉन्च होते हैं।' },
  'pro.subtitle': {
    en: 'For students ready to go further: the math behind transformers, how training data is put together, how models get tested, and the rules for releasing them.',
    es: 'Para estudiantes que quieren ir más allá: las matemáticas detrás de los transformers, cómo se arma un conjunto de datos de entrenamiento, cómo se evalúan los modelos y las reglas para lanzarlos.',
    zh: '给想更进一步的学生:Transformer 背后的数学、训练数据是怎样整理出来的、模型如何测试,以及发布模型的规则。',
    hi: 'आगे बढ़ना चाहने वाले छात्रों के लिए: ट्रांसफ़ॉर्मर के पीछे का गणित, ट्रेनिंग डेटा कैसे तैयार होता है, मॉडल कैसे परखे जाते हैं, और उन्हें जारी करने के नियम।',
  },
  'pro.continue': { en: 'Continue learning', es: 'Seguir aprendiendo', zh: '继续学习', hi: 'सीखना जारी रखें' },
  'pro.openLab': { en: 'Open the lab', es: 'Abrir el laboratorio', zh: '打开实验室', hi: 'लैब खोलें' },
  'pro.replayIntro': { en: 'Replay intro', es: 'Repetir introducción', zh: '重播开场', hi: 'इंट्रो फिर से चलाएँ' },

  'settings.title': { en: 'Text, contrast, motion and language', es: 'Texto, contraste, movimiento e idioma', zh: '文字、对比度、动画与语言', hi: 'टेक्स्ट, कंट्रास्ट, मोशन और भाषा' },
  'settings.subtitle': {
    en: 'Saved on this device. Changes apply to the whole site right away.',
    es: 'Se guardan en este dispositivo. Los cambios se aplican a todo el sitio de inmediato.',
    zh: '保存在此设备上。更改会立即应用于整个网站。',
    hi: 'इस डिवाइस पर सहेजा जाता है। बदलाव तुरंत पूरी साइट पर लागू होते हैं।',
  },
  'settings.accessibility': { en: 'Accessibility', es: 'Accesibilidad', zh: '无障碍功能', hi: 'सुगम्यता' },
  'settings.lightMode': { en: 'Light mode', es: 'Modo claro', zh: '浅色模式', hi: 'लाइट मोड' },
  'settings.lightModeHint': {
    en: 'On by default. Turn it off for a dark theme that is easier on the eyes at night.',
    es: 'Activado por defecto. Desactívalo para usar un tema oscuro, más cómodo de noche.',
    zh: '默认开启。关闭后使用深色主题,夜间阅读更舒适。',
    hi: 'डिफ़ॉल्ट रूप से चालू। रात में आँखों के लिए आरामदायक डार्क थीम के लिए इसे बंद करें।',
  },
  'settings.highContrast': { en: 'High contrast mode', es: 'Modo de alto contraste', zh: '高对比度模式', hi: 'हाई कॉन्ट्रास्ट मोड' },
  'settings.highContrastHint': {
    en: 'Brightens dim text and faint borders across the site. It’s always on for everyone, with no off switch.',
    es: 'Aclara el texto tenue y los bordes débiles en todo el sitio. Siempre activo para todos: no tiene interruptor para desactivarlo.',
    zh: '让全站的暗淡文字和边框更清晰。对所有人始终开启,没有关闭开关。',
    hi: 'साइट भर में हल्के टेक्स्ट और बॉर्डर को उज्जवल करता है। यह सभी के लिए हमेशा चालू रहता है; इसे बंद करने का कोई विकल्प नहीं है।',
  },
  'settings.alwaysOn': { en: 'Always on', es: 'Siempre activo', zh: '始终开启', hi: 'हमेशा चालू' },
  'settings.language': { en: 'Language', es: 'Idioma', zh: '语言', hi: 'भाषा' },
  'settings.screenReader': { en: 'Using a screen reader', es: 'Cómo usar un lector de pantalla', zh: '使用屏幕阅读器', hi: 'स्क्रीन रीडर का उपयोग' },
  'settings.screenReaderGuideLink': {
    en: 'Full screen reader and keyboard guide →',
    es: 'Guía completa de lector de pantalla y teclado →',
    zh: '完整的屏幕阅读器与键盘指南 →',
    hi: 'पूरी स्क्रीन रीडर और कीबोर्ड गाइड →',
  },
};

/** Every hand-written string in `language`, so page translation can leave them alone. */
export function dictionaryText(language: Language): Set<string> {
  return new Set(Object.values(DICT).map((entry) => (entry[language] ?? entry.en).trim()));
}

/** English and hand-written pairs, so the catalogs in public/i18n use these wherever the same words appear. */
export function dictionaryPairs(language: Language): [string, string][] {
  return Object.values(DICT).map((entry) => [entry.en, entry[language] ?? entry.en]);
}

export function translate(key: TranslationKey, language: Language): string {
  return DICT[key][language] ?? DICT[key].en;
}
