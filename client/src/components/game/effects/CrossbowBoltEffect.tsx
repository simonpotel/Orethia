import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';
import { SoundManager } from '@/components/audio/SoundManager';

const BOLT_GEOMETRY = new THREE.ConeGeometry(0.18, 1.35, 8);
const TRAIL_GEOMETRY = new THREE.CylinderGeometry(1, 1, 1, 8);
const FLASH_GEOMETRY = new THREE.SphereGeometry(1, 12, 8);
const RING_GEOMETRY = new THREE.TorusGeometry(1, 0.06, 6, 18);
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const FORWARD_AXIS = new THREE.Vector3(0, 0, 1);
const placeDelta = new THREE.Vector3();

const ARROW_MIN_ZOOM = 5;
const ARROW_MAX_ZOOM = 60;
const ARROW_MAX_HEAR_DIST = 25;
const arrowRaycaster = new THREE.Raycaster();
const arrowGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const arrowTargetPoint = new THREE.Vector3();
const arrowScreenCenter = new THREE.Vector2(0, 0);

function placeAlong(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, thickness: number) {
    const delta = placeDelta.copy(to).sub(from);
    const length = delta.length();
    if (length < 0.01) {
        mesh.visible = false;
        return;
    }

    const direction = delta.multiplyScalar(1 / length);
    mesh.visible = true;
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP_AXIS, direction);
    mesh.scale.set(thickness, length, thickness);
}

export function CrossbowBoltEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const boltRef = useRef<THREE.Mesh>(null);
    const trailRef = useRef<THREE.Mesh>(null);
    const flashRef = useRef<THREE.Mesh>(null);
    const ringRef = useRef<THREE.Mesh>(null);
    const start = useMemo(() => new THREE.Vector3(effect.x, effect.y, effect.z), [effect.x, effect.y, effect.z]);
    const { camera } = useThree();

    useEffect(() => {
        const zoom = (camera as THREE.OrthographicCamera).zoom || 20;
        arrowRaycaster.setFromCamera(arrowScreenCenter, camera);
        arrowRaycaster.ray.intersectPlane(arrowGroundPlane, arrowTargetPoint);
        const dx = effect.x - arrowTargetPoint.x;
        const dz = effect.z - arrowTargetPoint.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist >= ARROW_MAX_HEAR_DIST) return;
        const zoomT = Math.max(0, Math.min(1, (zoom - ARROW_MIN_ZOOM) / (ARROW_MAX_ZOOM - ARROW_MIN_ZOOM)));
        const distFactor = 1 - dist / ARROW_MAX_HEAR_DIST;
        const volume = Math.min(1, zoomT * zoomT * distFactor * 1.2);
        if (volume > 0) SoundManager.playSound('arrow', volume);
    }, [camera, effect.x, effect.z]);
    const scratchEnd = useMemo(() => new THREE.Vector3(), []);
    const scratchPos = useMemo(() => new THREE.Vector3(), []);
    const scratchDir = useMemo(() => new THREE.Vector3(), []);
    const scratchTrailStart = useMemo(() => new THREE.Vector3(), []);

    const materials = useMemo(() => ({
        bolt: new THREE.MeshStandardMaterial({ color: '#4a2b12', emissive: '#f3b35a', emissiveIntensity: 0.8 }),
        trail: new THREE.MeshBasicMaterial({ color: '#ffd48a', transparent: true, opacity: 0.5, depthWrite: false }),
        flash: new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: 0.8, depthWrite: false }),
        ring: new THREE.MeshBasicMaterial({ color: '#ffb84d', transparent: true, opacity: 0.75, depthWrite: false }),
    }), []);

    useEffect(() => {
        return () => {
            materials.bolt.dispose();
            materials.trail.dispose();
            materials.flash.dispose();
            materials.ring.dispose();
        };
    }, [materials]);

    useFrame(() => {
        const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
        const end = targetEntity
            ? scratchEnd.set(targetEntity.x, targetEntity.y + 1.2, targetEntity.z)
            : scratchEnd.copy(start);
        const now = Date.now() / 1000;
        const progress = THREE.MathUtils.clamp((now - effect.startTime) / Math.max(0.01, effect.duration), 0, 1);
        const flight = 1 - Math.pow(1 - progress, 2);
        const pos = scratchPos.copy(start).lerp(end, flight);
        const direction = scratchDir.copy(end).sub(start);
        const distance = direction.length();

        if (distance > 0.01) {
            direction.multiplyScalar(1 / distance);
        }

        if (boltRef.current) {
            boltRef.current.visible = distance > 0.01;
            boltRef.current.position.copy(pos);
            boltRef.current.quaternion.setFromUnitVectors(UP_AXIS, direction);
            const boltScale = 1 + Math.sin(progress * Math.PI) * 0.25;
            boltRef.current.scale.set(boltScale, boltScale, boltScale);
        }

        if (trailRef.current) {
            scratchTrailStart.copy(start).lerp(pos, 0.28);
            placeAlong(trailRef.current, scratchTrailStart, pos, 0.045);
            materials.trail.opacity = Math.max(0, (1 - progress) * 0.55);
        }

        if (flashRef.current) {
            const kick = Math.sin(progress * Math.PI) * 0.35;
            flashRef.current.position.copy(start).addScaledVector(direction, -kick);
            const flashScale = 0.45 + progress * 1.8;
            flashRef.current.scale.set(flashScale, flashScale, flashScale);
            materials.flash.opacity = Math.max(0, Math.pow(1 - progress, 2) * 0.85);
        }

        if (ringRef.current) {
            ringRef.current.position.copy(start).addScaledVector(direction, 0.25);
            ringRef.current.quaternion.setFromUnitVectors(FORWARD_AXIS, direction);
            const ringScale = 0.35 + progress * 1.45;
            ringRef.current.scale.set(ringScale, ringScale, ringScale);
            materials.ring.opacity = Math.max(0, (1 - progress) * 0.75);
        }
    });

    return (
        <group>
            <mesh ref={trailRef} geometry={TRAIL_GEOMETRY} material={materials.trail} />
            <mesh ref={boltRef} geometry={BOLT_GEOMETRY} material={materials.bolt} />
            <mesh ref={flashRef} geometry={FLASH_GEOMETRY} material={materials.flash} />
            <mesh ref={ringRef} geometry={RING_GEOMETRY} material={materials.ring} />
        </group>
    );
}
