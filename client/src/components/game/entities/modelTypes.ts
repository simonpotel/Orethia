import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';

// props pour le composant principal qui affiche tous les modèles
export interface ModelsProps {
    entities: Map<number, EntityState>;
    onSelect?: (id: number, shiftKey: boolean) => void;
}

// props pour un groupe de modèles (toutes les entités qui partagent le même modèle)
export interface ModelGroupProps {
    modelPath: string;
    entities: EntityState[];
    onSelect?: (id: number, shiftKey: boolean) => void;
    onMeshCount?: (modelPath: string, count: number) => void;
}

export interface MeshData {
    name: string;
    geometry: THREE.BufferGeometry;
    material: THREE.Material | THREE.Material[];
    matrixWorld: THREE.Matrix4;
}

