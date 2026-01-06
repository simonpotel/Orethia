// éclairage ambiance coucher de soleil chaud avec shadows

export function SunsetLighting() {
    return (
        <>
            {/* lumière ambiante chaude globale */}
            <ambientLight intensity={0.35} color="#ffb89a" />

            {/* lumière principale du soleil couchant - ombres smooth style UE */}
            <directionalLight
                position={[80, 60, -60]}
                intensity={1.8}
                color="#ff7b3d"
                castShadow
                shadow-mapSize-width={4096}
                shadow-mapSize-height={4096}
                shadow-camera-near={1}
                shadow-camera-far={300}
                shadow-camera-left={-100}
                shadow-camera-right={100}
                shadow-camera-top={100}
                shadow-camera-bottom={-100}
                shadow-bias={-0.00005}
                shadow-normalBias={0.02}
                shadow-radius={8}
            />

            {/* lumière de contre-jour bleu/violet opposée au soleil */}
            <directionalLight
                position={[-40, 15, 40]}
                intensity={0.35}
                color="#7b68ee"
            />

            {/* lumière de remplissage rose pour l'ambiance */}
            <directionalLight
                position={[0, 30, 50]}
                intensity={0.25}
                color="#ff69b4"
            />

            {/* lumière du ciel avec transition ciel/sol */}
            <hemisphereLight
                color="#ffd4a6"
                groundColor="#4169e1"
                intensity={0.45}
            />
        </>
    );
}
