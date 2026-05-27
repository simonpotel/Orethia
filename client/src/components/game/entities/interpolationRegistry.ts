import * as THREE from 'three';
import type { RefObject } from 'react';
import type { EntityState } from '@/network/client/messageTypes';

export const LERP_FACTOR = 0.25;
export const SNAP_THRESHOLD_SQ = 0.01;
export const AUTH_SOFT_CORRECTION_SQ = 0.05 * 0.05;
export const AUTH_HARD_SNAP_SQ = 8.0 * 8.0;
export const AUTH_CORRECTION_SECONDS = 0.05;

export interface InterpEntry {
    entityRef: EntityState;
    groupRef: RefObject<THREE.Group | null>;
    mixer: THREE.AnimationMixer;
    actions: Record<string, THREE.AnimationAction>;
    names: string[];
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    euler: THREE.Euler;
    lastDestX: number;
    lastDestY: number;
    lastDestZ: number;
    lastVelX: number;
    lastVelY: number;
    lastVelZ: number;
    lastAuthX: number;
    lastAuthY: number;
    lastAuthZ: number;
    lastAnimId: number;
    arrived: boolean;
    corrX: number;
    corrY: number;
    corrZ: number;
    currentAction: THREE.AnimationAction | null;
    pendingAnim: boolean;
    pendingAnimId: number;
}

const registry = new Map<number, InterpEntry>();

export function registerEntity(id: number, entry: InterpEntry): void {
    registry.set(id, entry);
}

export function unregisterEntity(id: number): void {
    registry.delete(id);
}

export function createEntry(
    entity: EntityState,
    groupRef: RefObject<THREE.Group | null>,
    mixer: THREE.AnimationMixer,
    actions: Record<string, THREE.AnimationAction>,
    names: string[],
): InterpEntry {
    return {
        entityRef: entity,
        groupRef,
        mixer,
        actions,
        names,
        pos: new THREE.Vector3(entity.x, entity.y, entity.z),
        quat: new THREE.Quaternion(),
        euler: new THREE.Euler(),
        lastDestX: entity.destX,
        lastDestY: entity.destY,
        lastDestZ: entity.destZ,
        lastVelX: entity.velX,
        lastVelY: entity.velY,
        lastVelZ: entity.velZ,
        lastAuthX: entity.x,
        lastAuthY: entity.y,
        lastAuthZ: entity.z,
        lastAnimId: entity.animId,
        arrived: false,
        corrX: 0,
        corrY: 0,
        corrZ: 0,
        currentAction: null,
        pendingAnim: false,
        pendingAnimId: entity.animId,
    };
}

