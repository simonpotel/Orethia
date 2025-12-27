export function TropicalLighting() {
    return (
        <>
            {/* lumière ambiante bleutée */}
            <ambientLight intensity={0.6} color="#e8f4fc" />

            <directionalLight
                position={[80, 120, 50]}
                intensity={2.0}
                color="#fff8e7"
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
