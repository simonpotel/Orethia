import { useGLTF, useTexture } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { axialToWorld } from '@/game/grid';
import { useGameState } from '@/hooks/useGameState';
import type { PacketMapTile } from '@/network/client/messageTypes';

const ROOT = '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Assets/gltf/tiles';

const MESH_TO_PATH: Record<string, string> = {
    hex_grass:              `${ROOT}/base/hex_grass.gltf`,
    hex_grass_bottom:       `${ROOT}/base/hex_grass_bottom.gltf`,
    hex_water:              `${ROOT}/base/hex_water.gltf`,
    hex_grass_sloped_low:   `${ROOT}/base/hex_grass_sloped_low.gltf`,
    hex_grass_sloped_high:  `${ROOT}/base/hex_grass_sloped_high.gltf`,
    hex_transition:         `${ROOT}/base/hex_transition.gltf`,
    hex_road_A:             `${ROOT}/roads/hex_road_A.gltf`,
    hex_road_A_sloped_low:  `${ROOT}/roads/hex_road_A_sloped_low.gltf`,
    hex_road_A_sloped_high: `${ROOT}/roads/hex_road_A_sloped_high.gltf`,
    hex_road_B:             `${ROOT}/roads/hex_road_B.gltf`,
    hex_road_C:             `${ROOT}/roads/hex_road_C.gltf`,
    hex_road_D:             `${ROOT}/roads/hex_road_D.gltf`,
    hex_road_E:             `${ROOT}/roads/hex_road_E.gltf`,
    hex_road_F:             `${ROOT}/roads/hex_road_F.gltf`,
    hex_road_G:             `${ROOT}/roads/hex_road_G.gltf`,
    hex_road_H:             `${ROOT}/roads/hex_road_H.gltf`,
    hex_road_I:             `${ROOT}/roads/hex_road_I.gltf`,
    hex_road_J:             `${ROOT}/roads/hex_road_J.gltf`,
    hex_road_K:             `${ROOT}/roads/hex_road_K.gltf`,
    hex_road_L:             `${ROOT}/roads/hex_road_L.gltf`,
    hex_road_M:             `${ROOT}/roads/hex_road_M.gltf`,
    hex_coast_A:            `${ROOT}/coast/waterless/hex_coast_A_waterless.gltf`,
    hex_coast_B:            `${ROOT}/coast/waterless/hex_coast_B_waterless.gltf`,
    hex_coast_C:            `${ROOT}/coast/waterless/hex_coast_C_waterless.gltf`,
    hex_coast_D:            `${ROOT}/coast/waterless/hex_coast_D_waterless.gltf`,
    hex_coast_E:            `${ROOT}/coast/waterless/hex_coast_E_waterless.gltf`,
    hex_river_A:            `${ROOT}/rivers/waterless/hex_river_A_waterless.gltf`,
    hex_river_A_curvy:      `${ROOT}/rivers/waterless/hex_river_A_curvy_waterless.gltf`,
    hex_river_B:            `${ROOT}/rivers/waterless/hex_river_B_waterless.gltf`,
    hex_river_C:            `${ROOT}/rivers/waterless/hex_river_C_waterless.gltf`,
    hex_river_D:            `${ROOT}/rivers/waterless/hex_river_D_waterless.gltf`,
    hex_river_E:            `${ROOT}/rivers/waterless/hex_river_E_waterless.gltf`,
    hex_river_F:            `${ROOT}/rivers/waterless/hex_river_F_waterless.gltf`,
    hex_river_G:            `${ROOT}/rivers/waterless/hex_river_G_waterless.gltf`,
    hex_river_H:            `${ROOT}/rivers/waterless/hex_river_H_waterless.gltf`,
    hex_river_I:            `${ROOT}/rivers/waterless/hex_river_I_waterless.gltf`,
    hex_river_J:            `${ROOT}/rivers/waterless/hex_river_J_waterless.gltf`,
    hex_river_K:            `${ROOT}/rivers/waterless/hex_river_K_waterless.gltf`,
    hex_river_L:            `${ROOT}/rivers/waterless/hex_river_L_waterless.gltf`,
    hex_river_crossing_A:   `${ROOT}/rivers/waterless/hex_river_crossing_A_waterless.gltf`,
    hex_river_crossing_B:   `${ROOT}/rivers/waterless/hex_river_crossing_B_waterless.gltf`,
};

const ALL_PATHS = Object.values(MESH_TO_PATH);
const UNIQUE_MESHES = Object.keys(MESH_TO_PATH);

// nombre max d'instances par mesh (doit être ≥ au nombre de tuiles du plus grand groupe)
const MAX_INSTANCES = 10000;

type MeshContent = { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] };

function extractMesh(scene: THREE.Object3D): MeshContent {
    let g: THREE.BufferGeometry | null = null;
    let m: THREE.Material | THREE.Material[] | null = null;
    scene.traverse((obj) => {
        if (g) return;
        const mesh = obj as THREE.Mesh;
        if ((mesh as any).isMesh && mesh.geometry) { g = mesh.geometry; m = mesh.material ?? null; }
    });
    if (!g || !m) {
        g = new THREE.CylinderGeometry(1, 1, 0.1, 6);
        m = new THREE.MeshStandardMaterial({ color: '#22c55e' });
    }
    return { geometry: g, material: m };
}

type PlacementEntry = { q: number; r: number; rotation: number; level: number };

