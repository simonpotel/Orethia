// terrain simple marron qui reçoit les ombres
export function Terrain() {
    return (
        <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0, 0]}
            receiveShadow // reçoit les ombres des modèles
        >
            <planeGeometry args={[100, 100]} />
            <meshStandardMaterial color="#8B7355" /> {/* marron terre */}
        </mesh>
    );
}
