import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';

export function PinkFlowerCorailModel({ position, rotation }: { position: [number, number, number], rotation: [number, number, number], animId: number }) {
    const { scene } = useGLTF('/models/PinkFlowerCorail.glb');
    const clone = useMemo(() => scene.clone(), [scene]);
    return <primitive object={clone} scale={0.2} position={position} rotation={rotation} />;
}
