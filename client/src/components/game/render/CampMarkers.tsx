import { useEffect, useMemo } from 'react';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import {
    axialToWorld,
    DEFAULT_HEX_SIZE,
    CAMP_ZONE_SCALE,
    generateAxialCoords,
    getCampGroundY,
    HEX_OVERLAY_Y_ALIGN,
    snapWorldToHexCenter
} from '@/game/grid';
import { useGameState } from '@/hooks/useGameState';
import type { PacketMapTile } from '@/network/client/messageTypes';

const CAMP_ZONE_OFFSET_Y = 0.02;
const CAMP_TILE_INSET = 1.02;
const CAMP_FILL_OPACITY = 0.62;
const CAMP_ZONE_RADIUS_HEX = 1; // 7 tuiles: centre + 6 voisines

interface CampMarkersProps {
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    onCampClick: (campId: number) => void;
}

function buildCampTileGeometry(size: number): THREE.BufferGeometry {
    const geom = new THREE.CircleGeometry(size * CAMP_TILE_INSET, 6);
    geom.rotateX(-Math.PI / 2);
    geom.rotateY(HEX_OVERLAY_Y_ALIGN);
    return geom;
}

export function CampMarkers({ camps, selfPlayerId, onCampClick }: CampMarkersProps) {
    const campList = useMemo(() => Array.from(camps.entries()), [camps]);
    const mapTiles = useGameState((s) => s.map.tiles);
    const terrainBaseY = -1;
    const campYOffset = 0.06;
    const campAxialOffsets = useMemo(() => generateAxialCoords(CAMP_ZONE_RADIUS_HEX), []);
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

    useEffect(() => {
        return () => {
            campTileGeometry.dispose();
        };
    }, [campTileGeometry]);

    return (
        <group>
            {campList.map(([campId, campData]) => {
                const snapped = snapWorldToHexCenter(campData.x, campData.z, DEFAULT_HEX_SIZE);
                const groundY = getCampGroundY(snapped.x, snapped.z, mapTiles as PacketMapTile[] | undefined, terrainBaseY, campYOffset);
                const centerTile = tileByKey.get(`${snapped.axial.q},${snapped.axial.r}`);
                const centerLevel = centerTile?.level ?? 0;

                const isOwned = campData.ownerId === selfPlayerId;
                const isNeutral = campData.ownerId === 0;
                const color = isOwned ? '#22c55e' : isNeutral ? '#64748b' : '#e11d48';
                const isBeingCaptured = campData.captureProgress > 0;

                return (
                    <group key={campId} position={[snapped.x, groundY, snapped.z]}>
                        {campAxialOffsets.map((offset) => {
                            const aq = snapped.axial.q + offset.q;
                            const ar = snapped.axial.r + offset.r;
                            const local = axialToWorld(offset, DEFAULT_HEX_SIZE);
                            const t = tileByKey.get(`${aq},${ar}`);
                            const level = t?.level ?? centerLevel;
                            const localY = (level - centerLevel) * 0.5 + CAMP_ZONE_OFFSET_Y;
                            return (
                                <group
                                    key={`${offset.q},${offset.r}`}
                                    position={[local.x, localY, local.z]}
                                >
                                    <mesh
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
                                        <meshBasicMaterial
                                            color={color}
                                            transparent
                                            opacity={CAMP_FILL_OPACITY}
                                            depthWrite={false}
                                            depthTest
                                        />
                                    </mesh>
                                </group>
                            );
                        })}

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
