import { useState, useRef } from 'react';
import { Panel_Network } from './Panel_Network';
import { Panel_Three } from './Panel_Three';
import { Context_Three } from './Context_Three';

// panneau principal de debug avec menu dropdown
export function Debug() {
    const [showNetwork, setShowNetwork] = useState(false);
    const [showThree, setShowThree] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    return (
        <Context_Three>
            {/* barre de menu en haut de l'écran */}
            <div className="fixed top-0 left-0 w-full h-8 bg-zinc-950/80 flex items-center px-4 z-[100] text-xs font-mono text-white">
                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className={`hover:text-[#c74174] font-bold px-2 py-1 transition-colors ${isMenuOpen ? 'text-[#c74174]' : ''}`}
                    >
                        DEBUG
                    </button>

                    {isMenuOpen && (
                        <div className="absolute top-full left-0 mt-1 w-48 bg-zinc-950 border border-[#c74174] shadow-xl rounded-sm py-1 z-[101]">
                            <button
                                onClick={() => { setShowNetwork(!showNetwork); setIsMenuOpen(false); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-[#c74174]/20 hover:text-white text-zinc-400 transition-colors flex items-center gap-2"
                            >
                                <div className={`w-2 h-2 rounded-full ${showNetwork ? 'bg-[#c74174]' : 'bg-zinc-700'}`} />
                                Network
                            </button>

                            <button
                                onClick={() => { setShowThree(!showThree); setIsMenuOpen(false); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-[#c74174]/20 hover:text-white text-zinc-400 transition-colors flex items-center gap-2"
                            >
                                <div className={`w-2 h-2 rounded-full ${showThree ? 'bg-[#70c283]' : 'bg-zinc-700'}`} />
                                Three Render
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* panneaux conditionnels */}
            {showNetwork && <Panel_Network onClose={() => setShowNetwork(false)} />}
            {showThree && <Panel_Three onClose={() => setShowThree(false)} />}
        </Context_Three>
    );
}
