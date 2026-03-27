import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { axialToWorld, generateAxialCoords } from '@/game/grid';

const TILE_PATH = '/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Assets/gltf/tiles/base/hex_grass.gltf';

export function Terrain({
    radius = 20,
    size = 1,
    y = -1,
    scale = 1,
}: {
    radius?: number;
    size?: number;
    y?: number;
    scale?: number;
}) {
    const { scene } = useGLTF(TILE_PATH);
    const instRef = useRef<THREE.InstancedMesh>(null);

    const { geometry, material } = useMemo(() => {
        let foundGeom: THREE.BufferGeometry | null = null;
        let foundMat: THREE.Material | THREE.Material[] | null = null;
        scene.traverse((obj) => {
            if (foundGeom) return;
            const mesh = obj as THREE.Mesh;
            if ((mesh as any).isMesh && mesh.geometry) {
                foundGeom = mesh.geometry;
                foundMat = mesh.material ?? null;
            }
        });
        if (!foundGeom || !foundMat) {
            foundGeom = new THREE.CylinderGeometry(1, 1, 0.1, 6);
            foundMat = new THREE.MeshStandardMaterial({ color: '#22c55e' });
        }
        return { geometry: foundGeom, material: foundMat };
    }, [scene]);

    const coords = useMemo(() => generateAxialCoords(radius), [radius]);

    useEffect(() => {
        const inst = instRef.current;
        if (!inst) return;

        const m = new THREE.Matrix4();
        const rot = new THREE.Quaternion();
        const scl = new THREE.Vector3(scale, scale, scale);
        const pos = new THREE.Vector3();

        for (let i = 0; i < coords.length; i++) {
            const { x, z } = axialToWorld(coords[i], size);
            pos.set(x, y, z);
            m.compose(pos, rot, scl);
            inst.setMatrixAt(i, m);
        }
        inst.instanceMatrix.needsUpdate = true;
    }, [coords, size, y, scale]);

    useEffect(() => {
        const inst = instRef.current;
        if (!inst) return;
        inst.castShadow = false;
        inst.receiveShadow = true;
    }, []);

    return (
        <instancedMesh
            ref={instRef}
            args={[geometry, material as any, coords.length]}
            receiveShadow
        />
    );
}

useGLTF.preload(TILE_PATH);