function applyPendingAnim(e: InterpEntry): void {
    e.pendingAnim = false;
    const id = e.pendingAnimId;
    if (e.names.length === 0 || id < 0) return;
    const animName = e.names[id] ?? e.names[0];
    const action = e.actions[animName];
    if (!action || action === e.currentAction) return;
    e.currentAction?.fadeOut(0.2);
    e.currentAction = action;
    const isDeathAnim = animName.toLowerCase().includes('die') || animName.toLowerCase().includes('death');
    action.setLoop(isDeathAnim ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = isDeathAnim;
    action.reset().fadeIn(0.2).play();
}

function triggerAnim(e: InterpEntry, animId: number): void {
    e.pendingAnim = true;
    e.pendingAnimId = animId;
}

function tickEntry(e: InterpEntry, dt: number): void {
    const group = e.groupRef.current;
    if (!group) return;

    const entity = e.entityRef;
    const isMoving = entity.velX !== 0 || entity.velY !== 0 || entity.velZ !== 0;

    const destChanged = entity.destX !== e.lastDestX ||
        entity.destY !== e.lastDestY ||
        entity.destZ !== e.lastDestZ;
    const velocityChanged = entity.velX !== e.lastVelX ||
        entity.velY !== e.lastVelY ||
        entity.velZ !== e.lastVelZ;

    if (destChanged || velocityChanged) {
        e.lastDestX = entity.destX;
        e.lastDestY = entity.destY;
        e.lastDestZ = entity.destZ;
        e.lastVelX = entity.velX;
        e.lastVelY = entity.velY;
        e.lastVelZ = entity.velZ;
        e.arrived = false;
        if (entity.animId >= 0) {
            e.lastAnimId = entity.animId;
            triggerAnim(e, entity.animId);
        }
    }

    const staleMoveAnimAfterArrival = e.arrived && isMoving && entity.animId !== entity.finalAnimId;
    if (!staleMoveAnimAfterArrival && entity.animId !== e.lastAnimId) {
        e.lastAnimId = entity.animId;
        triggerAnim(e, entity.animId);
    }

    {
        const ax = entity.x;
        const ay = entity.y;
        const az = entity.z;
        const dax = ax - e.lastAuthX;
        const day = ay - e.lastAuthY;
        const daz = az - e.lastAuthZ;
        e.lastAuthX = ax;
        e.lastAuthY = ay;
        e.lastAuthZ = az;

        const authStepSq = dax * dax + day * day + daz * daz;
        if (authStepSq > 0.0) {
            const errX = ax - e.pos.x;
            const errY = ay - e.pos.y;
            const errZ = az - e.pos.z;
            const errSq = errX * errX + errY * errY + errZ * errZ;

            if (errSq > AUTH_HARD_SNAP_SQ) {
                e.pos.set(ax, ay, az);
                e.corrX = 0; e.corrY = 0; e.corrZ = 0;
                e.arrived = false;
            } else if (errSq > AUTH_SOFT_CORRECTION_SQ) {
                e.corrX = errX;
                e.corrY = errY;
                e.corrZ = errZ;
            }
        }
    }

    if (!e.arrived) {
        if (isMoving) {
            const remainingX = entity.destX - e.pos.x;
            const remainingY = entity.destY - e.pos.y;
            const remainingZ = entity.destZ - e.pos.z;
            const stepX = entity.velX * dt;
            const stepY = entity.velY * dt;
            const stepZ = entity.velZ * dt;
            const remainingSq = remainingX * remainingX + remainingY * remainingY + remainingZ * remainingZ;
            const stepSq = stepX * stepX + stepY * stepY + stepZ * stepZ;

            if (stepSq >= remainingSq) {
                e.pos.set(entity.destX, entity.destY, entity.destZ);
                if (entity.finalAnimId >= 0) {
                    e.arrived = true;
                    e.lastAnimId = entity.finalAnimId;
                    triggerAnim(e, entity.finalAnimId);
                }
            } else {
                e.pos.x += stepX;
                e.pos.y += stepY;
                e.pos.z += stepZ;
            }
        } else {
            const dx = entity.destX - e.pos.x;
            const dy = entity.destY - e.pos.y;
            const dz = entity.destZ - e.pos.z;
            const distSq = dx * dx + dy * dy + dz * dz;

            if (distSq > SNAP_THRESHOLD_SQ) {
                e.pos.x += dx * LERP_FACTOR;
                e.pos.y += dy * LERP_FACTOR;
                e.pos.z += dz * LERP_FACTOR;
            } else if (distSq > 0.0001) {
                e.pos.set(entity.destX, entity.destY, entity.destZ);
                if (entity.finalAnimId >= 0) {
                    e.arrived = true;
                    e.lastAnimId = entity.finalAnimId;
                    triggerAnim(e, entity.finalAnimId);
                }
            } else {
                e.arrived = true;
            }
        }
    }

    const corrSq = e.corrX * e.corrX + e.corrY * e.corrY + e.corrZ * e.corrZ;
    if (corrSq > 0.000001) {
        const t = Math.min(1, dt / AUTH_CORRECTION_SECONDS);
        e.pos.x += e.corrX * t;
        e.pos.y += e.corrY * t;
        e.pos.z += e.corrZ * t;
        e.corrX *= (1 - t);
        e.corrY *= (1 - t);
        e.corrZ *= (1 - t);
    }

    e.euler.set(entity.rotX, entity.rotY, entity.rotZ);
    e.quat.setFromEuler(e.euler);
    if (group.quaternion.angleTo(e.quat) > 0.01) {
        group.quaternion.slerp(e.quat, LERP_FACTOR);
    }

    const currentScale = group.scale.x;
    if (Math.abs(currentScale - entity.scale) > 0.001) {
        group.scale.setScalar(currentScale + (entity.scale - currentScale) * 0.1);
    }

    group.position.copy(e.pos);

    if (e.pendingAnim) applyPendingAnim(e);

    e.mixer.update(dt);
}

export function tickAll(dt: number): void {
    for (const [, entry] of registry) {
        tickEntry(entry, dt);
    }
}
