import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getIPLocation } from '@/utils/geo';

// Liste des langues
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

// Mapping Pays -> Langue par défaut
const COUNTRY_TO_LANG: Record<string, string> = {
    'FR': 'fr', 'BE': 'fr', 'CH': 'fr', 'MA': 'fr', 'DZ': 'fr', 'TN': 'fr',
    'ES': 'es', 'MX': 'es', 'AR': 'es', 'CO': 'es', 'CL': 'es', 'PE': 'es',
    'DE': 'de', 'AT': 'de',
    'IT': 'it',
    'PT': 'pt', 'BR': 'pt',
    'RU': 'ru',
    'CN': 'zh-CN', 'TW': 'zh-CN',
    // Si le pays n'est pas dans cette liste (ex: US, GB), l'anglais ('en') sera utilisé par défaut.
};

export function LanguageSelector() {
    const { i18n } = useTranslation();
    const [currentLang, setCurrentLang] = useState('fr');

    useEffect(() => {
        const initLanguage = async () => {
            const getCookie = (name: string) => {
                const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
                if (match) return match[2];
                return null;
            };

            const googCookie = getCookie('googtrans');
            const i18nStorage = localStorage.getItem('i18nextLng');

            // 1. Si l'utilisateur a DÉJÀ choisi une langue manuellement, on respecte son choix
            if (googCookie || i18nStorage) {
                if (googCookie) {
                    const lang = googCookie.split('/').pop();
                    if (lang) {
                        setCurrentLang(lang);
                        return; // Fin
                    }
                }
                if (i18nStorage) {
                    setCurrentLang(i18nStorage.split('-')[0]);
                    return; // Fin
                }
            }

            // 2. Sinon, c'est sa première visite : On devine sa langue via son IP
            try {
                const location = await getIPLocation();
                if (location && location.countryCode) {
                    const mappedLang = COUNTRY_TO_LANG[location.countryCode] || 'en';
                    console.log(`Pays détecté : ${location.countryCode}. Langue auto : ${mappedLang}`);
                    setCurrentLang(mappedLang);
                    handleLanguageChange(mappedLang, true); // true = mode auto (délai)
                }
            } catch (e) {
                console.warn("Échec de la détection IP. Langue par défaut conservée.");
            }
        };

        initLanguage();
    }, []);

    const handleLanguageChange = (langCode: string, isAuto = false) => {
        setCurrentLang(langCode);

        // 1. Mise à jour de i18next (textes internes)
        if (['fr', 'en', 'es'].includes(langCode)) {
            i18n.changeLanguage(langCode);
        }

        // 2. Déclenchement de Google Translate
        const triggerGoogle = () => {
            const selectEl = document.querySelector('.goog-te-combo') as HTMLSelectElement;
            if (selectEl) {
                selectEl.value = langCode;
                selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
        };

        // Si c'est automatique au lancement, on attend 1.5s pour être sûr que Google est prêt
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
