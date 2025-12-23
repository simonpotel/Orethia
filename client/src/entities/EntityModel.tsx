import { useRef, useEffect, useMemo } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';

import type { EntityState } from '../network/client/message.types';

export function EntityModel({ entity }: { entity: EntityState }) {
    const group = useRef<THREE.Group>(null);
    const modelPath = `/models/${entity.modelPath}`;
    const { scene, animations } = useGLTF(modelPath);
    const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
    const { actions, names } = useAnimations(animations, group);

    useEffect(() => {
        if (names.length === 0) return;

        let targetName = '';
        if (entity.animId === 1) {
            targetName = names.find(n => /run|gallop|walk|move/i.test(n)) || names[1] || names[0];
        } else {
            targetName = names.find(n => /idle|stand/i.test(n)) || names[0];
        }

        const action = actions[targetName];
        if (action) {
            action.reset().fadeIn(0.2).play();
            names.forEach(n => {
                if (n !== targetName) actions[n]?.fadeOut(0.2);
            });
        }
    }, [entity.animId, actions, names]);

    const position: [number, number, number] = [entity.x, entity.y, entity.z];
    const rotation: [number, number, number] = [0, entity.rotY, 0];

    return <primitive ref={group} object={clone} scale={entity.scale} position={position} rotation={rotation} />;
}
