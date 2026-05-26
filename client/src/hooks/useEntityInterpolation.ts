import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';

const LERP_FACTOR = 0.15;
const SNAP_THRESHOLD_SQ = 0.01;
const AUTH_SOFT_CORRECTION_SQ = 0.05 * 0.05;
const AUTH_HARD_SNAP_SQ = 8.0 * 8.0;
const AUTH_CORRECTION_SECONDS = 0.16;
const MAX_IGNORED_LATENCY_LEAD_SQ = 2.0 * 2.0;
const MAX_IGNORED_LATERAL_ERROR_SQ = 0.35 * 0.35;

interface InterpolationOptions {
    entity: EntityState;
    groupRef: React.RefObject<THREE.Group | null>;
    onArrival?: (animId: number) => void;
    onAnimChange?: (animId: number) => void;
    applyScale?: boolean;
}

export function useEntityInterpolation({ entity, groupRef, onArrival, onAnimChange, applyScale = true }: InterpolationOptions) {
    const pos = useRef(new THREE.Vector3(entity.x, entity.y, entity.z));
    const quat = useRef(new THREE.Quaternion());
    const euler = useRef(new THREE.Euler());
    const lastDest = useRef({ x: entity.destX, y: entity.destY, z: entity.destZ });
    const lastVelocity = useRef({ x: entity.velX, y: entity.velY, z: entity.velZ });
    const lastAuth = useRef({ x: entity.x, y: entity.y, z: entity.z });
    const lastAnimId = useRef(entity.animId);
    const arrived = useRef(false);
    const correction = useRef(new THREE.Vector3());

    useFrame((_, dt) => {
        const group = groupRef.current;
        if (!group) return;

        const isMoving = entity.velX !== 0 || entity.velY !== 0 || entity.velZ !== 0;
        const destChanged = entity.destX !== lastDest.current.x ||
            entity.destY !== lastDest.current.y ||
            entity.destZ !== lastDest.current.z;
        const velocityChanged = entity.velX !== lastVelocity.current.x ||
            entity.velY !== lastVelocity.current.y ||
            entity.velZ !== lastVelocity.current.z;

        if (destChanged || velocityChanged) {
            lastDest.current.x = entity.destX;
            lastDest.current.y = entity.destY;
            lastDest.current.z = entity.destZ;
            lastVelocity.current.x = entity.velX;
            lastVelocity.current.y = entity.velY;
            lastVelocity.current.z = entity.velZ;
            arrived.current = false;
            if (onAnimChange && entity.animId >= 0) {
                lastAnimId.current = entity.animId;
                onAnimChange(entity.animId);
            }
        }

        // Entity objects are mutated in place, so React may not see animation changes.
        // After a predicted arrival, keep the final anim until a fresh movement packet arrives.
        const staleMoveAnimAfterArrival = arrived.current && isMoving && entity.animId !== entity.finalAnimId;
        if (!staleMoveAnimAfterArrival && entity.animId !== lastAnimId.current) {
            lastAnimId.current = entity.animId;
            if (onAnimChange) onAnimChange(entity.animId);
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

            if (authStepSq > 0.0) {
                const errX = ax - pos.current.x;
                const errY = ay - pos.current.y;
                const errZ = az - pos.current.z;
                const errSq = errX * errX + errY * errY + errZ * errZ;
                let ignoreLatencyLead = false;
                const velSq = entity.velX * entity.velX + entity.velY * entity.velY + entity.velZ * entity.velZ;
                if (velSq > 0.000001) {
                    const invSpeed = 1 / Math.sqrt(velSq);
                    const dirX = entity.velX * invSpeed;
                    const dirY = entity.velY * invSpeed;
                    const dirZ = entity.velZ * invSpeed;
                    const alongError = errX * dirX + errY * dirY + errZ * dirZ;
                    const lateralSq = Math.max(0, errSq - alongError * alongError);
                    const visualIsOnlyAheadOfServer = alongError < 0 &&
                        errSq <= MAX_IGNORED_LATENCY_LEAD_SQ &&
                        lateralSq <= MAX_IGNORED_LATERAL_ERROR_SQ;

                    if (visualIsOnlyAheadOfServer) {
                        ignoreLatencyLead = true;
                    }
                }

                if (ignoreLatencyLead) {
                    correction.current.set(0, 0, 0);
                } else if (errSq > AUTH_HARD_SNAP_SQ) {
                    pos.current.set(ax, ay, az);
                    correction.current.set(0, 0, 0);
                    arrived.current = false;
                } else if (errSq > AUTH_SOFT_CORRECTION_SQ) {
                    correction.current.set(errX, errY, errZ);
                }
            }
        }

        if (!arrived.current) {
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
                    pos.current.x += stepX;
                    pos.current.y += stepY;
                    pos.current.z += stepZ;
                }
            } else {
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

        if (correction.current.lengthSq() > 0.000001) {
            const t = Math.min(1, dt / AUTH_CORRECTION_SECONDS);
            pos.current.x += correction.current.x * t;
            pos.current.y += correction.current.y * t;
            pos.current.z += correction.current.z * t;
            correction.current.multiplyScalar(1 - t);
        }

        euler.current.set(entity.rotX, entity.rotY, entity.rotZ);
        quat.current.setFromEuler(euler.current);

        if (group.quaternion.angleTo(quat.current) > 0.01) {
            group.quaternion.slerp(quat.current, LERP_FACTOR);
        }

        if (applyScale) {
            const currentScale = group.scale.x;
            if (Math.abs(currentScale - entity.scale) > 0.001) {
                const s = THREE.MathUtils.lerp(currentScale, entity.scale, 0.1);
                group.scale.setScalar(s);
            }
        }

        group.position.copy(pos.current);
    });
}
