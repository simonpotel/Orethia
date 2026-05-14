import { useEffect, useMemo } from 'react';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
    axialToWorld,
    DEFAULT_HEX_SIZE,
    CAMP_ZONE_SCALE,
    getCampGroundY,
    HEX_OVERLAY_Y_ALIGN,
    snapWorldToHexCenter
} from '@/game/grid';
import { useGameState } from '@/hooks/useGameState';
import type { EntityState, PacketMapTile } from '@/network/client/messageTypes';
import type { CampState } from '@/store/stateTypes';

const CAMP_ZONE_OFFSET_Y = 0.02;
const CAMP_TILE_INSET = 1.0;
const CAMP_ASSET_ZONE_MARGIN_HEX = 2;
const CAMP_CLICK_RADIUS = DEFAULT_HEX_SIZE * 3.6;
const REGION_TILE_Y = 0.002;
const OWNER_TILE_Y = 0.004;
const SELECTED_TILE_Y = 0.006;
const HIT_OVERLAY_Y = 1.6; // hit mesh invisible posé bien au-dessus du terrain/arbres pour fiabilité du clic
const OWNER_TILE_SCALE = 0.72;
const SELECTED_TILE_SCALE = 0.9;
const LABEL_Y = 6.3 * CAMP_ZONE_SCALE;
const HEX_NEIGHBOR_DIRS = [
    { q: 1, r: -1 },
    { q: 1, r: 0 },
    { q: 0, r: 1 },
    { q: -1, r: 1 },
    { q: -1, r: 0 },
    { q: 0, r: -1 },
] as const;

interface CampMarkersProps {
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    onCampClick: (campId: number) => void;
    terrainEnabled: boolean;
}

// table de correspondance campId -> region (couleur + état de contrôle).
// permet de teinter visuellement les tuiles d'un camp aux couleurs de sa region.
type RegionLookup = Map<number, { color: string; controllingPlayerId: number; regionId: number }>;

function ownerTone(ownerId: number, selfPlayerId: number | null) {
    if (ownerId === 0) {
        return {
            fill: '#94a3b8',
            ring: '#cbd5e1',
            text: '#e2e8f0',
        };
    }
    if (ownerId === selfPlayerId) {
        return {
            fill: '#4ade80',
            ring: '#bbf7d0',
            text: '#dcfce7',
        };
    }
    return {
        fill: '#fb7185',
        ring: '#fecdd3',
        text: '#ffe4e6',
    };
}

function buildCampTileGeometry(size: number): THREE.BufferGeometry {
    const geom = new THREE.CircleGeometry(size * CAMP_TILE_INSET, 6);
    geom.rotateX(-Math.PI / 2);
    geom.rotateY(HEX_OVERLAY_Y_ALIGN);
    return geom;
}

function axialKey(q: number, r: number): string {
    return `${q},${r}`;
}

function parseAxialKey(key: string): { q: number; r: number } {
    const [q, r] = key.split(',').map((v) => Number(v));
    return { q, r };
}

function expandAxialCells(seed: Set<string>, margin: number): Set<string> {
    const out = new Set<string>(seed);
    let frontier = new Set<string>(seed);
    for (let step = 0; step < margin; step++) {
        const next = new Set<string>();
        for (const key of frontier) {
            const { q, r } = parseAxialKey(key);
            for (const d of HEX_NEIGHBOR_DIRS) {
                const nk = axialKey(q + d.q, r + d.r);
                if (!out.has(nk)) {
                    out.add(nk);
                    next.add(nk);
                }
            }
        }
        frontier = next;
        if (frontier.size === 0) break;
    }
    return out;
}

type CampGeometry = {
    campId: number;
    campData: CampMarkersProps['camps'] extends Map<number, infer V> ? V : never;
    snapped: ReturnType<typeof snapWorldToHexCenter>;
    groundY: number;
    localCellList: Array<{ q: number; r: number; localX: number; localZ: number; localY: number }>;
};

