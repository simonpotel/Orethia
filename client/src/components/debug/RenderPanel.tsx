import { DebugWindow } from '@/components/ui/DebugWindow';
import {
    DebugStatCard,
    DebugSection,
    DebugInfoBox,
    DebugInfoRow,
    DebugList
} from '@/components/ui/DebugComponents';
import { useRenderStats, useRenderActions } from '@/hooks/useRenderDebug';

interface RenderPanelProps {
    onClose: () => void;
}

// panneau de debug pour le rendu 3d
export function RenderPanel({ onClose }: RenderPanelProps) {
    const stats = useRenderStats();
    const { toggleModelVisibility, toggleAll } = useRenderActions();

    // calcul des draw calls estimés depuis les modèles
    const estimatedModelDrawCalls = stats.modelDetails.reduce((sum, d) => sum + d.meshCount, 0);

    // calcul si tout est masqué ou non (approximation)
    const allHidden = stats.modelDetails.length > 0 && stats.hiddenModels.size >= stats.modelDetails.length;

    return (
        <DebugWindow
            title="3D Render Stats"
            onClose={onClose}
            initialPosition={{ top: 50, left: 420 }}
            width="w-80"
        >
            <div className="space-y-3">
                {/* stats principales */}
                <div className="grid grid-cols-2 gap-2">
                    <DebugStatCard label="Models" value={stats.modelsLoaded} color="cyan" />
                    <DebugStatCard label="Instances" value={stats.totalInstances} color="white" />
                </div>

                <DebugStatCard label="Entities in State" value={stats.entityCount} color="emerald" size="normal" />

                {/* gpu stats temps réel */}
                <DebugSection title="GPU Stats">
                    <div className="grid grid-cols-2 gap-2">
                        <DebugStatCard label="Draw Calls" value={stats.gpuStats.drawCalls} color="amber" />
                        <DebugStatCard label="Triangles" value={stats.gpuStats.triangles.toLocaleString()} color="cyan" />
                    </div>
                    <DebugInfoBox>
                        <DebugInfoRow label="Model Draw Calls" value={estimatedModelDrawCalls.toString()} valueColor="amber" />
                        <DebugInfoRow label="Textures" value={stats.gpuStats.textures.toString()} valueColor="white" />
                        <DebugInfoRow label="Geometries" value={stats.gpuStats.geometries.toString()} valueColor="white" />
                        <DebugInfoRow label="GPU Instancing" value="Active" valueColor="emerald" />
                    </DebugInfoBox>
                </DebugSection>

                {/* détails par modèle avec mesh count */}
                {stats.modelDetails.length > 0 && (
                    <DebugSection title="Models Detail">
                        <div className="flex justify-end mb-1">
                            <button
                                onClick={() => toggleAll(allHidden)}
                                className="text-[10px] text-zinc-400 hover:text-white underline"
                            >
                                {allHidden ? 'Show All' : 'Hide All'}
                            </button>
                        </div>
                        <DebugList isEmpty={stats.modelDetails.length === 0}>
                            {stats.modelDetails.map((detail, i) => {
                                const isHidden = stats.hiddenModels.has(detail.modelPath);
                                return (
                                    <div
                                        key={i}
                                        className={`flex justify-between items-center text-[10px] bg-zinc-800 px-2 py-1.5 rounded transition-opacity ${isHidden ? 'opacity-40' : 'opacity-100'}`}
                                    >
                                        <div className="flex items-center gap-2 truncate flex-1">
                                            <button
                                                onClick={() => toggleModelVisibility(detail.modelPath)}
                                                className={`w-4 h-4 rounded flex items-center justify-center ${isHidden ? 'bg-red-900/50 text-red-200' : 'bg-emerald-900/50 text-emerald-200'}`}
                                                title={isHidden ? "Show" : "Hide"}
                                            >
                                                {isHidden ? '✕' : '👁'}
                                            </button>
                                            <span className="text-zinc-300 truncate" title={detail.modelPath}>
                                                {detail.modelPath}
                                            </span>
                                        </div>
                                        <div className="flex gap-2 ml-2">
                                            <span className="text-amber-400 font-mono">
                                                {detail.meshCount}m
                                            </span>
                                            <span className="text-cyan-400 font-mono">
                                                ×{detail.instanceCount}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </DebugList>
                    </DebugSection>
                )}
            </div>
        </DebugWindow>
    );
}
