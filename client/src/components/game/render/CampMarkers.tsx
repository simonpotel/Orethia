import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

interface CampMarkersProps {
    camps: Map<number, { x: number; y: number; z: number; adventurerIds: number[]; otherIds: number[]; ownerId: number }>;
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

                return (
                    <group key={campId} position={position}>
                        <mesh
                            onClick={(e) => { e.stopPropagation(); onCampClick(campId); }}
                            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                        >
                            <cylinderGeometry args={[8, 10, 1, 32]} />
                            <meshStandardMaterial color={color} transparent opacity={0.3} side={THREE.DoubleSide} />
                        </mesh>

                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
                            <ringGeometry args={[9, 10, 32]} />
                            <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
                        </mesh>

                        <Text
                            position={[0, 6, 0]}
                            fontSize={2}
                            color="white"
                            anchorX="center"
                            anchorY="middle"
                            outlineWidth={0.1}
                            outlineColor="black"
                        >
                            {isOwned ? 'Your Camp' : isNeutral ? 'Neutral' : `Player ${campData.ownerId}`}
                        </Text>
                    </group>
                );
            })}
        </group>
    );
}
