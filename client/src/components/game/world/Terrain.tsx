import * as THREE from 'three';

export function Terrain() {
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} receiveShadow>
            <planeGeometry args={[100, 100]} />
            <meshStandardMaterial color="#8B7355" />
        </mesh>
    );
}
