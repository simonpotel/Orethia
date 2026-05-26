import { useGameState } from '@/hooks/useGameState';
import { ui } from '@/components/ui/theme';
import { useTranslation } from 'react-i18next';

// barre de progression affichée pendant la réception des tiles et le préchargement des modèles de troupes.
export function MapLoadingOverlay() {
    const { t } = useTranslation();
    const totalTiles = useGameState((s) => s.mapLoad.totalTiles);
    const tilesReceived = useGameState((s) => s.map.tiles.length);
    const troopModelsReady = useGameState((s) => s.mapLoad.troopModelsReady);

    const tilesReady = totalTiles > 0 && tilesReceived >= totalTiles;
    const fullyReady = tilesReady && troopModelsReady;

    // affiché seulement quand on a commencé à recevoir une map mais qu'elle n'est pas finie.
    if (totalTiles === 0 || fullyReady) return null;

    const tilePct = totalTiles > 0 ? Math.min(100, Math.round((tilesReceived / totalTiles) * 100)) : 0;
    // pondération : tiles = 85% de la progression, modèles troupes = 15%.
    const overallPct = Math.round(tilePct * 0.85 + (troopModelsReady ? 15 : 0));
    const label = !tilesReady ? t('hud.streaming_terrain', 'streaming terrain') : t('hud.preloading_units', 'preloading units');

    return (
        <div className="absolute inset-0 z-[400] flex items-center justify-center bg-[#080c0e]/85 backdrop-blur-md pointer-events-auto">
            <div className={`${ui.panel} px-10 py-8 text-center max-w-md border-t-4 border-t-[#F5D76E] shadow-[0_0_60px_rgba(245,215,110,0.12)]`}>
                <div className="text-[#F5D76E] text-[10px] font-bold uppercase tracking-[0.5em] mb-3">{t('hud.loading_match', 'loading match')}</div>
                <div className="text-[#f4eef5] text-2xl font-black uppercase tracking-[0.08em] mb-1">{overallPct}%</div>
                <div className="text-[#8b9ba0] text-[10px] uppercase tracking-[0.3em] mb-4">{label}</div>
                <div className="h-2 w-72 overflow-hidden rounded-full bg-[#1a2325]">
                    <div
                        className="h-full bg-gradient-to-r from-[#F5D76E] to-[#fbbf24] transition-[width] duration-150"
                        style={{ width: `${overallPct}%` }}
                    />
                </div>
                <div className="mt-3 text-[9px] uppercase tracking-[0.22em] text-[#8b9ba0]">
                    {t('hud.tiles_loaded', 'tiles {{received}}/{{total}}', { received: tilesReceived, total: totalTiles })}
                </div>
            </div>
        </div>
    );
}
