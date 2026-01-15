import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const rainVertexShader = `
  attribute vec3 aPosition;
  attribute float aSpeed;
  attribute float aLength;
  
  uniform float uTime;
  
  varying vec2 vUv;
  
  void main() {
    vUv = uv;
    
    float fall = mod(aPosition.y - uTime * aSpeed, 100.0);
    vec3 centerPos = vec3(aPosition.x, fall, aPosition.z);
    
    vec4 viewPos = viewMatrix * modelMatrix * vec4(centerPos, 1.0);
    
    viewPos.x += position.x * 0.1;
    viewPos.y += position.y * aLength;
    
    gl_Position = projectionMatrix * viewPos;
  }
`;

const rainFragmentShader = `
  varying vec2 vUv;
  
  void main() {
    float alpha = smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
    gl_FragColor = vec4(0.8, 0.9, 1.0, alpha * 0.5);
  }
`;

export function Rain() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 2000;

  const { positions, speeds, lengths } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const lengths = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Area size 400x400
      positions[i * 3 + 0] = (Math.random() - 0.5) * 400; // X
      positions[i * 3 + 1] = Math.random() * 100;         // Y start (0 to 100 height)
      positions[i * 3 + 2] = (Math.random() - 0.5) * 400; // Z

      speeds[i] = Math.random() * 20 + 20; // Fast fall
      lengths[i] = Math.random() * 2 + 1;  // Length of streak
    }
    return { positions, speeds, lengths };
  }, []);

  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: rainVertexShader,
    fragmentShader: rainFragmentShader,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }), []);

  useFrame((_, delta) => {
    if (material) material.uniforms.uTime.value += delta;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <primitive object={material} attach="material" />
      <instancedBufferAttribute attach="geometry-attributes-aPosition" args={[positions, 3]} />
      <instancedBufferAttribute attach="geometry-attributes-aSpeed" args={[speeds, 1]} />
      <instancedBufferAttribute attach="geometry-attributes-aLength" args={[lengths, 1]} />
    </instancedMesh>
  );
}
