import { useEffect } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';

const MAP_MODEL_PATH = '/models/maps/1.glb';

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
