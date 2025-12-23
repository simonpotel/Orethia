import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';

export function GrassModel({ position, rotation }: { position: [number, number, number], rotation: [number, number, number], animId: number }) {
    const { scene } = useGLTF('/models/Grass.glb');
    const clone = useMemo(() => scene.clone(), [scene]);
    return <primitive object={clone} scale={1} position={position} rotation={rotation} />;
}
