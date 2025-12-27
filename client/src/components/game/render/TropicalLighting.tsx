export function TropicalLighting() {
    return (
        <>
            {/* lumière ambiante bleutée */}
            <ambientLight intensity={0.6} color="#e8f4fc" />

            <directionalLight
                position={[80, 120, 50]}
                intensity={2.0}
                color="#fff8e7"
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-150}
                shadow-camera-right={150}
                shadow-camera-top={150}
                shadow-camera-bottom={-150}
                shadow-camera-near={1}
                shadow-camera-far={400}
                shadow-bias={-0.0003}
            />

            {/* lumière de remplissage cyan (pas d'ombres) */}
            <directionalLight
                position={[-30, 20, -40]}
                intensity={0.4}
                color="#7dd3fc"
            />

            {/* lumière du ciel tropical */}
            <hemisphereLight
                color="#87ceeb"
                groundColor="#20b2aa"
                intensity={0.7}
            />
        </>
    );
}
