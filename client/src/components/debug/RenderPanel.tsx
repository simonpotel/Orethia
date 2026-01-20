import { Panel } from '@/components/ui/Panel';
import { StatCard } from '@/components/ui/StatCard';
import { Section } from '@/components/ui/Section';
import { InfoBox } from '@/components/ui/InfoBox';
import { InfoRow } from '@/components/ui/InfoRow';
import { List } from '@/components/ui/List';
import { Button } from '@/components/ui/Button';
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
        <Panel
            title="3D Render Stats"
            onClose={onClose}
            initialPosition={{ top: 50, left: 420 }}
            width="w-80"
        >
            <div className="space-y-3">
                {/* stats principales */}
                <div className="grid grid-cols-2 gap-2">
                    <StatCard label="Models" value={stats.modelsLoaded} color="cyan" />
                    <StatCard label="Instances" value={stats.totalInstances} color="white" />
                </div>

                <StatCard label="Entities in State" value={stats.entityCount} color="emerald" size="normal" />

                {/* gpu stats temps réel */}
                <Section title="GPU Stats">
                    <div className="grid grid-cols-2 gap-2">
                        <StatCard label="Draw Calls" value={stats.gpuStats.drawCalls} color="amber" />
                        <StatCard label="Triangles" value={stats.gpuStats.triangles.toLocaleString()} color="cyan" />
                    </div>
                    <InfoBox>
                        <InfoRow label="Model Draw Calls" value={estimatedModelDrawCalls.toString()} valueColor="amber" />
                        <InfoRow label="Textures" value={stats.gpuStats.textures.toString()} valueColor="white" />
                        <InfoRow label="Geometries" value={stats.gpuStats.geometries.toString()} valueColor="white" />
                        <InfoRow label="GPU Instancing" value="Active" valueColor="emerald" />
                    </InfoBox>
                </Section>

                {/* détails par modèle avec mesh count */}
                {stats.modelDetails.length > 0 && (
                    <Section title="Models Detail">
                        <div className="flex justify-end mb-1">
                            <Button
                                onClick={() => toggleAll(allHidden)}
                                variant="secondary"
                                className="text-[10px] px-2 py-0.5 h-auto"
                            >
                                {allHidden ? 'Show All' : 'Hide All'}
                            </Button>
                        </div>
                        <List isEmpty={stats.modelDetails.length === 0}>
                            {stats.modelDetails.map((detail, i) => {
                                const isHidden = stats.hiddenModels.has(detail.modelPath);
                                return (
                                    <div
                                        key={i}
                                        className={`flex justify-between items-center text-xs bg-[#252830] border border-[#353942] px-2 py-1.5 transition-opacity ${isHidden ? 'opacity-40' : 'opacity-100'}`}
                                    >
                                        <div className="flex items-center gap-2 truncate flex-1">
                                            <Button
                                                onClick={() => toggleModelVisibility(detail.modelPath)}
                                                variant={isHidden ? 'danger' : 'primary'}
                                                className={`w-4 h-4 p-0 flex items-center justify-center border-0 border-b-0 min-w-0 ${isHidden ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}
                                                title={isHidden ? "Show" : "Hide"}
                                            >
                                                {isHidden ? '✕' : '👁'}
                                            </Button>
                                            <span className="text-[#e2e8f0] truncate text-xs" title={detail.modelPath}>
                                                {detail.modelPath}
                                            </span>
                                        </div>
                                        <div className="flex gap-2 ml-2">
                                            <span className="text-[#eab308] font-mono">
                                                {detail.meshCount}m
                                            </span>
                                            <span className="text-[#3b82f6] font-mono">
                                                ×{detail.instanceCount}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </List>
                    </Section>
                )}
            </div>
        </Panel>
    );
}
