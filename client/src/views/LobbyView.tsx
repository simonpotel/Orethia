import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera } from '@react-three/drei';
import { game } from '../game/game';
import type { GameState } from '../game/state.types';
import { EntitiesRenderer, Loader } from '../render/render';


function useGameState() {
    const [state, setState] = useState<GameState>(game.state);

    useEffect(() => {
        return game.subscribe((newState) => {
            setState(newState);
        });
    }, []);

    return state;
}

export function LobbyView() {
    const gameState = useGameState();

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute inset-0">
                <Canvas dpr={1} performance={{ min: 0.5 }} gl={{ powerPreference: "high-performance" }}>
                    <OrthographicCamera
                        makeDefault
                        position={[20, 20, 20]}
                        zoom={40}
                        near={0.1}
                        far={200}
                        onUpdate={c => c.lookAt(0, 0, 0)}
                    />

                    <color attach="background" args={['#101010']} />

                    <ambientLight intensity={0.8} />
                    <directionalLight position={[10, 20, 5]} intensity={1.2} />

                    <Suspense fallback={<Loader />}>
                        <EntitiesRenderer entities={gameState.entities} />

                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                            <planeGeometry args={[100, 100]} />
                            <meshBasicMaterial color="#1a1a1a" />
                        </mesh>
                    </Suspense>

                    <OrbitControls
                        makeDefault
                        enableZoom={true}
                        enablePan={true}
                        minZoom={20}
                        maxZoom={100}
                    />
                </Canvas>
            </div>
        </div>
    );
}
