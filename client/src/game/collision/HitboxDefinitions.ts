import * as THREE from 'three';
import type { Hurtbox, Hitbox } from './CollisionTypes';

export const HitboxDefinitions: Record<string, { hurtboxes: Hurtbox[], hitboxes: Record<number, Hitbox[]> }> = {
    "Characters/Viking.glb": {
        hurtboxes: [
            {
                id: 1, // Body
                shape: { type: 'capsule', start: new THREE.Vector3(0, 2, 0), end: new THREE.Vector3(0, 10, 0), radius: 3 },
                localOffset: new THREE.Vector3(0, 0, 0),
                damageMultiplier: 1.0,
                active: true
            },
            {
                id: 2, // Head
                shape: { type: 'sphere', center: new THREE.Vector3(0, 12, 0), radius: 2.5 },
                localOffset: new THREE.Vector3(0, 0, 0),
                damageMultiplier: 2.0,
                active: true
            }
        ],
        hitboxes: {
            6: [ // ANIM_STANDING_MELEE_COMBO_ATTACK_V2_VIKING
                {
                    id: 101,
                    ownerId: 0, // Assigned at runtime
                    shape: { type: 'sphere', center: new THREE.Vector3(0, 8, 8), radius: 5 },
                    localOffset: new THREE.Vector3(0, 0, 0),
                    damage: 15,
                    active: true,
                    tag: 'sword'
                }
            ]
        }
    }
};
