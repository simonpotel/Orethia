import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, LANGUAGE_STORAGE_KEY, normalizeLanguage } from '@/i18nLanguages';

export function LanguageSelector() {
    const { i18n } = useTranslation();

    const [current, setCurrent] = useState(() => normalizeLanguage(i18n.resolvedLanguage || i18n.language));

    useEffect(() => {
        const matched = normalizeLanguage(i18n.resolvedLanguage || i18n.language);
        if (matched !== current) {
            setCurrent(matched);
        }
    }, [i18n.resolvedLanguage, i18n.language, current]);

    const change = (lang: string) => {
        const matched = normalizeLanguage(lang);
        setCurrent(matched);
        i18n.changeLanguage(matched);
        localStorage.setItem(LANGUAGE_STORAGE_KEY, matched);
    };

    const renderSelect = (compact: boolean, className: string) => (
        <select
            value={current}
            onChange={e => change(e.target.value)}
            className={`bg-[#080c0e]/80 border border-[#F5D76E]/30 text-[#F5D76E] text-xs font-bold uppercase tracking-widest py-1.5 pl-3 pr-8 rounded cursor-pointer hover:border-[#F5D76E]/60 focus:outline-none transition-colors duration-200 appearance-none backdrop-blur-sm ${className}`}
            style={{
                backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23F5D76E' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 8px center',
                backgroundSize: '14px',
            }}
            aria-label="Select language"
        >
            {LANGUAGES.map(language => (
                <option key={language.code} value={language.code} className="bg-[#080c0e] text-[#f4eef5]">
                    {language.flag} {compact ? language.code.toUpperCase() : language.label}
                </option>
            ))}
        </select>
    );

    return (
        <div className="relative inline-block">
            {renderSelect(true, 'w-[78px] lg:hidden')}
            {renderSelect(false, 'hidden lg:block')}
        </div>
    );
}
