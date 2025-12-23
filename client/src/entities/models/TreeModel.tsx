import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';

export function TreeModel({ position, rotation }: { position: [number, number, number], rotation: [number, number, number], animId: number }) {
    const { scene } = useGLTF('/models/Tree.glb');
    const clone = useMemo(() => scene.clone(), [scene]);
    return <primitive object={clone} scale={0.005} position={position} rotation={rotation} />;
}
