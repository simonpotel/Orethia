import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { game } from '@/store/gameStore';

interface CreateLobbyModalProps {
    onClose: () => void;
}

export function CreateLobbyModal({ onClose }: CreateLobbyModalProps) {
    const [seed, setSeed] = useState<number>(-1);
    const [radius, setRadius] = useState<number>(50);
    const [waterPercent, setWaterPercent] = useState<number>(30);
    const [maxPlayers, setMaxPlayers] = useState<number>(4);

    const handleCreate = () => {
        game.createLobby(seed, radius, waterPercent, maxPlayers, false);
        onClose();
    };

    const inputClass = "w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-3 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors rounded-sm";
    const labelClass = "block text-[#8c8577] text-[10px] font-cinzel mb-1 tracking-widest uppercase";

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
            <div 
                className="w-full max-w-md bg-[#1a1814] border border-[#3a352a] shadow-2xl relative overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#cba85d]/50 to-transparent" />
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#cba85d]/5 blur-[60px] rounded-full -translate-y-1/2 translate-x-1/2" />
                
                {/* Header */}
                <div className="px-6 py-5 border-b border-[#3a352a]/40 flex items-center justify-between">
                    <div>
                        <h2 className="font-cinzel text-[#cba85d] text-lg font-bold tracking-[0.15em]">CREATE LOBBY</h2>
                        <p className="text-[#8c8577] text-[10px] font-lato mt-0.5 tracking-wider uppercase">Custom game settings</p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="text-[#8c8577] hover:text-white transition-colors"
                        aria-label="Close modal"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-5">
                    {/* Seed */}
                    <div>
                        <label className={labelClass}>
                            Map Seed <span className="text-[9px] normal-case opacity-60">(-1 for random)</span>
                        </label>
                        <input 
                            type="number"
                            className={inputClass}
                            value={seed}
                            onChange={(e) => setSeed(parseInt(e.target.value) || -1)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Radius */}
                        <div>
                            <label className={labelClass}>Map Radius</label>
                            <input 
                                type="number"
                                className={inputClass}
                                value={radius}
                                min={20}
                                max={200}
                                onChange={(e) => setRadius(parseInt(e.target.value) || 50)}
                            />
                        </div>

                        {/* Max Players */}
                        <div>
                            <label className={labelClass}>Max Players</label>
                            <input 
                                type="number"
                                className={inputClass}
                                value={maxPlayers}
                                min={1}
                                max={10}
                                onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 4)}
                            />
                        </div>
                    </div>

                    {/* Water */}
                    <div>
                        <div className="flex justify-between items-end mb-1">
                            <label className={labelClass + " mb-0"}>Water Percentage</label>
                            <span className="text-[#cba85d] text-xs font-lato">{waterPercent}%</span>
                        </div>
                        <input 
                            type="range"
                            className="w-full accent-[#cba85d] bg-[#0a0908] h-1 rounded-full cursor-pointer"
                            value={waterPercent}
                            min={0}
                            max={80}
                            onChange={(e) => setWaterPercent(parseInt(e.target.value))}
                        />
                    </div>

                    {/* Submit */}
                    <div className="pt-2 flex gap-3">
                        <Button 
                            onClick={onClose}
                            variant="secondary"
                            className="flex-1 py-3 border-[#3a352a] text-[#8c8577] hover:bg-[#2a2620]"
                        >
                            CANCEL
                        </Button>
                        <Button 
                            onClick={handleCreate}
                            variant="primary"
                            className="flex-1 py-3 bg-[#cba85d]/10 border-[#cba85d]/40 text-[#cba85d] hover:bg-[#cba85d]/20 font-bold"
                        >
                            CREATE & JOIN
                        </Button>
                    </div>
                </div>

                {/* Footer deco */}
                <div className="h-0.5 w-full bg-[#3a352a]/20" />
            </div>
        </div>
    );
}
