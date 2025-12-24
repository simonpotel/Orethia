import { DebugWindow } from '@/components/ui/DebugWindow';
import {
    DebugStatCard,
    DebugSection,
    DebugInfoBox,
    DebugInfoRow,
    DebugList
} from '@/components/ui/DebugComponents';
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
                    <DebugStatCard label="Models" value={stats.modelsLoaded} color="cyan" />
                    <DebugStatCard label="Instances" value={stats.totalInstances} color="white" />
                </div>

                <DebugStatCard label="Entities in State" value={stats.entityCount} color="emerald" size="normal" />

                {/* infos gpu */}
                <DebugInfoBox>
                    <DebugInfoRow label="GPU Instancing" value="Active" valueColor="emerald" />
                    <DebugInfoRow label="Draw Calls (approx)" value={`~${stats.modelsLoaded * 2}`} valueColor="white" />
                </DebugInfoBox>

                {/* détails par modèle */}
                {stats.modelDetails.length > 0 && (
                    <DebugSection title="Models Detail">
                        <DebugList isEmpty={stats.modelDetails.length === 0}>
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
                        </DebugList>
                    </DebugSection>
                )}
            </div>
        </DebugWindow>
    );
}
