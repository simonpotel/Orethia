import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const BIRD_CONFIG = {
    SPAWN_RATE: 0.001,
    MAX_BIRDS: 20,
    FLOCK_SIZE_MIN: 3,
    FLOCK_SIZE_MAX: 8,
    SPEED_MIN: 5,
    SPEED_MAX: 12,
    HEIGHT_MIN: 80,
    HEIGHT_MAX: 110,
    SPAWN_DISTANCE: 250,
    VISIBLE_RADIUS: 150,
    LIFETIME: 50000,
    FADE_DURATION: 5000,
    WING_SPAN: 1.5,
    FLOCK_COLORS: [
        '#5D4037',
        '#212121',
        '#546E7A',
        '#ECEFF1',
        '#8D6E63',
        '#455A64',
    ]
};

interface BirdProps {
    initialPosition: THREE.Vector3;
    velocity: THREE.Vector3;
    speed: number;
    offset: number;
    color: string;
    spawnTime: number;
}

const Bird = ({ initialPosition, velocity, speed, offset, color, spawnTime }: BirdProps) => {
    const group = useRef<THREE.Group>(null);
    const leftWing = useRef<THREE.Mesh>(null);
    const rightWing = useRef<THREE.Mesh>(null);

    const bodyMat = useRef<THREE.MeshStandardMaterial>(null);
    const leftWingMat = useRef<THREE.MeshStandardMaterial>(null);
    const rightWingMat = useRef<THREE.MeshStandardMaterial>(null);

    useEffect(() => {
        if (group.current) {
            group.current.position.copy(initialPosition);

            const target = initialPosition.clone().add(velocity);
            group.current.lookAt(target);

            group.current.scale.setScalar(0);
        }
    }, [initialPosition, velocity]);

    useFrame(({ clock }, delta) => {
        if (!group.current || !leftWing.current || !rightWing.current) return;

        group.current.position.addScaledVector(velocity, speed * delta);

        const t = clock.getElapsedTime() * speed * 2 + offset;
        const flap = Math.sin(t) * 0.4;

        leftWing.current.rotation.z = flap;
        rightWing.current.rotation.z = -flap;

        group.current.rotation.z = Math.sin(t) * 0.1;

        const aliveTime = Date.now() - spawnTime;
        let opacity = 1;
        let scale = 1;

        if (aliveTime < BIRD_CONFIG.FADE_DURATION) {
            const progress = aliveTime / BIRD_CONFIG.FADE_DURATION;
            opacity = progress;
            scale = progress;
        }
        else if (aliveTime > BIRD_CONFIG.LIFETIME - BIRD_CONFIG.FADE_DURATION) {
            const remaining = BIRD_CONFIG.LIFETIME - aliveTime;
            const progress = remaining / BIRD_CONFIG.FADE_DURATION;
            opacity = Math.max(0, progress);
            scale = Math.max(0, progress);
        }

        group.current.scale.setScalar(scale);

        if (bodyMat.current) bodyMat.current.opacity = opacity;
        if (leftWingMat.current) leftWingMat.current.opacity = opacity;
        if (rightWingMat.current) rightWingMat.current.opacity = opacity;
    });

    return (
        <group ref={group}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.2, 1.0, 4]} />
                <meshStandardMaterial ref={bodyMat} color={color} roughness={0.8} transparent />
            </mesh>

            <mesh ref={leftWing} position={[0.25, 0, 0.2]}>
                <boxGeometry args={[1.0, 0.05, 0.4]} />
                <meshStandardMaterial ref={leftWingMat} color={color} roughness={0.8} transparent />
            </mesh>
            <mesh ref={rightWing} position={[-0.25, 0, 0.2]}>
                <boxGeometry args={[1.0, 0.05, 0.4]} />
                <meshStandardMaterial ref={rightWingMat} color={color} roughness={0.8} transparent />
            </mesh>
        </group>
    );
};

interface BirdData {
    id: number;
    position: THREE.Vector3;
    velocity: THREE.Vector3;
    speed: number;
    offset: number;
    rotation: THREE.Euler;
    spawnTime: number;
    color: string;
}

export function Birds() {
    const [birds, setBirds] = useState<BirdData[]>([]);
    const lastCleanupRef = useRef(0);

    const spawnFlock = () => {
        const count = Math.floor(Math.random() * (BIRD_CONFIG.FLOCK_SIZE_MAX - BIRD_CONFIG.FLOCK_SIZE_MIN)) + BIRD_CONFIG.FLOCK_SIZE_MIN;

        const flockColor = BIRD_CONFIG.FLOCK_COLORS[Math.floor(Math.random() * BIRD_CONFIG.FLOCK_COLORS.length)];

        const flightAngle = Math.random() * Math.PI * 2;
        const dirX = Math.cos(flightAngle);
        const dirZ = Math.sin(flightAngle);
        const velocity = new THREE.Vector3(dirX, 0, dirZ);

        const lateralOffset = (Math.random() - 0.5) * 2 * BIRD_CONFIG.VISIBLE_RADIUS;

        const perpX = -dirZ;
        const perpZ = dirX;

        const passX = perpX * lateralOffset;
        const passZ = perpZ * lateralOffset;

        const startX = passX - (dirX * BIRD_CONFIG.SPAWN_DISTANCE);
        const startZ = passZ - (dirZ * BIRD_CONFIG.SPAWN_DISTANCE);

        const newBirds: BirdData[] = [];
        for (let i = 0; i < count; i++) {
            const speed = BIRD_CONFIG.SPEED_MIN + Math.random() * (BIRD_CONFIG.SPEED_MAX - BIRD_CONFIG.SPEED_MIN);

            const swarmOffsetX = (Math.random() - 0.5) * 6;
            const swarmOffsetZ = (Math.random() - 0.5) * 6;
            const height = BIRD_CONFIG.HEIGHT_MIN + Math.random() * (BIRD_CONFIG.HEIGHT_MAX - BIRD_CONFIG.HEIGHT_MIN);

            newBirds.push({
                id: Math.random(),
                position: new THREE.Vector3(startX + swarmOffsetX, height, startZ + swarmOffsetZ),
                velocity: velocity.clone(),
                speed: speed,
                offset: Math.random() * 100,
                rotation: new THREE.Euler(0, 0, 0),
                spawnTime: Date.now(),
                color: flockColor
            });
        }

        setBirds(prev => [...prev, ...newBirds]);
    };

    useFrame(() => {
        const now = Date.now();
        if (birds.length < BIRD_CONFIG.MAX_BIRDS && Math.random() < BIRD_CONFIG.SPAWN_RATE) {
            spawnFlock();
        }

        if (now - lastCleanupRef.current > 1000) {
            lastCleanupRef.current = now;
            setBirds(prev => {
                const remaining = prev.filter(b => now - b.spawnTime < BIRD_CONFIG.LIFETIME);
                return remaining.length !== prev.length ? remaining : prev;
            });
        }
    });

    return (
        <group>
            {birds.map(bird => (
                <Bird
                    key={bird.id}
                    initialPosition={bird.position}
                    velocity={bird.velocity}
                    speed={bird.speed}
                    offset={bird.offset}
                    color={bird.color}
                    spawnTime={bird.spawnTime}
                />
            ))}
        </group>
    );
}
