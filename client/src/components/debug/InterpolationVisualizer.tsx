import { Line } from '@react-three/drei';
import { game } from '@/store/gameStore';
import { debugStore } from '@/hooks/useInterpolationDebug';

// visualisation 3d simple de l'interpolation
export function InterpolationVisualizer({ entityId }: { entityId: number }) {
    const e = game.state.entities.get(entityId);
    if (!e || !debugStore.showVisualizer) return null;

    const hasTarget = Math.abs(e.destX - e.x) > 0.01 || Math.abs(e.destZ - e.z) > 0.01;
    const hasVel = e.velX !== 0 || e.velY !== 0 || e.velZ !== 0;

    return (
        <group>
            {/* position actuelle (vert) */}
            <mesh position={[e.x, e.y + 2, e.z]}>
                <sphereGeometry args={[0.15, 8, 8]} />
                <meshBasicMaterial color="#22c55e" transparent opacity={0.8} />
            </mesh>

            {/* destination (bleu) */}
            {hasTarget && (
                <>
                    <mesh position={[e.destX, e.destY + 2, e.destZ]}>
                        <sphereGeometry args={[0.12, 8, 8]} />
                        <meshBasicMaterial color="#3b82f6" transparent opacity={0.6} />
                    </mesh>
                    <Line
                        points={[[e.x, e.y + 2, e.z], [e.destX, e.destY + 2, e.destZ]]}
                        color="#3b82f6"
                        lineWidth={2}
                        transparent
                        opacity={0.5}
                    />
                </>
            )}

            {/* vélocité (rouge) */}
            {hasVel && (
                <Line
                    points={[
                        [e.x, e.y + 2.2, e.z],
                        [e.x + e.velX * 2, e.y + 2.2 + e.velY * 2, e.z + e.velZ * 2]
                    ]}
                    color="#ef4444"
                    lineWidth={3}
                    transparent
                    opacity={0.8}
                />
            )}
        </group>
    );
}
