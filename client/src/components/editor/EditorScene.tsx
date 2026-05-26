import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { Lightning } from '@/components/game/render/Lightning';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { Models } from '@/components/game/entities/Models';
import { EntityInterpolationManager } from '@/components/game/entities/EntityInterpolationManager';
import { SelectionIndicator } from '@/components/editor/SelectionIndicator';
import { Slider } from '@/components/ui/Slider';
import { EffectOverlay } from '@/components/editor/EffectOverlay';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { HitboxVisualizer } from '@/components/editor/HitboxVisualizer';

interface EditorSceneProps {
    entities: Map<number, EntityState>;
    selectedEntity: EntityState | null;
    onDrop: (model: string) => void;
    showHitboxes?: boolean;
}

function getTimeLabel(t: number): string {
    if (t < 0.20 || t >= 0.85) return 'nuit';
    if (t < 0.30) return 'aube';
    if (t < 0.45) return 'matin';
    if (t < 0.55) return 'midi';
    if (t < 0.70) return 'apres-midi';
    if (t < 0.80) return 'golden hour';
    return 'crepuscule';
}

export function EditorScene({ entities, selectedEntity, onDrop, showHitboxes = false }: EditorSceneProps) {
    const [timeOfDay, setTimeOfDay] = useState(0.75);

    return (
        <div
            className="flex-1 bg-[#0d0d0d] relative"
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
                const model = e.dataTransfer.getData('model');
                if (model) onDrop(model);
            }}
        >
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
                <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/10 flex items-center gap-3">
                    <span className="text-[9px] text-white/40 uppercase">cycle</span>
                    <Slider
                        min="0"
                        max="1"
                        step="0.01"
                        value={timeOfDay}
                        onChange={e => setTimeOfDay(parseFloat(e.target.value))}
                        className="w-40"
                    />
                    <span className="text-[10px] text-white/50 w-20">{getTimeLabel(timeOfDay)}</span>
                </div>
            </div>

            <Canvas
                shadows
                dpr={window.devicePixelRatio}
                performance={{ min: 0.5 }}
                gl={{ powerPreference: "high-performance", antialias: true }}
            >
                <StatsMonitor />
                <GpuStatsCapture />
                <PerspectiveCamera makeDefault position={[30, 30, 30]} far={8000} />
                <Lightning timeOfDay={timeOfDay} intensity={1} />
                <SceneLoader>
                    <EntityInterpolationManager />
                    <Terrain />
                    <Water />
                    <group position={[0, 0.2, 0]}>
                        <Models entities={entities} onSelect={id => game.updateState(s => { s.editor.selectedEntityId = id; })} />
                        <HitboxVisualizer entities={entities} enabled={showHitboxes} />
                    </group>
                    {selectedEntity && <SelectionIndicator entity={selectedEntity} />}
                    <EffectOverlay />
                </SceneLoader>
                <OrbitControls makeDefault />
            </Canvas>
        </div>
    );
}
