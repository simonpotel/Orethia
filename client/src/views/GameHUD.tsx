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

    return (
        <div className="absolute inset-x-0 bottom-0 pointer-events-none p-4 flex items-end justify-center">
            {/* Main HUD Container */}
            <div className="flex items-end gap-4 pointer-events-auto">

                {/* Left Panel: Unit Info (Conditional Rendering) */}
                <div className={`w-80 h-32 transition-all duration-300 ${selectedEntity ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
                    {selectedEntity && (
                        <div className="w-full h-full bg-[#0f1610]/95 backdrop-blur-md border border-[#3a3a2e] rounded-tl-3xl rounded-bl-lg shadow-lg flex items-center p-4 gap-4 relative">
                            <div className="absolute top-0 right-0 w-8 h-8 bg-[#0f1610] clip-path-curve-left"></div>

                            {/* Unit Portrait */}
                            <div className="w-24 h-24 bg-black border border-[#3a3a2e] rounded-lg shrink-0 overflow-hidden relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-amber-900/20 to-black"></div>
                                {/* Placeholder icon, could be dynamic based on entity type */}
                                <UserIcon className="w-full h-full text-gray-500 p-4" />
                            </div>

                            {/* Stats */}
                            <div className="flex-1 min-w-0">
                                <h3 className="text-amber-500 font-serif text-lg leading-tight truncate">
                                    {selectedEntity.modelPath.split('/').pop()?.replace('.glb', '') || "Unit"} #{selectedEntity.id}
                                </h3>
                                {/* Health Bar Mockup (using id as mock health for variety) */}
                                <div className="h-1 bg-gray-800 rounded-full mt-2 overflow-hidden">
                                    <div className="h-full bg-green-500" style={{ width: '80%' }}></div>
                                </div>
                                <div className="text-xs text-gray-400 mt-1 flex justify-between">
                                    <span>HP 80/100</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 mt-2 text-xs text-gray-300">
                                    <span className="flex items-center gap-1"><SwordIcon className="w-3 h-3 text-red-400" /> 15</span>
                                    <span className="flex items-center gap-1"><ShieldIcon className="w-3 h-3 text-blue-400" /> 2</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Center: Minimap */}
                <div className="relative -mb-4 mx-4">
                    <div id="minimap-container" className="w-48 h-48 bg-black rounded-full border-4 border-[#3a3a2e] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden relative z-10">
                        {/* Map Placeholder */}
                        <div className="absolute inset-0 bg-[#0a100a] opacity-80">
                            <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 shadow-[0_0_10px_white]"></div>
                            {/* Random dots for units */}
                            <div className="absolute top-1/3 left-1/3 w-1.5 h-1.5 bg-red-500 rounded-full"></div>
                            <div className="absolute bottom-1/4 right-1/4 w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                        </div>
                        {/* Compass / Decor */}
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 text-amber-500/50 text-xs font-serif">N</div>
                    </div>
                    {/* Decorative Ring */}
                    <div className="absolute -inset-2 border border-amber-500/30 rounded-full animate-pulse-slow"></div>
                </div>

                {/* Right Panel: Player Stats */}
                <div className="w-80 h-32 bg-[#0f1610]/95 backdrop-blur-md border border-[#3a3a2e] rounded-tr-3xl rounded-br-lg shadow-lg flex flex-col justify-center p-6 relative">
                    <h3 className="text-amber-500 font-serif text-lg mb-2 border-b border-[#3a3a2e] pb-1">Royaume</h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                        <div className="flex items-center justify-between text-yellow-500">
                            <span className="flex items-center gap-2"><CoinsIcon className="w-4 h-4" /> Or</span>
                            <span className="font-mono">{resources.gold}</span>
                        </div>
                        <div className="flex items-center justify-between text-amber-700">
                            <span className="flex items-center gap-2"><TreeIcon className="w-4 h-4" /> Bois</span>
                            <span className="font-mono">{resources.wood}</span>
                        </div>
                        <div className="flex items-center justify-between text-blue-400">
                            <span className="flex items-center gap-2"><UsersIcon className="w-4 h-4" /> Pop</span>
                            <span className="font-mono">{resources.population}/20</span>
                        </div>
                        <div className="flex items-center justify-between text-purple-400">
                            <span className="flex items-center gap-2"><ZapIcon className="w-4 h-4" /> Puis</span>
                            <span className="font-mono">{resources.power}</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

// Icons
const UserIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
);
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
