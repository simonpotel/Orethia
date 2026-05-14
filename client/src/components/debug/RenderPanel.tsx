import { Panel } from '@/components/ui/Panel';
import { ui } from '@/components/ui/theme';
import { useRenderStats, useRenderActions } from '@/hooks/useRenderDebug';
import { Button } from '@/components/ui/Button';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';

interface RenderPanelProps {
    onClose: () => void;
}

export function RenderPanel({ onClose }: RenderPanelProps) {
    const stats = useRenderStats();
    const { toggleModelVisibility, toggleAll } = useRenderActions();
    const options = useGameState(s => s.options);
    const isDev = import.meta.env.DEV;

    const estimatedModelDrawCalls = stats.modelDetails.reduce((sum, d) => sum + d.meshCount, 0);
    const allHidden = stats.modelDetails.length > 0 && stats.hiddenModels.size >= stats.modelDetails.length;

    const StatCard = ({ label, value, color }: { label: string, value: string | number, color: string }) => (
        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm flex flex-col gap-1">
            <div className="flex items-center gap-2 opacity-30">
                <span className="text-[9px] font-black uppercase tracking-wider">{label}</span>
            </div>
            <div className={`text-xl font-black tabular-nums`} style={{ color }}>{value}</div>
        </div>
    );

    return (
        <Panel
            title="Graphics Telemetry"
            onClose={onClose}
            initialPosition={{ top: 50, left: 420 }}
            width="w-[400px]"
        >
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                    <StatCard label="Live Models" value={stats.modelsLoaded} color="#60a5fa" />
                    <StatCard label="Instances" value={stats.totalInstances} color="#f4eef5" />
                </div>

                <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <span className={ui.label}>GPU Pipeline</span>
                        </div>
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#4ade80]/10 border border-[#4ade80]/30 rounded-full">
                            <span className="text-[8px] font-black text-[#4ade80] tracking-widest">REALTIME</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6 mb-4">
                        <div className="space-y-1">
                            <span className="text-[10px] font-black text-[#2a2a35] uppercase tracking-wider">Draw Calls</span>
                            <div className="text-2xl font-black text-[#e89a42] tabular-nums">{stats.gpuStats.drawCalls}</div>
                        </div>
                        <div className="space-y-1">
                            <span className="text-[10px] font-black text-[#2a2a35] uppercase tracking-wider">Triangles</span>
                            <div className="text-2xl font-black text-[#60a5fa] tabular-nums">{stats.gpuStats.triangles.toLocaleString()}</div>
                        </div>
                    </div>

                    <div className="space-y-2 pt-4 border-t border-[#0d0d0f]">
                        {[
                            { label: 'Estimated Mesh Calls', value: estimatedModelDrawCalls, color: '#e89a42' },
                            { label: 'Textures in Memory', value: stats.gpuStats.textures, color: '#f4eef5' },
                            { label: 'Geometries', value: stats.gpuStats.geometries, color: '#f4eef5' }
                        ].map((row, i) => (
                            <div key={i} className="flex justify-between items-center text-[10px] font-black">
                                <span className="text-[#2a2a35] uppercase tracking-widest">{row.label}</span>
                                <span className="tabular-nums" style={{ color: row.color }}>{row.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className={ui.label}>Asset Visibility</span>
                        </div>
                        <Button
                            onClick={() => toggleAll(allHidden)}
                            className="text-[9px] font-black text-[#e5c158] hover:text-white transition-colors border-b border-[#e5c158]/30 bg-transparent border-none shadow-none min-w-0 h-auto p-0"
                        >
                            {allHidden ? 'REVEAL ALL' : 'CONCEAL ALL'}
                        </Button>
                    </div>

                    <div className="max-h-64 overflow-y-auto chat-scrollbar pr-1 space-y-2">
                        {stats.modelDetails.map((detail, i) => {
                            const isHidden = stats.hiddenModels.has(detail.modelPath);
                            return (
                                <div
                                    key={i}
                                    className={`flex items-center justify-between p-2.5 bg-[#0d0d0f] border-2 transition-all rounded-sm ${isHidden ? 'border-[#d94848]/20 opacity-40' : 'border-[#1e1e24]'}`}
                                >
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <Button
                                            onClick={() => toggleModelVisibility(detail.modelPath)}
                                            className={`px-2 py-1 rounded-sm text-[10px] font-black transition-all border-none shadow-none h-auto min-h-0 ${isHidden ? 'bg-[#d94848]/10 text-[#d94848] hover:bg-[#d94848]/20' : 'bg-[#4ade80]/10 text-[#4ade80] hover:bg-[#4ade80]/20'}`}
                                        >
                                            {isHidden ? 'HIDDEN' : 'VISIBLE'}
                                        </Button>
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-[11px] font-black text-[#f4eef5] truncate tracking-tight">{detail.modelPath}</span>
                                            <div className="flex gap-2">
                                                <span className="text-[9px] font-black text-[#e89a42] uppercase">{detail.meshCount} MESH</span>
                                                <span className="text-[9px] font-black text-[#60a5fa] uppercase">{detail.instanceCount} INST</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {isDev && (
                    <div className="bg-[#050507] border-2 border-[#0d0d0f] p-4 rounded-sm flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <span className={ui.label}>Engine Dichotomy (DEV)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { key: 'lightningEnabled', label: 'Lightning' },
                                { key: 'waterEnabled', label: 'Water' },
                                { key: 'terrainEnabled', label: 'Terrain' },
                                { key: 'entitiesEnabled', label: 'Models' },
                                { key: 'markersEnabled', label: 'Markers' },
                                { key: 'shadowsEnabled', label: 'Shadows' }
                            ].map((opt) => {
                                const active = (options as any)[opt.key];
                                return (
                                    <Button
                                        key={opt.key}
                                        onClick={() => game.setOption(opt.key as any, !active)}
                                        className={`px-3 py-2 rounded-sm text-[10px] font-black transition-all border-none shadow-none h-auto flex items-center justify-between ${active ? 'bg-[#4ade80]/10 text-[#4ade80] hover:bg-[#4ade80]/20' : 'bg-[#d94848]/10 text-[#d94848] hover:bg-[#d94848]/20'}`}
                                    >
                                        <span className="uppercase tracking-widest">{opt.label}</span>
                                        <span className="text-[8px] opacity-60">{active ? 'ON' : 'OFF'}</span>
                                    </Button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </Panel>
    );
}


