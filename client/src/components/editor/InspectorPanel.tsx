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
                    {/* modèle */}
                    <div className="space-y-1">
                        <div className="text-gray-500 uppercase text-[7px] tracking-widest">Model</div>
                        <input
                            readOnly
                            value={entity.modelPath}
                            className="w-full bg-white/5 border border-white/5 px-2 py-1 rounded text-[8px] text-gray-400 outline-none cursor-not-allowed"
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

                    {/* bouton supprimer */}
                    <button
                        onClick={() => game.deleteEntity(entity.id)}
                        className="w-full py-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[7px] uppercase mt-4 font-bold border border-red-500/20"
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
