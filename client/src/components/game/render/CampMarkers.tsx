import { useMemo } from 'react';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';

interface CampMarkersProps {
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    onCampClick: (campId: number) => void;
}

export function CampMarkers({ camps, selfPlayerId, onCampClick }: CampMarkersProps) {
    const campList = useMemo(() => Array.from(camps.entries()), [camps]);

    return (
        <group>
            {campList.map(([campId, campData]) => {
                const position: [number, number, number] = [campData.x, campData.y, campData.z];
                const isOwned = campData.ownerId === selfPlayerId;
                const isNeutral = campData.ownerId === 0;

                const color = isOwned ? '#22c55e' : isNeutral ? '#64748b' : '#e11d48';

                const isBeingCaptured = campData.captureProgress > 0;

                return (
                    <group key={campId} position={position}>
                        {[
                            [0, 0, 0],
                            [2, 0, 0],
                            [1, 0, -Math.sqrt(3)],
                            [-1, 0, -Math.sqrt(3)],
                            [-2, 0, 0],
                            [-1, 0, Math.sqrt(3)],
                            [1, 0, Math.sqrt(3)]
                        ].map((offset, idx) => (
                            <mesh
                                key={idx}
                                position={[offset[0], 0.2, offset[2]]}
                                rotation={[0, 0, 0]} // Flat-top orientation to match the grid
                                onClick={(e) => { e.stopPropagation(); onCampClick(campId); }}
                                onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                                onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                            >
                                <cylinderGeometry args={[1.02, 1.02, 0.2, 6]} />
                                <meshStandardMaterial color={color} transparent opacity={0.3} side={THREE.DoubleSide} />
                            </mesh>
                        ))}

                        <Text
                            position={[0, 6, 0]}
                            fontSize={2}
                            color="white"
                            anchorX="center"
                            anchorY="middle"
                            outlineWidth={0.1}
                            outlineColor="black"
                        >
                            Camp {campId}
                        </Text>

                        <Text
                            position={[0, 3, 0]}
                            fontSize={1.5}
                            color={isOwned ? '#22c55e' : isNeutral ? '#64748b' : '#e11d48'}
                            anchorX="center"
                            anchorY="middle"
                            outlineWidth={0.08}
                            outlineColor="black"
                        >
                            {isOwned ? 'Your Camp' : isNeutral ? 'Neutral' : `Player ${campData.ownerId}`}
                        </Text>

                        {isBeingCaptured && (
                            <Billboard follow position={[0, 10, 0]}>
                                <group>
                                    <mesh>
                                        <planeGeometry args={[16, 1.5]} />
                                        <meshBasicMaterial color="#000000" transparent opacity={0.7} depthTest={false} />
                                    </mesh>
                                    <mesh position={[-(16 * (1 - campData.captureProgress)) / 2, 0, 0.01]}>
                                        <planeGeometry args={[16 * campData.captureProgress, 1.3]} />
                                        <meshBasicMaterial color="#f97316" depthTest={false} />
                                    </mesh>
                                </group>
                            </Billboard>
                        )}
                    </group>
                );
            })}
        </group>
    );
}
