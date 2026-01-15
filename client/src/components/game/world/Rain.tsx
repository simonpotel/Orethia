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
    vec3 pos = position; // local geometry (1x1 vertical plane)
    
    // Scale length locally (stretch vertically)
    pos.y *= aLength;
    pos.x *= 0.1; // Make it thin
    
    // Animation: Fall down Y axis
    // Initial Y - time * speed
    float fall = mod(aPosition.y - uTime * aSpeed, 100.0);
    
    // World Position
    // We center the fall range around 0-50 or something
    vec3 worldPos = vec3(aPosition.x, fall, aPosition.z);
    
    worldPos += pos;
    
    // Billboard logic (optional, but for rain streaks usually they just face one way or camera)
    // For simple vertical streaks, standard identity orientation is often okay if they are just lines.
    
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(worldPos, 1.0);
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
