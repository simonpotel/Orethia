import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getIPLocation } from '@/utils/geo';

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

// Association des codes pays à leur langue principale supportée
const COUNTRY_TO_LANG: Record<string, string> = {
    'FR': 'fr', 'BE': 'fr', 'CH': 'fr', 'LU': 'fr',
    'MA': 'fr', 'DZ': 'fr', 'TN': 'fr', 'SN': 'fr',
    'CI': 'fr', 'CM': 'fr', 'MG': 'fr', 'HT': 'fr',
    'GB': 'en', 'US': 'en', 'CA': 'en', 'AU': 'en',
    'NZ': 'en', 'IE': 'en', 'ZA': 'en', 'IN': 'en',
    'NG': 'en', 'PH': 'en', 'PK': 'en', 'SG': 'en',
    'ES': 'es', 'MX': 'es', 'AR': 'es', 'CO': 'es',
    'CL': 'es', 'PE': 'es', 'VE': 'es', 'EC': 'es',
    'GT': 'es', 'CU': 'es', 'BO': 'es', 'DO': 'es',
    'HN': 'es', 'PY': 'es', 'SV': 'es', 'NI': 'es',
    'CR': 'es', 'PA': 'es', 'UY': 'es',
    'DE': 'de', 'AT': 'de',
    'IT': 'it',
    'PT': 'pt', 'BR': 'pt', 'AO': 'pt', 'MZ': 'pt',
    'RU': 'ru', 'BY': 'ru', 'KZ': 'ru', 'UA': 'ru',
    'CN': 'zh', 'TW': 'zh', 'HK': 'zh', 'MO': 'zh',
};

export function LanguageSelector() {
    const { i18n } = useTranslation();
    const [current, setCurrent] = useState('en');

    useEffect(() => {
        // Chargement de la langue préférée de l'utilisateur si déjà définie
        const stored = localStorage.getItem('orethia_lang');
        if (stored && SUPPORTED_LANGS.has(stored)) {
            setCurrent(stored);
            i18n.changeLanguage(stored);
            return;
        }

        // Première visite : Détection géographique par IP avec repli automatique sur l'anglais
        getIPLocation()
            .then(loc => {
                const lang = loc?.countryCode
                    ? (COUNTRY_TO_LANG[loc.countryCode] ?? 'en')
                    : 'en';
                change(lang);
            })
            .catch(() => change('en'));
    }, []);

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
