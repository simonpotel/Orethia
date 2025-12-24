// indicateur de sélection en forme de cube wireframe
// affiché autour de l'entité sélectionnée dans la scène 3D

import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';

interface SelectionIndicatorProps {
    entity: EntityState;
}

export function SelectionIndicator({ entity }: SelectionIndicatorProps) {
    return (
        <group position={[entity.x, entity.y, entity.z]}>
            <lineSegments position={[0, 1.25, 0]}>
                <edgesGeometry args={[new THREE.BoxGeometry(2.5, 2.5, 2.5)]} />
                <lineBasicMaterial color="#3b82f6" linewidth={2} />
            </lineSegments>
        </group>
    );
}
