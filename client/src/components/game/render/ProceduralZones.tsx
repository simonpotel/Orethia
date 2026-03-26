import { useMemo } from 'react';
import * as THREE from 'three';



const ZONE_PALETTE = [
    new THREE.Color(0x3a7bd5),  // bleu roi
    new THREE.Color(0x2ecc71),  // vert émeraude
    new THREE.Color(0xe74c3c),  // rouge carmin
    new THREE.Color(0xf39c12),  // or ambré
    new THREE.Color(0x9b59b6),  // violet améthyste
    new THREE.Color(0x1abc9c),  // turquoise
];

const MAP_RADIUS = 165;
const GRID_RESOLUTION = 180;

function buildVoronoiGrid(campPositions: { x: number; z: number }[]): Float32Array {
    const zones = new Float32Array(GRID_RESOLUTION * GRID_RESOLUTION);

    const step = (MAP_RADIUS * 2) / GRID_RESOLUTION;
    const origin = -MAP_RADIUS;

    for (let row = 0; row < GRID_RESOLUTION; row++) {
        for (let col = 0; col < GRID_RESOLUTION; col++) {
            const wx = origin + col * step;
            const wz = origin + row * step;

            let minDist = Infinity;
            let nearest = 0;
            for (let c = 0; c < campPositions.length; c++) {
                const dx = wx - campPositions[c].x;
                const dz = wz - campPositions[c].z;
                const dist = dx * dx + dz * dz;
                if (dist < minDist) {
                    minDist = dist;
                    nearest = c;
                }
            }
            zones[row * GRID_RESOLUTION + col] = nearest;
        }
    }
    return zones;
}

function isBorderCell(zones: Float32Array, row: number, col: number): boolean {
    const cur = zones[row * GRID_RESOLUTION + col];
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
        const nr = row + dr, nc = col + dc;
        if (nr < 0 || nr >= GRID_RESOLUTION || nc < 0 || nc >= GRID_RESOLUTION) continue;
        if (zones[nr * GRID_RESOLUTION + nc] !== cur) return true;
    }
    return false;
}

function isInsideMap(row: number, col: number): boolean {
    const step = (MAP_RADIUS * 2) / GRID_RESOLUTION;
    const origin = -MAP_RADIUS;
    const wx = origin + col * step;
    const wz = origin + row * step;
    return wx * wx + wz * wz <= MAP_RADIUS * MAP_RADIUS;
}

interface ZoneGeometries {
    fillGeometries: { geo: THREE.BufferGeometry; color: THREE.Color }[];
    borderGeometry: THREE.BufferGeometry;
}

function buildZoneGeometries(
    zones: Float32Array,
    campCount: number
): ZoneGeometries {
    const step = (MAP_RADIUS * 2) / GRID_RESOLUTION;
    const origin = -MAP_RADIUS;
    const Y_FILL = 0.12;
    const Y_BORDER = 0.18;

    const fillVertLists: number[][] = Array.from({ length: campCount }, () => []);

    const borderVerts: number[] = [];

    for (let row = 0; row < GRID_RESOLUTION; row++) {
        for (let col = 0; col < GRID_RESOLUTION; col++) {
            if (!isInsideMap(row, col)) continue;

            const zoneIdx = zones[row * GRID_RESOLUTION + col];
            const wx = origin + col * step;
            const wz = origin + row * step;
            const hs = step / 2;

            const verts = fillVertLists[zoneIdx];
            verts.push(wx - hs, Y_FILL, wz - hs);
            verts.push(wx + hs, Y_FILL, wz - hs);
            verts.push(wx + hs, Y_FILL, wz + hs);
            verts.push(wx - hs, Y_FILL, wz - hs);
            verts.push(wx + hs, Y_FILL, wz + hs);
            verts.push(wx - hs, Y_FILL, wz + hs);

            if (isBorderCell(zones, row, col)) {
                const corners = [
                    [wx - hs, Y_BORDER, wz - hs],
                    [wx + hs, Y_BORDER, wz - hs],
                    [wx + hs, Y_BORDER, wz + hs],
                    [wx - hs, Y_BORDER, wz + hs],
                    [wx - hs, Y_BORDER, wz - hs],
                ];
                for (let i = 0; i < 4; i++) {
                    borderVerts.push(...corners[i], ...corners[i + 1]);
                }
            }
        }
    }

    const fillGeometries: { geo: THREE.BufferGeometry; color: THREE.Color }[] = [];
    for (let z = 0; z < campCount; z++) {
        if (fillVertLists[z].length === 0) continue;
        const arr = new Float32Array(fillVertLists[z]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        geo.computeVertexNormals();
        fillGeometries.push({ geo, color: ZONE_PALETTE[z % ZONE_PALETTE.length] });
    }

    const borderGeo = new THREE.BufferGeometry();
    if (borderVerts.length > 0) {
        borderGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(borderVerts), 3));
    }

    return { fillGeometries, borderGeometry: borderGeo };
}

interface ProceduralZonesProps {
    seed: number;
    campPositions: { x: number; z: number }[];
}

export function ProceduralZones({ seed, campPositions }: ProceduralZonesProps) {
    const { fillGeometries, borderGeometry } = useMemo(() => {
        if (campPositions.length === 0) return { fillGeometries: [], borderGeometry: new THREE.BufferGeometry() };
        const zones = buildVoronoiGrid(campPositions);
        return buildZoneGeometries(zones, campPositions.length);
    }, [seed, campPositions]);

    if (fillGeometries.length === 0) return null;

    return (
        <group>
            {/* Zones colorées translucides */}
            {fillGeometries.map(({ geo, color }, i) => (
                <mesh key={i} geometry={geo} renderOrder={-1}>
                    <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.18}
                        depthWrite={false}
                        side={THREE.DoubleSide}
                    />
                </mesh>
            ))}

            {/* Lignes de frontière entre zones */}
            {borderGeometry.getAttribute('position') && (
                <lineSegments geometry={borderGeometry} renderOrder={0}>
                    <lineBasicMaterial
                        color={0xffffff}
                        transparent
                        opacity={0.4}
                        linewidth={1}
                        depthWrite={false}
                    />
                </lineSegments>
            )}
        </group>
    );
}
