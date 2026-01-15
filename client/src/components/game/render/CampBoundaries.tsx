import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useCampBounds } from '@/hooks/useCampBounds';
import { campBoundsStore, type CampBounds } from '@/store/campBoundsStore';
import type { EntityState } from '@/network/client/messageTypes';

interface CampBoundaryMeshProps {
    bounds: CampBounds;
    ownerId: number;
    selfPlayerId: number | null;
}

function getPlayerColor(ownerId: number, selfPlayerId: number | null): number {
    if (ownerId === 0) return 0x888888; // pas de propriétaire - gris
    if (ownerId === selfPlayerId) return 0x0088ff; // notre camp - bleu
    return 0xff4444; // camp ennemi - rouge
}

function CampBoundaryMesh({ bounds, ownerId, selfPlayerId }: CampBoundaryMeshProps) {
    const lineRef = useRef<THREE.Line>(null);
    const color = getPlayerColor(ownerId, selfPlayerId);

    const geometry = useMemo(() => {
        const width = bounds.maxX - bounds.minX;
        const depth = bounds.maxZ - bounds.minZ;

        const geo = new THREE.BufferGeometry();
        const vertices = new Float32Array(5 * 3);

        const w2 = width / 2;
        const d2 = depth / 2;

        vertices[0] = -w2; vertices[1] = 0; vertices[2] = -d2;
        vertices[3] = w2; vertices[4] = 0; vertices[5] = -d2;
        vertices[6] = w2; vertices[7] = 0; vertices[8] = d2;
        vertices[9] = -w2; vertices[10] = 0; vertices[11] = d2;
        vertices[12] = -w2; vertices[13] = 0; vertices[14] = -d2;

        geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        return geo;
    }, [bounds.maxX, bounds.minX, bounds.maxZ, bounds.minZ]);

    const material = useMemo(() => new THREE.LineBasicMaterial({
        color,
        linewidth: 4,
        depthTest: false
    }), [color]);

    const lineObj = useMemo(() => new THREE.Line(geometry, material), [geometry, material]);

    useEffect(() => {
        return () => {
            geometry.dispose();
            material.dispose();
        };
    }, [geometry, material]);

    return (
        <group position={[bounds.centerX, 1.0, bounds.centerZ]}>
            <primitive object={lineObj} ref={lineRef} frustumCulled={false} />
        </group>
    );
}

interface CampBoundariesProps {
    camps: Map<number, { adventurerIds: number[]; otherIds: number[]; ownerId: number }>;
    entities: Map<number, EntityState>;
    selfPlayerId: number | null;
}

export function CampBoundaries({ camps, entities, selfPlayerId }: CampBoundariesProps) {
    const campsRef = useRef(camps);
    const entitiesRef = useRef(entities);

    campsRef.current = camps;
    entitiesRef.current = entities;

    const campBounds = useCampBounds();

    useFrame(() => {
        campBoundsStore.update(campsRef.current, entitiesRef.current);
    });

    if (campBounds.length === 0) return null;

    return (
        <group>
            {campBounds.map((bounds) => {
                const campData = camps.get(bounds.campId);
                const ownerId = campData?.ownerId ?? 0;
                return (
                    <CampBoundaryMesh
                        key={bounds.campId}
                        bounds={bounds}
                        ownerId={ownerId}
                        selfPlayerId={selfPlayerId}
                    />
                );
            })}
        </group>
    );
}
