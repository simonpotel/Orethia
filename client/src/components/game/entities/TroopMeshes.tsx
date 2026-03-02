import { useRef } from 'react';
import * as THREE from 'three';
import type { EntityState, TroopState } from '@/network/client/messageTypes';
import { TROOP_INFO } from '@/network/client/messageTypes';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';

// composant individuel pour une troupe (rectangle 3d avec interpolation)
function TroopMesh({ entity, troopData, onSelect }: {
    entity: EntityState;
    troopData: TroopState;
    onSelect?: (id: number) => void;
}) {
    const groupRef = useRef<THREE.Group>(null);

    useEntityInterpolation({ entity, groupRef });

    const info = TROOP_INFO[troopData.troopType];
    const color = info?.color ?? '#ffffff';

    return (
        <group ref={groupRef}>
            <mesh
                onClick={(e) => { e.stopPropagation(); onSelect?.(entity.id); }}
                onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                onPointerOut={() => { document.body.style.cursor = 'auto'; }}
            >
                <boxGeometry args={[5, 20, 2]} />
                <meshStandardMaterial color={color} />
            </mesh>
        </group>
    );
}

// rendu de toutes les troupes sous forme de rectangles colorés
export function TroopMeshes({ troops, troopData, onSelect }: {
    troops: EntityState[];
    troopData: Map<number, TroopState>;
    onSelect?: (id: number) => void;
}) {
    return (
        <>
            {troops.map(entity => {
                const data = troopData.get(entity.id);
                if (!data) return null;
                return (
                    <TroopMesh
                        key={entity.id}
                        entity={entity}
                        troopData={data}
                        onSelect={onSelect}
                    />
                );
            })}
        </>
    );
}
