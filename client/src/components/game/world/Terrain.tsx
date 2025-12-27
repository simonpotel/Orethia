import { useMemo } from 'react';
import * as THREE from 'three';

interface IslandProps {
    radius?: number;
    sandWidth?: number;
    segments?: number;
}

// île composée de sable, terre et herbe
export function Island({ radius = 20, sandWidth = 5, segments = 64 }: IslandProps) {
    // rayon de la zone d'herbe (un peu plus petit que la terre)
    const grassRadius = radius * 0.92;

    // utilitaire pour créer une forme circulaire avec du bruit naturel
    const createCircleShape = (r: number, varScale: number = 5, varAmp: number = 0.05) => {
        const shape = new THREE.Shape();
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            // variation sinus/cosinus pour des bords irréguliers
            const variation = Math.sin(angle * varScale) * varAmp + Math.cos(angle * (varScale + 3)) * (varAmp * 0.6);
            const currentR = r * (1 + variation);

            if (i === 0) {
                shape.moveTo(Math.cos(angle) * currentR, Math.sin(angle) * currentR);
            } else {
                shape.lineTo(Math.cos(angle) * currentR, Math.sin(angle) * currentR);
            }
        }
        shape.closePath();
        return shape;
    };

    // 1. base marron (terre ferme)
    const earthGeometry = useMemo(() => {
        const shape = createCircleShape(radius, 5, 0.04);
        return new THREE.ShapeGeometry(shape);
    }, [radius, segments]);

    // 2. surface verte (herbe)
    const grassGeometry = useMemo(() => {
        const shape = createCircleShape(grassRadius, 6, 0.03);
        return new THREE.ShapeGeometry(shape);
    }, [grassRadius, segments]);

    // 3. anneau de sable
    const sandGeometry = useMemo(() => {
        const outerRadius = radius + sandWidth;
        const innerRadius = radius - 0.5;

        const shape = createCircleShape(outerRadius, 4, 0.06);

        // on évide le centre de l'anneau de sable
        const hole = new THREE.Path();
        const holePoints = createCircleShape(innerRadius, 5, 0.04).getPoints();
        hole.setFromPoints(holePoints);
        shape.holes.push(hole);

        return new THREE.ShapeGeometry(shape);
    }, [radius, sandWidth, segments]);

    return (
        <group>
            {/* sable (couche la plus basse) */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.45, 0]}
                receiveShadow
            >
                <primitive object={sandGeometry} attach="geometry" />
                <meshStandardMaterial color="#f5e6c8" roughness={0.7} />
            </mesh>

            {/* bordure de terre marron */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.49, 0]}
                receiveShadow
            >
                <primitive object={earthGeometry} attach="geometry" />
                <meshStandardMaterial color="#9e8b6d" roughness={0.85} />
            </mesh>

            {/* herbe sur le dessus */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.50, 0]}
                receiveShadow
            >
                <primitive object={grassGeometry} attach="geometry" />
                <meshStandardMaterial color="#5a9e4a" roughness={0.95} />
            </mesh>
        </group>
    );
}

// composant terrain classique pour compatibilité
export function Terrain() {
    return (
        <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
        >
            <planeGeometry args={[100, 100]} />
            <meshStandardMaterial color="#8B7355" />
        </mesh>
    );
}
