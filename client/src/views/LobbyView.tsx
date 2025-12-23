import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, OrbitControls } from '@react-three/drei';
import { game } from '../game/game';
import type { GameState } from '../game/state.types';
import { EntitiesRenderer, Loader } from '../render/render';
import { Terrain } from '../render/Terrain';

function useGameState() {
    const [state, setState] = useState<GameState>(game.state);

    useEffect(() => {
        return game.subscribe((newState) => {
            setState(newState);
        });
    }, []);

    return state;
}

// vue 3D avec rotation libre et terrain
export function LobbyView() {
    const gameState = useGameState();

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute inset-0">
                <Canvas
                    dpr={window.devicePixelRatio}
                    performance={{ min: 0.5 }}
                    gl={{
                        powerPreference: "high-performance",
                        antialias: true,
                    }}
                    shadows
                >
                    {/* caméra orthographique */}
                    <OrthographicCamera
                        makeDefault
                        position={[20, 20, 20]}
                        zoom={30}
                        near={0.1}
                        far={200}
                        onUpdate={c => c.lookAt(0, 0, 0)}
                    />

                    <color attach="background" args={['#2c2c2c']} />

                    <ambientLight intensity={0.6} />

                    <directionalLight
                        position={[15, 25, 10]}
                        intensity={1.2}
                        castShadow
                        shadow-mapSize={[2048, 2048]}
                        shadow-camera-left={-30}
                        shadow-camera-right={30}
                        shadow-camera-top={30}
                        shadow-camera-bottom={-30}
                        shadow-bias={-0.0001}
                    />

                    <directionalLight
                        position={[-10, 15, -10]}
                        intensity={0.4}
                        color="#a8d5ff"
                    />

                    <Suspense fallback={<Loader />}>
                        {/* terrain marron simple */}
                        <Terrain />

                        {/* entités du jeu */}
                        <EntitiesRenderer entities={gameState.entities} />
                    </Suspense>

                    {/* contrôles: pan (clic gauche), rotation (clic droit), zoom (molette) */}
                    <OrbitControls
                        makeDefault
                        enableRotate={true}      // rotation activée
                        enableZoom={true}
                        enablePan={true}
                        panSpeed={1.5}
                        minZoom={15}
                        maxZoom={80}
                        // empêche la caméra de passer sous le terrain
                        minPolarAngle={0}         // angle minimum (vue du haut)
                        maxPolarAngle={Math.PI / 2.1} // angle maximum (légèrement au-dessus de l'horizon)
                        mouseButtons={{
                            LEFT: 2,           // clic gauche pour pan
                            MIDDLE: 1,         // molette pour zoom
                            RIGHT: 0           // clic droit pour rotation
                        }}
                    />
                </Canvas>
            </div>
        </div>
    );
}
