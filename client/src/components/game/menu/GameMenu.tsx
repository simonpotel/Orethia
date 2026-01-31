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

                <div className="flex flex-col gap-6 w-[60rem] h-[40rem] bg-slate-900/90 p-8 rounded-lg border border-slate-700">
                    <div className="flex gap-4 border-b border-slate-700 pb-4">
                        <button className="text-xl font-bold px-4 py-2 bg-slate-800 rounded text-blue-400">Graphics & Accessibility</button>
                        <button className="text-xl font-bold px-4 py-2 text-slate-500 cursor-not-allowed">Audio</button>
                    </div>

                    <div className="flex gap-8 h-full">
                        {/* Settings Column */}
                        <div className="flex flex-col gap-6 w-1/2">
                            <h3 className="text-xl font-semibold text-slate-300">Accessibility</h3>

                            <div className="flex justify-between items-center">
                                <span className="text-gray-300">Epileptic Mode (No Flashes)</span>
                                <Button
                                    variant={options.epilepticMode ? "success" : "secondary"}
                                    onClick={() => game.setOption('epilepticMode', !options.epilepticMode)}
                                    className="w-24"
                                >
                                    {options.epilepticMode ? "ON" : "OFF"}
                                </Button>
                            </div>

                            <div className="h-px bg-slate-700 my-2" />

                            <h3 className="text-xl font-semibold text-slate-300">Color Correction</h3>

                            <div className="flex justify-between items-center">
                                <span className="text-gray-300">Colorblind Mode</span>
                                <select
                                    value={options.colorBlindMode || 'none'}
                                    onChange={(e) => game.setOption('colorBlindMode', e.target.value as any)}
                                    className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-white w-40"
                                >
                                    <option value="none">Off</option>
                                    <option value="deuteranopia">Deuteranopia</option>
                                    <option value="protanopia">Protanopia</option>
                                    <option value="tritanopia">Tritanopia</option>
                                    <option value="achromatopsia">Achromatopsia</option>
                                </select>
                            </div>

                            {options.colorBlindMode !== 'none' && (
                                <div className="flex flex-col gap-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-300">Intersity</span>
                                        <span className="text-blue-400 font-mono">{options.colorBlindIntensity}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={options.colorBlindIntensity}
                                        onChange={(e) => game.setOption('colorBlindIntensity', parseInt(e.target.value))}
                                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Preview Column */}
                        <div className="w-1/2 bg-black/50 rounded-lg border border-slate-700 p-4 flex flex-col gap-4 items-center justify-center">
                            <span className="text-sm text-slate-400 uppercase tracking-widest">Color Correction Preview</span>
                            <div className="relative rounded-md overflow-hidden border border-slate-600 shadow-xl">
                                <img
                                    src="/colorblind_test.png"
                                    alt="Colorblind Test"
                                    className="max-w-[300px] object-cover"
                                />
                                <div className="absolute inset-0 pointer-events-none ring-1 ring-white/10" />
                            </div>
                            <p className="text-center text-slate-400 text-sm px-8">
                                Use this image to calibrate the colorblind mode and intensity to your vision.
                            </p>
                        </div>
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
