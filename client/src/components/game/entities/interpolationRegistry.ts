import * as THREE from 'three';
import type { RefObject } from 'react';
import type { EntityState } from '@/network/client/messageTypes';

export const LERP_ALPHA = 12.0;           // exponentiel : pos += (dest-pos) * (1 - e^(-alpha*dt))
export const SNAP_THRESHOLD_SQ = 0.01;
export const AUTH_SOFT_CORRECTION_SQ = 0.08 * 0.08;
export const AUTH_HARD_SNAP_SQ = 40.0 * 40.0;
export const AUTH_CORRECTION_SECONDS = 0.25;   // fenêtre de lissage plus longue
export const AUTH_CORRECTION_BLEND = 0.55;     // blend factor pour éviter les rebonds
export const MAX_VISUAL_DT = 1 / 15;           // cap à 15fps pour éviter troncature
export const MAX_VISUAL_SERVER_LEAD = 3.5;     // lead max avant recadrage (était 2.5)
export const MAX_IGNORED_LATENCY_LEAD_SQ = 2.5 * 2.5;
export const MAX_IGNORED_LATERAL_ERROR_SQ = 0.5 * 0.5;
export const HIGH_DENSITY_ENTITY_COUNT = 120;
export const HIGH_DENSITY_ACTIVE_ANIM_INTERVAL = 1 / 30;
export const HIGH_DENSITY_IDLE_ANIM_INTERVAL = 0.25;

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
    currentAnimName: string;
    animAccum: number;
    pendingAnim: boolean;
    pendingAnimId: number;
}

const registry = new Map<number, InterpEntry>();

// Cache the last known visual position of each entity so that when an entity
// transitions from static→animated (and is re-registered), we can initialise
// its interpolated position to where it was visually instead of snapping to
// the raw server position.
const lastKnownVisualPos = new Map<number, { x: number; y: number; z: number }>();

export function registerEntity(id: number, entry: InterpEntry): void {
    const cached = lastKnownVisualPos.get(id);
    if (cached) {
        entry.pos.set(cached.x, cached.y, cached.z);
        // Also seed the correction so any delta is smoothed out.
        entry.corrX = entry.entityRef.x - cached.x;
        entry.corrY = entry.entityRef.y - cached.y;
        entry.corrZ = entry.entityRef.z - cached.z;
    }
    registry.set(id, entry);
}

export function unregisterEntity(id: number): void {
    const entry = registry.get(id);
    if (entry) {
        lastKnownVisualPos.set(id, { x: entry.pos.x, y: entry.pos.y, z: entry.pos.z });
    }
    registry.delete(id);
}

export function evictVisualPosCache(id: number): void {
    lastKnownVisualPos.delete(id);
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
        currentAnimName: '',
        animAccum: 0,
        pendingAnim: false,
        pendingAnimId: entity.animId,
    };
}

function isDeathAnimName(animName: string): boolean {
    const lower = animName.toLowerCase();
    return lower.includes('die') || lower.includes('death');
}

function isIdleAnimName(animName: string): boolean {
    return animName.toLowerCase().includes('idle');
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
    e.currentAnimName = animName;
    e.animAccum = 0;
    const isDeathAnim = isDeathAnimName(animName);
    action.setLoop(isDeathAnim ? THREE.LoopOnce : THREE.LoopRepeat, isDeathAnim ? 1 : Infinity);
    action.clampWhenFinished = isDeathAnim;
    action.reset().fadeIn(0.2).play();
}

function triggerAnim(e: InterpEntry, animId: number): void {
    e.pendingAnim = true;
    e.pendingAnimId = animId;
}

function updateMixer(e: InterpEntry, dt: number, isMoving: boolean, highDensity: boolean): void {
    if (e.names.length === 0) return;
    if (!highDensity || e.pendingAnim || isDeathAnimName(e.currentAnimName)) {
        e.mixer.update(dt);
        return;
    }

    const interval = isMoving || !isIdleAnimName(e.currentAnimName)
        ? HIGH_DENSITY_ACTIVE_ANIM_INTERVAL
        : HIGH_DENSITY_IDLE_ANIM_INTERVAL;
    e.animAccum += dt;
    if (e.animAccum < interval) return;
    const mixerDt = e.animAccum;
    e.animAccum = 0;
    e.mixer.update(mixerDt);
}

