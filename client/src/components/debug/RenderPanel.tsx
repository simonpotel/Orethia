import { DebugWindow } from '@/components/ui/DebugWindow';
import { useRenderStats } from '@/hooks/useRenderDebug';

interface RenderPanelProps {
    onClose: () => void;
}

// panneau de debug pour le rendu 3d
export function RenderPanel({ onClose }: RenderPanelProps) {
    const stats = useRenderStats();

    return (
        <DebugWindow
            title="3D Render Stats"
            onClose={onClose}
            initialPosition={{ top: 50, left: 420 }}
            width="w-72"
        >
            <div className="space-y-3">
                {/* stats principales */}
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-zinc-800 p-3 rounded">
                        <div className="text-zinc-500 uppercase text-[9px]">Models</div>
                        <div className="text-2xl font-bold text-cyan-400">{stats.modelsLoaded}</div>
                    </div>
                    <div className="bg-zinc-800 p-3 rounded">
                        <div className="text-zinc-500 uppercase text-[9px]">Instances</div>
                        <div className="text-2xl font-bold text-white">{stats.totalInstances}</div>
                    </div>
                </div>

                <div className="bg-zinc-800 p-3 rounded">
                    <div className="text-zinc-500 uppercase text-[9px]">Entities in State</div>
                    <div className="text-xl font-bold text-emerald-400">{stats.entityCount}</div>
                </div>

                {/* infos gpu */}
                <div className="text-[10px] text-zinc-500 bg-zinc-800/50 p-2 rounded">
                    <div className="flex justify-between">
                        <span>GPU Instancing</span>
                        <span className="text-emerald-400">Active</span>
                    </div>
                    <div className="flex justify-between mt-1">
                        <span>Draw Calls (approx)</span>
                        <span className="text-white">~{stats.modelsLoaded * 2}</span>
                    </div>
                </div>

                {/* détails par modèle */}
                {stats.modelDetails.length > 0 && (
                    <div>
                        <div className="text-zinc-500 uppercase text-[9px] mb-2">Models Detail</div>
                        <div className="space-y-1 max-h-[200px] overflow-y-auto">
                            {stats.modelDetails.map((detail, i) => (
                                <div
                                    key={i}
                                    className="flex justify-between items-center text-[10px] bg-zinc-800 px-2 py-1.5 rounded"
                                >
                                    <span className="text-zinc-300 truncate max-w-[150px]">
                                        {detail.modelPath}
                                    </span>
                                    <span className="text-cyan-400 font-mono">
                                        ×{detail.instanceCount}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </DebugWindow>
    );
}
