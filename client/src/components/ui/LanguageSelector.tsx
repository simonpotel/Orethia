import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'es', label: 'Español', flag: '🇪🇸' },
    { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
    { code: 'it', label: 'Italiano', flag: '🇮🇹' },
    { code: 'pt', label: 'Português', flag: '🇧🇷' },
    { code: 'ru', label: 'Русский', flag: '🇷🇺' },
    { code: 'zh', label: '中文', flag: '🇨🇳' },
];

const SUPPORTED_LANGS = new Set(LANGUAGES.map(l => l.code));

export function LanguageSelector() {
    const { i18n } = useTranslation();
    
    // Initialisation réactive de la langue sélectionnée
    const [current, setCurrent] = useState(() => {
        const lang = i18n.resolvedLanguage || i18n.language || 'en';
        const baseLang = lang.split('-')[0];
        return SUPPORTED_LANGS.has(baseLang) ? baseLang : 'en';
    });

    useEffect(() => {
        const lang = i18n.resolvedLanguage || i18n.language || 'en';
        const baseLang = lang.split('-')[0];
        const matched = SUPPORTED_LANGS.has(baseLang) ? baseLang : 'en';
        if (matched !== current) {
            setCurrent(matched);
        }
    }, [i18n.resolvedLanguage, i18n.language, current]);

    const change = (lang: string) => {
        setCurrent(lang);
        i18n.changeLanguage(lang);
        localStorage.setItem('orethia_lang', lang);
    };

    return (
        <div className="relative inline-block">
            <select
                value={current}
                onChange={e => change(e.target.value)}
                className="bg-[#080c0e]/80 border border-[#F5D76E]/30 text-[#F5D76E] text-xs font-bold uppercase tracking-widest py-1.5 pl-3 pr-8 rounded cursor-pointer hover:border-[#F5D76E]/60 focus:outline-none transition-colors duration-200 appearance-none backdrop-blur-sm"
                style={{
                    backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23F5D76E' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 8px center',
                    backgroundSize: '14px',
                }}
            >
                {LANGUAGES.map(l => (
                    <option key={l.code} value={l.code} className="bg-[#080c0e] text-[#f4eef5]">
                        {l.flag} {l.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