// objets Three.js réutilisables pour éviter les allocations par tuile
const _mat4 = new THREE.Matrix4();
const _pos  = new THREE.Vector3();
const _scl  = new THREE.Vector3();
const _rot  = new THREE.Quaternion();
const _axis = new THREE.Vector3(0, 1, 0);

export function Terrain({
    size = 1.12,
    y = -1,
    scale = 1,
}: {
    size?: number;
    y?: number;
    scale?: number;
}) {
    const tiles = useGameState(s => s.map.tiles) as PacketMapTile[];
    const meshRefs = useRef<Record<string, THREE.InstancedMesh | null>>({});

    // stable ref pour les placements — pas de useMemo sur tiles pour éviter
    // la reconstruction complète à chaque batch progressif
    const placementsRef = useRef<Record<string, PlacementEntry[]>>({});
    // suivi du nombre de tuiles déjà traitées pour les mises à jour incrémentales
    const prevTileCountRef = useRef(0);

    const loaded = useGLTF(ALL_PATHS as unknown as string[]) as unknown as Array<{ scene: THREE.Object3D }>;

    const meshByName = useMemo(() => {
        const out: Record<string, MeshContent> = {};
        for (let i = 0; i < ALL_PATHS.length; i++) {
            out[UNIQUE_MESHES[i]] = extractMesh(loaded[i].scene);
        }
        return out;
    }, [loaded]);

    const texGroup = useTexture([
        '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Textures/hexagons_medieval.png',
        '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Textures/hexagons_medieval_Summer.png',
        '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Textures/hexagons_medieval_Fall.png',
        '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Textures/hexagons_medieval_Winter.png'
    ]);

    const materialsByNameAndBiome = useMemo(() => {
        texGroup.forEach(tex => {
            tex.flipY = false;
            tex.colorSpace = THREE.SRGBColorSpace;
        });
        const out: Record<string, THREE.Material> = {};
        for (const meshName of UNIQUE_MESHES) {
            const baseMat = meshByName[meshName].material;
            for (let b = 0; b < 4; b++) {
                const mat = (Array.isArray(baseMat) ? baseMat[0] : baseMat).clone() as THREE.MeshStandardMaterial;
                mat.map = texGroup[b];
                mat.needsUpdate = true;
                out[`${meshName}_${b}`] = mat;
            }
        }
        return out;
    }, [meshByName, texGroup]);

    // réinitialise les placements quand les tiles sont vidées (nouvelle map)
    useEffect(() => {
        if (!tiles || tiles.length === 0) {
            placementsRef.current = {};
            prevTileCountRef.current = 0;
            // cache les InstancedMesh
            for (const inst of Object.values(meshRefs.current)) {
                if (inst) inst.count = 0;
            }
        }
    }, [tiles?.length === 0]);

    // mise à jour incrémentale : ne traite que les nouvelles tuiles
    useEffect(() => {
        if (!tiles || tiles.length === 0) return;

        const prevCount = prevTileCountRef.current;
        const newTiles  = tiles.slice(prevCount);
        if (newTiles.length === 0) return;

        _scl.setScalar(scale);

        // ensemble des clés mesh+biome effectivement modifiées dans ce batch
        const dirtyKeys = new Set<string>();

        for (const tile of newTiles) {
            const biome = tile.biome ?? 0;
            const key   = `${tile.mesh}_${biome}`;
            if (!placementsRef.current[key]) placementsRef.current[key] = [];
            placementsRef.current[key].push({
                q: tile.q, r: tile.r,
                rotation: tile.rotation,
                level: tile.level ?? 0,
            });
            dirtyKeys.add(key);
        }

        prevTileCountRef.current = tiles.length;

        // ne met à jour que les InstancedMesh touchés par ce batch
        for (const key of dirtyKeys) {
            const inst = meshRefs.current[key];
            const list = placementsRef.current[key];
            if (!inst || !list) continue;

            inst.count = list.length;

            // rewrite uniquement les nouvelles instances (à partir de prevLen)
            const prevLen = list.length - newTiles.filter(t => `${t.mesh}_${t.biome ?? 0}` === key).length;
            for (let i = prevLen; i < list.length; i++) {
                const { q, r, rotation, level } = list[i];
                const world = axialToWorld({ q, r }, size);
                _pos.set(world.x, y + level * 0.5, world.z);
                _rot.setFromAxisAngle(_axis, -(rotation * Math.PI) / 3);
                _mat4.compose(_pos, _rot, _scl);
                inst.setMatrixAt(i, _mat4);
            }
            inst.instanceMatrix.needsUpdate = true;
        }
    }, [tiles, size, y, scale]);

    // construit la liste de rendu (ne change que si meshByName change, pas à chaque tile)
    const renderKeys = useMemo(() => {
        const keys: Array<{ meshName: string; key: string }> = [];
        for (const meshName of UNIQUE_MESHES) {
            if (meshName === 'hex_water') continue;
            for (let b = 0; b < 4; b++) {
                keys.push({ meshName, key: `${meshName}_${b}` });
            }
        }
        return keys;
    }, []);

    return (
        <group>
            {renderKeys.map(({ meshName, key }) => {
                const content = meshByName[meshName];
                const mat = materialsByNameAndBiome[key];
                return (
                    <instancedMesh
                        key={key}
                        ref={(el) => { meshRefs.current[key] = el; }}
                        args={[content.geometry, mat as any, MAX_INSTANCES]}
                        count={0}
                        frustumCulled={false}
                    />
                );
            })}
        </group>
    );
}

useGLTF.preload(ALL_PATHS as unknown as string[]);
