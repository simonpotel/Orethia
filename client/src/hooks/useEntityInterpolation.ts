import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';

interface UseEntityInterpolationOptions {
    entity: EntityState;
    groupRef: React.RefObject<THREE.Group | null>;
    onArrival?: (arrivalAnimId: number) => void;
}

export function useEntityInterpolation({ entity, groupRef, onArrival }: UseEntityInterpolationOptions) {
    const localPos = useRef(new THREE.Vector3(entity.x, entity.y, entity.z));
    const targetQuat = useRef(new THREE.Quaternion());
    const targetEuler = useRef(new THREE.Euler());
    const serverPos = useRef(new THREE.Vector3());
    const entityRef = useRef(entity);
    const hasArrivedRef = useRef(false);
    entityRef.current = entity;

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        const e = entityRef.current;
        serverPos.current.set(e.x, e.y, e.z);

        if (e.velX !== 0 || e.velY !== 0 || e.velZ !== 0) {
            hasArrivedRef.current = false;

            // dead reckoning
            localPos.current.x += e.velX * delta;
            localPos.current.y += e.velY * delta;
            localPos.current.z += e.velZ * delta;

            // server reconciliation si drift > seuil
            const drift = localPos.current.distanceTo(serverPos.current);
            if (drift > 0.5) {
                const strength = Math.min(drift * 0.02, 0.15);
                localPos.current.lerp(serverPos.current, strength);
            }

            // snap à destination si proche
            const dx = e.destX - localPos.current.x;
            const dz = e.destZ - localPos.current.z;
            if (dx * dx + dz * dz < 0.2) {
                localPos.current.set(e.destX, e.destY, e.destZ);
                if (!hasArrivedRef.current && e.finalAnimId >= 0 && onArrival) {
                    hasArrivedRef.current = true;
                    onArrival(e.finalAnimId);
                }
            }
        } else {
            // idle: correction douce si éloigné
            const drift = localPos.current.distanceTo(serverPos.current);
            if (drift > 0.1) {
                localPos.current.lerp(serverPos.current, 0.1);
            }
        }

        groupRef.current.position.copy(localPos.current);

        // rotation interpolation (slerp)
        targetEuler.current.set(e.rotX, e.rotY, e.rotZ);
        targetQuat.current.setFromEuler(targetEuler.current);
        groupRef.current.quaternion.slerp(targetQuat.current, 0.15);

        // scale interpolation
        const s = groupRef.current.scale.x;
        if (Math.abs(s - e.scale) > 0.001) {
            const newScale = THREE.MathUtils.lerp(s, e.scale, 0.1);
            groupRef.current.scale.set(newScale, newScale, newScale);
        }
    });
}
