import { useGLTF } from '@react-three/drei';

const MAP_MODEL_PATH = '/models/maps/1.glb';

export function Terrain() {
    const { scene } = useGLTF(MAP_MODEL_PATH);
    return <primitive object={scene} position={[0, -1, 0]} scale={1} />;
}

useGLTF.preload(MAP_MODEL_PATH);

