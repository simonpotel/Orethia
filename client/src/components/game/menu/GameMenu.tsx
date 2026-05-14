import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Slider } from '@/components/ui/Slider';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { Window } from '@/components/ui/Window';
import { ui } from '@/components/ui/theme';

import { Switch } from '@/components/ui/Switch';

interface GameMenuProps {
    onClose: () => void;
    onDisconnect: () => void;
}

export function GameMenu({ onClose, onDisconnect }: GameMenuProps) {
    const [view, setView] = useState<'main' | 'options'>('main');
    const { options } = useGameState();
    const [activeTab, setActiveTab] = useState<'graphics' | 'accessibility' | 'audio'>('graphics');

    if (view === 'options') {
        return (
            <div className="absolute inset-0 z-[100] bg-[#080c0e]/90 flex items-center justify-center backdrop-blur-md p-3 sm:p-6 overflow-auto">
                <Window title="Options" onClose={() => setView('main')} width="w-full max-w-4xl">
                    <div className="flex flex-col gap-4 w-full">
                        <div className="flex flex-wrap gap-2 border-b border-[#1a2325] pb-3">
                            <Button
                                variant="simple"
                                size="sm"
                                onClick={() => setActiveTab('graphics')}
                                className={activeTab === 'graphics' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}
                            >
                                Graphics
                            </Button>
                            <Button
                                variant="simple"
                                size="sm"
                                onClick={() => setActiveTab('accessibility')}
                                className={activeTab === 'accessibility' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}
                            >
                                Accessibility
                            </Button>
                            <Button
                                variant="simple"
                                size="sm"
                                onClick={() => setActiveTab('audio')}
                                className={activeTab === 'audio' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}
                            >
                                Audio
                            </Button>
                        </div>

                        <div className="flex flex-col lg:flex-row gap-6">
                            {activeTab === 'graphics' && (
                                <div className="flex flex-col gap-4 w-full max-w-2xl">
                                    <h3 className={ui.label}>Graphics Settings</h3>
                                    <div className={ui.card + " p-4"}>
                                        <Switch
                                            label="Enable Shadows"
                                            description="Dynamic lighting and shadows"
                                            checked={options.shadowsEnabled}
                                            onChange={(val) => game.setOption('shadowsEnabled', val)}
                                        />
                                    </div>

                                    {import.meta.env.DEV && (
                                        <>
                                            <h3 className={ui.label + " mt-4 text-[#F5D76E]"}>Debug Performance (Dichotomy)</h3>
                                            <div className={ui.card + " p-4 grid grid-cols-1 sm:grid-cols-2 gap-4"}>
                                                <Switch
                                                    label="Lightning"
                                                    description="Engine dynamic lighting"
                                                    checked={options.lightningEnabled}
                                                    onChange={(val) => game.setOption('lightningEnabled', val)}
                                                />
                                                <Switch
                                                    label="Water"
                                                    description="Water surface rendering"
                                                    checked={options.waterEnabled}
                                                    onChange={(val) => game.setOption('waterEnabled', val)}
                                                />
                                                <Switch
                                                    label="Terrain"
                                                    description="World tiles rendering"
                                                    checked={options.terrainEnabled}
                                                    onChange={(val) => game.setOption('terrainEnabled', val)}
                                                />
                                                <Switch
                                                    label="Models"
                                                    description="3D Entities rendering"
                                                    checked={options.entitiesEnabled}
                                                    onChange={(val) => game.setOption('entitiesEnabled', val)}
                                                />
                                                <Switch
                                                    label="Markers"
                                                    description="UI Indicators and Camp names"
                                                    checked={options.markersEnabled}
                                                    onChange={(val) => game.setOption('markersEnabled', val)}
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                            {activeTab === 'accessibility' && (
                                <>
                                    <div className="flex flex-col gap-4 w-full lg:w-1/2">
                                        <h3 className={ui.label}>Color Correction</h3>
                                        <div className={`${ui.card} flex justify-between items-center p-3 gap-3 flex-wrap`}>
                                            <span className="text-sm font-medium text-[#f4eef5]">Colorblind Mode</span>
                                            <select
                                                value={options.colorBlindMode || 'none'}
                                                onChange={(e) => game.setOption('colorBlindMode', e.target.value as any)}
                                                className={`${ui.input} w-40`}
                                            >
                                                <option value="none">Off</option>
                                                <option value="deuteranopia">Deuteranopia</option>
                                                <option value="protanopia">Protanopia</option>
                                                <option value="tritanopia">Tritanopia</option>
                                                <option value="achromatopsia">Achromatopsia</option>
                                            </select>
                                        </div>
                                        {options.colorBlindMode !== 'none' && (
                                            <div className={`${ui.card} flex flex-col gap-3 p-3`}>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-sm font-medium text-[#f4eef5]">Intensity</span>
                                                    <span className="text-[#F5D76E] font-bold text-sm">{options.colorBlindIntensity}%</span>
                                                </div>
                                                <Slider
                                                    min="0"
                                                    max="100"
                                                    value={options.colorBlindIntensity}
                                                    onChange={(e) => game.setOption('colorBlindIntensity', parseInt(e.target.value))}
                                                    className="w-full"
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className={`${ui.card} w-full lg:w-1/2 p-4 flex flex-col gap-3 items-center justify-center`}>
                                        <span className={ui.label}>Preview</span>
                                        <img
                                            src="/colorblind_test.webp"
                                            alt="Colorblind Test"
                                            className="w-full max-w-[300px] rounded-sm border border-[#1a2325]"
                                        />
                                    </div>
                                </>
                            )}
                            {activeTab === 'audio' && (
                                <div className="flex flex-col gap-4 w-full max-w-2xl">
                                    <h3 className={ui.label}>Volume Settings</h3>
                                    <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-[#f4eef5]">Music Volume</span>
                                            <span className="text-[#F5D76E] font-bold text-sm">{options.musicVolume}%</span>
                                        </div>
                                        <Slider
                                            min="0"
                                            max="100"
                                            value={options.musicVolume}
                                            onChange={(e) => game.setOption('musicVolume', parseInt(e.target.value))}
                                            className="w-full"
                                        />
                                    </div>
                                    <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-[#f4eef5]">SFX Volume</span>
                                            <span className="text-[#F5D76E] font-bold text-sm">{options.sfxVolume}%</span>
                                        </div>
                                        <Slider
                                            min="0"
                                            max="100"
                                            value={options.sfxVolume}
                                            onChange={(e) => game.setOption('sfxVolume', parseInt(e.target.value))}
                                            className="w-full"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-center pt-2">
                            <Button variant="simple" onClick={() => setView('main')} className="min-w-[200px]">
                                Done
                            </Button>
                        </div>
                    </div>
                </Window>
            </div>
        );
    }

    return (
        <div className="absolute inset-0 z-[100] bg-[#080c0e]/90 flex flex-col items-center justify-center gap-8 backdrop-blur-md p-4">
            <h2 className={`${ui.title} text-3xl sm:text-5xl text-center`}>
                GAME MENU
            </h2>
            <div className="flex flex-col gap-3 w-full max-w-xs">
                <Button variant="simple" onClick={onClose} className="w-full">
                    Back to Game
                </Button>
                <Button variant="simple" onClick={() => setView('options')} className="w-full">
                    Options
                </Button>
                <Button variant="simple" onClick={onDisconnect} className="w-full mt-3 border-[#5a1a1a] text-[#ff9b9b] hover:border-[#ff8a8a]/60 hover:text-[#ff9b9b]">
                    Disconnect
                </Button>
            </div>
        </div>
    );
}
