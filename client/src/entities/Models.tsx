import { useMemo, useRef, memo, useEffect } from 'react';
import type { EntityState } from '../network/client/message.types';
import { ModelGroup } from './ModelGroup';
import type { ModelsProps } from './model.types';

function ModelsComponent({ entities }: ModelsProps) {
    // références pour détecter si on doit recalculer les groupes
    const prevSizeRef = useRef(0);
    const prevKeysRef = useRef<string>('');
    const prevGroupsRef = useRef<Record<string, EntityState[]>>({});

    // groupe les entités par type de modèle pour l'instancing
    const groups = useMemo(() => {
        // récupère la taille actuelle de la map
        const size = entities.size;
        // crée une clé unique basée sur tous les ids d'entités
        const keys = Array.from(entities.keys()).sort().join(',');

        // si la taille et les ids sont identiques, on réutilise les groupes existants
        if (size === prevSizeRef.current && keys === prevKeysRef.current) {
            return prevGroupsRef.current;
        }

        // sauvegarde la taille et les clés pour la prochaine comparaison
        prevSizeRef.current = size;
        prevKeysRef.current = keys;

        // crée un objet pour regrouper les entités par modelpath
        const byModel: Record<string, EntityState[]> = {};

        // parcourt toutes les entités
        entities.forEach((entity) => {
            // utilise le modelpath comme clé de groupement
            // si le tableau n'existe pas, on le crée avec ??=
            (byModel[entity.modelPath] ??= []).push(entity);
        });

        // sauvegarde les groupes pour réutilisation future
        prevGroupsRef.current = byModel;
        return byModel;
    }, [entities]);

    // met à jour les stats pour le debugger (si disponible)
    useEffect(() => {
        // essaye d'importer le contexte de debug dynamiquement
        try {
            // @ts-ignore - import dynamique optionnel
            if (typeof window !== 'undefined' && window.__threeDebugUpdate) {
                const modelsLoaded = Object.keys(groups).length;
                const totalInstances = Object.values(groups).reduce((sum, list) => sum + list.length, 0);
                // @ts-ignore
                window.__threeDebugUpdate({ modelsLoaded, totalInstances });
            }
        } catch {
            // si le debug n'est pas disponible, on ignore
        }
    }, [groups]);

    return (
        <>
            {/* crée un modelgroup pour chaque type de modèle */}
            {Object.entries(groups).map(([path, list]) => (
                // path = chemin du modèle (ex: "grass.glb")
                // list = tableau de toutes les entités qui utilisent ce modèle
                <ModelGroup key={path} modelPath={path} entities={list} />
            ))}
        </>
    );
}

// mémorise le composant entier pour éviter les re-renders
export const Models = memo(ModelsComponent);

