// éclairage ambiance coucher de soleil chaud
export function SunsetLighting() {
    return (
        <>
            {/* lumière ambiante chaude globale */}
            <ambientLight intensity={0.4} color="#ffb89a" />

            {/* soleil principal orangé bas sur l'horizon */}
            <directionalLight
                position={[60, 20, -40]}
                intensity={1.5}
                color="#ff7b3d"
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-50}
                shadow-camera-right={50}
                shadow-camera-top={50}
                shadow-camera-bottom={-50}
                shadow-bias={-0.0001}
            />

            {/* lumière de contre-jour bleu/violet opposée au soleil */}
            <directionalLight
                position={[-40, 15, 40]}
                intensity={0.4}
                color="#7b68ee"
            />

            {/* lumière de remplissage rose pour l'ambiance */}
            <directionalLight
                position={[0, 30, 50]}
                intensity={0.3}
                color="#ff69b4"
            />

            {/* lumière du ciel avec transition ciel/sol */}
            <hemisphereLight
                color="#ffd4a6"      // couleur venant du haut (ciel pêche)
                groundColor="#4169e1" // couleur venant du bas (réflexion sol)
                intensity={0.5}
            />
        </>
    );
}