export function CampMarkers({ camps, selfPlayerId, onCampClick, terrainEnabled }: CampMarkersProps) {
    const campList = useMemo(() => Array.from(camps.entries()), [camps]);
    const mapTiles = useGameState((s) => s.map.tiles);
    const entities = useGameState((s) => s.entities) as Map<number, EntityState>;
    const regions = useGameState((s) => s.regions);
    const lobbyPlayers = useGameState((s) => s.multiplayer.players);
    const selectedCampId = useGameState((s) => s.selectedCampId);

    const playerNameById = useMemo(() => {
        const out = new Map<number, string>();
        for (const player of lobbyPlayers) out.set(player.id, player.pseudo);
        return out;
    }, [lobbyPlayers]);

    // construit la table campId -> info region. recalculée seulement quand les regions changent.
    const regionByCampId = useMemo<RegionLookup>(() => {
        const out: RegionLookup = new Map();
        regions.forEach((region, regionId) => {
            const r = Math.round(Math.min(1, Math.max(0, region.colorR)) * 255);
            const g = Math.round(Math.min(1, Math.max(0, region.colorG)) * 255);
            const b = Math.round(Math.min(1, Math.max(0, region.colorB)) * 255);
            const color = `rgb(${r}, ${g}, ${b})`;
            for (const campId of region.campIds) {
                out.set(campId, { color, controllingPlayerId: region.controllingPlayerId, regionId });
            }
        });
        return out;
    }, [regions]);
    const terrainBaseY = -1;
    const campYOffset = 0.06;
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

    // Heavy geometry computation memoized — only reruns when camps/tiles/entities change,
    // not on every React render caused by time or lighting updates.
    const campGeometries = useMemo<CampGeometry[]>(() => {
        return campList.map(([campId, campData]) => {
            const snapped = snapWorldToHexCenter(campData.x, campData.z, DEFAULT_HEX_SIZE);
            const groundY = getCampGroundY(snapped.x, snapped.z, mapTiles as PacketMapTile[] | undefined, terrainBaseY, campYOffset);
            const centerTile = tileByKey.get(`${snapped.axial.q},${snapped.axial.r}`);
            const centerLevel = centerTile?.level ?? 0;

            const seedCells = new Set<string>([axialKey(snapped.axial.q, snapped.axial.r)]);
            for (const id of campData.otherIds) {
                const ent = entities.get(id);
                if (!ent) continue;
                const a = snapWorldToHexCenter(ent.x, ent.z, DEFAULT_HEX_SIZE).axial;
                seedCells.add(axialKey(a.q, a.r));
            }
            const zoneCells = expandAxialCells(seedCells, CAMP_ASSET_ZONE_MARGIN_HEX);

            const localCellList: Array<{ q: number; r: number; localX: number; localZ: number; localY: number }> = [];
            for (const key of zoneCells) {
                const cell = parseAxialKey(key);
                const localAxial = { q: cell.q - snapped.axial.q, r: cell.r - snapped.axial.r };
                const local = axialToWorld(localAxial, DEFAULT_HEX_SIZE);
                const tile = tileByKey.get(key);
                const level = tile?.level ?? centerLevel;
                const localY = (level - centerLevel) * 0.5 + CAMP_ZONE_OFFSET_Y;
                localCellList.push({ q: cell.q, r: cell.r, localX: local.x, localZ: local.z, localY });
            }

            return { campId, campData, snapped, groundY, localCellList };
        });
    }, [campList, mapTiles, tileByKey, entities]);

    useEffect(() => {
        return () => {
            campTileGeometry.dispose();
        };
    }, [campTileGeometry]);

    return (
        <group>
            {campGeometries.map(({ campId, campData, snapped, groundY, localCellList }) => {
                const isOwned = campData.ownerId === selfPlayerId;
                const isNeutral = campData.ownerId === 0;
                const isSelected = selectedCampId === campId;
                const ownerStyle = ownerTone(campData.ownerId, selfPlayerId);
                const ownerColor = ownerStyle.fill;
                const isBeingCaptured = campData.captureProgress > 0;
                // info region pour ce camp : sert au tint des tuiles et au halo "region contrôlée"
                const regionInfo = regionByCampId.get(campId);
                const tileColor = regionInfo?.color ?? ownerColor;
                // si l'intégralité de la region est contrôlée, on accentue l'opacité du tint
                const regionFullyOwned = regionInfo && regionInfo.controllingPlayerId !== 0;
                const regionOpacity = isSelected ? 0.45 : regionFullyOwned ? 0.38 : 0.28;
                const ownerOpacity = isSelected ? 0.82 : isOwned ? 0.7 : isNeutral ? 0.5 : 0.66;
                const ownerName = campData.ownerId === 0
                    ? 'NEUTRAL'
                    : (playerNameById.get(campData.ownerId) ?? `PLAYER ${campData.ownerId}`).toUpperCase();
                const campLabel = `${campData.campType === 1 ? 'PORT' : 'CAMP'} #${campId}`;

                return (
                    <group key={campId} position={[snapped.x, groundY, snapped.z]}>
                        {/* Hit area centrale large: rend le clic fiable quel que soit l'angle caméra. */}
                        <mesh
                            geometry={campTileGeometry}
                            position={[0, HIT_OVERLAY_Y, 0]}
                            scale={[CAMP_CLICK_RADIUS, CAMP_CLICK_RADIUS, CAMP_CLICK_RADIUS]}
                            renderOrder={50}
                            onPointerDown={(e) => {
                                e.stopPropagation();
                                onCampClick(campId);
                            }}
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
                                color={ownerColor}
                                transparent
                                opacity={0.001}
                                depthWrite={false}
                                depthTest={false}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        {localCellList.map((cell) => {
                            return (
                                <group key={`hit-${cell.q},${cell.r}`}>
                                    {/* Hit mesh invisible posé haut: capture le clic même si un arbre cache la zone visible. */}
                                    <mesh
                                        geometry={campTileGeometry}
                                        position={[cell.localX, HIT_OVERLAY_Y, cell.localZ]}
                                        renderOrder={50}
                                        onPointerDown={(e) => {
                                            e.stopPropagation();
                                            onCampClick(campId);
                                        }}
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
                                            color={ownerColor}
                                            transparent
                                            opacity={0.001}
                                            depthWrite={false}
                                            depthTest={false}
                                            side={THREE.DoubleSide}
                                        />
                                    </mesh>

                                    {terrainEnabled && (
                                        <>
                                            <mesh
                                                geometry={campTileGeometry}
                                                position={[cell.localX, cell.localY + REGION_TILE_Y, cell.localZ]}
                                            >
                                                <meshBasicMaterial
                                                    color={tileColor}
                                                    transparent
                                                    opacity={regionOpacity}
                                                    depthWrite={false}
                                                    depthTest={false}
                                                    side={THREE.DoubleSide}
                                                />
                                            </mesh>

                                            <mesh
                                                geometry={campTileGeometry}
                                                position={[cell.localX, cell.localY + OWNER_TILE_Y, cell.localZ]}
                                                scale={[OWNER_TILE_SCALE, OWNER_TILE_SCALE, OWNER_TILE_SCALE]}
                                            >
                                                <meshBasicMaterial
                                                    color={ownerColor}
                                                    transparent
                                                    opacity={ownerOpacity}
                                                    depthWrite={false}
                                                    depthTest={false}
                                                    side={THREE.DoubleSide}
                                                />
                                            </mesh>

                                            {isSelected && (
                                                <mesh
                                                    geometry={campTileGeometry}
                                                    position={[cell.localX, cell.localY + SELECTED_TILE_Y, cell.localZ]}
                                                    scale={[SELECTED_TILE_SCALE, SELECTED_TILE_SCALE, SELECTED_TILE_SCALE]}
                                                >
                                                    <meshBasicMaterial
                                                        color={ownerStyle.ring}
                                                        transparent
                                                        opacity={0.16}
                                                        depthWrite={false}
                                                        depthTest={false}
                                                        side={THREE.DoubleSide}
                                                    />
                                                </mesh>
                                            )}
                                        </>
                                    )}
                                </group>
                            );
                        })}

                        <Billboard follow position={[0, LABEL_Y, 0]}>
                            <group>
                                <mesh position={[0, 0.12, -0.04]}>
                                    <planeGeometry args={[8.4, 2.55]} />
                                    <meshBasicMaterial color="#081114" transparent opacity={0.56} depthWrite={false} depthTest={false} />
                                </mesh>
                                <Text
                                    position={[0, 0.45, 0]}
                                    fontSize={0.72}
                                    color={ownerStyle.text}
                                    letterSpacing={0.08}
                                    outlineWidth={0.045}
                                    outlineColor="#081114"
                                    anchorX="center"
                                    anchorY="middle"
                                >
                                    {ownerName}
                                </Text>
                                <Text
                                    position={[0, -0.32, 0]}
                                    fontSize={0.46}
                                    color={tileColor}
                                    letterSpacing={0.12}
                                    outlineWidth={0.035}
                                    outlineColor="#081114"
                                    anchorX="center"
                                    anchorY="middle"
                                >
                                    {campLabel}
                                </Text>
                            </group>
                        </Billboard>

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
