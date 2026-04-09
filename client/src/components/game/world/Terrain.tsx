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

export function Terrain({
    size = 1.12,
    y = -1,
    scale = 1,
}: {
    size?: number;
    y?: number;
    scale?: number;
}) {
    const map = useGameState(s => s.map);
    const meshRefs = useRef<Record<string, THREE.InstancedMesh | null>>({});

    const loaded = useGLTF(ALL_PATHS as unknown as string[]) as unknown as Array<{ scene: THREE.Object3D }>;

    const meshByName = useMemo(() => {
        const out: Record<string, MeshContent> = {};
        for (let i = 0; i < ALL_PATHS.length; i++) {
            out[UNIQUE_MESHES[i]] = extractMesh(loaded[i].scene);
        }
        return out;
    }, [loaded]);

    const placementsByMesh = useMemo(() => {
        const out: Record<string, PlacementEntry[]> = {};
        for (const meshName of UNIQUE_MESHES) {
            for (let b = 0; b < 4; b++) {
                out[`${meshName}_${b}`] = [];
            }
        }
        const tiles = map.tiles as PacketMapTile[] | undefined;
        if (!tiles || tiles.length === 0) return out;

        for (const tile of tiles) {
            const biome = tile.biome ?? 0;
            const key = `${tile.mesh}_${biome}`;
            if (out[key]) {
                out[key].push({ q: tile.q, r: tile.r, rotation: tile.rotation, level: tile.level ?? 0 });
            }
        }

        return out;
    }, [map.tiles]);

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

    useEffect(() => {
        const m = new THREE.Matrix4();
        const pos = new THREE.Vector3();
        const scl = new THREE.Vector3(scale, scale, scale);
        const rot = new THREE.Quaternion();

        for (const meshName of UNIQUE_MESHES) {
            for (let b = 0; b < 4; b++) {
                const key = `${meshName}_${b}`;
                const inst = meshRefs.current[key];
                const list = placementsByMesh[key];
                if (!inst || !list || list.length === 0) continue;
                inst.count = list.length;

                for (let i = 0; i < list.length; i++) {
                    const { q, r, rotation, level } = list[i];
                    const world = axialToWorld({ q, r }, size);
                    const tileY = y + (level * 0.5);
                    pos.set(world.x, tileY, world.z);
                    rot.setFromAxisAngle(
                        new THREE.Vector3(0, 1, 0),
                        -(rotation * Math.PI) / 3,
                    );
                    m.compose(pos, rot, scl);
                    inst.setMatrixAt(i, m);
                }
                inst.instanceMatrix.needsUpdate = true;
            }
        }
    }, [placementsByMesh, size, y, scale]);

    useEffect(() => {
        for (const meshName of UNIQUE_MESHES) {
            for (let b = 0; b < 4; b++) {
                const inst = meshRefs.current[`${meshName}_${b}`];
                if (!inst) continue;
                inst.castShadow = false;
                inst.receiveShadow = false;
            }
        }
    }, [placementsByMesh]);

    return (
        <group>
            {UNIQUE_MESHES.flatMap((meshName) => {
                if (meshName === 'hex_water') return null;
                const content = meshByName[meshName];
                
                const instancedMeshesForBiome = [];
                for (let b = 0; b < 4; b++) {
                    const key = `${meshName}_${b}`;
                    const list = placementsByMesh[key];
                    if (!list || list.length === 0) continue;
                    
                    const mat = materialsByNameAndBiome[key];
                    
                    instancedMeshesForBiome.push(
                        <instancedMesh
                            key={key}
                            ref={(el) => { meshRefs.current[key] = el; }}
                            args={[content.geometry, mat as any, 10000]}
                            frustumCulled={false}
                        />
                    );
                }
                return instancedMeshesForBiome;
            })}
        </group>
    );
}

useGLTF.preload(ALL_PATHS as unknown as string[]);
