import { useState, useEffect } from 'react';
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

function triggerGoogleTranslate(langCode: string) {
    let retries = 25;
    const attempt = () => {
        const select = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
        if (select) {
            select.value = langCode;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            setTimeout(() => { document.body.style.top = '0px'; }, 300);
            setTimeout(() => { document.body.style.top = '0px'; }, 800);
        } else if (retries > 0) {
            retries--;
            setTimeout(attempt, 300);
        }
    };
    attempt();
}

function resetToFrench() {
    // The ONLY reliable way to restore original text is a page reload
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
    window.location.reload();
}

export function LanguageSelector() {
    const [currentLang, setCurrentLang] = useState('fr');

    useEffect(() => {
        const init = async () => {
            const stored = localStorage.getItem('orethia_lang');
            if (stored && stored !== 'fr') {
                setCurrentLang(stored);
                // Delay to let Google Translate widget boot first
                setTimeout(() => triggerGoogleTranslate(stored), 1500);
                return;
            }
            if (stored === 'fr') {
                setCurrentLang('fr');
                return;
            }
            // First visit: detect by IP
            try {
                const location = await getIPLocation();
                if (location?.countryCode) {
                    const lang = COUNTRY_TO_LANG[location.countryCode] || 'fr';
                    if (lang !== 'fr') {
                        setCurrentLang(lang);
                        localStorage.setItem('orethia_lang', lang);
                        setTimeout(() => triggerGoogleTranslate(lang), 1500);
                    } else {
                        localStorage.setItem('orethia_lang', 'fr');
                    }
                }
            } catch {
                localStorage.setItem('orethia_lang', 'fr');
            }
        };
        init();
    }, []);

    const apply = (langCode: string, isAuto: boolean) => {
        setCurrentLang(langCode);
        localStorage.setItem('orethia_lang', langCode);

        if (langCode === 'fr') {
            resetToFrench();
        } else {
            const delay = isAuto ? 1500 : 0;
            if (delay > 0) {
                setTimeout(() => triggerGoogleTranslate(langCode), delay);
            } else {
                triggerGoogleTranslate(langCode);
            }
        }
    };

    return (
        <div className="relative inline-block text-left">
            <select
                value={currentLang}
                onChange={(e) => apply(e.target.value, false)}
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
