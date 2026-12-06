// Dates and times in the language the site is set to (Settings > Language),
// so a Spanish page says "12 dic." and not "Dec 12".

const LOCALES: Record<string, string> = { es: 'es', zh: 'zh-CN', hi: 'hi-IN' };

/** The chosen language as a locale, or undefined for English (the browser's own format). */
export function uiLocale(): string | undefined {
  const lang = typeof document === 'undefined' ? 'en' : document.documentElement.lang;
  return LOCALES[lang];
}

/** Like `new Intl.DateTimeFormat(…)`, but follows the language if it changes. */
export function dateFormat(options: Intl.DateTimeFormatOptions) {
  let cached: { locale: string | undefined; fmt: Intl.DateTimeFormat } | null = null;
  const get = () => {
    const locale = uiLocale();
    if (!cached || cached.locale !== locale) cached = { locale, fmt: new Intl.DateTimeFormat(locale, options) };
    return cached.fmt;
  };
  return {
    format: (date?: Date | number) => get().format(date),
    formatToParts: (date?: Date | number) => get().formatToParts(date),
  };
}
