// Deliberately scoped translation: the main nav labels and the homepage's
// headline, the things a visitor sees before they've picked a module, not
// the full course. Accurately translating every lesson would need a real
// translation pipeline and review, not a hand-authored dictionary; this
// covers "navigation and key headings" honestly instead of overclaiming
// full localization.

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
  | 'nav.blasts'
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
  | 'settings.languageScope'
  | 'settings.accessibility'
  | 'settings.lightMode'
  | 'settings.lightModeHint'
  | 'settings.highContrast'
  | 'settings.highContrastHint'
  | 'settings.dyslexiaFont'
  | 'settings.dyslexiaFontHint'
  | 'settings.alwaysOn'
  | 'settings.language'
  | 'settings.languageHint'
  | 'settings.screenReader'
  | 'settings.screenReaderGuideLink';

const DICT: Record<TranslationKey, Record<Language, string>> = {
  'nav.home': { en: 'Home', es: 'Inicio', zh: '首页', hi: 'होम' },
  'nav.modules': { en: 'Modules', es: 'Módulos', zh: '模块', hi: 'मॉड्यूल' },
  'nav.tour': { en: 'AI Tour', es: 'Tour de IA', zh: 'AI 之旅', hi: 'एआई टूर' },
  'nav.blasts': { en: 'Blasts', es: 'Blasts', zh: '快讯', hi: 'ब्लास्ट्स' },
  'nav.companion': { en: 'Companion', es: 'Compañero', zh: 'AI 伙伴', hi: 'साथी' },
  'nav.challenges': { en: 'Challenges', es: 'Desafíos', zh: '挑战', hi: 'चुनौतियाँ' },
  'nav.leaderboard': { en: 'Leaderboard', es: 'Clasificación', zh: '排行榜', hi: 'लीडरबोर्ड' },
  'nav.reference': { en: 'Reference', es: 'Referencia', zh: '参考资料', hi: 'संदर्भ' },
  'nav.arena': { en: 'Arena', es: 'Arena', zh: '竞技场', hi: 'अरेना' },
  'nav.lab': { en: 'Lab', es: 'Laboratorio', zh: '实验室', hi: 'लैब' },
  'nav.dashboard': { en: 'My Dashboard', es: 'Mi panel', zh: '我的仪表板', hi: 'मेरा डैशबोर्ड' },

  'hero.line1': { en: 'Understand AI.', es: 'Comprende la IA.', zh: '理解人工智能。', hi: 'एआई को समझें।' },
  'hero.line2': { en: 'Use it wisely.', es: 'Úsala con sabiduría.', zh: '明智地使用它。', hi: 'इसका समझदारी से उपयोग करें।' },
  'hero.line3': { en: 'Think critically.', es: 'Piensa críticamente.', zh: '批判性思考。', hi: 'आलोचनात्मक रूप से सोचें।' },
  'hero.subtitle': {
    en: 'A free, interactive AI literacy course for high school students, covering the fundamentals, practical tools, and ethical use. No coding or prior experience required.',
    es: 'Un curso gratuito e interactivo de alfabetización en IA para estudiantes de secundaria, que cubre los fundamentos, herramientas prácticas y el uso ético. No se requiere programación ni experiencia previa.',
    zh: '一门面向高中生的免费互动式人工智能素养课程,涵盖基础知识、实用工具和道德使用。无需编程或事先经验。',
    hi: 'हाई स्कूल के छात्रों के लिए एक मुफ़्त, इंटरैक्टिव एआई साक्षरता कोर्स, जिसमें बुनियादी बातें, व्यावहारिक उपकरण और नैतिक उपयोग शामिल हैं। किसी कोडिंग या पूर्व अनुभव की आवश्यकता नहीं है।',
  },
  'hero.takeTour': { en: 'Take the AI tour', es: 'Haz el tour de IA', zh: '开启 AI 之旅', hi: 'एआई टूर शुरू करें' },
  'hero.startLearning': { en: 'Start Learning', es: 'Empezar a aprender', zh: '开始学习', hi: 'सीखना शुरू करें' },
  'hero.goToDashboard': { en: 'Go to Dashboard', es: 'Ir al panel', zh: '前往仪表板', hi: 'डैशबोर्ड पर जाएँ' },
  'hero.free': { en: '100% Free & Open', es: '100% gratis y abierto', zh: '100% 免费开放', hi: '100% मुफ़्त और खुला' },
  'hero.noAccount': { en: 'Explore without an account', es: 'Explora sin cuenta', zh: '无需账号即可探索', hi: 'बिना खाते के सीखें' },
  'hero.sourced': { en: 'Sourced & Non-profit', es: 'Con fuentes y sin fines de lucro', zh: '有据可查 · 非营利', hi: 'स्रोत-आधारित और गैर-लाभकारी' },
  'news.heading': { en: 'AI in the news', es: 'La IA en las noticias', zh: '人工智能新闻', hi: 'ख़बरों में एआई' },

  'pro.eyebrow': { en: 'Professional track', es: 'Ruta profesional', zh: '专业课程', hi: 'प्रोफ़ेशनल ट्रैक' },
  'pro.line1': { en: 'Understand LLMs.', es: 'Comprende los LLM.', zh: '理解大语言模型。', hi: 'एलएलएम को समझें।' },
  'pro.line2': { en: 'Train them well.', es: 'Entrénalos bien.', zh: '把它们训练好。', hi: 'उन्हें अच्छी तरह प्रशिक्षित करें।' },
  'pro.line3': { en: 'Ship them wisely.', es: 'Despliégalos con criterio.', zh: '明智地发布它们。', hi: 'उन्हें समझदारी से लॉन्च करें।' },
  'pro.subtitle': {
    en: 'In-depth technical curricula for AI engineers, researchers, and systems architects: the mathematics of transformers, dataset engineering, evaluation pipelines, and rigorous deployment governance.',
    es: 'Currículos técnicos en profundidad para ingenieros de IA, investigadores y arquitectos de sistemas: las matemáticas de los transformers, la ingeniería de datos, los procesos de evaluación y una gobernanza rigurosa del despliegue.',
    zh: '面向 AI 工程师、研究人员和系统架构师的深度技术课程:Transformer 的数学原理、数据集工程、评估流程以及严谨的部署治理。',
    hi: 'एआई इंजीनियरों, शोधकर्ताओं और सिस्टम आर्किटेक्ट्स के लिए गहन तकनीकी पाठ्यक्रम: ट्रांसफ़ॉर्मर का गणित, डेटासेट इंजीनियरिंग, मूल्यांकन पाइपलाइन और सख़्त डिप्लॉयमेंट गवर्नेंस।',
  },
  'pro.continue': { en: 'Continue learning', es: 'Seguir aprendiendo', zh: '继续学习', hi: 'सीखना जारी रखें' },
  'pro.openLab': { en: 'Open the lab', es: 'Abrir el laboratorio', zh: '打开实验室', hi: 'लैब खोलें' },
  'pro.replayIntro': { en: 'Replay intro', es: 'Repetir introducción', zh: '重播开场', hi: 'इंट्रो फिर से चलाएँ' },

  'settings.title': { en: 'Make it work for you', es: 'Adáptalo a ti', zh: '按你的需要设置', hi: 'इसे अपने अनुसार बनाएँ' },
  'settings.subtitle': {
    en: 'These preferences are saved for your account on this device and apply across the whole site right away.',
    es: 'Estas preferencias se guardan para tu cuenta en este dispositivo y se aplican en todo el sitio de inmediato.',
    zh: '这些偏好会按账户保存在此设备上，并立即应用于整个网站。',
    hi: 'ये प्राथमिकताएँ इस डिवाइस पर आपके खाते के लिए सहेजी जाती हैं और तुरंत पूरी साइट पर लागू होती हैं।',
  },
  'settings.languageScope': {
    en: 'Lesson articles, flashcards and quizzes stay in English for now; translating them accurately needs human review.',
    es: 'Los artículos, tarjetas y cuestionarios siguen en inglés por ahora; traducirlos con precisión requiere revisión humana.',
    zh: '课程文章、抽认卡和测验暂时仍为英文;准确翻译它们需要人工审校。',
    hi: 'पाठ, फ़्लैशकार्ड और क्विज़ अभी अंग्रेज़ी में ही हैं; इनका सटीक अनुवाद करने के लिए मानवीय समीक्षा ज़रूरी है।',
  },

  'settings.accessibility': { en: 'Accessibility', es: 'Accesibilidad', zh: '无障碍功能', hi: 'सुगम्यता' },
  'settings.lightMode': { en: 'Light Mode', es: 'Modo claro', zh: '浅色模式', hi: 'लाइट मोड' },
  'settings.lightModeHint': {
    en: 'On by default. Turn it off for a dark theme that is easier on the eyes at night.',
    es: 'Activado por defecto. Desactívalo para usar un tema oscuro, más cómodo de noche.',
    zh: '默认开启。关闭后使用深色主题,夜间阅读更舒适。',
    hi: 'डिफ़ॉल्ट रूप से चालू। रात में आँखों के लिए आरामदायक डार्क थीम के लिए इसे बंद करें।',
  },
  'settings.highContrast': { en: 'High Contrast Mode', es: 'Modo de alto contraste', zh: '高对比度模式', hi: 'हाई कॉन्ट्रास्ट मोड' },
  'settings.highContrastHint': {
    en: 'Brightens dim text and faint borders across the site. Always on for everyone — there is no off switch.',
    es: 'Aclara el texto tenue y los bordes débiles en todo el sitio. Siempre activo para todos: no tiene interruptor para desactivarlo.',
    zh: '让全站的暗淡文字和边框更清晰。对所有人始终开启,没有关闭开关。',
    hi: 'साइट भर में हल्के टेक्स्ट और बॉर्डर को उज्जवल करता है। यह सभी के लिए हमेशा चालू रहता है — इसे बंद करने का कोई विकल्प नहीं है।',
  },
  'settings.dyslexiaFont': { en: 'Dyslexia-Friendly Font', es: 'Fuente apta para dislexia', zh: '阅读障碍友好字体', hi: 'डिस्लेक्सिया-अनुकूल फ़ॉन्ट' },
  'settings.dyslexiaFontHint': {
    en: 'Switches body text to Lexend, a typeface studied for reading proficiency. Always on for everyone — there is no off switch.',
    es: 'Cambia el texto a Lexend, una tipografía estudiada por mejorar la lectura. Siempre activo para todos: no tiene interruptor para desactivarlo.',
    zh: '将正文字体切换为 Lexend,一种经过阅读能力研究的字体。对所有人始终开启,没有关闭开关。',
    hi: 'मुख्य टेक्स्ट को Lexend में बदलता है, जो पठन दक्षता के लिए अध्ययन किया गया फ़ॉन्ट है। यह सभी के लिए हमेशा चालू रहता है — इसे बंद करने का कोई विकल्प नहीं है।',
  },
  'settings.alwaysOn': { en: 'Always on', es: 'Siempre activo', zh: '始终开启', hi: 'हमेशा चालू' },
  'settings.language': { en: 'Language', es: 'Idioma', zh: '语言', hi: 'भाषा' },
  'settings.languageHint': {
    en: 'Choose the language for navigation and key headings.',
    es: 'Elige el idioma para la navegación y los títulos principales.',
    zh: '选择导航和主要标题使用的语言。',
    hi: 'नेविगेशन और मुख्य शीर्षकों के लिए भाषा चुनें।',
  },
  'settings.screenReader': { en: 'Screen Reader Instructions', es: 'Instrucciones para lectores de pantalla', zh: '屏幕阅读器使用说明', hi: 'स्क्रीन रीडर निर्देश' },
  'settings.screenReaderGuideLink': {
    en: 'Full screen reader & keyboard guide →',
    es: 'Guía completa de lector de pantalla y teclado →',
    zh: '完整的屏幕阅读器与键盘指南 →',
    hi: 'पूरी स्क्रीन रीडर और कीबोर्ड गाइड →',
  },
};

export function translate(key: TranslationKey, language: Language): string {
  return DICT[key][language] ?? DICT[key].en;
}
