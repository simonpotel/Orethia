import { useLayoutEffect, useRef, useMemo, memo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { EntityState } from '../network/client/message.types';
import { matrix, position, rotation, quaternion, scale } from './shared';
import type { ModelGroupProps, MeshData } from './model.types';

function ModelGroupComponent({ modelPath, entities }: ModelGroupProps) {
    // charge le modèle 3d depuis le fichier gltf
    const path = `/models/${modelPath}`;

    const { scene } = useGLTF(path, true, undefined, (error) => {
        console.error(`Failed to load model ${path}:`, error);
    });

    // extrait tous les meshes du modèle gltf (un modèle peut avoir plusieurs parties)
    const meshes = useMemo(() => {
        const result: MeshData[] = [];

        // parcourt tous les objets du modèle
        scene.traverse((obj) => {
            // si c'est un mesh, on le récupère
            if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                result.push({
                    geometry: mesh.geometry, // la géométrie (forme 3d)
                    material: mesh.material, // le matériau (couleurs, textures)
                });
            }
        });

        return result;
    }, [scene]);

    // références vers les instancedmesh pour pouvoir les mettre à jour
    const meshRefs = useRef<THREE.InstancedMesh[]>([]);
    // stocke les entités précédentes pour détecter les changements
    const prevEntitiesRef = useRef<EntityState[]>([]);

    // met à jour les positions/rotations de toutes les instances
    useLayoutEffect(() => {
        const entitiesCount = entities.length;
        if (entitiesCount === 0) return;

        const prevEntities = prevEntitiesRef.current;
        // vérifie si le nombre d'entités a changé
        let needsUpdate = prevEntities.length !== entitiesCount;

        // si le nombre est le même, vérifie si les positions ont changé
        if (!needsUpdate) {
            for (let i = 0; i < entitiesCount; i++) {
                const curr = entities[i];
                const prev = prevEntities[i];
                // compare chaque propriété pour détecter un changement
                if (
                    curr.x !== prev?.x ||
                    curr.y !== prev?.y ||
                    curr.z !== prev?.z ||
                    curr.rotY !== prev?.rotY ||
                    curr.scale !== prev?.scale
                ) {
                    needsUpdate = true;
                    break;
                }
            }
        }

        // si rien n'a changé, on évite le calcul inutile
        if (!needsUpdate) return;

        // sauvegarde les entités actuelles pour la prochaine comparaison
        prevEntitiesRef.current = entities;

        // met à jour chaque mesh du modèle
        meshRefs.current.forEach((mesh) => {
            if (!mesh) return;

            // calcule la matrice de transformation pour chaque instance
            for (let i = 0; i < entitiesCount; i++) {
                const e = entities[i];
                // définit la position dans l'espace 3d
                position.set(e.x, e.y, e.z);
                // définit la rotation (uniquement sur l'axe y)
                rotation.set(0, e.rotY, 0);
                // convertit la rotation en quaternion (format optimisé)
                quaternion.setFromEuler(rotation);
                // définit l'échelle (taille) uniforme
                scale.set(e.scale, e.scale, e.scale);
                // compose la matrice finale avec position + rotation + scale
                matrix.compose(position, quaternion, scale);
                // applique la matrice à cette instance spécifique
                mesh.setMatrixAt(i, matrix);
            }

            // indique au gpu que les matrices ont été modifiées
            mesh.instanceMatrix.needsUpdate = true;
            // recalcule la sphère englobante pour le frustum culling
            mesh.computeBoundingSphere();
        });
    }, [entities]);

    // si aucun mesh trouvé, ne rien afficher
    if (meshes.length === 0) return null;

    return (
        <group>
            {meshes.map((meshData, index) => (
                // crée un instancedmesh pour chaque partie du modèle
                <instancedMesh
                    key={index}
                    ref={(el) => {
                        // stocke la référence pour pouvoir mettre à jour plus tard
                        if (el) meshRefs.current[index] = el;
                    }}
                    // geometry, material, nombre d'instances
                    args={[meshData.geometry, meshData.material, entities.length]}
                    // active le frustum culling pour ne pas afficher ce qui est hors écran
                    frustumCulled={true}
                    // désactive la mise à jour automatique (on le fait manuellement)
                    matrixAutoUpdate={false}
                    // ombres simples
                    castShadow // projette des ombres
                    receiveShadow // reçoit des ombres
                />
            ))}
        </group>
    );
}

// mémorise le composant pour éviter les re-renders inutiles
export const ModelGroup = memo(ModelGroupComponent, (prev, next) => {
    // si le chemin du modèle change, on doit re-render
    if (prev.modelPath !== next.modelPath) return false;
    // si le nombre d'entités change, on doit re-render
    if (prev.entities.length !== next.entities.length) return false;

    // compare chaque entité pour détecter un changement
    for (let i = 0; i < prev.entities.length; i++) {
        const p = prev.entities[i];
        const n = next.entities[i];
        // vérifie si une propriété a changé
        if (
            p.id !== n.id ||
            p.x !== n.x ||
            p.y !== n.y ||
            p.z !== n.z ||
            p.rotY !== n.rotY ||
            p.scale !== n.scale
        ) {
            // si changement détecté, on doit re-render
            return false;
        }
    }

    // aucun changement détecté, on skip le re-render
    return true;
});
