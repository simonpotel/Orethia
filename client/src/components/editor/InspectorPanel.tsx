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

    return (
        <div className="w-56 border-l border-white/5 bg-[#0d0d0d] overflow-y-auto pb-10 font-sans">
            {/* titre du panneau */}
            <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5">
                inspector
            </div>

            {/* propriétés de l'entité sélectionnée */}
            {entity ? (
                <div className="p-3 space-y-4 text-[9px]">
                    {/* id & Type */}
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <div className="text-gray-500 uppercase text-[7px] tracking-widest">ID</div>
                            <input
                                readOnly
                                value={entity.id}
                                className="w-full bg-white/5 border border-white/5 px-2 py-1.5 rounded text-[8px] text-gray-500 outline-none cursor-not-allowed"
                            />
                        </div>
                        <div className="space-y-1">
                            <div className="text-gray-500 uppercase text-[7px] tracking-widest">Type</div>
                            <NumInput
                                value={entity.type}
                                onChange={v => game.updateEntity(entity.id, { type: v as any })}
                                step={1}
                            />
                        </div>
                    </div>

                    {/* modèle */}
                    <div className="space-y-1">
                        <div className="text-gray-500 uppercase text-[7px] tracking-widest">Model</div>
                        <input
                            value={entity.modelPath}
                            onChange={(e) => game.updateEntity(entity.id, { modelPath: e.target.value })}
                            className="w-full bg-white/5 border border-white/5 px-2 py-1.5 rounded text-[8px] text-gray-300 outline-none focus:border-blue-500/30 transition-colors"
                        />
                    </div>

                    {/* position */}
                    <div className="space-y-1.5">
                        <div className="text-gray-500 uppercase text-[7px]">Transform</div>
                        <div className="grid grid-cols-1 gap-1">
                            <div className="flex items-center gap-2 text-gray-600">
                                x <NumInput value={entity.x} onChange={v => game.updateEntity(entity.id, { x: v, destX: v, velX: 0, velY: 0, velZ: 0 })} />
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                                y <NumInput value={entity.y} onChange={v => game.updateEntity(entity.id, { y: v, destY: v, velX: 0, velY: 0, velZ: 0 })} step={0.1} />
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                                z <NumInput value={entity.z} onChange={v => game.updateEntity(entity.id, { z: v, destZ: v, velX: 0, velY: 0, velZ: 0 })} />
                            </div>
                        </div>
                    </div>

                    {/* rotation (affichée en degrés) */}
                    <div className="space-y-1.5">
                        <div className="text-gray-500 uppercase text-[7px]">Rotation</div>
                        <div className="flex items-center gap-2 text-gray-600">
                            y <NumInput value={entity.rotY * RAD_TO_DEG} onChange={v => game.updateEntity(entity.id, { rotY: v * DEG_TO_RAD })} step={15} />
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                            x <NumInput value={(entity.rotX || 0) * RAD_TO_DEG} onChange={v => game.updateEntity(entity.id, { rotX: v * DEG_TO_RAD })} step={15} />
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                            z <NumInput value={(entity.rotZ || 0) * RAD_TO_DEG} onChange={v => game.updateEntity(entity.id, { rotZ: v * DEG_TO_RAD })} step={15} />
                        </div>
                    </div>

                    {/* échelle */}
                    <div className="flex items-center gap-2 text-gray-500 uppercase text-[7px]">
                        Scale <NumInput value={entity.scale} onChange={v => game.updateEntity(entity.id, { scale: Math.max(0.1, v) })} step={0.1} />
                    </div>

                    {/* Animation */}
                    <div className="space-y-1.5 border-t border-white/5 pt-2">
                        <div className="text-gray-500 uppercase text-[7px]">Animation</div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="flex items-center gap-2 text-gray-600">
                                ID <NumInput value={entity.animId} onChange={v => game.updateEntity(entity.id, { animId: v })} step={1} />
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                                Fin <NumInput value={entity.finalAnimId} onChange={v => game.updateEntity(entity.id, { finalAnimId: v })} step={1} />
                            </div>
                        </div>
                    </div>

                    {/* Physics (Advanced) */}
                    <div className="space-y-1.5 border-t border-white/5 pt-2">
                        <div className="text-gray-500 uppercase text-[7px]">Physics (Dest / Vel)</div>
                        <div className="grid grid-cols-1 gap-1.5 bg-black/20 p-2 rounded">
                            <div className="grid grid-cols-3 gap-1">
                                <NumInput value={entity.destX} onChange={v => game.updateEntity(entity.id, { destX: v })} />
                                <NumInput value={entity.destY} onChange={v => game.updateEntity(entity.id, { destY: v })} step={0.1} />
                                <NumInput value={entity.destZ} onChange={v => game.updateEntity(entity.id, { destZ: v })} />
                            </div>
                            <div className="grid grid-cols-3 gap-1 opacity-70">
                                <NumInput value={entity.velX} onChange={v => game.updateEntity(entity.id, { velX: v })} step={0.1} />
                                <NumInput value={entity.velY} onChange={v => game.updateEntity(entity.id, { velY: v })} step={0.1} />
                                <NumInput value={entity.velZ} onChange={v => game.updateEntity(entity.id, { velZ: v })} step={0.1} />
                            </div>
                        </div>
                    </div>

                    {/* bouton supprimer */}
                    <button
                        onClick={() => game.deleteEntity(entity.id)}
                        className="w-full py-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[7px] uppercase mt-4 font-bold border border-red-500/20 transition-colors"
                    >
                        Delete
                    </button>
                </div>
            ) : (
                <div className="p-3 text-[9px] text-gray-600">Select an object</div>
            )}
        </div>
    );
}
