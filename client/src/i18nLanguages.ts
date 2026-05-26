export const LANGUAGE_STORAGE_KEY = 'climatic_language';

export const LANGUAGES = [
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'es', label: 'Español', flag: '🇪🇸' },
    { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
    { code: 'it', label: 'Italiano', flag: '🇮🇹' },
    { code: 'pt', label: 'Português', flag: '🇵🇹' },
    { code: 'ru', label: 'Русский', flag: '🇷🇺' },
    { code: 'zh', label: '中文', flag: '🇨🇳' },
];

const SUPPORTED_CODES = LANGUAGES.map(l => l.code);

export function normalizeLanguage(lang: string | undefined): string {
    if (!lang) return 'en';
    const base = lang.split('-')[0].toLowerCase();
    return SUPPORTED_CODES.includes(base) ? base : 'en';
}
