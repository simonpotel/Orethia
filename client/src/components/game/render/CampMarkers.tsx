import { useMemo } from 'react';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import {
    axialToWorld,
    DEFAULT_HEX_SIZE,
    CAMP_ZONE_SCALE,
    generateAxialCoords,
    getCampGroundY,
    HEX_OVERLAY_Y_ALIGN,
    snapWorldToHexCenter,
} from '@/game/grid';
import { useGameState } from '@/hooks/useGameState';
import type { PacketMapTile } from '@/network/client/messageTypes';

const CAMP_ZONE_OFFSET_Y = 0.02;
const CAMP_TILE_INSET = 0.98;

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
    const campAxialOffsets = useMemo(() => generateAxialCoords(CAMP_ZONE_SCALE), []);
    const campTileGeometry = useMemo(() => buildCampTileGeometry(DEFAULT_HEX_SIZE), []);
    const tileByKey = useMemo(() => {
        const m = new Map<string, PacketMapTile>();
        const tiles = mapTiles as PacketMapTile[] | undefined;
        if (!tiles) return m;
        for (const t of tiles) {
            m.set(`${t.q},${t.r}`, t);
        }
        return m;
    }, [mapTiles]);

    return (
        <group>
            {campList.map(([campId, campData]) => {
                const snapped = snapWorldToHexCenter(campData.x, campData.z, DEFAULT_HEX_SIZE);
                const groundY = getCampGroundY(snapped.x, snapped.z, mapTiles as PacketMapTile[] | undefined, terrainBaseY, campYOffset);
                const centerTile = tileByKey.get(`${snapped.axial.q},${snapped.axial.r}`);
                const centerLevel = centerTile?.level ?? 0;
                const gridRotY = -((centerTile?.rotation ?? 0) * Math.PI) / 3;

                const isOwned = campData.ownerId === selfPlayerId;
                const isNeutral = campData.ownerId === 0;
                const color = isOwned ? '#22c55e' : isNeutral ? '#64748b' : '#e11d48';
                const isBeingCaptured = campData.captureProgress > 0;

                return (
                    <group key={campId} position={[snapped.x, groundY, snapped.z]} rotation={[0, gridRotY + HEX_OVERLAY_Y_ALIGN, 0]}>
                        {campAxialOffsets.map((offset) => {
                            const aq = snapped.axial.q + offset.q;
                            const ar = snapped.axial.r + offset.r;
                            const local = axialToWorld(offset, DEFAULT_HEX_SIZE);
                            const t = tileByKey.get(`${aq},${ar}`);
                            const level = t?.level ?? centerLevel;
                            const localY = (level - centerLevel) * 0.5 + CAMP_ZONE_OFFSET_Y;
                            const rotTile = -((t?.rotation ?? 0) * Math.PI) / 3;
                            return (
                                <mesh
                                    key={`${offset.q},${offset.r}`}
                                    position={[local.x, localY, local.z]}
                                    rotation={[0, rotTile - gridRotY, 0]}
                                    geometry={campTileGeometry}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onCampClick(campId);
                                    }}
                                    onPointerOver={(e) => {
                                        e.stopPropagation();
                                        document.body.style.cursor = 'pointer';
                                    }}
                                    onPointerOut={() => {
                                        document.body.style.cursor = 'auto';
                                    }}
                                >
                                    <meshStandardMaterial
                                        color={color}
                                        transparent
                                        opacity={0.35}
                                        side={THREE.DoubleSide}
                                        depthWrite={false}
                                    />
                                </mesh>
                            );
                        })}

                        <Text
                            position={[0, 4.2 * CAMP_ZONE_SCALE, 0]}
                            fontSize={2 * CAMP_ZONE_SCALE}
                            color="white"
                            anchorX="center"
                            anchorY="middle"
                            outlineWidth={0.1 * CAMP_ZONE_SCALE}
                            outlineColor="black"
                        >
                            Camp {campId}
                        </Text>

                        <Text
                            position={[0, 2.0 * CAMP_ZONE_SCALE, 0]}
                            fontSize={1.5 * CAMP_ZONE_SCALE}
                            color={isOwned ? '#22c55e' : isNeutral ? '#64748b' : '#e11d48'}
                            anchorX="center"
                            anchorY="middle"
                            outlineWidth={0.08 * CAMP_ZONE_SCALE}
                            outlineColor="black"
                        >
                            {isOwned ? 'Your Camp' : isNeutral ? 'Neutral' : `Player ${campData.ownerId}`}
                        </Text>

                        {isBeingCaptured && (
                            <Billboard follow position={[0, 7.2 * CAMP_ZONE_SCALE, 0]}>
                                <group>
                                    <mesh>
                                        <planeGeometry args={[16 * CAMP_ZONE_SCALE, 1.5 * CAMP_ZONE_SCALE]} />
                                        <meshBasicMaterial color="#000000" transparent opacity={0.7} depthTest={false} />
                                    </mesh>
                                    <mesh position={[-(16 * CAMP_ZONE_SCALE * (1 - campData.captureProgress)) / 2, 0, 0.01]}>
                                        <planeGeometry args={[16 * CAMP_ZONE_SCALE * campData.captureProgress, 1.3 * CAMP_ZONE_SCALE]} />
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
