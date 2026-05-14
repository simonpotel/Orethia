import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';

// constantes pour l'interpolation
const LERP_FACTOR = 0.15;
const SNAP_THRESHOLD_SQ = 0.01;
const AUTH_JUMP_SNAP_SQ = 0.12 * 0.12;

interface InterpolationOptions {
    entity: EntityState;
    groupRef: React.RefObject<THREE.Group | null>;
    onArrival?: (animId: number) => void;
    onAnimChange?: (animId: number) => void;
    applyScale?: boolean;
}

// hook d'interpolation pour les entités animées
// gère le dead reckoning, l'interpolation de position/rotation/scale
export function useEntityInterpolation({ entity, groupRef, onArrival, onAnimChange, applyScale = true }: InterpolationOptions) {
    const pos = useRef(new THREE.Vector3(entity.x, entity.y, entity.z));
    const quat = useRef(new THREE.Quaternion());
    const euler = useRef(new THREE.Euler());
    const lastDest = useRef({ x: entity.destX, y: entity.destY, z: entity.destZ });
    const lastAuth = useRef({ x: entity.x, y: entity.y, z: entity.z });
    const lastAnimId = useRef(entity.animId);
    const arrived = useRef(false);

    useFrame((_, dt) => {
        const group = groupRef.current;
        if (!group) return;

        // détection du changement d'animation (car entity est muté in-place, react ne le voit pas)
        if (entity.animId !== lastAnimId.current) {
            lastAnimId.current = entity.animId;
            if (onAnimChange) onAnimChange(entity.animId);
        }

        // détecte un nouveau mouvement (changement de destination)
        if (entity.destX !== lastDest.current.x || entity.destY !== lastDest.current.y || entity.destZ !== lastDest.current.z) {
            lastDest.current.x = entity.destX;
            lastDest.current.y = entity.destY;
            lastDest.current.z = entity.destZ;
            pos.current.set(entity.x, entity.y, entity.z);
            lastAuth.current = { x: entity.x, y: entity.y, z: entity.z };
            arrived.current = false;
            if (onAnimChange && entity.animId >= 0) {
                onAnimChange(entity.animId);
            }
        }

        {
            const ax = entity.x;
            const ay = entity.y;
            const az = entity.z;
            const dax = ax - lastAuth.current.x;
            const day = ay - lastAuth.current.y;
            const daz = az - lastAuth.current.z;
            const authStepSq = dax * dax + day * day + daz * daz;
            lastAuth.current = { x: ax, y: ay, z: az };
            if (authStepSq > AUTH_JUMP_SNAP_SQ) {
                pos.current.set(ax, ay, az);
            }
        }

        // interpolation de position
        const isMoving = entity.velX !== 0 || entity.velY !== 0 || entity.velZ !== 0;

        if (isMoving || !arrived.current) {
            if (isMoving) {
                const remainingX = entity.destX - pos.current.x;
                const remainingY = entity.destY - pos.current.y;
                const remainingZ = entity.destZ - pos.current.z;
                const stepX = entity.velX * dt;
                const stepY = entity.velY * dt;
                const stepZ = entity.velZ * dt;
                const remainingSq = remainingX * remainingX + remainingY * remainingY + remainingZ * remainingZ;
                const stepSq = stepX * stepX + stepY * stepY + stepZ * stepZ;

                if (stepSq >= remainingSq) {
                    pos.current.set(entity.destX, entity.destY, entity.destZ);
                    if (!arrived.current && onArrival && entity.finalAnimId >= 0) {
                        arrived.current = true;
                        lastAnimId.current = entity.finalAnimId;
                        onArrival(entity.finalAnimId);
                    }
                } else {
                    // dead reckoning basé sur la vélocité
                    pos.current.x += stepX;
                    pos.current.y += stepY;
                    pos.current.z += stepZ;
                }
            } else {
                // lerp vers la destination
                const dx = entity.destX - pos.current.x;
                const dy = entity.destY - pos.current.y;
                const dz = entity.destZ - pos.current.z;
                const distSq = dx * dx + dy * dy + dz * dz;

                if (distSq > SNAP_THRESHOLD_SQ) {
                    pos.current.x += dx * LERP_FACTOR;
                    pos.current.y += dy * LERP_FACTOR;
                    pos.current.z += dz * LERP_FACTOR;
                } else if (distSq > 0.0001) {
                    pos.current.set(entity.destX, entity.destY, entity.destZ);
                    if (!arrived.current && onArrival && entity.finalAnimId >= 0) {
                        arrived.current = true;
                        lastAnimId.current = entity.finalAnimId;
                        onArrival(entity.finalAnimId);
                    }
                } else {
                    arrived.current = true;
                }
            }
        }

        // interpolation de rotation (slerp)
        euler.current.set(entity.rotX, entity.rotY, entity.rotZ);
        quat.current.setFromEuler(euler.current);

        if (group.quaternion.angleTo(quat.current) > 0.01) {
            group.quaternion.slerp(quat.current, LERP_FACTOR);
        }

        // interpolation de scale
        if (applyScale) {
            const currentScale = group.scale.x;
            if (Math.abs(currentScale - entity.scale) > 0.001) {
                const s = THREE.MathUtils.lerp(currentScale, entity.scale, 0.1);
                group.scale.setScalar(s);
            }
        }

        // application de la position calculée
        group.position.copy(pos.current);
    });
}
