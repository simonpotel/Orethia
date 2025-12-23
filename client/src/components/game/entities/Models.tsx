import { useMemo, memo, useEffect } from 'react';
import type { EntityState } from '@/network/client/messageTypes';
import { ModelGroup } from '@/components/game/entities/ModelGroup';
import type { ModelsProps } from '@/components/game/entities/modelTypes';
import { renderDebugStore } from '@/store/renderDebugStore';

function ModelsComponent({ entities, onSelect }: ModelsProps) {
    // groupe les entités par type de modèle pour l'instancing
    // on recalcule à chaque changement d'entités pour que les updates de propriétés soient prises en compte
    const groups = useMemo(() => {
        const byModel: Record<string, EntityState[]> = {};
        entities.forEach((entity) => {
            (byModel[entity.modelPath] ??= []).push(entity);
        });
        return byModel;
    }, [entities]);

    // met à jour les stats de debug
    useEffect(() => {
        const modelDetails = Object.entries(groups).map(([modelPath, list]) => ({
            modelPath,
            instanceCount: list.length
        }));

        renderDebugStore.updateModelDetails(modelDetails);
        renderDebugStore.updateStats({ entityCount: entities.size });
    }, [groups, entities.size]);

    return (
        <>
            {/* crée un modelgroup pour chaque type de modèle */}
            {Object.entries(groups).map(([path, list]) => (
                // path = chemin du modèle (ex: "grass.glb")
                // list = tableau de toutes les entités qui utilisent ce modèle
                <ModelGroup key={path} modelPath={path} entities={list} onSelect={onSelect} />
            ))}
        </>
    );
}

// mémorise le composant entier pour éviter les re-renders
export const Models = memo(ModelsComponent);
