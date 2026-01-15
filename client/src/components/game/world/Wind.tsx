import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const windVertexShader = `
  attribute vec3 aPosition;
  attribute float aSpeed;
  attribute float aLength;
  
  uniform float uTime;
  
  varying vec2 vUv;
  
  void main() {
    vUv = uv;
    vec3 pos = position; 
    
    pos.x *= aLength;
    
    float flow = mod(aPosition.x + uTime * aSpeed, 400.0) - 200.0;
    
    vec3 worldPos = vec3(flow, aPosition.y, aPosition.z);
    
    worldPos += pos;
    
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(worldPos, 1.0);
  }
`;

const windFragmentShader = `
  varying vec2 vUv;
  
  void main() {
    float alpha = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
    alpha *= smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
    
    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha * 0.3);
  }
`;

export function Wind() {
    const meshRef = useRef<THREE.InstancedMesh>(null);

    const count = 200;

    const { positions, speeds, lengths } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const speeds = new Float32Array(count);
        const lengths = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            positions[i * 3 + 0] = (Math.random() - 0.5) * 400;
            positions[i * 3 + 1] = Math.random() * 20 + 5;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 400;

            speeds[i] = Math.random() * 20 + 10;

            lengths[i] = Math.random() * 10 + 5;
        }

        return { positions, speeds, lengths };
    }, []);

    const material = useMemo(() => new THREE.ShaderMaterial({
        vertexShader: windVertexShader,
        fragmentShader: windFragmentShader,
        uniforms: {
            uTime: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    }), []);

    useFrame((_state, delta) => {
        if (material) {
            material.uniforms.uTime.value += delta;
        }
    });

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
            <planeGeometry args={[1, 0.2]} />
            <primitive object={material} attach="material" />

            <instancedBufferAttribute attach="geometry-attributes-aPosition" args={[positions, 3]} />
            <instancedBufferAttribute attach="geometry-attributes-aSpeed" args={[speeds, 1]} />
            <instancedBufferAttribute attach="geometry-attributes-aLength" args={[lengths, 1]} />
        </instancedMesh>
    );
}
