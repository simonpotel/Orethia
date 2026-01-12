import { useEffect } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';

const MAP_MODEL_PATH = '/models/Low Poly Modular Terrain Pack/Terrain_Assets/Meshes/GLB/Islands/CPT/LOD/H/CPT_Island_H_a_01_LOD.glb';

export function Terrain() {
    const { scene } = useGLTF(MAP_MODEL_PATH);

    useEffect(() => {
        scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
    }, [scene]);

    return <primitive object={scene} position={[0, -1, 0]} scale={1} />;
}

// préchargement du modèle
useGLTF.preload(MAP_MODEL_PATH);
