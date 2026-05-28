import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const snowVertexShader = `
  attribute vec3 aPosition;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aOffset;
  
  uniform float uTime;
  
  varying vec2 vUv;
  
  void main() {
    vUv = uv;
    
    float fall = mod(aPosition.y - uTime * aSpeed, 80.0);
    
    float driftX = sin(uTime * 0.5 + aOffset) * 2.0;
    float driftZ = cos(uTime * 0.3 + aOffset) * 2.0;
    
    vec3 centerPos = vec3(aPosition.x + driftX, fall, aPosition.z + driftZ);

    vec4 viewPos = viewMatrix * modelMatrix * vec4(centerPos, 1.0);
    
    viewPos.xy += position.xy * aSize;
    
    gl_Position = projectionMatrix * viewPos;
  }
`;

const snowFragmentShader = `
  varying vec2 vUv;
  
  void main() {
    vec2 center = vUv - 0.5;
    float dist = length(center);
    float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
    
    gl_FragColor = vec4(0.86, 0.96, 1.0, alpha * 0.88);
  }
`;

export function Snow() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 12000;

  const { positions, speeds, sizes, offsets } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const offsets = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 400;
      positions[i * 3 + 1] = Math.random() * 80;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 400;

      speeds[i] = Math.random() * 2.4 + 0.8;
      sizes[i] = Math.random() * 0.32 + 0.1;
      offsets[i] = Math.random() * 100;
    }
    return { positions, speeds, sizes, offsets };
  }, []);

  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: snowVertexShader,
    fragmentShader: snowFragmentShader,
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
      <instancedBufferAttribute attach="geometry-attributes-aSize" args={[sizes, 1]} />
      <instancedBufferAttribute attach="geometry-attributes-aOffset" args={[offsets, 1]} />
    </instancedMesh>
  );
}
