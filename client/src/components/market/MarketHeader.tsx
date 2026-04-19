import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';

interface MarketHeaderProps {
    onEnterGame: () => void;
}

export function MarketHeader({ onEnterGame }: MarketHeaderProps) {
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
                    ? 'bg-[#141311]/95 backdrop-blur-md py-3 shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
                    : 'bg-gradient-to-b from-black/80 to-transparent py-5'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 hidden md:grid md:grid-cols-3 items-center">
                <div />
                <nav className="flex justify-center items-center space-x-12 font-cinzel text-sm uppercase tracking-[0.15em]">
                    <a href="#news" className="hover:text-[#cba85d] transition-colors duration-300">News</a>
                    <a href="#game" className="hover:text-[#cba85d] transition-colors duration-300">Game</a>
                    <a href="#community" className="hover:text-[#cba85d] transition-colors duration-300">Community</a>
                </nav>
                <div className="flex justify-end">
                    <Button variant="primary" onClick={onEnterGame}>
                        Play Now
                    </Button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 flex md:hidden justify-between items-center">
                <img src="/Logo_O_orethia.svg" alt="Orethia" className="h-8 w-auto" style={{ filter: 'drop-shadow(0 0 8px rgba(203,168,93,0.4))' }} />
                <Button
                    className="text-[#cba85d] bg-transparent border-none shadow-none min-w-0"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {mobileMenuOpen
                            ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        }
                    </svg>
                </Button>
            </div>

            {mobileMenuOpen && (
                <div className="md:hidden absolute top-full left-0 w-full bg-[#141311] border-b border-[#cba85d]/20 py-4 px-6 flex flex-col space-y-4 font-cinzel text-center">
                    <a href="#news" className="py-2 hover:text-[#cba85d]">News</a>
                    <a href="#game" className="py-2 hover:text-[#cba85d]">Game</a>
                    <a href="#community" className="py-2 hover:text-[#cba85d]">Community</a>
                    <div className="pt-2">
                        <Button variant="primary" onClick={onEnterGame} className="w-full">
                            Play Now
                        </Button>
                    </div>
                </div>
            )}
        </header>
    );
}
