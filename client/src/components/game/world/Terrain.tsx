import { useGLTF, useTexture } from '@react-three/drei';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGameState } from '@/hooks/useGameState';
import type { PacketMapTile } from '@/network/client/messageTypes';
import { BIOMES } from '@/constants/biomes';

const SQRT3 = Math.sqrt(3);
const PI_OVER_3 = Math.PI / 3;

const ROOT = '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Assets/gltf/tiles';

const MESH_TO_PATH: Record<string, string> = {
    hex_grass:              `${ROOT}/base/hex_grass.gltf`,
    hex_water:              `${ROOT}/base/hex_water.gltf`,
    hex_grass_sloped_low:   `${ROOT}/base/hex_grass_sloped_low.gltf`,
    hex_grass_sloped_high:  `${ROOT}/base/hex_grass_sloped_high.gltf`,
    hex_road_A:             `${ROOT}/roads/hex_road_A.gltf`,
    hex_road_A_sloped_low:  `${ROOT}/roads/hex_road_A_sloped_low.gltf`,
    hex_road_A_sloped_high: `${ROOT}/roads/hex_road_A_sloped_high.gltf`,
    hex_road_B:             `${ROOT}/roads/hex_road_B.gltf`,
    hex_road_M:             `${ROOT}/roads/hex_road_M.gltf`,
    hex_coast_A:            `${ROOT}/coast/waterless/hex_coast_A_waterless.gltf`,
    hex_coast_B:            `${ROOT}/coast/waterless/hex_coast_B_waterless.gltf`,
    hex_coast_C:            `${ROOT}/coast/waterless/hex_coast_C_waterless.gltf`,
};

const ALL_PATHS = Object.values(MESH_TO_PATH);
const UNIQUE_MESHES = Object.keys(MESH_TO_PATH);
const MAX_INSTANCES = 50000;
const INSTANCE_CAPACITY_CHUNK = 256;
const INSTANCE_CAPACITY_HEADROOM = 1.15;

const _instMat  = new THREE.Matrix4();
const _finalMat = new THREE.Matrix4();
const _pos      = new THREE.Vector3();
const _scl      = new THREE.Vector3();
const _rot      = new THREE.Quaternion();
const _axis     = new THREE.Vector3(0, 1, 0);

type MeshData = { geometry: THREE.BufferGeometry; material: THREE.Material; matrixWorld: THREE.Matrix4 };
type RenderKey = { meshName: string; key: string; capacity: number };

function instanceCapacity(count: number): number {
    const wanted = Math.ceil(count * INSTANCE_CAPACITY_HEADROOM);
    return Math.min(MAX_INSTANCES, Math.max(1, Math.ceil(wanted / INSTANCE_CAPACITY_CHUNK) * INSTANCE_CAPACITY_CHUNK));
}

function extractFirstMesh(scene: THREE.Object3D): MeshData {
    let found: MeshData | null = null;
    scene.updateMatrixWorld(true);
    scene.traverse((obj) => {
        if (found) return;
        const m = obj as THREE.Mesh;
        if (m.isMesh) {
            found = {
                geometry: m.geometry,
                material: Array.isArray(m.material) ? m.material[0] : m.material,
                matrixWorld: m.matrixWorld.clone(),
            };
        }
    });
    return found ?? {
        geometry: new THREE.CylinderGeometry(1, 1, 0.1, 6),
        material: new THREE.MeshStandardMaterial({ color: '#22c55e' }),
        matrixWorld: new THREE.Matrix4(),
    };
}

