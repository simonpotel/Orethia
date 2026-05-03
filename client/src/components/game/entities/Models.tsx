import { useMemo, memo, useEffect, useCallback, useRef } from 'react';
import type { EntityState } from '@/network/client/messageTypes';
import { ModelGroup } from '@/components/game/entities/ModelGroup';
import type { ModelsProps } from '@/components/game/entities/modelTypes';
import { renderDebugStore } from '@/store/renderDebugStore';
import { useRenderStats } from '@/hooks/useRenderDebug';


function ModelsComponent({ entities, onSelect }: ModelsProps) {
    // onSelect signature: (id: number, shiftKey: boolean)
    const meshCountsRef = useRef<Record<string, number>>({});
    const prevGroupsRef = useRef<Record<string, EntityState[]>>({});

    // on s'abonne pour savoir ce qu'il faut cacher
    const { hiddenModels } = useRenderStats();

    // regroupe toutes les entités (troupes incluses) par modelPath
    const groups = useMemo(() => {
        const byModel: Record<string, EntityState[]> = {};
        entities.forEach((entity) => {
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
    }, [entities]);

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
