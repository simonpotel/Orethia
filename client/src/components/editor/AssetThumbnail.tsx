import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { AssetPreview } from '@/components/editor/AssetPreview';
import { Button } from '@/components/ui/Button';

interface AssetThumbnailProps {
    model: string;
    onAdd: () => void;
    isLoaded: boolean;
    onSelect: () => void;
}

// vignette pour le catalogue d'objets en bas de l'éditeur
export function AssetThumbnail({ model, onAdd, isLoaded, onSelect }: AssetThumbnailProps) {
    return (
        <div
            draggable
            onDragStart={e => e.dataTransfer.setData('model', model)}
            onClick={onSelect}
            className={`flex-shrink-0 w-20 h-20 bg-[#151515] rounded border ${isLoaded ? 'border-blue-500' : 'border-white/5 hover:border-white/20'} flex flex-col items-center justify-center cursor-pointer overflow-hidden relative group`}
        >
            {/* zone de rendu 3d pour l'aperçu */}
            <div className="w-full h-14 bg-[#0a0a0a]">
                {isLoaded ? (
                    <Canvas
                        camera={{ position: [3, 2, 3], fov: 40 }}
                        flat
                    >
                        <ambientLight intensity={2} />
                        <pointLight position={[5, 5, 5]} intensity={1} />
                        <Suspense fallback={null}>
                            <AssetPreview modelPath={model} />
                        </Suspense>
                    </Canvas>
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-600 hover:text-gray-400">
                        click to preview
                    </div>
                )}
            </div>
            {/* informations et bouton d'ajout rapide */}
            <div className="flex items-center justify-between w-full px-1 py-1 bg-[#151515]">
                <span className="text-[7px] text-gray-500 truncate flex-1">
                    {model.replace('.glb', '')}
                </span>
                {isLoaded && (
                    <Button
                        onClick={(e) => { e.stopPropagation(); onAdd(); }}
                        variant="secondary"
                        className="w-4 h-4 p-0 flex items-center justify-center border-0 border-b-0 min-w-0"
                        title="Add to scene"
                    >
                        +
                    </Button>
                )}
            </div>
        </div>
    );
}
