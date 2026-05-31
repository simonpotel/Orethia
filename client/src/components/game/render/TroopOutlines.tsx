import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { getPlayerColor } from '@/components/game/playerColors';

const RING_INNER = 0.55;
const RING_OUTER = 0.78;
const RING_Y = 0.06;

const ringGeometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, 32);
ringGeometry.rotateX(-Math.PI / 2);

function troopIdsSelector(state: typeof game.state) {
    return Array.from(state.troops.keys()).sort((a, b) => a - b);
}

function TroopOutlineMarker({ id, color }: { id: number, color: string }) {
    const meshRef = useRef<THREE.Mesh>(null);

    useFrame(() => {
        const mesh = meshRef.current;
        if (!mesh) return;

        const visualGroup = (window as any).__entityVisuals?.get(id);
        if (visualGroup) {
            mesh.position.set(visualGroup.position.x, RING_Y, visualGroup.position.z);
            mesh.visible = true;
            return;
        }
        const entity = game.state.entities.get(id);
        if (entity) {
            mesh.position.set(entity.x, RING_Y, entity.z);
            mesh.visible = true;
        } else {
            mesh.visible = false;
        }
    });

    return (
        <mesh ref={meshRef} geometry={ringGeometry} renderOrder={39}>
            <meshBasicMaterial
                color={color}
                transparent
                opacity={0.9}
                depthWrite={false}
                depthTest={false}
                side={THREE.DoubleSide}
                toneMapped={false}
            />
        </mesh>
    );
}

export function TroopOutlines() {
    const troopIds = useGameState(troopIdsSelector);
    const troops = useGameState(s => s.troops);
    const players = useGameState(s => s.multiplayer.players);

    return (
        <group>
            {troopIds.map(id => {
                const troop = troops.get(id);
                const color = getPlayerColor(troop?.ownerId ?? 0, players);
                return <TroopOutlineMarker key={id} id={id} color={color} />;
            })}
        </group>
    );
}
