import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { axialToWorld } from '@/game/grid';
import { useGameState } from '@/hooks/useGameState';
import type { PacketMapTile } from '@/network/client/messageTypes';

const ROOT = '/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Assets/gltf/tiles';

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
    hex_coast_A:            `${ROOT}/coast/hex_coast_A.gltf`,
    hex_coast_B:            `${ROOT}/coast/hex_coast_B.gltf`,
    hex_coast_C:            `${ROOT}/coast/hex_coast_C.gltf`,
    hex_coast_D:            `${ROOT}/coast/hex_coast_D.gltf`,
    hex_coast_E:            `${ROOT}/coast/hex_coast_E.gltf`,
    hex_river_A:            `${ROOT}/rivers/hex_river_A.gltf`,
    hex_river_A_curvy:      `${ROOT}/rivers/hex_river_A_curvy.gltf`,
    hex_river_B:            `${ROOT}/rivers/hex_river_B.gltf`,
    hex_river_C:            `${ROOT}/rivers/hex_river_C.gltf`,
    hex_river_D:            `${ROOT}/rivers/hex_river_D.gltf`,
    hex_river_E:            `${ROOT}/rivers/hex_river_E.gltf`,
    hex_river_F:            `${ROOT}/rivers/hex_river_F.gltf`,
    hex_river_G:            `${ROOT}/rivers/hex_river_G.gltf`,
    hex_river_H:            `${ROOT}/rivers/hex_river_H.gltf`,
    hex_river_I:            `${ROOT}/rivers/hex_river_I.gltf`,
    hex_river_J:            `${ROOT}/rivers/hex_river_J.gltf`,
    hex_river_K:            `${ROOT}/rivers/hex_river_K.gltf`,
    hex_river_L:            `${ROOT}/rivers/hex_river_L.gltf`,
    hex_river_crossing_A:   `${ROOT}/rivers/hex_river_crossing_A.gltf`,
    hex_river_crossing_B:   `${ROOT}/rivers/hex_river_crossing_B.gltf`,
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

const LARGE_MAP_CULL_DISTANCE = 58; // unités monde
const LARGE_MAP_MAX_VISIBLE_TILES = 3200;
const CAMERA_UPDATE_DISTANCE = 3.5; // évite de recalculer chaque frame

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
    const camera = useThree(s => s.camera);
    const [cameraXZ, setCameraXZ] = useState(() => new THREE.Vector2(camera.position.x, camera.position.z));
    const lastCameraXZ = useRef(new THREE.Vector2(camera.position.x, camera.position.z));

    useFrame(() => {
        const dx = camera.position.x - lastCameraXZ.current.x;
        const dz = camera.position.z - lastCameraXZ.current.y;
        if ((dx * dx + dz * dz) < CAMERA_UPDATE_DISTANCE * CAMERA_UPDATE_DISTANCE) return;
        lastCameraXZ.current.set(camera.position.x, camera.position.z);
        setCameraXZ(new THREE.Vector2(camera.position.x, camera.position.z));
    });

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
        for (const meshName of UNIQUE_MESHES) out[meshName] = [];
        const tiles = map.tiles as PacketMapTile[] | undefined;
        if (!tiles || tiles.length === 0) return out;

        const useCulling = map.radius >= 80;
        const maxDistSq = LARGE_MAP_CULL_DISTANCE * LARGE_MAP_CULL_DISTANCE;
        type Candidate = { meshName: string; q: number; r: number; rotation: number; level: number; distSq: number };
        const candidates: Candidate[] = [];

        for (const tile of tiles) {
            const meshName = tile.mesh;
            if (!out[meshName]) continue;

            if (useCulling) {
                const world = axialToWorld({ q: tile.q, r: tile.r }, size);
                const dx = world.x - cameraXZ.x;
                const dz = world.z - cameraXZ.y;
                const distSq = dx * dx + dz * dz;
                if (distSq > maxDistSq) continue;
                candidates.push({ meshName, q: tile.q, r: tile.r, rotation: tile.rotation, level: tile.level ?? 0, distSq });
                continue;
            }

            out[meshName].push({ q: tile.q, r: tile.r, rotation: tile.rotation, level: tile.level ?? 0 });
        }

        if (useCulling) {
            candidates.sort((a, b) => a.distSq - b.distSq);
            const keepCount = Math.min(candidates.length, LARGE_MAP_MAX_VISIBLE_TILES);
            for (let i = 0; i < keepCount; i++) {
                const c = candidates[i];
                out[c.meshName].push({ q: c.q, r: c.r, rotation: c.rotation, level: c.level });
            }
        }
        return out;
    }, [map.tiles, map.radius, size, cameraXZ]);

    useEffect(() => {
        const m = new THREE.Matrix4();
        const pos = new THREE.Vector3();
        const scl = new THREE.Vector3(scale, scale, scale);
        const rot = new THREE.Quaternion();

        for (const meshName of UNIQUE_MESHES) {
            const inst = meshRefs.current[meshName];
            const list = placementsByMesh[meshName];
            if (!inst || !list || list.length === 0) continue;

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
    }, [placementsByMesh, size, y, scale]);

    useEffect(() => {
        for (const meshName of UNIQUE_MESHES) {
            const inst = meshRefs.current[meshName];
            if (!inst) continue;
            inst.castShadow = false;
            inst.receiveShadow = false;
        }
    }, [placementsByMesh]);

    return (
        <group>
            {UNIQUE_MESHES.map((meshName) => {
                const list = placementsByMesh[meshName];
                if (!list || list.length === 0) return null;
                const content = meshByName[meshName];
                return (
                    <instancedMesh
                        key={meshName}
                        ref={(el) => { meshRefs.current[meshName] = el; }}
                        args={[content.geometry, content.material as any, list.length]}
                    />
                );
            })}
        </group>
    );
}

useGLTF.preload(ALL_PATHS as unknown as string[]);
