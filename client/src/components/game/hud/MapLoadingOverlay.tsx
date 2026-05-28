import { useGameState } from '@/hooks/useGameState';
import { useTranslation } from 'react-i18next';

export function MapLoadingOverlay() {
    const { t } = useTranslation();
    const totalTiles = useGameState((s) => s.mapLoad.totalTiles);
    const tilesReceived = useGameState((s) => s.map.tiles.length);
    const troopModelsReady = useGameState((s) => s.mapLoad.troopModelsReady);

    const tilesReady = totalTiles > 0 && tilesReceived >= totalTiles;
    const fullyReady = tilesReady && troopModelsReady;

    if (totalTiles === 0 || fullyReady) return null;

    const tilePct = totalTiles > 0 ? Math.min(100, Math.round((tilesReceived / totalTiles) * 100)) : 0;
    const overallPct = Math.round(tilePct * 0.85 + (troopModelsReady ? 15 : 0));
    const label = !tilesReady ? t('hud.streaming_terrain', 'streaming terrain') : t('hud.preloading_units', 'preloading units');

    return (
        <div
            className="absolute inset-0 z-[400] overflow-hidden bg-[#080c0e] bg-cover bg-center pointer-events-auto"
            style={{ backgroundImage: "url('/wallpaper_orethia_loading.webp')" }}
        >
            <div className="absolute inset-0 bg-gradient-to-t from-[#050708]/90 via-[#050708]/15 to-[#050708]/10" />

            <div className="absolute inset-x-0 bottom-8 px-4 text-center drop-shadow-[0_3px_10px_rgba(0,0,0,0.75)]">
                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.5em] text-[#F5D76E]">
                    {t('hud.loading_match', 'loading match')}
                </div>
                <div className="mb-1 text-2xl font-black uppercase tracking-[0.08em] text-[#f4eef5]">
                    {overallPct}%
                </div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.3em] text-[#c5d0d2]">
                    {label}
                </div>
                <div className="text-[9px] uppercase tracking-[0.22em] text-[#aebbc0]">
                    {t('hud.tiles_loaded', 'tiles {{received}}/{{total}}', { received: tilesReceived, total: totalTiles })}
                </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-3 bg-[#1a2325]">
                <div
                    className="h-full bg-gradient-to-r from-[#F5D76E] to-[#fbbf24] transition-[width] duration-150"
                    style={{ width: `${overallPct}%` }}
                />
            </div>
        </div>
    );
}
