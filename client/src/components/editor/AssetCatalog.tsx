// catalogue d'assets en bas - liste des modèles disponibles
import { game } from '@/store/gameStore';
import { AssetThumbnail } from '@/components/editor/AssetThumbnail';

interface AssetCatalogProps {
    models: readonly string[];
    loading: boolean;
    loadedAsset: string | null;
    onSelectAsset: (model: string | null) => void;
}

export function AssetCatalog({ models, loading, loadedAsset, onSelectAsset }: AssetCatalogProps) {
    return (
        <div className="h-28 border-t border-white/5 bg-[#0d0d0d]">
            {/* titre du panneau */}
            <div className="px-3 py-1 text-[8px] text-gray-600 uppercase border-b border-white/5">
                Assets ({models.length}) - Click to preview, Drag to add
            </div>

            {/* grille de vignettes */}
            <div className="flex overflow-x-auto p-2 gap-2">
                {loading && models.length === 0 ? (
                    <div className="p-4 text-[10px] text-gray-500 animate-pulse">Loading models...</div>
                ) : models.length === 0 ? (
                    <div className="p-4 text-[10px] text-gray-500">No models found in /public/models</div>
                ) : (
                    models.map(m => (
                        <AssetThumbnail
                            key={m}
                            model={m}
                            isLoaded={loadedAsset === m}
                            onSelect={() => onSelectAsset(loadedAsset === m ? null : m)}
                            onAdd={() => game.addEntity(m)}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
