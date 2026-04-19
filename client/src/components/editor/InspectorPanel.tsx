import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';
import { NumInput } from '@/components/ui/NumInput';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ui } from '@/components/ui/theme';

const RAD_TO_DEG = 57.29577951;
const DEG_TO_RAD = 0.01745329;

interface InspectorPanelProps {
    entity: EntityState | null;
}

export function InspectorPanel({ entity }: InspectorPanelProps) {
    if (!entity) {
        return (
            <div className={`w-64 border-l-2 border-[#0d0d0f] bg-[#0a0a0c] h-full flex flex-col items-center justify-center p-6 text-center z-30`}>
                <div className="w-10 h-10 border-2 border-[#2a2a35] opacity-20 mb-4 rounded-sm" />
                <p className="text-[11px] font-black text-[#2a2a35] uppercase tracking-[0.2em]">Select an instance to view telemetry</p>
            </div>
        );
    }

    const update = (changes: Partial<EntityState>) => game.updateEntity(entity.id, changes);

    const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
        <div className="space-y-4 pb-6 border-b-2 border-[#0d0d0f]">
            <div className="flex items-center gap-2 opacity-40">
                <span className="text-[9px] font-black uppercase tracking-[0.2em]">{title}</span>
            </div>
            <div className="space-y-3">
                {children}
            </div>
        </div>
    );

    const Field = ({ label, children }: { label: string, children: React.ReactNode }) => (
        <div className="grid grid-cols-[80px_1fr] gap-3 items-center">
            <div className="text-[9px] font-black text-[#2a2a35] uppercase tracking-wider truncate" title={label}>{label}</div>
            <div className="relative">
                {children}
            </div>
        </div>
    );

    return (
        <div className={`w-64 border-l-2 border-[#0d0d0f] bg-[#0a0a0c] h-full flex flex-col z-30 overflow-hidden`}>
            <div className="px-5 py-4 bg-[#0d0d0f]/60 border-b-2 border-[#0d0d0f] flex items-center gap-3 shrink-0">
                <h3 className={ui.label}>Instance Inspector</h3>
            </div>

            <div className="flex-1 overflow-y-auto chat-scrollbar p-5 space-y-6">
                <Section title="Identity">
                    <Field label="ID">
                        <div className="text-[10px] font-black text-[#e5c158] bg-[#e89a42]/5 border border-[#e89a42]/20 px-2 py-0.5 rounded-full inline-block">#{entity.id}</div>
                    </Field>
                    <Field label="Resource">
                        <Input
                            value={entity.modelPath}
                            onChange={(e) => update({ modelPath: e.target.value })}
                            className="w-full text-[10px] h-8"
                        />
                    </Field>
                </Section>

                <Section title="Coordinates">
                    <Field label="X-Axis">
                        <NumInput value={entity.x} onChange={v => update({ x: v, destX: v, velX: 0, velY: 0, velZ: 0 })} />
                    </Field>
                    <Field label="Y-Axis">
                        <NumInput value={entity.y} onChange={v => update({ y: v, destY: v, velX: 0, velY: 0, velZ: 0 })} step={0.1} />
                    </Field>
                    <Field label="Z-Axis">
                        <NumInput value={entity.z} onChange={v => update({ z: v, destZ: v, velX: 0, velY: 0, velZ: 0 })} />
                    </Field>
                    
                    <div className="pt-2 grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <span className="text-[8px] font-black text-[#2a2a35] uppercase tracking-wider block">Yaw (deg)</span>
                            <NumInput value={entity.rotY * RAD_TO_DEG} onChange={v => update({ rotY: v * DEG_TO_RAD })} step={15} />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[8px] font-black text-[#2a2a35] uppercase tracking-wider block">Scale</span>
                            <NumInput value={entity.scale} onChange={v => update({ scale: v })} step={0.1} />
                        </div>
                    </div>
                </Section>

                <Section title="Systems">
                    <Field label="Primary ID">
                        <NumInput value={entity.animId} onChange={v => update({ animId: v })} step={1} />
                    </Field>
                    <Field label="Secondary">
                        <NumInput value={entity.finalAnimId} onChange={v => update({ finalAnimId: v })} step={1} />
                    </Field>
                </Section>

                <Section title="Kinematics">
                    <div className="grid grid-cols-3 gap-1">
                        <div className="space-y-1">
                            <span className="text-[8px] font-black text-[#2a2a35] uppercase text-center block">Vel X</span>
                            <NumInput value={entity.velX} onChange={v => update({ velX: v })} step={0.1} />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[8px] font-black text-[#2a2a35] uppercase text-center block">Vel Y</span>
                            <NumInput value={entity.velY} onChange={v => update({ velY: v })} step={0.1} />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[8px] font-black text-[#2a2a35] uppercase text-center block">Vel Z</span>
                            <NumInput value={entity.velZ} onChange={v => update({ velZ: v })} step={0.1} />
                        </div>
                    </div>
                </Section>

                <div className="pt-4">
                    <Button
                        onClick={() => {
                            if (window.confirm('Decommission this instance?')) {
                                game.deleteEntity(entity.id);
                            }
                        }}
                        variant="danger"
                        className="w-full flex items-center justify-center gap-2 py-3"
                    >
                        <span>DELETE INSTANCE</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}


