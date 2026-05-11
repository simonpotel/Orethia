import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';

const RING_INNER = 0.55;
const RING_OUTER = 0.85;
const RING_Y = 0.08;
const RING_COLOR = '#22c55e';
const GROUP_COLORS: Record<number, string> = {
    1: '#60a5fa', 2: '#f59e0b', 3: '#a855f7', 4: '#f97316',
    5: '#ec4899', 6: '#14b8a6', 7: '#84cc16', 8: '#fb7185', 9: '#c084fc'
};

const ringGeometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, 32);
ringGeometry.rotateX(-Math.PI / 2);

function SelectionRingMarker({ id, color, startX, startZ }: { id: number, color: string, startX: number, startZ: number }) {
    const meshRef = useRef<THREE.Mesh>(null);

    useFrame(() => {
        const mesh = meshRef.current;
        if (!mesh) return;

        const visualGroup = (window as any).__entityVisuals?.get(id);
        if (visualGroup) {
            mesh.position.set(visualGroup.position.x, RING_Y, visualGroup.position.z);
        } else {
            const entity = game.state.entities.get(id);
            if (entity) {
                mesh.position.set(entity.x, RING_Y, entity.z);
            }
        }
    });

    return (
        <mesh
            ref={meshRef}
            geometry={ringGeometry}
            position={[startX, RING_Y, startZ]}
        >
            <meshBasicMaterial
                color={color}
                transparent
                opacity={0.85}
                depthWrite={false}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}

export function SelectionRings() {
    const selectedTroopIds = useGameState(s => s.selectedTroopIds);
    const troopGroups = useGameState(s => s.troopGroups);
    const entities = useGameState(s => s.entities);

    // table inversée : troopId → numéro de groupe (pour la couleur)
    const troopToGroup = useMemo(() => {
        const m = new Map<number, number>();
        for (const [num, ids] of Object.entries(troopGroups)) {
            for (const id of ids) m.set(id, Number(num));
        }
        return m;
    }, [troopGroups]);

    if (selectedTroopIds.size === 0) return null;

    return (
        <group>
            {Array.from(selectedTroopIds).map(id => {
                const entity = entities.get(id);
                if (!entity) return null;
                const groupNum = troopToGroup.get(id);
                const color = groupNum ? GROUP_COLORS[groupNum] ?? RING_COLOR : RING_COLOR;
                return (
                    <SelectionRingMarker
                        key={id}
                        id={id}
                        color={color}
                        startX={entity.x}
                        startZ={entity.z}
                    />
                );
            })}
        </group>
    );
}
