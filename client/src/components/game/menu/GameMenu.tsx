import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Slider } from '@/components/ui/Slider';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { Window } from '@/components/ui/Window';
import { ui } from '@/components/ui/theme';

interface GameMenuProps {
    onClose: () => void;
    onDisconnect: () => void;
}

export function GameMenu({ onClose, onDisconnect }: GameMenuProps) {
    const { t } = useTranslation();
    const [view, setView] = useState<'main' | 'options'>('main');
    const { options } = useGameState();
    const [activeTab, setActiveTab] = useState<'graphics' | 'audio'>('graphics');

    if (view === 'options') {
        return (
            <div className="absolute inset-0 z-[100] bg-[#0a1220]/90 flex items-center justify-center backdrop-blur-md">
                <Window title={t('common.options')} onClose={() => setView('main')} width="w-[64rem]">
                    <div className="flex flex-col gap-6 h-[40rem]">
                        <div className="flex gap-4 border-b-2 border-[#0d1726] pb-4">
                            <Button
                                onClick={() => setActiveTab('graphics')}
                                className={`text-lg font-extrabold px-6 py-2 rounded-sm transition-all border-none shadow-none min-h-0 h-auto ${activeTab === 'graphics' ? 'bg-[#e89a42] text-white shadow-[0_0_15px_rgba(232,154,66,0.3)]' : 'bg-transparent text-[#2a4a7a] hover:text-[#f4eef5]'}`}
                            >
                                {t('menu.graphics_accessibility')}
                            </Button>
                            <Button
                                onClick={() => setActiveTab('audio')}
                                className={`text-lg font-extrabold px-6 py-2 rounded-sm transition-all border-none shadow-none min-h-0 h-auto ${activeTab === 'audio' ? 'bg-[#e89a42] text-white shadow-[0_0_15px_rgba(232,154,66,0.3)]' : 'bg-transparent text-[#2a4a7a] hover:text-[#f4eef5]'}`}
                            >
                                {t('menu.audio')}
                            </Button>
                        </div>

                        <div className="flex gap-8 h-full overflow-hidden">
                            {activeTab === 'graphics' && (
                                <>
                                    <div className="flex flex-col gap-8 w-1/2 p-4 overflow-y-auto">
                                        <h3 className={ui.label}>{t('settings.color_correction')}</h3>
                                        <div className="flex justify-between items-center bg-[#0a1220]/50 p-4 rounded-sm border-2 border-[#0d1726]">
                                            <span className="font-bold text-[#f4eef5]">{t('settings.colorblind_mode')}</span>
                                            <select
                                                value={options.colorBlindMode || 'none'}
                                                onChange={(e) => game.setOption('colorBlindMode', e.target.value as any)}
                                                className={ui.input + " w-40"}
                                            >
                                                <option value="none">{t('settings.modes.none')}</option>
                                                <option value="deuteranopia">{t('settings.modes.deuteranopia')}</option>
                                                <option value="protanopia">{t('settings.modes.protanopia')}</option>
                                                <option value="tritanopia">{t('settings.modes.tritanopia')}</option>
                                                <option value="achromatopsia">{t('settings.modes.achromatopsia')}</option>
                                            </select>
                                        </div>
                                        {options.colorBlindMode !== 'none' && (
                                            <div className="flex flex-col gap-4 bg-[#0a1220]/50 p-4 rounded-sm border-2 border-[#0d1726]">
                                                <div className="flex justify-between items-center">
                                                    <span className="font-bold text-[#f4eef5]">{t('settings.intensity')}</span>
                                                    <span className="text-[#e5c158] font-extrabold">{options.colorBlindIntensity}%</span>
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
                                    <div className="w-1/2 bg-[#0a1220] rounded-sm border-2 border-[#0d1726] p-6 flex flex-col gap-4 items-center justify-center">
                                        <span className={ui.label}>{t('settings.preview')}</span>
                                        <div className="relative rounded-sm overflow-hidden border-4 border-[#0d1726] shadow-2xl">
                                            <img
                                                src="/colorblind_test.webp"
                                                alt="Colorblind Test"
                                                className="max-w-[300px] object-cover"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                            {activeTab === 'audio' && (
                                <div className="flex flex-col gap-8 w-full max-w-2xl p-4">
                                    <h3 className={ui.label}>{t('settings.volume_settings')}</h3>
                                    <div className="flex flex-col gap-4 bg-[#0a1220]/50 p-6 rounded-sm border-2 border-[#0d1726]">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-[#f4eef5]">{t('settings.music_volume')}</span>
                                            <span className="text-[#e5c158] font-extrabold">{options.musicVolume}%</span>
                                        </div>
                                        <Slider
                                            min="0"
                                            max="100"
                                            value={options.musicVolume}
                                            onChange={(e) => game.setOption('musicVolume', parseInt(e.target.value))}
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-4 bg-[#0a1220]/50 p-6 rounded-sm border-2 border-[#0d1726]">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-[#f4eef5]">{t('settings.sfx_volume')}</span>
                                            <span className="text-[#e5c158] font-extrabold">{options.sfxVolume}%</span>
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
                        <div className="mt-auto flex justify-center py-4">
                            <Button className="min-w-[200px]" onClick={() => setView('main')}>
                                {t('common.done')}
                            </Button>
                        </div>
                    </div>
                </Window>
            </div>
        );
    }

    return (
        <div className="absolute inset-0 z-[100] bg-[#0a1220]/90 flex flex-col items-center justify-center gap-12 backdrop-blur-md">
            <h2 className="text-6xl font-extrabold tracking-[0.2em] text-[#f4eef5] [text-shadow:_-4px_-4px_0_#0d1726,_4px_-4px_0_#0d1726,_-4px_4px_0_#0d1726,_4px_4px_0_#0d1726,0_8px_16px_rgba(0,0,0,0.5)]">
                {t('menu.title')}
            </h2>
            <div className="flex flex-col gap-6 w-80">
                <Button onClick={onClose} className="w-full h-14 text-xl">
                    {t('menu.back_to_game')}
                </Button>
                <Button onClick={() => setView('options')} className="w-full h-14 text-xl" variant="secondary">
                    {t('menu.options')}
                </Button>
                <Button onClick={onDisconnect} variant="danger" className="w-full h-14 text-xl mt-6">
                    {t('menu.disconnect')}
                </Button>
            </div>
        </div>
    );
}


