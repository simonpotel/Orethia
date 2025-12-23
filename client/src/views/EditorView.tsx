import { Suspense, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, OrbitControls } from '@react-three/drei';
import { game } from '@/store/gameStore';
import type { GameState } from '@/store/stateTypes';
import { Models } from '@/components/game/entities/Models';
import { Terrain } from '@/components/game/world/Terrain';
import type { EntityState } from '@/network/client/messageTypes';

// composants de l'éditeur
import { SelectionIndicator } from '@/editor/components/SelectionIndicator';
import { ContextMenu } from '@/editor/components/ContextMenu';
import { NumInput } from '@/editor/components/NumInput';
import { AssetThumbnail } from '@/editor/components/AssetThumbnail';

// hooks pour la logique
import { useGameState } from '@/editor/hooks/useGameState';
import { useAvailableModels } from '@/editor/hooks/useAvailableModels';
import { useKeyboardControls } from '@/editor/hooks/useKeyboardControls';

export function EditorView() {
    // on récupère le state global et les modèles
    const gameState = useGameState();
    const { models: availableModels, loading: modelsLoading } = useAvailableModels();

    // états locaux pour l'interface
    const [contextMenu, setContextMenu] = useState<{ x: number, y: number, entityId: number } | null>(null);
    const [renaming, setRenaming] = useState<number | null>(null);
    const [loadedAsset, setLoadedAsset] = useState<string | null>(null);

    // raccourcis clavier et sélection
    const selectedId = gameState.editor.selectedEntityId;
    const entitiesList = Array.from(gameState.entities.values());
    const selectedEntity = selectedId !== null ? (gameState.entities.get(selectedId) || null) : null;

    // sélection d'une entité
    const selectEntity = useCallback((id: number | null) => {
        (game as any).updateState((s: GameState) => {
            s.editor.selectedEntityId = id;
        });
    }, []);

    // ajout d'une nouvelle entité à la scène
    const addEntity = useCallback((modelPath: string) => {
        const id = Math.max(0, ...Array.from(gameState.entities.keys())) + 1;
        (game as any).updateState((s: GameState) => {
            s.entities.set(id, {
                id, type: 1, x: 0, y: 0, z: 0,
                rotX: 0, rotY: 0, rotZ: 0, scale: 1, animId: 0, modelPath
            });
            s.editor.selectedEntityId = id;
        });
    }, [gameState.entities]);

    // modification des propriétés d'une entité
    const updateEntity = useCallback((id: number, changes: Partial<EntityState>) => {
        (game as any).updateState((s: GameState) => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, ...changes });
        });
    }, []);

    // suppression d'une entité
    const deleteEntity = useCallback((id: number) => {
        (game as any).updateState((s: GameState) => {
            s.entities.delete(id);
            s.editor.selectedEntityId = null;
        });
    }, []);

    // renommage d'une entité (chemin du modèle)
    const renameEntity = useCallback((id: number, newName: string) => {
        (game as any).updateState((s: GameState) => {
            const e = s.entities.get(id);
            if (e) {
                const finalName = newName.endsWith('.glb') ? newName : `${newName}.glb`;
                s.entities.set(id, { ...e, modelPath: finalName });
            }
        });
    }, []);

    // branche les contrôles clavier
    useKeyboardControls({ selectedEntity, updateEntity, deleteEntity, selectEntity });

    // mapping propre du statut de l'app
    const statusLabel = ['OFFLINE', 'ONLINE', 'JOINING', 'LOBBY', 'EDITOR'][gameState.status] || 'UNKNOWN';

    return (
        <div className="w-screen h-screen bg-[#0a0a0a] text-white flex flex-col font-mono overflow-hidden">
            {/* barre de titre et raccourcis */}
            <div className="h-9 border-b border-white/5 flex items-center justify-between px-4 bg-[#111]">
                <span className="text-[10px] font-bold tracking-widest text-gray-500">CLIMATIC <span className="text-blue-500">EDITOR</span></span>
                <div className="flex items-center gap-3 text-[8px] text-gray-600">
                    <span>ZQSD move</span><span>A/E rotY</span><span>W/X rotX</span><span>+/- scale</span><span>Esc deselect</span>
                    <button onClick={() => game.resetState()} className="text-gray-500 hover:text-red-500 ml-2">QUIT</button>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* hiérarchie des objets à gauche */}
                <div className="w-44 border-r border-white/5 bg-[#0d0d0d] overflow-y-auto">
                    <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5">hierarchy ({entitiesList.length})</div>
                    {entitiesList.map(e => (
                        <div
                            key={e.id}
                            onClick={() => selectEntity(e.id)}
                            onContextMenu={ev => { ev.preventDefault(); setContextMenu({ x: ev.clientX, y: ev.clientY, entityId: e.id }); }}
                            className={`px-2 py-1 text-[9px] cursor-pointer border-l-2 truncate ${selectedId === e.id ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-transparent text-gray-600 hover:bg-white/5'}`}
                        >
                            {renaming === e.id ? (
                                <input
                                    autoFocus
                                    defaultValue={e.modelPath.replace(/\.glb$/, '')}
                                    onBlur={ev => { renameEntity(e.id, ev.target.value); setRenaming(null); }}
                                    onKeyDown={ev => { if (ev.key === 'Enter') ev.currentTarget.blur(); if (ev.key === 'Escape') setRenaming(null); }}
                                    className="bg-black/40 border border-white/20 px-1 w-full rounded text-[9px] outline-none"
                                />
                            ) : e.modelPath.replace(/\.glb$/, '')}
                        </div>
                    ))}
                </div>

                {/* vue 3d centrale */}
                <div className="flex-1 bg-[#0d0d0d]" onDragOver={e => e.preventDefault()} onDrop={e => { const m = e.dataTransfer.getData('model'); if (m) addEntity(m); }}>
                    <Canvas shadows>
                        <OrthographicCamera makeDefault position={[20, 20, 20]} zoom={40} />
                        <ambientLight intensity={0.5} /><directionalLight position={[10, 20, 10]} intensity={1.5} castShadow />
                        <Suspense fallback={null}><Terrain /><Models entities={gameState.entities} onSelect={selectEntity} />{selectedEntity && <SelectionIndicator entity={selectedEntity} />}</Suspense>
                        <OrbitControls makeDefault />
                    </Canvas>
                </div>

                {/* inspecteur de propriétés à droite */}
                <div className="w-56 border-l border-white/5 bg-[#0d0d0d] overflow-y-auto pb-10 font-sans">
                    <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5">inspector</div>
                    {selectedEntity ? (
                        <div className="p-3 space-y-4 text-[9px]">
                            <div className="space-y-1">
                                <div className="text-gray-500 uppercase text-[7px] tracking-widest">Model</div>
                                <input readOnly value={selectedEntity.modelPath} className="w-full bg-white/5 border border-white/5 px-2 py-1 rounded text-[8px] text-gray-400 outline-none cursor-not-allowed" />
                            </div>
                            <div className="space-y-1.5">
                                <div className="text-gray-500 uppercase text-[7px]">Transform</div>
                                <div className="grid grid-cols-1 gap-1">
                                    <div className="flex items-center gap-2 text-gray-600">x <NumInput value={selectedEntity.x} onChange={v => updateEntity(selectedEntity.id, { x: v })} /></div>
                                    <div className="flex items-center gap-2 text-gray-600">y <NumInput value={selectedEntity.y} onChange={v => updateEntity(selectedEntity.id, { y: v })} step={0.1} /></div>
                                    <div className="flex items-center gap-2 text-gray-600">z <NumInput value={selectedEntity.z} onChange={v => updateEntity(selectedEntity.id, { z: v })} /></div>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <div className="text-gray-500 uppercase text-[7px]">Rotation</div>
                                <div className="flex items-center gap-2 text-gray-600">y <NumInput value={selectedEntity.rotY * 57.3} onChange={v => updateEntity(selectedEntity.id, { rotY: v / 57.3 })} step={15} /></div>
                                <div className="flex items-center gap-2 text-gray-600">x <NumInput value={(selectedEntity.rotX || 0) * 57.3} onChange={v => updateEntity(selectedEntity.id, { rotX: v / 57.3 })} step={15} /></div>
                                <div className="flex items-center gap-2 text-gray-600">z <NumInput value={(selectedEntity.rotZ || 0) * 57.3} onChange={v => updateEntity(selectedEntity.id, { rotZ: v / 57.3 })} step={15} /></div>
                            </div>
                            <div className="flex items-center gap-2 text-gray-500 uppercase text-[7px]">Scale <NumInput value={selectedEntity.scale} onChange={v => updateEntity(selectedEntity.id, { scale: Math.max(0.1, v) })} step={0.1} /></div>
                            <button onClick={() => deleteEntity(selectedEntity.id)} className="w-full py-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[7px] uppercase mt-4 font-bold border border-red-500/20">Delete</button>
                        </div>
                    ) : <div className="p-3 text-[9px] text-gray-600">Select an object</div>}

                    {/* informations globales */}
                    <div className="mt-8 pt-4 border-t border-white/5 p-3 space-y-2">
                        <div className="text-gray-500 uppercase text-[7px] tracking-widest">Global</div>
                        <div className="text-[10px]">
                            <div className="flex justify-between border-b border-white/5 py-1"><span className="text-gray-600">Status</span> <span className="text-blue-500">{statusLabel}</span></div>
                            <div className="flex justify-between border-b border-white/5 py-1"><span className="text-gray-600">Lobby</span> <span className="text-gray-400">{gameState.multiplayer.lobbyId ?? 'none'}</span></div>
                            <div className="flex justify-between py-1"><span className="text-gray-600">Entities</span> <span className="text-gray-400">{gameState.entities.size}</span></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* catalogue d'assets en bas */}
            <div className="h-28 border-t border-white/5 bg-[#0d0d0d]">
                <div className="px-3 py-1 text-[8px] text-gray-600 uppercase border-b border-white/5">Assets ({availableModels.length}) - Click to preview, Drag to add</div>
                <div className="flex overflow-x-auto p-2 gap-2">
                    {modelsLoading && availableModels.length === 0 ? (
                        <div className="p-4 text-[10px] text-gray-500 animate-pulse">Loading models...</div>
                    ) : availableModels.length === 0 ? (
                        <div className="p-4 text-[10px] text-gray-500">No models found in /public/models</div>
                    ) : (
                        availableModels.map(m => <AssetThumbnail key={m} model={m} isLoaded={loadedAsset === m} onSelect={() => setLoadedAsset(loadedAsset === m ? null : m)} onAdd={() => addEntity(m)} />)
                    )}
                </div>
            </div>

            {/* menu contextuel (clic droit) */}
            {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} onRename={() => { setRenaming(contextMenu.entityId); setContextMenu(null); }} onDelete={() => { deleteEntity(contextMenu.entityId); setContextMenu(null); }} onClose={() => setContextMenu(null)} />}
        </div>
    );
}
