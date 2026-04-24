import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { Button } from '@/components/ui/Button';

interface MarketHeaderProps {
    onEnterGame: () => void;
}

export function MarketHeader({ onEnterGame }: MarketHeaderProps) {
    const { t } = useTranslation();
    const [isScrolled, setIsScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <header
            className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
                isScrolled
                    ? 'bg-[#080c0e]/95 backdrop-blur-md py-3 shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
                    : 'bg-gradient-to-b from-black/80 to-transparent py-5'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 hidden md:grid md:grid-cols-3 items-center">
                <div className="flex space-x-4">
                    <button onClick={() => i18n.changeLanguage('fr')} className="text-xs text-[#F5D76E]">FR</button>
                    <button onClick={() => i18n.changeLanguage('en')} className="text-xs text-[#F5D76E]">EN</button>
                    <button onClick={() => i18n.changeLanguage('es')} className="text-xs text-[#F5D76E]">ES</button>
                </div>
                <nav className="flex justify-center items-center space-x-12 text-sm uppercase tracking-[0.25em]">
                    <a href="#news" className="text-[#f4eef5] hover:text-[#F5D76E] transition-colors duration-300">{t('header.news')}</a>
                    <a href="#game" className="text-[#f4eef5] hover:text-[#F5D76E] transition-colors duration-300">{t('header.game')}</a>
                    <a href="#community" className="text-[#f4eef5] hover:text-[#F5D76E] transition-colors duration-300">{t('header.community')}</a>
                </nav>
                <div className="flex justify-end items-center space-x-4">
                    <Button variant="gold" size="sm" onClick={onEnterGame}>
                        {t('header.play_now')}
                    </Button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 flex md:hidden justify-between items-center">
                <img src="/Logo_O_orethia.svg" alt="Orethia" className="h-8 w-auto" style={{ filter: 'drop-shadow(0 0 8px rgba(245,215,110,0.4))' }} />
                <button
                    className="text-[#F5D76E] bg-transparent border-none p-2"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {mobileMenuOpen
                            ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        }
                    </svg>
                </button>
            </div>

            {mobileMenuOpen && (
                <div className="md:hidden absolute top-full left-0 w-full bg-[#080c0e] border-b border-[#F5D76E]/20 py-4 px-6 flex flex-col items-center space-y-4 text-center">
                    <a href="#news" className="py-2 uppercase tracking-widest text-[#f4eef5] hover:text-[#F5D76E]">{t('header.news')}</a>
                    <a href="#game" className="py-2 uppercase tracking-widest text-[#f4eef5] hover:text-[#F5D76E]">{t('header.game')}</a>
                    <a href="#community" className="py-2 uppercase tracking-widest text-[#f4eef5] hover:text-[#F5D76E]">{t('header.community')}</a>
                    <Button variant="gold" size="sm" onClick={onEnterGame}>
                        {t('header.play_now')}
                    </Button>
                </div>
            )}
        </header>
    );
}
