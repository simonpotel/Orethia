import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { game } from '@/store/gameStore';
import { useGameState } from '@/hooks/useGameState';

interface GameMenuProps {
    onClose: () => void;
    onDisconnect: () => void;
}

export function GameMenu({ onClose, onDisconnect }: GameMenuProps) {
    const [view, setView] = useState<'main' | 'options'>('main');
    const { options } = useGameState();

    if (view === 'options') {
        return (
            <div className="absolute inset-0 z-[100] bg-black/80 flex flex-col items-center justify-center gap-4 text-white backdrop-blur-sm">
                <h2 className="text-3xl font-bold mb-8">Options</h2>

                <div className="flex flex-col gap-6 w-[30rem] bg-slate-900/50 p-8 rounded-lg border border-slate-700">
                    <div className="flex justify-between items-center">
                        <span className="text-lg">Epileptic Mode (No Flashes)</span>
                        <Button
                            variant={options.epilepticMode ? "success" : "secondary"}
                            onClick={() => game.setOption('epilepticMode', !options.epilepticMode)}
                            className="w-24"
                        >
                            {options.epilepticMode ? "ON" : "OFF"}
                        </Button>
                    </div>

                    <div className="flex justify-between items-center opacity-50 cursor-not-allowed tool-tip" title="Not available yet">
                        <span>Music Volume</span>
                        <input type="range" disabled value={options.musicVolume} className="w-48 accent-blue-500" />
                    </div>
                    <div className="flex justify-between items-center opacity-50 cursor-not-allowed" title="Not available yet">
                        <span>SFX Volume</span>
                        <input type="range" disabled value={options.sfxVolume} className="w-48 accent-blue-500" />
                    </div>
                </div>

                <Button className="mt-8 min-w-[200px]" onClick={() => setView('main')}>
                    Done
                </Button>
            </div>
        );
    }

    return (
        <div className="absolute inset-0 z-[100] bg-black/80 flex flex-col items-center justify-center gap-4 text-white backdrop-blur-sm">
            <h2 className="text-4xl font-bold mb-8 font-mono">GAME MENU</h2>

            <div className="flex flex-col gap-4 w-64">
                <Button onClick={onClose} className="w-full h-12 text-lg">
                    Back to Game
                </Button>

                <Button onClick={() => setView('options')} className="w-full h-12 text-lg" variant="secondary">
                    Options
                </Button>

                <Button onClick={onDisconnect} variant="danger" className="w-full h-12 text-lg mt-4">
                    Disconnect
                </Button>
            </div>
        </div>
    );
}
