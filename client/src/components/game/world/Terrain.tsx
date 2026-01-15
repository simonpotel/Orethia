import { useGLTF } from '@react-three/drei';
import { useEffect } from 'react';
import * as THREE from 'three';

const MAP_MODEL_PATH = '/models/maps/1.glb';

export function Terrain() {
    const { scene } = useGLTF(MAP_MODEL_PATH);

    // active receiveShadow sur tous les meshes du terrain
    useEffect(() => {
        scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                obj.receiveShadow = true;
            }
        });
    }, [scene]);

    return <primitive object={scene} position={[0, -1, 0]} scale={1} />;
}

useGLTF.preload(MAP_MODEL_PATH);
