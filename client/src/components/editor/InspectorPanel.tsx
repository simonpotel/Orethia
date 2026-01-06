// panneau inspecteur à droite - propriétés de l'entité sélectionnée
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';
import { NumInput } from '@/components/ui/NumInput';

// conversion radians <-> degrés
const RAD_TO_DEG = 57.29577951;
const DEG_TO_RAD = 0.01745329;

interface InspectorPanelProps {
    entity: EntityState | null;
}

export function InspectorPanel({ entity }: InspectorPanelProps) {
    if (!entity) {
        return (
            <div className="w-56 border-l border-white/5 bg-[#0d0d0d] font-sans h-full">
                <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5">
                    inspector
                </div>
                <div className="p-3 text-[9px] text-gray-600">Select an object</div>
            </div>
        );
    }

    // helper pour mettre à jour
    const update = (changes: Partial<EntityState>) => game.updateEntity(entity.id, changes);

    // helper pour les champs de propriétés
    const Field = ({ label, children }: { label: string, children: React.ReactNode }) => (
        <div className="grid grid-cols-[60px_1fr] gap-2 items-center">
            <div className="text-gray-500 text-[9px] truncate" title={label}>{label}</div>
            {children}
        </div>
    );

    return (
        <div className="w-56 border-l border-white/5 bg-[#0d0d0d] overflow-y-auto h-full font-sans pb-10">
            <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5">
                inspector
            </div>

            <div className="p-3 space-y-3">
                {/* ID & Model */}
                <div className="space-y-1 pb-3 border-b border-white/5">
                    <Field label="ID">
                        <div className="text-[9px] text-gray-400 font-mono">#{entity.id}</div>
                    </Field>
                    <Field label="Model">
                        <input
                            value={entity.modelPath}
                            onChange={(e) => update({ modelPath: e.target.value })}
                            className="w-full bg-black/40 border border-white/10 px-2 py-1 rounded text-[9px] text-gray-300 outline-none focus:border-blue-500"
                        />
                    </Field>
                    <Field label="Type">
                        <NumInput value={entity.type} onChange={v => update({ type: v as any })} step={1} />
                    </Field>
                </div>

                {/* Transform */}
                <div className="space-y-1 pb-3 border-b border-white/5">
                    <div className="text-[8px] text-gray-600 uppercase mb-2">Transform</div>
                    <Field label="Position X">
                        <NumInput value={entity.x} onChange={v => update({ x: v, destX: v, velX: 0, velY: 0, velZ: 0 })} />
                    </Field>
                    <Field label="Position Y">
                        <NumInput value={entity.y} onChange={v => update({ y: v, destY: v, velX: 0, velY: 0, velZ: 0 })} step={0.1} />
                    </Field>
                    <Field label="Position Z">
                        <NumInput value={entity.z} onChange={v => update({ z: v, destZ: v, velX: 0, velY: 0, velZ: 0 })} />
                    </Field>

                    <div className="h-2"></div>

                    <Field label="Rot X (Deg)">
                        <NumInput value={(entity.rotX || 0) * RAD_TO_DEG} onChange={v => update({ rotX: v * DEG_TO_RAD })} step={15} />
                    </Field>
                    <Field label="Rot Y (Deg)">
                        <NumInput value={entity.rotY * RAD_TO_DEG} onChange={v => update({ rotY: v * DEG_TO_RAD })} step={15} />
                    </Field>
                    <Field label="Rot Z (Deg)">
                        <NumInput value={(entity.rotZ || 0) * RAD_TO_DEG} onChange={v => update({ rotZ: v * DEG_TO_RAD })} step={15} />
                    </Field>

                    <div className="h-2"></div>

                    <Field label="Scale">
                        <NumInput value={entity.scale} onChange={v => update({ scale: Math.max(0.1, v) })} step={0.1} />
                    </Field>
                </div>

                {/* Animation */}
                <div className="space-y-1 pb-3 border-b border-white/5">
                    <div className="text-[8px] text-gray-600 uppercase mb-2">Animation</div>
                    <Field label="Anim ID">
                        <NumInput value={entity.animId} onChange={v => update({ animId: v })} step={1} />
                    </Field>
                    <Field label="Final Anim">
                        <NumInput value={entity.finalAnimId} onChange={v => update({ finalAnimId: v })} step={1} />
                    </Field>
                </div>

                {/* Physics Details */}
                <div className="space-y-1">
                    <div className="text-[8px] text-gray-600 uppercase mb-2">Physics (S2C)</div>
                    <Field label="Dest X">
                        <NumInput value={entity.destX} onChange={v => update({ destX: v })} />
                    </Field>
                    <Field label="Dest Y">
                        <NumInput value={entity.destY} onChange={v => update({ destY: v })} step={0.1} />
                    </Field>
                    <Field label="Dest Z">
                        <NumInput value={entity.destZ} onChange={v => update({ destZ: v })} />
                    </Field>
                    <div className="h-1"></div>
                    <Field label="Vel X">
                        <NumInput value={entity.velX} onChange={v => update({ velX: v })} step={0.1} />
                    </Field>
                    <Field label="Vel Y">
                        <NumInput value={entity.velY} onChange={v => update({ velY: v })} step={0.1} />
                    </Field>
                    <Field label="Vel Z">
                        <NumInput value={entity.velZ} onChange={v => update({ velZ: v })} step={0.1} />
                    </Field>
                </div>

                <div className="pt-4">
                    <button
                        onClick={() => game.deleteEntity(entity.id)}
                        className="w-full py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[8px] uppercase font-bold border border-red-500/20 transition-colors"
                    >
                        Delete Entity
                    </button>
                </div>
            </div>
        </div>
    );
}
