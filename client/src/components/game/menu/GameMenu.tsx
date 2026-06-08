import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Slider } from '@/components/ui/Slider';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { Window } from '@/components/ui/Window';
import { ui } from '@/components/ui/theme';
import { Switch } from '@/components/ui/Switch';
import { LANGUAGES as I18N_LANGUAGES, LANGUAGE_STORAGE_KEY, normalizeLanguage } from '@/i18nLanguages';
import { VRSettingsTab } from './VRSettingsTab';


interface GameMenuProps {
    onClose: () => void;
    onDisconnect: () => void;
    initialView?: 'main' | 'options';
}

export function GameMenu({ onClose, onDisconnect, initialView = 'main' }: GameMenuProps) {
    const { t, i18n } = useTranslation();
    const [view, setView] = useState<'main' | 'options'>(initialView);
    const { options } = useGameState();
    const [activeTab, setActiveTab] = useState<'graphics' | 'accessibility' | 'audio' | 'minimap' | 'vr'>('graphics');

    const activeLang = normalizeLanguage(i18n.resolvedLanguage || i18n.language);

    const changeLang = (lang: string) => {
        const matched = normalizeLanguage(lang);
        i18n.changeLanguage(matched);
        localStorage.setItem(LANGUAGE_STORAGE_KEY, matched);
    };

    if (view === 'options') {
        return (
            <div className="absolute inset-0 z-[100] bg-[#080c0e]/90 flex items-center justify-center backdrop-blur-md p-3 sm:p-6 overflow-auto">
                <Window title={t('menu.options')} onClose={() => setView('main')} width="w-full max-w-4xl">
                    <div className="flex flex-col gap-4 w-full">
                        <div className="flex flex-wrap gap-2 border-b border-[#1a2325] pb-3">
                            <Button variant="simple" size="sm" onClick={() => setActiveTab('graphics')}
                                className={activeTab === 'graphics' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}>
                                {t('menu.graphics')}
                            </Button>
                            <Button variant="simple" size="sm" onClick={() => setActiveTab('accessibility')}
                                className={activeTab === 'accessibility' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}>
                                {t('menu.accessibility')}
                            </Button>
                            <Button variant="simple" size="sm" onClick={() => setActiveTab('audio')}
                                className={activeTab === 'audio' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}>
                                {t('menu.audio')}
                            </Button>
                            <Button variant="simple" size="sm" onClick={() => setActiveTab('minimap')}
                                className={activeTab === 'minimap' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}>
                                {t('menu.minimap', 'Minimap')}
                            </Button>
                            <Button variant="simple" size="sm" onClick={() => setActiveTab('vr')}
                                className={activeTab === 'vr' ? 'border-[#F5D76E]/60 text-[#F5D76E]' : ''}>
                                {t('menu.vr', 'VR / AR')}
                            </Button>
                        </div>

                        <div className="flex flex-col lg:flex-row gap-6 max-h-[65vh] overflow-y-auto pr-1">
                            {activeTab === 'graphics' && (
                                <div className="flex flex-col gap-4 w-full max-w-2xl">
                                    <h3 className={ui.label}>{t('settings.graphics_settings')}</h3>
                                    <div className={ui.card + " p-4"}>
                                        <Switch
                                            label={t('settings.shadows')}
                                            description={t('settings.shadows_desc')}
                                            checked={options.shadowsEnabled}
                                            onChange={(val) => game.setOption('shadowsEnabled', val)}
                                        />
                                    </div>

                                    {import.meta.env.DEV && (
                                        <>
                                            <h3 className={ui.label + " mt-4 text-[#F5D76E]"}>{t('settings.debug_performance')}</h3>
                                            <div className={ui.card + " p-4 grid grid-cols-1 sm:grid-cols-2 gap-4"}>
                                                <Switch
                                                    label={t('settings.debug_lightning')}
                                                    description={t('settings.debug_lightning_desc')}
                                                    checked={options.lightningEnabled}
                                                    onChange={(val) => game.setOption('lightningEnabled', val)}
                                                />
                                                <Switch
                                                    label={t('settings.debug_water')}
                                                    description={t('settings.debug_water_desc')}
                                                    checked={options.waterEnabled}
                                                    onChange={(val) => game.setOption('waterEnabled', val)}
                                                />
                                                <Switch
                                                    label={t('settings.debug_terrain')}
                                                    description={t('settings.debug_terrain_desc')}
                                                    checked={options.terrainEnabled}
                                                    onChange={(val) => game.setOption('terrainEnabled', val)}
                                                />
                                                <Switch
                                                    label={t('settings.debug_models')}
                                                    description={t('settings.debug_models_desc')}
                                                    checked={options.entitiesEnabled}
                                                    onChange={(val) => game.setOption('entitiesEnabled', val)}
                                                />
                                                <Switch
                                                    label={t('settings.debug_markers')}
                                                    description={t('settings.debug_markers_desc')}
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
                                        <h3 className={ui.label}>{t('settings.language')}</h3>
                                        <div className={`${ui.card} flex justify-between items-center p-3 gap-3 flex-wrap`}>
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.select_language')}</span>
                                            <select
                                                value={activeLang}
                                                onChange={(e) => changeLang(e.target.value)}
                                                className={`${ui.input} w-40`}
                                            >
                                                {I18N_LANGUAGES.map((l) => (
                                                    <option key={l.code} value={l.code} className="bg-[#080c0e] text-[#f4eef5]">
                                                        {l.flag} {l.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <h3 className={ui.label + " mt-2"}>{t('settings.color_correction')}</h3>
                                        <div className={`${ui.card} flex justify-between items-center p-3 gap-3 flex-wrap`}>
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.colorblind_mode')}</span>
                                            <select
                                                value={options.colorBlindMode || 'none'}
                                                onChange={(e) => game.setOption('colorBlindMode', e.target.value as any)}
                                                className={`${ui.input} w-40`}
                                            >
                                                <option value="none">{t('settings.modes.none')}</option>
                                                <option value="deuteranopia">{t('settings.modes.deuteranopia')}</option>
                                                <option value="protanopia">{t('settings.modes.protanopia')}</option>
                                                <option value="tritanopia">{t('settings.modes.tritanopie')}</option>
                                                <option value="achromatopsia">{t('settings.modes.achromatopsie')}</option>
                                            </select>
                                        </div>
                                        {options.colorBlindMode !== 'none' && (
                                            <div className={`${ui.card} flex flex-col gap-3 p-3`}>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-sm font-medium text-[#f4eef5]">{t('settings.intensity')}</span>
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
                                        <span className={ui.label}>{t('settings.preview')}</span>
                                        <img
                                            src="/colorblind_test.webp"
                                            alt="Colorblind Test"
                                            className="w-full max-w-[300px] rounded-sm border border-[#1a2325]"
                                        />
                                    </div>
                                </>
                            )}
                            {activeTab === 'minimap' && (
                                <div className="flex flex-col gap-4 w-full max-w-2xl">
                                    <h3 className={ui.label}>{t('settings.minimap_settings', 'Minimap settings')}</h3>

                                    <div className={`${ui.card} p-4`}>
                                        <Switch
                                            label={t('settings.minimap_enabled', 'Show minimap')}
                                            description={t('settings.minimap_enabled_desc', 'Display the minimap in the HUD.')}
                                            checked={options.minimapEnabled}
                                            onChange={(val) => game.setOption('minimapEnabled', val)}
                                        />
                                    </div>

                                    <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.minimap_size', 'Size')}</span>
                                            <span className="text-[#F5D76E] font-bold text-sm">{options.minimapSize}px</span>
                                        </div>
                                        <Slider min="120" max="320" value={options.minimapSize}
                                            onChange={(e) => game.setOption('minimapSize', parseInt(e.target.value))}
                                            className="w-full" />
                                    </div>

                                    <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.minimap_zoom', 'World zoom')}</span>
                                            <span className="text-[#F5D76E] font-bold text-sm">{options.minimapZoom}%</span>
                                        </div>
                                        <Slider min="50" max="200" value={options.minimapZoom}
                                            onChange={(e) => game.setOption('minimapZoom', parseInt(e.target.value))}
                                            className="w-full" />
                                        <span className="text-xs text-[#8b9ba0]">{t('settings.minimap_zoom_desc', 'Higher = wider area visible around the camera target.')}</span>
                                    </div>

                                    <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.minimap_opacity', 'Opacity')}</span>
                                            <span className="text-[#F5D76E] font-bold text-sm">{options.minimapOpacity}%</span>
                                        </div>
                                        <Slider min="20" max="100" value={options.minimapOpacity}
                                            onChange={(e) => game.setOption('minimapOpacity', parseInt(e.target.value))}
                                            className="w-full" />
                                    </div>

                                    <h3 className={ui.label + " mt-2"}>{t('settings.minimap_layers', 'Layers')}</h3>
                                    <div className={ui.card + " p-4 grid grid-cols-1 sm:grid-cols-2 gap-4"}>
                                        <Switch
                                            label={t('settings.minimap_rotate', 'Rotate with camera')}
                                            description={t('settings.minimap_rotate_desc', 'Up on minimap follows camera forward.')}
                                            checked={options.minimapRotate}
                                            onChange={(val) => game.setOption('minimapRotate', val)}
                                        />
                                        <Switch
                                            label={t('settings.minimap_show_terrain', 'Terrain')}
                                            description={t('settings.minimap_show_terrain_desc', 'Display biomes and coast.')}
                                            checked={options.minimapShowTerrain}
                                            onChange={(val) => game.setOption('minimapShowTerrain', val)}
                                        />
                                        <Switch
                                            label={t('settings.minimap_show_regions', 'Region borders')}
                                            description={t('settings.minimap_show_regions_desc', 'Polygons that group camps by region.')}
                                            checked={options.minimapShowRegions}
                                            onChange={(val) => game.setOption('minimapShowRegions', val)}
                                        />
                                        <Switch
                                            label={t('settings.minimap_show_camps', 'Camps')}
                                            description={t('settings.minimap_show_camps_desc', 'Camps and ports markers.')}
                                            checked={options.minimapShowCamps}
                                            onChange={(val) => game.setOption('minimapShowCamps', val)}
                                        />
                                        <Switch
                                            label={t('settings.minimap_show_troops', 'Troops')}
                                            description={t('settings.minimap_show_troops_desc', 'Show living units on the minimap.')}
                                            checked={options.minimapShowTroops}
                                            onChange={(val) => game.setOption('minimapShowTroops', val)}
                                        />
                                        <Switch
                                            label={t('settings.minimap_show_troop_icons', 'Troop icons')}
                                            description={t('settings.minimap_show_troop_icons_desc', 'Use the troop class icon. Off = simple dots (cheaper).')}
                                            checked={options.minimapShowTroopIcons}
                                            onChange={(val) => game.setOption('minimapShowTroopIcons', val)}
                                        />
                                        <Switch
                                            label={t('settings.minimap_show_player_arrow', 'Camera arrow')}
                                            description={t('settings.minimap_show_player_arrow_desc', 'Yellow arrow at center showing the camera forward.')}
                                            checked={options.minimapShowPlayerArrow}
                                            onChange={(val) => game.setOption('minimapShowPlayerArrow', val)}
                                        />
                                    </div>
                                </div>
                            )}
                            {activeTab === 'vr' && (
                                <VRSettingsTab onClose={onClose} />
                            )}
                            {activeTab === 'audio' && (
                                <div className="flex flex-col gap-4 w-full max-w-2xl">
                                    <h3 className={ui.label}>{t('settings.volume_settings')}</h3>
                                    <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.music_volume')}</span>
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
                                            <span className="text-sm font-medium text-[#f4eef5]">{t('settings.sfx_volume')}</span>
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
                                {t('common.done')}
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
                {t('menu.title')}
            </h2>
            <div className="flex flex-col gap-3 w-full max-w-xs">
                <Button variant="simple" onClick={onClose} className="w-full">
                    {t('menu.back_to_game')}
                </Button>
                <Button variant="simple" onClick={() => setView('options')} className="w-full">
                    {t('menu.options')}
                </Button>
                <Button variant="simple" onClick={onDisconnect} className="w-full mt-3 border-[#5a1a1a] text-[#ff9b9b] hover:border-[#ff8a8a]/60 hover:text-[#ff9b9b]">
                    {t('menu.disconnect')}
                </Button>
            </div>
        </div>
    );
}
