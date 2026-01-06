// catalogue d'assets en bas - liste des modèles disponibles
import { useState, useMemo } from 'react';
import { game } from '@/store/gameStore';
import { AssetThumbnail } from '@/components/editor/AssetThumbnail';

interface AssetCatalogProps {
    models: readonly string[];
    loading: boolean;
    loadedAsset: string | null;
    onSelectAsset: (model: string | null) => void;
}

export function AssetCatalog({ models, loading, loadedAsset, onSelectAsset }: AssetCatalogProps) {
    const [search, setSearch] = useState('');

    // filtrage des modèles en fonction de la recherche
    const filteredModels = useMemo(() => {
        if (!search) return models;
        const lowSearch = search.toLowerCase();
        return models.filter(m => m.toLowerCase().includes(lowSearch));
    }, [models, search]);

    return (
        <div className="h-full flex-1 bg-[#0d0d0d] flex flex-col">
            {/* titre du panneau + barre de recherche */}
            <div className="px-3 py-1 flex items-center justify-between border-b border-white/5 space-x-4">
                <div className="text-[8px] text-gray-600 uppercase whitespace-nowrap">
                    Assets ({filteredModels.length})
                </div>

                <input
                    type="text"
                    placeholder="Search assets..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="flex-1 max-w-[200px] bg-black/40 border border-white/5 px-2 py-0.5 rounded text-[10px] text-gray-300 outline-none focus:border-blue-500/50 transition-colors"
                />

                <div className="text-[7px] text-gray-700 uppercase hidden sm:block">
                    Click to preview, Drag to add
                </div>
            </div>

            {/* grille de vignettes avec scroll vertical */}
            <div className="flex-1 overflow-y-auto p-2">
                <div className="flex flex-wrap gap-2">
                    {loading && models.length === 0 ? (
                        <div className="w-full text-[10px] text-gray-500 animate-pulse">Loading models...</div>
                    ) : filteredModels.length === 0 ? (
                        <div className="w-full text-[10px] text-gray-500">
                            {search ? `No models matching "${search}"` : 'No models found in /public/models'}
                        </div>
                    ) : (
                        filteredModels.map(m => (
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
        </div>
    );
}
