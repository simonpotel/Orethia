// catalogue d'assets en bas - liste des modèles disponibles
import { useState, useMemo } from 'react';
import { game } from '@/store/gameStore';
import { AssetThumbnail } from '@/components/editor/AssetThumbnail';

import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface AssetCatalogProps {
    models: readonly string[];
    loading: boolean;
    loadedAsset: string | null;
    onSelectAsset: (model: string | null) => void;
}

export function AssetCatalog({ models, loading, loadedAsset, onSelectAsset }: AssetCatalogProps) {
    const [search, setSearch] = useState('');
    const [currentPath, setCurrentPath] = useState('');

    // filtrage des modèles en fonction de la recherche
    const filteredModels = useMemo(() => {
        if (!search) return models;
        const lowSearch = search.toLowerCase();
        return models.filter(m => m.toLowerCase().includes(lowSearch));
    }, [models, search]);

    const { items, folders } = useMemo(() => {
        if (search) return { items: filteredModels, folders: [] };

        const currentFolders = new Set<string>();
        const currentItems: string[] = [];

        for (const m of filteredModels) {
            if (m.startsWith(currentPath)) {
                const remainder = m.slice(currentPath.length);
                const slashIndex = remainder.indexOf('/');
                if (slashIndex === -1) {
                    currentItems.push(m);
                } else {
                    currentFolders.add(remainder.slice(0, slashIndex));
                }
            }
        }

        return { items: currentItems, folders: Array.from(currentFolders).sort() };
    }, [filteredModels, currentPath, search]);

    return (
        <div className="h-full flex-1 bg-[#0d0d0d] flex flex-col">
            {/* titre du panneau + barre de recherche */}
            <div className="px-3 py-1 flex items-center justify-between border-b border-white/5 space-x-4">
                <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                    Assets ({filteredModels.length})
                </div>

                <Input
                    type="text"
                    placeholder="Search assets..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="flex-1 max-w-[200px]"
                />

                <div className="text-[7px] text-gray-700 uppercase hidden sm:block">
                    Click to preview, Drag to add
                </div>
            </div>

            {/* Breadcrumb path navigation */}
            {!search && (
                <div className="px-3 py-1.5 bg-black/40 flex items-center text-[10px] text-gray-400 gap-1 border-b border-white/5 overflow-x-auto whitespace-nowrap">
                    <Button onClick={() => setCurrentPath('')} className="bg-transparent border-none shadow-none min-w-0 h-auto p-0 hover:text-white transition-colors">Root</Button>
                    {currentPath.split('/').filter(Boolean).map((part, i, arr) => {
                        const path = arr.slice(0, i + 1).join('/') + '/';
                        return (
                            <div key={path} className="flex items-center gap-1">
                                <span className="text-gray-600">/</span>
                                <Button onClick={() => setCurrentPath(path)} className="bg-transparent border-none shadow-none min-w-0 h-auto p-0 hover:text-white transition-colors">{part}</Button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* grille de vignettes avec scroll vertical */}
            <div className="flex-1 overflow-y-auto p-2">
                <div className="flex flex-wrap gap-2 items-start content-start">
                    {loading && models.length === 0 ? (
                        <div className="w-full text-[10px] text-gray-500 animate-pulse">Loading models...</div>
                    ) : filteredModels.length === 0 ? (
                        <div className="w-full text-[10px] text-gray-500">
                            {search ? `No models matching "${search}"` : 'No models found in /public/models'}
                        </div>
                    ) : (
                        <>
                            {folders.map(folder => (
                                <div
                                    key={folder}
                                    className="w-[88px] h-[88px] bg-[#1a1a1a] border border-white/5 hover:border-white/20 rounded-md flex flex-col items-center justify-center cursor-pointer transition-colors shrink-0 group"
                                    onClick={() => setCurrentPath(currentPath + folder + '/')}
                                >
                                    <div className="text-3xl mb-1 opacity-70 group-hover:opacity-100 transition-opacity">📁</div>
                                    <div className="text-[9px] text-center px-1 break-all line-clamp-2 text-gray-400 group-hover:text-gray-300 font-medium">
                                        {folder}
                                    </div>
                                </div>
                            ))}
                            {items.map(m => (
                                <AssetThumbnail
                                    key={m}
                                    model={m}
                                    isLoaded={loadedAsset === m}
                                    onSelect={() => onSelectAsset(loadedAsset === m ? null : m)}
                                    onAdd={() => game.addEntity(m)}
                                />
                            ))}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
