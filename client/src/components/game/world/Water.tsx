import * as THREE from 'three';

// eau simple en deux couches pour gérer couleur et ombres
export function Water() {
    return (
        <group>
            {/* plan de fond : assure une couleur bleue constante sans lumière */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.01, 0]}
            >
                <planeGeometry args={[1000, 1000]} />
                <meshBasicMaterial color="#769bab" />
            </mesh>

            {/* plan de surface : reçoit les ombres projetées */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0, 0]}
                receiveShadow
            >
                <planeGeometry args={[1000, 1000]} />
                <meshStandardMaterial
                    color="#b8d7da"
                    transparent
                    opacity={0.4}
                    roughness={0.2}
                    metalness={0.1}
                />
            </mesh>
        </group>
    );
}