export function Terrain({ size = 1.12, y = -1, scale = 1 }: { size?: number; y?: number; scale?: number }) {
    const tiles = useGameState(s => s.map.tiles) as PacketMapTile[];
    const meshRefs = useRef<Record<string, THREE.InstancedMesh | null>>({});
    const prevTileCountRef = useRef(0);
    const prevPropsRef = useRef({ size, y, scale });
    const prevCapacitySigRef = useRef('');

    const loaded = useGLTF(ALL_PATHS as unknown as string[]) as unknown as Array<{ scene: THREE.Object3D }>;

    const meshByName = useMemo(() => {
        const out: Record<string, MeshData> = {};
        for (let i = 0; i < ALL_PATHS.length; i++) out[UNIQUE_MESHES[i]] = extractFirstMesh(loaded[i].scene);
        return out;
    }, [loaded]);

    const texGroup = useTexture(BIOMES.map((biome) => biome.texturePath));

    const materialsByKey = useMemo(() => {
        texGroup.forEach(tex => { tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; });
        const out: Record<string, THREE.Material> = {};
        for (const name of UNIQUE_MESHES) {
            for (let b = 0; b < BIOMES.length; b++) {
                const mat = meshByName[name].material.clone() as THREE.MeshStandardMaterial;
                const biomeColor = new THREE.Color('#ffffff').lerp(new THREE.Color(BIOMES[b].color), 0.36);
                mat.map = texGroup[b];
                mat.color = biomeColor;
                mat.roughness = 0.74;
                mat.metalness = 0;
                mat.emissive = new THREE.Color(BIOMES[b].color).multiplyScalar(b === 3 ? 0.012 : 0.006);
                mat.emissiveIntensity = b === 2 ? 0.06 : 0.035;
                mat.needsUpdate = true;
                out[`${name}_${b}`] = mat;
            }
        }
        return out;
    }, [meshByName, texGroup]);

    const renderKeys = useMemo<RenderKey[]>(() => {
        const counts = new Map<string, number>();
        for (const tile of tiles) {
            if (tile.mesh === 'hex_water') continue;
            if (!MESH_TO_PATH[tile.mesh]) continue;
            const biome = Math.max(0, Math.min(BIOMES.length - 1, tile.biome ?? 0));
            const key = `${tile.mesh}_${biome}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        return Array.from(counts.entries()).map(([key, count]) => ({
            meshName: key.substring(0, key.lastIndexOf('_')),
            key,
            capacity: instanceCapacity(count),
        }));
    }, [tiles]);

    const capacitySignature = useMemo(() => (
        renderKeys.map(({ key, capacity }) => `${key}:${capacity}`).sort().join('|')
    ), [renderKeys]);

    useLayoutEffect(() => {
        const len = tiles?.length ?? 0;

        if (!tiles || len === 0) {
            prevTileCountRef.current = 0;
            for (const k in meshRefs.current) { const inst = meshRefs.current[k]; if (inst) { inst.count = 0; inst.visible = false; } }
            return;
        }

        const prev = prevPropsRef.current;
        if (prevCapacitySigRef.current !== capacitySignature) {
            prevCapacitySigRef.current = capacitySignature;
            prevTileCountRef.current = 0;
        }

        if (prev.size !== size || prev.y !== y || prev.scale !== scale || len < prevTileCountRef.current) {
            prevTileCountRef.current = 0;
            for (const k in meshRefs.current) { const inst = meshRefs.current[k]; if (inst) { inst.count = 0; inst.visible = false; } }
        }
        prevPropsRef.current = { size, y, scale };

        const startIdx = prevTileCountRef.current;
        if (startIdx >= len) return;

        _scl.setScalar(scale);

        // Single-pass bucket: group tile indices by key — O(N) instead of O(K×N)
        const buckets = new Map<string, number[]>();
        for (let i = 0; i < len; i++) {
            const t = tiles[i];
            if (t.mesh === 'hex_water') continue;
            if (!MESH_TO_PATH[t.mesh]) continue;
            const biome = Math.max(0, Math.min(BIOMES.length - 1, t.biome ?? 0));
            const key = t.mesh + '_' + biome;
            let arr = buckets.get(key);
            if (!arr) { arr = []; buckets.set(key, arr); }
            arr.push(i);
        }

        // Precompute size constants outside inner loop
        const sizeTimeSqrt3 = size * SQRT3;
        const sizeTime1_5 = size * 1.5;

        for (const [key, indices] of buckets) {
            const inst = meshRefs.current[key];
            if (!inst) continue;
            const meshName = key.substring(0, key.lastIndexOf('_'));
            const md = meshByName[meshName];
            if (!md) continue;
            const mw = md.matrixWorld;

            const count = indices.length;
            for (let j = 0; j < count; j++) {
                const t = tiles[indices[j]];
                // Inline axialToWorld — avoid object allocation per tile
                _pos.set(
                    sizeTimeSqrt3 * (t.q + t.r * 0.5),
                    y + (t.level ?? 0) * 0.5,
                    sizeTime1_5 * t.r,
                );
                _rot.setFromAxisAngle(_axis, -(t.rotation * PI_OVER_3));
                _instMat.compose(_pos, _rot, _scl);
                _finalMat.copy(_instMat).multiply(mw);
                inst.setMatrixAt(j, _finalMat);
            }

            inst.count = count;
            inst.visible = count > 0;
            inst.instanceMatrix.needsUpdate = true;
            inst.computeBoundingSphere();
        }

        prevTileCountRef.current = len;
    }, [tiles, meshByName, size, y, scale, capacitySignature]);

    return (
        <group>
            {renderKeys.map(({ meshName, key, capacity }) => (
                <instancedMesh
                    key={`${key}_${capacity}`}
                    ref={(el) => { meshRefs.current[key] = el; }}
                    args={[meshByName[meshName].geometry, materialsByKey[key] as any, capacity]}
                    count={0}
                    visible={false}
                    frustumCulled={false}
                    matrixAutoUpdate={false}
                    receiveShadow
                />
            ))}
        </group>
    );
}

useGLTF.preload(ALL_PATHS as unknown as string[]);
