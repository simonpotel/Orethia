import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getIPLocation } from '@/utils/geo';

const LANGUAGES = [
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Español' },
    { code: 'de', label: 'Deutsch' },
    { code: 'it', label: 'Italiano' },
    { code: 'pt', label: 'Português' },
    { code: 'ru', label: 'Русский' },
    { code: 'zh-CN', label: '中文' }
];

const COUNTRY_TO_LANG: Record<string, string> = {
    'FR': 'fr', 'BE': 'fr', 'CH': 'fr', 'MA': 'fr', 'DZ': 'fr', 'TN': 'fr',
    'ES': 'es', 'MX': 'es', 'AR': 'es', 'CO': 'es', 'CL': 'es', 'PE': 'es',
    'DE': 'de', 'AT': 'de',
    'IT': 'it',
    'PT': 'pt', 'BR': 'pt',
    'RU': 'ru',
    'CN': 'zh-CN', 'TW': 'zh-CN'
};

export function LanguageSelector() {
    const { i18n } = useTranslation();
    const [currentLang, setCurrentLang] = useState('fr');

    useEffect(() => {
        const initLanguage = async () => {
            const getCookie = (name: string) => {
                const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
                return match ? match[2] : null;
            };

            const googCookie = getCookie('googtrans');
            const i18nStorage = localStorage.getItem('i18nextLng');

            if (googCookie || i18nStorage) {
                if (googCookie) {
                    const lang = googCookie.split('/').pop();
                    if (lang) {
                        setCurrentLang(lang);
                        return;
                    }
                }
                if (i18nStorage) {
                    setCurrentLang(i18nStorage.split('-')[0]);
                    return;
                }
            }

            try {
                const location = await getIPLocation();
                if (location?.countryCode) {
                    const mappedLang = COUNTRY_TO_LANG[location.countryCode] || 'en';
                    setCurrentLang(mappedLang);
                    handleLanguageChange(mappedLang, true);
                }
            } catch (e) {
                console.warn("IP-based language detection failed");
            }
        };

        initLanguage();
    }, []);

    const handleLanguageChange = (langCode: string, isAuto = false) => {
        setCurrentLang(langCode);

        if (['fr', 'en', 'es'].includes(langCode)) {
            i18n.changeLanguage(langCode);
        }

        const triggerGoogle = () => {
            const selectEl = document.querySelector('.goog-te-combo') as HTMLSelectElement;
            if (selectEl) {
                selectEl.value = langCode;
                selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
        };

        if (isAuto) {
            setTimeout(triggerGoogle, 1500);
        } else {
            triggerGoogle();
        }
    };

    return (
        <div className="relative inline-block text-left">
            <select
                value={currentLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="bg-[#080c0e]/80 border border-[#F5D76E]/30 text-[#F5D76E] text-xs font-['Cinzel'] uppercase tracking-widest py-1.5 pl-3 pr-8 rounded cursor-pointer hover:border-[#F5D76E]/60 focus:outline-none transition-colors duration-300 appearance-none backdrop-blur-sm"
                style={{
                    backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23F5D76E' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 8px center',
                    backgroundSize: '14px'
                }}
            >
                {LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code} className="bg-[#080c0e] text-[#f4eef5]">
                        {lang.code} - {lang.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
