import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { EntityState } from '@/network/client/messageTypes';

interface SelectionIndicatorProps {
    entity: EntityState;
}

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

export function SelectionIndicator({ entity }: SelectionIndicatorProps) {
    const { scene } = useThree();
    const lineRef = useRef<THREE.LineSegments>(null);
    
    // Pour les objets statiques, on charge le modèle pour avoir ses dimensions
    const { scene: modelScene } = useGLTF(`/models/${entity.modelPath}`);
    
    // Calcule la boîte englobante de base du modèle (non transformé)
    const baseBox = useMemo(() => {
        const box = new THREE.Box3().setFromObject(modelScene);
        return box;
    }, [modelScene]);

    useFrame(() => {
        if (!lineRef.current || !lineRef.current.parent) return;

        // On réinitialise la boîte
        _box.makeEmpty();

        // 1. Tente de trouver le modèle réel animé dans la scène
        const target = scene.getObjectByName(`entity-${entity.id}`);
        
        if (target) {
            target.traverse(obj => {
                if ((obj as THREE.Mesh).isMesh) {
                    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
                        // Pour les modèles animés, on suit les os pour avoir la forme réelle
                        const skinned = obj as THREE.SkinnedMesh;
                        skinned.skeleton.bones.forEach(bone => {
                            _box.expandByPoint(bone.getWorldPosition(new THREE.Vector3()));
                        });
                    } else {
                        _box.expandByObject(obj);
                    }
                }
            });
        }

        // 2. Si non trouvé ou vide (ex: instances statiques), on utilise le modèle de base du GLTF
        if (_box.isEmpty() && !baseBox.isEmpty()) {
            // NOTE: baseBox est en local space du GLTF. On doit le transformer manuellement.
            const s = entity.scale / 6.4;
            const center = baseBox.getCenter(new THREE.Vector3()).multiplyScalar(s);
            const size = baseBox.getSize(new THREE.Vector3()).multiplyScalar(s);
            
            const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(entity.rotX, entity.rotY, entity.rotZ));
            const pos = new THREE.Vector3(entity.x, entity.y, entity.z).add(center.applyQuaternion(quat));
            
            // On construit une boîte autour de cette position orientée
            _box.setFromCenterAndSize(pos, size);
            // Note: C'est une approximation pour le fallback statique
        }

        if (!_box.isEmpty()) {
            _box.getSize(_size);
            _box.getCenter(_center);
            
            // Conversion World -> Local du parent (le groupe [0, 0.2, 0])
            lineRef.current.parent.worldToLocal(_center);
            
            lineRef.current.scale.set(_size.x + 0.2, _size.y + 0.2, _size.z + 0.2);
            lineRef.current.position.copy(_center);
            lineRef.current.rotation.set(0, 0, 0); // La boîte est déjà alignée aux axes mondiaux
            lineRef.current.visible = true;
        } else {
            lineRef.current.visible = false;
        }
    });

    return (
        <lineSegments ref={lineRef}>
            <edgesGeometry args={[new THREE.BoxGeometry(1, 1, 1)]} />
            <lineBasicMaterial color="#3b82f6" linewidth={2} />
        </lineSegments>
    );
}
