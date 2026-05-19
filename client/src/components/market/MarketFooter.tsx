import { useTranslation } from 'react-i18next';

export function MarketFooter() {
    const { t } = useTranslation();
    return (
        <footer className="bg-[#0a0a09] border-t border-[#2a2620] py-12 text-center text-[#6a6557]">
            <img
                src="/Logo_title_orethia.svg"
                alt="Orethia"
                className="w-32 mx-auto mb-6 opacity-50 grayscale hover:grayscale-0 transition-all"
            />
            <p className="text-xs">&copy; 2026 Studio Orethia. {t('footer.rights', 'Tous droits réservés.')}</p>
        </footer>
    );
}
