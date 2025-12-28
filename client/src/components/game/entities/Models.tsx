import { useMemo, memo, useEffect, useCallback, useRef } from 'react';
import type { EntityState } from '@/network/client/messageTypes';
import { ModelGroup } from '@/components/game/entities/ModelGroup';
import type { ModelsProps } from '@/components/game/entities/modelTypes';
import { renderDebugStore } from '@/store/renderDebugStore';

function ModelsComponent({ entities, onSelect }: ModelsProps) {
    const meshCountsRef = useRef<Record<string, number>>({});

    const groups = useMemo(() => {
        const byModel: Record<string, EntityState[]> = {};
        entities.forEach((entity) => {
            (byModel[entity.modelPath] ??= []).push(entity);
        });
        return byModel;
    }, [entities]);

    const handleMeshCount = useCallback((modelPath: string, count: number) => {
        meshCountsRef.current[modelPath] = count;
    }, []);

    useEffect(() => {
        const modelDetails = Object.entries(groups).map(([modelPath, list]) => ({
            modelPath,
            instanceCount: list.length,
            meshCount: meshCountsRef.current[modelPath] || 0
        }));

        renderDebugStore.updateModelDetails(modelDetails);
        renderDebugStore.updateStats({ entityCount: entities.size });
    }, [groups, entities.size]);

    return (
        <>
            {Object.entries(groups).map(([path, list]) => (
                <ModelGroup
                    key={path}
                    modelPath={path}
                    entities={list}
                    onSelect={onSelect}
                    onMeshCount={handleMeshCount}
                />
            ))}
        </>
    );
}

export const Models = memo(ModelsComponent);
