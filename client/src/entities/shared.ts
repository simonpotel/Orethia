import * as THREE from 'three';

// objets three.js réutilisés pour éviter les allocations mémoire à chaque frame
export const matrix = new THREE.Matrix4();
export const position = new THREE.Vector3();
export const rotation = new THREE.Euler();
export const quaternion = new THREE.Quaternion();
export const scale = new THREE.Vector3();
