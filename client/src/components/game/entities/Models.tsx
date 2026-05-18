import { useMemo, memo, useEffect, useCallback, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';
import { ModelGroup } from '@/components/game/entities/ModelGroup';
import type { ModelsProps } from '@/components/game/entities/modelTypes';
import { renderDebugStore } from '@/store/renderDebugStore';
import { useHiddenModels } from '@/hooks/useRenderDebug';
import { useGLTF } from '@react-three/drei';

const TINY_DECOR_MIN_ZOOM = 13;
const SMALL_DECOR_MIN_ZOOM = 8;

function decorLod(modelPath: string): 'always' | 'tiny' | 'small' {
    const path = modelPath.toLowerCase();
    if (!path.includes('assets nature/')) return 'always';
    if (
        path.includes('/flowers/') ||
        path.includes('/grass3d/') ||
        path.includes('/mushrooms/') ||
        path.includes('/reeds/')
    ) {
        return 'tiny';
    }

    // EXCEPTION: Les assets massifs (POIs) doivent être visibles de loin
    if (
        path.includes('/stonehenge_rocks/') ||
        path.includes('/rock_arches/') ||
        path.includes('/rock_walls/') ||
        path.includes('/bricks/') ||
        path.includes('/block_rocks/')
    ) {
        return 'always';
    }

    if (
        path.includes('/bushes/') ||
        path.includes('/rocks/') ||
        path.includes('/cactus/') ||
        path.includes('/stumps/')
    ) {
        return 'small';
    }
    return 'always';
}

function shouldRenderAtZoom(modelPath: string, zoom: number) {
    const lod = decorLod(modelPath);
    if (lod === 'tiny') return zoom >= TINY_DECOR_MIN_ZOOM;
    if (lod === 'small') return zoom >= SMALL_DECOR_MIN_ZOOM;
    return true;
}

function ModelsComponent({ entities, onSelect }: ModelsProps) {
    // onSelect signature: (id: number, shiftKey: boolean)
    const { camera } = useThree();
    const initialZoom = (camera as THREE.OrthographicCamera).zoom ?? 20;
    const [lodZoom, setLodZoom] = useState(initialZoom);
    const lodZoomRef = useRef(initialZoom);
    const meshCountsRef = useRef<Record<string, number>>({});
    const prevGroupsRef = useRef<Record<string, EntityState[]>>({});

    // on s'abonne pour savoir ce qu'il faut cacher
    const hiddenModels = useHiddenModels();

    useFrame(() => {
        const zoom = (camera as THREE.OrthographicCamera).zoom ?? 20;
        const prev = lodZoomRef.current;
        const crossedTiny = (prev < TINY_DECOR_MIN_ZOOM && zoom >= TINY_DECOR_MIN_ZOOM) ||
            (prev >= TINY_DECOR_MIN_ZOOM && zoom < TINY_DECOR_MIN_ZOOM);
        const crossedSmall = (prev < SMALL_DECOR_MIN_ZOOM && zoom >= SMALL_DECOR_MIN_ZOOM) ||
            (prev >= SMALL_DECOR_MIN_ZOOM && zoom < SMALL_DECOR_MIN_ZOOM);

        if (crossedTiny || crossedSmall) {
            lodZoomRef.current = zoom;
            setLodZoom(zoom);
        } else {
            lodZoomRef.current = zoom;
        }
    });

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
    const preloadedRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        const modelDetails = groupEntries.map(([modelPath, list]) => ({
            modelPath,
            instanceCount: list.length,
            meshCount: meshCountsRef.current[modelPath] || 0
        }));
        renderDebugStore.updateModelDetails(modelDetails);
        renderDebugStore.updateStats({ entityCount: entities.size });

        groupEntries.forEach(([path]) => {
            const cleanModelPath = path.replace('_camp.gltf', '.gltf');
            if (preloadedRef.current.has(cleanModelPath)) return;
            preloadedRef.current.add(cleanModelPath);
            useGLTF.preload(`/models/${cleanModelPath}`);
        });
    }, [groupEntries, entities.size]);

    return (
        <>
            {groupEntries.map(([path, list]) => {
                // si le modèle est masqué, on ne le rend pas (gain de perf total)
                if (hiddenModels.has(path)) return null;
                if (!shouldRenderAtZoom(path, lodZoom)) return null;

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
