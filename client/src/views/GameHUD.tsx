import { useGameState } from '@/hooks/useGameState';

export function GameHUD() {
    const gameState = useGameState();
    const selectedId = gameState.editor.selectedEntityId;
    const selectedEntity = selectedId ? gameState.entities.get(selectedId) : null;

    // Mock resources for now (keep existing mock or wire if available)
    const resources = {
        gold: 1250,
        wood: 450,
        population: 12,
        power: 85
    };

    // Helper to generate a consistent avatar based on entity
    const getUnitPortrait = (name: string) => {
        // Use DiceBear API for consistent fantasy avatars ("adventurer" style)
        // We use the name as a seed so it's always the same for the same unit type
        return `https://api.dicebear.com/9.x/adventurer/svg?seed=${name}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
    };

    return (
        <div className="absolute inset-x-0 bottom-0 pointer-events-none p-4 pb-8 flex items-end justify-center z-50">
            {/* Main HUD Container - Fixed Width to ensure the bar is consistently sized */}
            <div className="relative flex items-end justify-between w-[950px] pointer-events-auto">

                {/* THE BAR: Absolute background connecting everything */}
                {/* z-0 to sit behind the panels (which will be z-10) */}
                <div className="absolute bottom-3 left-0 right-0 h-24 bg-[#080a08] border-t-[3px] border-[#3a3a2e] rounded-2xl shadow-xl z-0 pointer-events-none"></div>

                {/* Left Panel: Unit Info */}
                {/* h-24 mb-3 matches the bar's position for perfect vertical centering */}
                <div className="relative z-10 w-80 h-24 mb-3 flex items-center justify-start pl-6">
                    {/* Only show content if selected, but keep container layout */}
                    <div className={`transition-all duration-300 w-full ${selectedEntity ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
                        {selectedEntity && (
                            <div className="flex items-center gap-4">
                                {/* Unit Portrait */}
                                <div className="w-16 h-16 bg-black border-2 border-[#3a3a2e] rounded-lg shadow-lg shrink-0 overflow-hidden relative group">
                                    <div className="absolute inset-0 bg-gradient-to-b from-[#3a3a2e]/30 to-black"></div>
                                    {/* Dynamic Portrait Image */}
                                    <img
                                        src={getUnitPortrait(selectedEntity.modelPath.split('/').pop() || 'Unit')}
                                        alt="Unit Portrait"
                                        className="w-full h-full object-cover p-1 group-hover:scale-110 transition-transform duration-300"
                                    />
                                </div>
                                <div className="flex-1 flex flex-col justify-center">
                                    <div className="flex items-baseline gap-2">
                                        <h3 className="text-[#e2d6b5] font-serif text-xl leading-none drop-shadow-md">
                                            {selectedEntity.modelPath.split('/').pop()?.replace('.glb', '')}
                                        </h3>
                                        <span className="text-amber-600/80 text-[10px] uppercase font-bold tracking-widest">Lvl. 1</span>
                                    </div>

                                    <div className="h-1.5 bg-black/60 rounded-full border border-white/10 overflow-hidden mt-1.5 mb-1 w-32">
                                        <div className="h-full bg-gradient-to-r from-red-600 to-red-500" style={{ width: '80%' }}></div>
                                    </div>
                                    <div className="flex gap-3 text-xs text-gray-400 font-mono">
                                        <span className="flex items-center gap-1"><SwordIcon className="w-3 h-3 text-red-500" /> 15</span>
                                        <span className="flex items-center gap-1"><ShieldIcon className="w-3 h-3 text-blue-400" /> 2</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Center: Minimap */}
                <div className="relative z-20 -mb-8 flex flex-col items-center">
                    <div className="w-44 h-44 bg-[#080a08] rounded-full border-[6px] border-[#3a3a2e] shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-hidden relative">
                        <div className="absolute inset-0 bg-[#0a100a] opacity-80 radial-gradient">
                            <div className="absolute top-1/2 left-1/2 w-1.5 h-1.5 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 shadow-white"></div>
                        </div>
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 text-amber-500/40 text-xs font-serif font-bold">N</div>
                    </div>
                </div>

                {/* Right Panel: Player Stats */}
                {/* h-24 mb-3 matches the bar's position for perfect vertical centering */}
                <div className="relative z-10 w-80 h-24 mb-3 flex flex-col justify-center pr-6">
                    <div className="flex items-center justify-between mb-2 pb-1 border-b border-[#3a3a2e]/50">
                        <h3 className="text-[#e2d6b5] font-serif text-lg pl-1">Royaume</h3>
                        <span className="text-[10px] text-amber-500 font-bold bg-amber-900/20 px-2 py-0.5 rounded border border-amber-500/20">AGE I</span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm pl-1">
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5">
                            <span className="flex items-center gap-2 text-amber-400/80 text-[10px] font-bold uppercase"><CoinsIcon className="w-3 h-3" /> Or</span>
                            <span className="font-mono text-[#ffc857] font-bold text-xs">{resources.gold}</span>
                        </div>
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5">
                            <span className="flex items-center gap-2 text-orange-400/80 text-[10px] font-bold uppercase"><TreeIcon className="w-3 h-3" /> Bois</span>
                            <span className="font-mono text-[#fcbf49] font-bold text-xs">{resources.wood}</span>
                        </div>
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5">
                            <span className="flex items-center gap-2 text-blue-300/80 text-[10px] font-bold uppercase"><UsersIcon className="w-3 h-3" /> Pop</span>
                            <span className="font-mono text-[#a8dadc] font-bold text-xs">{resources.population}</span>
                        </div>
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5">
                            <span className="flex items-center gap-2 text-purple-400/80 text-[10px] font-bold uppercase"><ZapIcon className="w-3 h-3" /> Magie</span>
                            <span className="font-mono text-[#c77dff] font-bold text-xs">{resources.power}</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

// Icons
const SwordIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <polygon points="14.5 17.5 21 24 24 21 17.5 14.5" /><line x1="8" y1="5" x2="16" y2="13" /><line x1="16" y1="5" x2="8" y2="13" />
    </svg>
);
const ShieldIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
);
const CoinsIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="8" cy="8" r="6" /><circle cx="16" cy="16" r="6" />
    </svg>
);
const TreeIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M12 19V6M5 12l7-7 7 7M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
);
const ZapIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
);
const UsersIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
);
