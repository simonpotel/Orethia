import { useMemo, memo, useEffect, useCallback, useRef } from 'react';
import type { EntityState, TroopState } from '@/network/client/messageTypes';
import { ModelGroup } from '@/components/game/entities/ModelGroup';
import { TroopMeshes } from '@/components/game/entities/TroopMeshes';
import type { ModelsProps } from '@/components/game/entities/modelTypes';
import { renderDebugStore } from '@/store/renderDebugStore';
import { useRenderStats } from '@/hooks/useRenderDebug';
import { game } from '@/store/gameStore';

function ModelsComponent({ entities, onSelect }: ModelsProps) {
    const meshCountsRef = useRef<Record<string, number>>({});
    const prevGroupsRef = useRef<Record<string, EntityState[]>>({});

    // on s'abonne pour savoir ce qu'il faut cacher
    const { hiddenModels } = useRenderStats();

    // sépare les troupes des entités normales
    const troopData: Map<number, TroopState> = game.state.troops;
    const { troopEntities, normalEntities } = useMemo(() => {
        const troopList: EntityState[] = [];
        const normalMap = new Map<number, EntityState>();
        entities.forEach((entity, id) => {
            if (troopData.has(id)) {
                troopList.push(entity);
            } else {
                normalMap.set(id, entity);
            }
        });
        return { troopEntities: troopList, normalEntities: normalMap };
    }, [entities, troopData]);

    const groups = useMemo(() => {
        const byModel: Record<string, EntityState[]> = {};
        normalEntities.forEach((entity) => {
            const arr = byModel[entity.modelPath];
            if (arr) arr.push(entity);
            else byModel[entity.modelPath] = [entity];
        });

        const prev = prevGroupsRef.current;
        const result: Record<string, EntityState[]> = {};

        for (const path in byModel) {
            const newList = byModel[path];
            const oldList = prev[path];

            if (oldList && oldList.length === newList.length) {
                let same = true;
                for (let i = 0; i < newList.length; i++) {
                    if (oldList[i] !== newList[i]) { same = false; break; }
                }
                result[path] = same ? oldList : newList;
            } else {
                result[path] = newList;
            }
        }

        prevGroupsRef.current = result;
        return result;
    }, [normalEntities]);

    const handleMeshCount = useCallback((modelPath: string, count: number) => {
        meshCountsRef.current[modelPath] = count;
    }, []);

    const groupEntries = useMemo(() => Object.entries(groups), [groups]);

    useEffect(() => {
        const modelDetails = groupEntries.map(([modelPath, list]) => ({
            modelPath,
            instanceCount: list.length,
            meshCount: meshCountsRef.current[modelPath] || 0
        }));
        renderDebugStore.updateModelDetails(modelDetails);
        renderDebugStore.updateStats({ entityCount: entities.size });
    }, [groupEntries, entities.size]);

    return (
        <>
            {troopEntities.length > 0 && (
                <TroopMeshes troops={troopEntities} troopData={troopData} onSelect={onSelect} />
            )}
            {groupEntries.map(([path, list]) => {
                // si le modèle est masqué, on ne le rend pas (gain de perf total)
                if (hiddenModels.has(path)) return null;

                return (
                    <ModelGroup
                        key={path}
                        modelPath={path}
                        entities={list}
                        onSelect={onSelect}
                        onMeshCount={handleMeshCount}
                    />
                );
            })}
        </>
    );
}

export const Models = memo(ModelsComponent);