function tickEntry(e: InterpEntry, dt: number, highDensity: boolean): void {
    const group = e.groupRef.current;
    if (!group) return;

    const frameDt = Math.min(dt, MAX_VISUAL_DT);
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
            let ignoreLatencyLead = false;
            const velSq = entity.velX * entity.velX + entity.velY * entity.velY + entity.velZ * entity.velZ;
            if (velSq > 0.000001) {
                const invSpeed = 1 / Math.sqrt(velSq);
                const dirX = entity.velX * invSpeed;
                const dirY = entity.velY * invSpeed;
                const dirZ = entity.velZ * invSpeed;
                const alongError = errX * dirX + errY * dirY + errZ * dirZ;
                const lateralSq = Math.max(0, errSq - alongError * alongError);
                ignoreLatencyLead = alongError < 0 &&
                    errSq <= MAX_IGNORED_LATENCY_LEAD_SQ &&
                    lateralSq <= MAX_IGNORED_LATERAL_ERROR_SQ;
            }

            if (ignoreLatencyLead) {
                e.corrX = 0; e.corrY = 0; e.corrZ = 0;
            } else if (errSq > AUTH_HARD_SNAP_SQ) {
                e.pos.set(ax, ay, az);
                e.corrX = 0; e.corrY = 0; e.corrZ = 0;
                e.arrived = false;
            } else if (errSq > AUTH_SOFT_CORRECTION_SQ) {
                // Blend doux vers la nouvelle erreur pour éviter les rebonds
                // quand le serveur envoie des packets rapprochés
                e.corrX = e.corrX + (errX - e.corrX) * AUTH_CORRECTION_BLEND;
                e.corrY = e.corrY + (errY - e.corrY) * AUTH_CORRECTION_BLEND;
                e.corrZ = e.corrZ + (errZ - e.corrZ) * AUTH_CORRECTION_BLEND;
            }
        }
    }

    if (!e.arrived) {
        if (isMoving) {
            const remainingX = entity.destX - e.pos.x;
            const remainingY = entity.destY - e.pos.y;
            const remainingZ = entity.destZ - e.pos.z;
            const stepX = entity.velX * frameDt;
            const stepY = entity.velY * frameDt;
            const stepZ = entity.velZ * frameDt;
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
            // LERP exponentiel frame-rate indépendant (plus doux qu'un facteur constant)
            const lerpT = 1 - Math.exp(-LERP_ALPHA * frameDt);
            const dx = entity.destX - e.pos.x;
            const dy = entity.destY - e.pos.y;
            const dz = entity.destZ - e.pos.z;
            const distSq = dx * dx + dy * dy + dz * dz;

            if (distSq > SNAP_THRESHOLD_SQ) {
                e.pos.x += dx * lerpT;
                e.pos.y += dy * lerpT;
                e.pos.z += dz * lerpT;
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

    if (isMoving) {
        const velSq = entity.velX * entity.velX + entity.velY * entity.velY + entity.velZ * entity.velZ;
        if (velSq > 0.000001) {
            const invSpeed = 1 / Math.sqrt(velSq);
            const dirX = entity.velX * invSpeed;
            const dirY = entity.velY * invSpeed;
            const dirZ = entity.velZ * invSpeed;
            const leadX = e.pos.x - entity.x;
            const leadY = e.pos.y - entity.y;
            const leadZ = e.pos.z - entity.z;
            const alongLead = leadX * dirX + leadY * dirY + leadZ * dirZ;

            if (alongLead > MAX_VISUAL_SERVER_LEAD) {
                e.pos.x = entity.x + dirX * MAX_VISUAL_SERVER_LEAD;
                e.pos.y = entity.y + dirY * MAX_VISUAL_SERVER_LEAD;
                e.pos.z = entity.z + dirZ * MAX_VISUAL_SERVER_LEAD;
                e.corrX = 0; e.corrY = 0; e.corrZ = 0;
            }
        }
    }

    const corrSq = e.corrX * e.corrX + e.corrY * e.corrY + e.corrZ * e.corrZ;
    if (corrSq > 0.000001) {
        const t = Math.min(1, frameDt / AUTH_CORRECTION_SECONDS);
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
        // Slerp exponentiel frame-rate indépendant pour la rotation
        const rotT = 1 - Math.exp(-LERP_ALPHA * frameDt);
        group.quaternion.slerp(e.quat, rotT);
    }

    const currentScale = group.scale.x;
    if (Math.abs(currentScale - entity.scale) > 0.001) {
        group.scale.setScalar(currentScale + (entity.scale - currentScale) * 0.1);
    }

    group.position.copy(e.pos);

    if (e.pendingAnim) applyPendingAnim(e);

    updateMixer(e, frameDt, isMoving, highDensity);
}

export function tickAll(dt: number): void {
    const highDensity = registry.size >= HIGH_DENSITY_ENTITY_COUNT;
    for (const [, entry] of registry) {
        tickEntry(entry, dt, highDensity);
    }
}
