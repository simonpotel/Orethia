import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const thunderVertexShader = `
  attribute vec3 aPosition;
  attribute float aSpeed;
  attribute float aLength;
  
  uniform float uTime;
  
  varying vec2 vUv;
  
  void main() {
    vUv = uv;
    
    // Faster rain fall logic
    float fall = mod(aPosition.y - uTime * aSpeed, 100.0);
    vec3 centerPos = vec3(aPosition.x, fall, aPosition.z);
    
    vec4 viewPos = viewMatrix * modelMatrix * vec4(centerPos, 1.0);
    
    // Billboard effect
    viewPos.x += position.x * 0.1;
    viewPos.y += position.y * aLength;
    
    gl_Position = projectionMatrix * viewPos;
  }
`;

const thunderFragmentShader = `
  varying vec2 vUv;
  
  void main() {
    float alpha = smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
    gl_FragColor = vec4(0.8, 0.9, 1.0, alpha * 0.6);
  }
`;

import { useGameState } from '@/hooks/useGameState';

export function Thunder() {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const lightRef = useRef<THREE.DirectionalLight>(null);
    const pointLightRef = useRef<THREE.PointLight>(null);
    const ambientRef = useRef<THREE.AmbientLight>(null);
    const count = 3000;
    const { options } = useGameState();

    const { positions, speeds, lengths } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const speeds = new Float32Array(count);
        const lengths = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            positions[i * 3 + 0] = (Math.random() - 0.5) * 400;
            positions[i * 3 + 1] = Math.random() * 100;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 400;

            speeds[i] = Math.random() * 50 + 40;
            lengths[i] = Math.random() * 3 + 2;
        }
        return { positions, speeds, lengths };
    }, []);

    const material = useMemo(() => new THREE.ShaderMaterial({
        vertexShader: thunderVertexShader,
        fragmentShader: thunderFragmentShader,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    }), []);

    const flashData = useRef({
        isActive: false,
        timer: 0,
        duration: 0,
        nextFlashDelay: Math.random() * 3
    });

    useFrame((_state, delta) => {
        if (material) material.uniforms.uTime.value += delta;
        if (options.epilepticMode) {
            if (lightRef.current) lightRef.current.intensity = 0;
            if (pointLightRef.current) pointLightRef.current.intensity = 0;
            if (ambientRef.current) ambientRef.current.intensity = 0;
            return;
        }

        const flash = flashData.current;

        if (flash.isActive) {
            flash.timer += delta;

            const intensity = Math.random() > 0.3 ? 15 + Math.random() * 20 : 0;

            if (lightRef.current) lightRef.current.intensity = intensity;
            if (pointLightRef.current) {
                pointLightRef.current.intensity = intensity;
                if (intensity > 10) {
                    pointLightRef.current.position.set(
                        (Math.random() - 0.5) * 200,
                        100,
                        (Math.random() - 0.5) * 200
                    );
                }
            }
            if (ambientRef.current) ambientRef.current.intensity = intensity * 0.1;

            if (flash.timer >= flash.duration) {
                flash.isActive = false;
                flash.nextFlashDelay = Math.random() * 4 + 1;

                if (lightRef.current) lightRef.current.intensity = 0;
                if (pointLightRef.current) pointLightRef.current.intensity = 0;
                if (ambientRef.current) ambientRef.current.intensity = 0;
            }
        } else {
            flash.nextFlashDelay -= delta;
            if (flash.nextFlashDelay <= 0) {
                flash.isActive = true;
                flash.timer = 0;
                flash.duration = 0.1 + Math.random() * 0.4;
            }
        }
    });

    return (
        <group>
            <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
                <planeGeometry args={[1, 1]} />
                <primitive object={material} attach="material" />
                <instancedBufferAttribute attach="geometry-attributes-aPosition" args={[positions, 3]} />
                <instancedBufferAttribute attach="geometry-attributes-aSpeed" args={[speeds, 1]} />
                <instancedBufferAttribute attach="geometry-attributes-aLength" args={[lengths, 1]} />
            </instancedMesh>

            <ambientLight ref={ambientRef} color="#aaddff" intensity={0} />
            <directionalLight ref={lightRef} position={[0, 200, 0]} color="#ffffff" intensity={0} />
            <pointLight ref={pointLightRef} position={[0, 100, 0]} distance={500} decay={1} color="#ccddff" intensity={0} />
        </group>
    );
}
