import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// vagues douces
const waterVertexShader = `
  uniform float uTime;
  uniform float uBigWaveAmplitude;
  uniform float uBigWaveFrequency;
  uniform float uBigWaveSpeed;
  uniform float uSmallWaveHeight;
  
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPosition;
  varying vec3 vNormal;
  
  // bruit simplifié et optimisé
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 pos = position;
    
    // grandes vagues simples
    float bigWave = sin(worldPos.x * uBigWaveFrequency + uTime * uBigWaveSpeed) * 
                    sin(worldPos.z * uBigWaveFrequency * 0.8 + uTime * uBigWaveSpeed * 0.9);
    bigWave *= uBigWaveAmplitude;
    
    // petites vagues avec bruit simple
    float smallWave = noise(worldPos.xz * 0.02 + uTime * 0.1) * uSmallWaveHeight;
    
    float elevation = bigWave + smallWave;
    pos.z += elevation;
    
    vElevation = elevation;
    vWorldPosition = worldPos.xyz;
    
    // normale approximée pour fresnel
    vNormal = normalize(vec3(-bigWave * 0.5, 1.0, -bigWave * 0.5));
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// shader fragment
const waterFragmentShader = `
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFresnelColor;
  uniform float uFresnelPower;
  uniform float uOpacity;
  
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPosition;
  varying vec3 vNormal;
  
  void main() {
    // fresnel simplifié
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), uFresnelPower);
    
    // couleur basée sur élévation
    float waveMix = smoothstep(-0.1, 0.1, vElevation);
    vec3 waterColor = mix(uDeepColor, uShallowColor, waveMix * 0.5 + 0.3);
    
    // fresnel
    waterColor = mix(waterColor, uFresnelColor, fresnel * 0.5);
    
    // highlight sur crêtes
    waterColor += vec3(smoothstep(0.05, 0.15, vElevation) * 0.12);
    
    gl_FragColor = vec4(waterColor, uOpacity);
  }
`;

// eau turquoise tropicale optimisée
export function Water() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  // uniforms mémorisés
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBigWaveAmplitude: { value: 0.12 },
      uBigWaveFrequency: { value: 0.015 },
      uBigWaveSpeed: { value: 0.4 },
      uSmallWaveHeight: { value: 0.06 },
      // palette turquoise
      uShallowColor: { value: new THREE.Color('#7fe5e5') },
      uDeepColor: { value: new THREE.Color('#1fb8c9') },
      uFresnelColor: { value: new THREE.Color('#b8f4f4') },
      uFresnelPower: { value: 2.5 },
      uOpacity: { value: 0.88 },
    }),
    []
  );

  // animation
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group>
      {/* fond unique pour la profondeur */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
        <planeGeometry args={[2000, 2000]} />
        <meshBasicMaterial color="#0fa8b8" />
      </mesh>

      {/* surface principale - 64x64 segments (optimisé) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[2000, 2000, 64, 64]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={waterVertexShader}
          fragmentShader={waterFragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
