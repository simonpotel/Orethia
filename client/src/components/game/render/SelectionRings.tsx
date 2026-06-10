import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { getPlayerColor } from '@/components/game/playerColors';

const RING_INNER = 0.55;
const RING_OUTER = 0.85;
const RING_Y = 0.08;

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
                opacity={0.9}
                depthWrite={false}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}

export function SelectionRings() {
    const selectedTroopIds = useGameState(s => s.selectedTroopIds);
    const entities = useGameState(s => s.entities);
    const troops = useGameState(s => s.troops);
    const players = useGameState(s => s.multiplayer.players);

    if (selectedTroopIds.size === 0) return null;

    return (
        <group>
            {Array.from(selectedTroopIds).map(id => {
                const entity = entities.get(id);
                if (!entity) return null;
                const troop = troops.get(id);
                const color = getPlayerColor(troop?.ownerId ?? 0, players);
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
