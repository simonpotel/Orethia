import { useGLTF } from '@react-three/drei';
import { useEffect } from 'react';

const COMMON_ASSETS = [
    // Characters
    '/models/Adventurer.glb',
    // '/models/Adventurer_1.glb', // Optional variant

    // Nature / Environment
    '/models/Tree.glb',
    '/models/Rock.glb',
    '/models/Rock Large.glb',
    '/models/Grass.glb',
    '/models/Grass (1).glb',

    // Props / Decor
    '/models/Tent.glb',
    '/models/Campfire.glb',
    '/models/lamp1.glb',
    '/models/Wood Log.glb',

    // Animals (Heavy but common)
    '/models/Cow.glb',
    // '/models/Horse.glb',
];

export function AssetPreloader() {
    useEffect(() => {
        // Preload assets in low priority to not freeze UI immediately
        // useGLTF.preload handles caching automatically
        COMMON_ASSETS.forEach(path => {
            useGLTF.preload(path);
        });

        console.log(`[AssetPreloader] Preloading ${COMMON_ASSETS.length} assets...`);
    }, []);

    return null;
}
