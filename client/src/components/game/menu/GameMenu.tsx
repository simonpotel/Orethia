import { useState } from 'react';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { useNavigate } from 'react-router-dom';

interface GameMenuProps {
    onClose: () => void;
}

export function GameMenu({ onClose }: GameMenuProps) {
    const [view, setView] = useState<'main' | 'options'>('main');
    const { options } = useGameState();
    const [activeTab, setActiveTab] = useState<'graphics' | 'audio'>('graphics');
    const navigate = useNavigate();

    const handleBack = () => {
        if (view === 'options') setView('main');
        else onClose();
    };

    const handleQuit = () => {
        game.fullDisconnectAndReset();
        navigate('/menu');
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center animate-fade-in pointer-events-auto">
            <div className="w-full max-w-md bg-black/60 border border-[#dfbe73]/30 rounded-3xl p-10 shadow-[0_0_100px_rgba(0,0,0,0.9)] relative overflow-hidden text-center">
                {/* Decorative backgrounds */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#dfbe73]/5 rounded-full blur-3xl" />
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-[#dfbe73]/5 rounded-full blur-3xl" />

                <div className="relative z-10 flex flex-col items-center">
                    <div className="mb-10 w-full">
                        <h2 className="text-3xl font-cinzel font-bold text-white tracking-[0.3em] uppercase mb-1">
                            {view === 'main' ? 'Pause' : 'Options'}
                        </h2>
                        <div className="h-px w-20 bg-[#dfbe73]/30 mx-auto" />
                    </div>

                    {view === 'main' ? (
                        <div className="flex flex-col gap-5 w-full">
                            <MenuButton label="Reprendre" onClick={onClose} primary />
                            <MenuButton label="Configuration" onClick={() => setView('options')} />
                            <MenuButton label="Quitter" onClick={handleQuit} danger />
                        </div>
                    ) : (
                        <div className="w-full flex flex-col gap-6">
                            <div className="flex gap-4 border-b border-white/5 pb-4 justify-center">
                                <button 
                                    onClick={() => setActiveTab('graphics')}
                                    className={`px-4 py-2 font-cinzel text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'graphics' ? 'text-[#dfbe73] border-b border-[#dfbe73]' : 'text-[#a8a192] hover:text-white'}`}
                                >
                                    Visuel
                                </button>
                                <button 
                                    onClick={() => setActiveTab('audio')}
                                    className={`px-4 py-2 font-cinzel text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'audio' ? 'text-[#dfbe73] border-b border-[#dfbe73]' : 'text-[#a8a192] hover:text-white'}`}
                                >
                                    Audio
                                </button>
                            </div>

                            <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar text-left px-4">
                                {activeTab === 'graphics' && (
                                    <div className="space-y-6">
                                        <div className="flex flex-col gap-2">
                                            <label className="text-[#a8a192] text-[9px] font-bold uppercase tracking-widest">Daltonisme</label>
                                            <select
                                                value={options.colorBlindMode || 'none'}
                                                onChange={(e) => game.setOption('colorBlindMode', e.target.value as any)}
                                                className="bg-black/40 border border-[#dfbe73]/20 text-white rounded-lg px-3 py-2 text-xs focus:border-[#dfbe73] outline-none"
                                            >
                                                <option value="none">Désactivé</option>
                                                <option value="deuteranopia">Deuteranopia</option>
                                                <option value="protanopia">Protanopia</option>
                                                <option value="tritanopia">Tritanopia</option>
                                                <option value="achromatopsia">Achromatopsia</option>
                                            </select>
                                        </div>
                                        {options.colorBlindMode !== 'none' && (
                                            <div className="flex flex-col gap-2">
                                                <div className="flex justify-between items-center">
                                                    <label className="text-[#a8a192] text-[9px] font-bold uppercase tracking-widest">Intensité</label>
                                                    <span className="text-[#dfbe73] font-cinzel text-xs">{options.colorBlindIntensity}%</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="100"
                                                    value={options.colorBlindIntensity}
                                                    onChange={(e) => game.setOption('colorBlindIntensity', parseInt(e.target.value))}
                                                    className="w-full accent-[#dfbe73] h-1"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'audio' && (
                                    <div className="space-y-6">
                                        <VolumeSlider label="Musique" value={options.musicVolume} onChange={(v) => game.setOption('musicVolume', v)} />
                                        <VolumeSlider label="Effets" value={options.sfxVolume} onChange={(v) => game.setOption('sfxVolume', v)} />
                                    </div>
                                )}
                            </div>

                            <button 
                                onClick={handleBack}
                                className="mt-4 w-full py-3 bg-[#dfbe73]/10 border border-[#dfbe73]/30 text-[#dfbe73] font-cinzel font-bold tracking-[0.2em] uppercase text-xs hover:bg-[#dfbe73]/20 transition-all rounded-xl"
                            >
                                Retour
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function MenuButton({ label, onClick, primary = false, danger = false }: { label: string, onClick: () => void, primary?: boolean, danger?: boolean }) {
    return (
        <button 
            onClick={onClick}
            className={`
                w-full py-4 rounded-xl border font-cinzel font-bold tracking-[0.3em] uppercase text-sm transition-all duration-300
                ${primary 
                    ? 'bg-[#dfbe73]/10 border-[#dfbe73]/50 text-white hover:bg-[#dfbe73]/20 shadow-[0_0_20px_rgba(223,190,115,0.1)]' 
                    : danger
                        ? 'bg-red-500/5 border-red-500/20 text-red-400 hover:bg-red-500/10 hover:border-red-500'
                        : 'bg-white/5 border-white/10 text-[#a8a192] hover:text-white hover:border-[#dfbe73]/30 hover:bg-white/10'
                }
                hover:scale-[1.02] transform
            `}
        >
            {label}
        </button>
    );
}

function VolumeSlider({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) {
    return (
        <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
                <label className="text-[#a8a192] text-[9px] font-bold uppercase tracking-widest">{label}</label>
                <span className="text-[#dfbe73] font-cinzel text-[10px]">{value}%</span>
            </div>
            <input
                type="range"
                min="0"
                max="100"
                value={value}
                onChange={(e) => onChange(parseInt(e.target.value))}
                className="w-full accent-[#dfbe73] h-1"
            />
        </div>
    );
}
