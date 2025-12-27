import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';

// props pour le composant principal qui affiche tous les modèles
export interface ModelsProps {
    entities: Map<number, EntityState>;
    onSelect?: (id: number) => void;
}

// props pour un groupe de modèles (toutes les entités qui partagent le même modèle)
export interface ModelGroupProps {
    modelPath: string; // chemin vers le fichier 3d (ex: "grass.glb")
    entities: EntityState[]; // tableau des entités à afficher
    onSelect?: (id: number) => void;
}

// structure pour stocker les données d'un mesh extrait du gltf
export interface MeshData {
    geometry: THREE.BufferGeometry; // la forme 3d
    material: THREE.Material | THREE.Material[]; // le(s) matériau(x)
}

