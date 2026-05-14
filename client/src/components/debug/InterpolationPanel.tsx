import { useState } from 'react';
import { useInterpolationStates, useInterpolationVisualizerEnabled, debugStore } from '@/hooks/useInterpolationDebug';
import { game } from '@/store/gameStore';
import { Window } from '@/components/ui/Window';
import { Section } from '@/components/ui/Section';
import { InfoRow } from '@/components/ui/InfoRow';
import { Button } from '@/components/ui/Button';

interface InterpolationPanelProps {
    onClose: () => void;
}

export function InterpolationPanel({ onClose }: InterpolationPanelProps) {
    const entities = useInterpolationStates();
    const showVisualizer = useInterpolationVisualizerEnabled();
    const [selectedId, setSelectedId] = useState<number | null>(null);

    const selected = entities.find(e => e.id === selectedId);
    const entity = selectedId ? game.state.entities.get(selectedId) : null;

    const f = (n: number) => n.toFixed(3);

    return (
        <div className="fixed top-16 right-4 max-h-[calc(100vh-5rem)] overflow-hidden flex flex-col">
            <Window title="Interpolation Debug" onClose={onClose} width="w-96">
                <div className="space-y-3 max-h-[calc(80vh-8rem)] overflow-y-auto">
                    {/* liste entités */}
                    <Section title="Entities">
                        <div className="space-y-1">
                            {entities.map(e => (
                                <Button
                                    key={e.id}
                                    onClick={() => setSelectedId(e.id)}
                                    className={`w-full text-left px-2 py-1 rounded text-xs transition-colors shadow-none border-none min-h-0 h-auto ${
                                        selectedId === e.id ? 'bg-blue-600' : 'bg-gray-800 hover:bg-gray-700'
                                    }`}
                                >
                                    <div className="flex justify-between w-full">
                                        <span className="truncate">{e.name} (#{e.id})</span>
                                        <span className="text-gray-400">{e.count}</span>
                                    </div>
                                </Button>
                            ))}
                            {entities.length === 0 && (
                                <div className="text-xs text-gray-500 text-center py-2">no data</div>
                            )}
                        </div>
                    </Section>

                    {/* détails entité */}
                    {selected && entity && (
                        <>
                            {/* position live */}
                            <Section title="Live Position">
                                <div className="space-y-1">
                                    <InfoRow label="x" value={f(entity.x)} valueColor="emerald" />
                                    <InfoRow label="y" value={f(entity.y)} valueColor="emerald" />
                                    <InfoRow label="z" value={f(entity.z)} valueColor="emerald" />
                                </div>
                            </Section>

                            {/* destination */}
                            <Section title="Target">
                                <div className="space-y-1">
                                    <InfoRow label="x" value={f(entity.destX)} valueColor="cyan" />
                                    <InfoRow label="y" value={f(entity.destY)} valueColor="cyan" />
                                    <InfoRow label="z" value={f(entity.destZ)} valueColor="cyan" />
                                    <InfoRow 
                                        label="distance" 
                                        value={(() => {
                                            const dx = entity.destX - entity.x;
                                            const dy = entity.destY - entity.y;
                                            const dz = entity.destZ - entity.z;
                                            return f(Math.sqrt(dx * dx + dy * dy + dz * dz));
                                        })()} 
                                        valueColor="cyan"
                                    />
                                </div>
                            </Section>

                            {/* vélocité */}
                            <Section title="Velocity">
                                <div className="space-y-1">
                                    <InfoRow label="vx" value={f(entity.velX)} valueColor="amber" />
                                    <InfoRow label="vy" value={f(entity.velY)} valueColor="amber" />
                                    <InfoRow label="vz" value={f(entity.velZ)} valueColor="amber" />
                                </div>
                            </Section>

                            {/* analyse premier/dernier */}
                            {selected.first && selected.last && (
                                <Section title="First vs Last Packet">
                                    <div className="space-y-2">
                                        {/* premier */}
                                        <div className="bg-gray-800 rounded p-2">
                                            <div className="text-xs text-gray-400 mb-1">First #{selected.first.id}</div>
                                            <div className="text-[10px] font-mono space-y-0.5 text-gray-300">
                                                <div>pos: ({f(selected.first.x)}, {f(selected.first.y)}, {f(selected.first.z)})</div>
                                                <div>dest: ({f(selected.first.destX)}, {f(selected.first.destY)}, {f(selected.first.destZ)})</div>
                                            </div>
                                        </div>

                                        {/* dernier */}
                                        <div className="bg-gray-800 rounded p-2">
                                            <div className="text-xs text-gray-400 mb-1">Last #{selected.last.id}</div>
                                            <div className="text-[10px] font-mono space-y-0.5 text-gray-300">
                                                <div>pos: ({f(selected.last.x)}, {f(selected.last.y)}, {f(selected.last.z)})</div>
                                                <div>dest: ({f(selected.last.destX)}, {f(selected.last.destY)}, {f(selected.last.destZ)})</div>
                                            </div>
                                        </div>

                                        {/* validation */}
                                        {(() => {
                                            const sameDest = 
                                                Math.abs(selected.first.destX - selected.last.destX) < 0.01 &&
                                                Math.abs(selected.first.destY - selected.last.destY) < 0.01 &&
                                                Math.abs(selected.first.destZ - selected.last.destZ) < 0.01;
                                            
                                            return (
                                                <div className={`rounded p-2 text-xs ${sameDest ? 'bg-green-900/20 text-green-400' : 'bg-yellow-900/20 text-yellow-400'}`}>
                                                    {sameDest ? '✓ Destination consistent' : '⚠ Destination changed'}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </Section>
                            )}

                            {/* stats */}
                            <Section title="Stats">
                                <div className="space-y-1">
                                    <InfoRow label="Packets" value={selected.count} />
                                    <InfoRow 
                                        label="Teleports" 
                                        value={selected.teleports} 
                                        valueColor={selected.teleports > 0 ? 'amber' : 'emerald'}
                                    />
                                </div>
                                {selected.teleports > 0 && (
                                    <div className="mt-2 bg-red-900/30 rounded p-2 text-xs text-red-400">
                                        ⚠ Position jumps detected
                                    </div>
                                )}
                            </Section>
                        </>
                    )}

                    {/* boutons */}
                    <div className="flex gap-2">
                        <Button onClick={() => debugStore.toggleVisualizer()} variant="secondary" className="flex-1">
                            {showVisualizer ? 'Hide 3D' : 'Show 3D'}
                        </Button>
                        <Button onClick={() => debugStore.clear()} variant="danger" className="flex-1">
                            Clear
                        </Button>
                    </div>
                </div>
            </Window>
        </div>
    );
}
