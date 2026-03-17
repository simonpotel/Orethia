import * as THREE from 'three';

export type CollisionShape = 
    | { type: 'sphere', center: THREE.Vector3, radius: number }
    | { type: 'aabb', min: THREE.Vector3, max: THREE.Vector3 }
    | { type: 'capsule', start: THREE.Vector3, end: THREE.Vector3, radius: number };

export interface Hurtbox {
    id: number;
    shape: CollisionShape;
    localOffset: THREE.Vector3;
    damageMultiplier: number;
    active: boolean;
}

export interface Hitbox {
    id: number;
    ownerId: number;
    shape: CollisionShape;
    localOffset: THREE.Vector3;
    damage: number;
    active: boolean;
    tag?: string;
}
