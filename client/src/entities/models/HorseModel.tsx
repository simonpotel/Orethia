import { useRef, useEffect, useMemo } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';

export function HorseModel({ position, rotation, animId }: { position: [number, number, number], rotation: [number, number, number], animId: number }) {
    const group = useRef<THREE.Group>(null);
    const { scene, animations } = useGLTF('/models/Horse.glb');
    const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
    const { actions, names } = useAnimations(animations, group);

    useEffect(() => {
        const runAnim = names.find(n => /run|gallop|walk/i.test(n)) || names[1] || names[0];
        const idleAnim = names.find(n => /idle/i.test(n)) || names[0];
        const targetName = animId === 1 ? runAnim : idleAnim;

        if (actions[targetName]) {
            actions[targetName]?.reset().fadeIn(0.2).play();
            names.forEach(n => {
                if (n !== targetName) actions[n]?.fadeOut(0.2);
            });
        }
    }, [animId, actions, names]);

    return <primitive ref={group} object={clone} scale={0.3} position={position} rotation={rotation} />;
}
