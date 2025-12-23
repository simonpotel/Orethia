// prévisualisation statique d'un modèle 3D
// utilisé dans les vignettes du catalogue d'assets

import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface AssetPreviewProps {
    modelPath: string;
}

export function AssetPreview({ modelPath }: AssetPreviewProps) {
    const { scene } = useGLTF(`/models/${modelPath}`);

    useMemo(() => {
        console.log(`[AssetPreview] Loaded scene for ${modelPath}`);
    }, [modelPath]);
    const clonedScene = useMemo(() => {
        const clone = scene.clone();
        const box = new THREE.Box3().setFromObject(clone);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        // normalise pour que le modèle tienne dans l'aperçu
        const scale = maxDim > 0.01 ? 1.5 / maxDim : 1;
        clone.scale.set(scale, scale, scale);
        // centre le modèle dans l'aperçu
        const center = box.getCenter(new THREE.Vector3()).multiplyScalar(-scale);
        clone.position.copy(center);
        return clone;
    }, [scene]);

    return <primitive object={clonedScene} />;
}
