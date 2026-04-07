import { useEffect, useMemo } from 'react';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { axialToWorld, worldToAxial, DEFAULT_HEX_SIZE, type Axial } from '@/game/grid';
import { useGameState } from '@/hooks/useGameState';

const CAMP_ZONE_OFFSET_Y = 0.02;
const CAMP_TILE_INSET = 0.98;
const CAMP_TILE_ROTATION_Y = Math.PI / 6;
const AXIAL_DIRS: Axial[] = [
    { q: 0, r: 0 },
    { q: 1, r: -1 },
    { q: 1, r: 0 },
    { q: 0, r: 1 },
    { q: -1, r: 1 },
    { q: -1, r: 0 },
    { q: 0, r: -1 }
];

interface CampMarkersProps {
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    onCampClick: (campId: number) => void;
}

function buildCampTileGeometry(size: number): THREE.BufferGeometry {
    const geom = new THREE.CircleGeometry(size * CAMP_TILE_INSET, 6);
    geom.rotateX(-Math.PI / 2);
    return geom;
}

export function CampMarkers({ camps, selfPlayerId, onCampClick }: CampMarkersProps) {
    const campList = useMemo(() => Array.from(camps.entries()), [camps]);
    const mapTiles = useGameState((s) => s.map.tiles);
    const terrainBaseY = -1;
    const campYOffset = 0.06;
    const campTileGeometry = useMemo(() => buildCampTileGeometry(DEFAULT_HEX_SIZE), []);
    const campTileOffsets = useMemo(
        () => AXIAL_DIRS.map((dir) => axialToWorld(dir, DEFAULT_HEX_SIZE)),
        []
    );

    useEffect(() => {
        return () => {
            campTileGeometry.dispose();
        };
    }, [campTileGeometry]);

    const groundYByCamp = useMemo(() => {
        const levelByCoord = new Map<string, number>();
        for (const tile of mapTiles) {
            levelByCoord.set(`${tile.q},${tile.r}`, tile.level ?? 0);
        }

        const out = new Map<number, number>();
        for (const [campId, campData] of campList) {
            const axial = worldToAxial(campData.x, campData.z, DEFAULT_HEX_SIZE);
            const level = levelByCoord.get(`${axial.q},${axial.r}`) ?? 0;
            out.set(campId, terrainBaseY + level * 0.5 + campYOffset);
        }
        return out;
    }, [campList, mapTiles]);

    return (
        <group>
            {campList.map(([campId, campData]) => {
                const groundY = groundYByCamp.get(campId) ?? (campData.y - 0.35);
                const position: [number, number, number] = [campData.x, groundY, campData.z];
                const isOwned = campData.ownerId === selfPlayerId;
                const isNeutral = campData.ownerId === 0;

                const color = isOwned ? '#22c55e' : isNeutral ? '#64748b' : '#e11d48';

                const isBeingCaptured = campData.captureProgress > 0;

                return (
                    <group key={campId} position={position}>
                        {campTileOffsets.map((offset, idx) => (
                            <mesh
                                key={`camp-${campId}-tile-${idx}`}
                                position={[offset.x, CAMP_ZONE_OFFSET_Y, offset.z]}
                                rotation={[0, CAMP_TILE_ROTATION_Y, 0]}
                                onClick={(e) => { e.stopPropagation(); onCampClick(campId); }}
                                onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                                onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                            >
                                <primitive object={campTileGeometry} attach="geometry" />
                                <meshStandardMaterial color={color} transparent opacity={0.35} side={THREE.DoubleSide} />
                            </mesh>
                        ))}

                        <Text
                            position={[0, 4.2, 0]}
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
                            position={[0, 2.0, 0]}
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
                            <Billboard follow position={[0, 7.2, 0]}>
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
