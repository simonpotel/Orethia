import { useGameState } from '@/hooks/useGameState';
import {
    CoinsIcon,
    ShieldIcon,
    SwordIcon,
    TreeIcon,
    UsersIcon,
    ZapIcon
} from '@/views/GameIcons';

export function GameHUD() {
    const gameState = useGameState();
    const selectedId = gameState.editor.selectedEntityId;
    const selectedEntity = selectedId ? gameState.entities.get(selectedId) : null;

    const resources = gameState.resources;

    // genère des avatars pour les unités
    const getUnitPortrait = (name: string) => {
        return `https://api.dicebear.com/9.x/adventurer/svg?seed=${name}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
    };

    // calcule le pourcentage de vie
    const hpPercent = selectedEntity?.stats ? (selectedEntity.stats.health / selectedEntity.stats.maxHealth) * 100 : 100;

    return (
        <div className="absolute inset-x-0 bottom-0 pointer-events-none p-4 pb-8 flex items-end justify-center z-50">
            {/* Main HUD Container - Fixed Width to ensure the bar is consistently sized */}
            <div className="relative flex items-end justify-between w-[950px] pointer-events-auto">

                {/* THE BAR: Absolute background connecting everything */}
                {/* z-0 to sit behind the panels (which will be z-10) */}
                <div className="absolute bottom-3 left-0 right-0 h-24 bg-[#080a08] border-t-[3px] border-[#3a3a2e] rounded-2xl shadow-xl z-0 pointer-events-none"></div>

                {/* Left Panel: Unit Info */}
                <div className="relative z-10 w-80 h-24 mb-3 flex items-center justify-start pl-6">
                    <div className={`transition-all duration-300 w-full ${selectedEntity ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
                        {selectedEntity && selectedEntity.stats && (
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 bg-black border-2 border-[#3a3a2e] rounded-lg shadow-lg shrink-0 overflow-hidden relative group">
                                    <div className="absolute inset-0 bg-gradient-to-b from-[#3a3a2e]/30 to-black"></div>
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
                                        <span className="text-amber-600/80 text-[10px] uppercase font-bold tracking-widest">Lvl. {selectedEntity.stats.level}</span>
                                    </div>

                                    <div className="h-1.5 bg-black/60 rounded-full border border-white/10 overflow-hidden mt-1.5 mb-1 w-32 relative">
                                        <div className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-300" style={{ width: `${hpPercent}%` }}></div>
                                    </div>
                                    <div className="flex gap-3 text-xs text-gray-400 font-mono">
                                        <span className="flex items-center gap-1"><SwordIcon className="w-3 h-3 text-red-500" /> {selectedEntity.stats.attack}</span>
                                        <span className="flex items-center gap-1"><ShieldIcon className="w-3 h-3 text-blue-400" /> {selectedEntity.stats.defense}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Center: Minimap */}
                <div className="relative z-20 -mb-8 flex flex-col items-center">
                    <div className="w-44 h-44 bg-[#080a08] rounded-full border-[6px] border-[#3a3a2e] shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-hidden relative">
                        {/* Static Minimap Image */}
                        <div className="absolute inset-0 bg-[#0a100a]">
                            <img
                                src="/minimap.png"
                                alt="Minimap"
                                className="w-full h-full object-cover opacity-90"
                            />
                        </div>
                        {/* Overlay elements (North, border...) */}
                        <div className="absolute inset-0 pointer-events-none rounded-full border-[6px] border-[#3a3a2e] opacity-50 shadow-inner"></div>
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 text-amber-500/80 text-xs font-serif font-bold drop-shadow-md z-10">N</div>
                    </div>
                </div>

                {/* Right Panel: Player Stats */}
                <div className="relative z-10 w-80 h-24 mb-3 flex flex-col justify-center pr-6">
                    <div className="flex items-center justify-between mb-2 pb-1 border-b border-[#3a3a2e]/50">
                        <h3 className="text-[#e2d6b5] font-serif text-lg pl-1">Royaume</h3>
                        <span className="text-[10px] text-amber-500 font-bold bg-amber-900/20 px-2 py-0.5 rounded border border-amber-500/20">AGE I</span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm pl-1">
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5 group hover:bg-white/10 transition-colors">
                            <span className="flex items-center gap-2 text-amber-400/80 text-[10px] font-bold uppercase"><CoinsIcon className="w-3 h-3" /> Or</span>
                            <div className="flex items-end gap-1">
                                <span className="font-mono text-[#ffc857] font-bold text-xs">{resources.gold.toLocaleString()}</span>
                                <span className="text-[9px] text-green-500 font-mono mb-0.5">+{resources.rates.gold}/s</span>
                            </div>
                        </div>
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5 group hover:bg-white/10 transition-colors">
                            <span className="flex items-center gap-2 text-orange-400/80 text-[10px] font-bold uppercase"><TreeIcon className="w-3 h-3" /> Bois</span>
                            <div className="flex items-end gap-1">
                                <span className="font-mono text-[#fcbf49] font-bold text-xs">{resources.wood.toLocaleString()}</span>
                                <span className="text-[9px] text-green-500 font-mono mb-0.5">+{resources.rates.wood}/s</span>
                            </div>
                        </div>
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5 group hover:bg-white/10 transition-colors">
                            <span className="flex items-center gap-2 text-blue-300/80 text-[10px] font-bold uppercase"><UsersIcon className="w-3 h-3" /> Pop</span>
                            <div className="flex items-end gap-1">
                                <span className="font-mono text-[#a8dadc] font-bold text-xs">{resources.population.toLocaleString()}</span>
                                <span className="text-[9px] text-green-500 font-mono mb-0.5">+{resources.rates.population}/s</span>
                            </div>
                        </div>
                        <div className="flex items-center justify-between px-2 py-0.5 rounded bg-white/5 group hover:bg-white/10 transition-colors">
                            <span className="flex items-center gap-2 text-purple-400/80 text-[10px] font-bold uppercase"><ZapIcon className="w-3 h-3" /> Magie</span>
                            <div className="flex items-end gap-1">
                                <span className="font-mono text-[#c77dff] font-bold text-xs">{resources.power.toLocaleString()}</span>
                                <span className="text-[9px] text-green-500 font-mono mb-0.5">+{resources.rates.power}/s</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
