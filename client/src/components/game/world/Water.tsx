import { useRef, useMemo } from 'react';
import { useFrame, extend } from '@react-three/fiber';
import type { ThreeElement } from '@react-three/fiber';
import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';
import { getCycleColors } from '@/components/game/render/Lightning';

// Shared Noise Functions
const noiseFunctions = `
vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`;

const vertexShader = `
  uniform float uTime;
  
  varying vec2 vUv;
  varying vec3 vPosition;
  
  ${noiseFunctions}
  
  void main() {
    vUv = uv;
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    
    // VERTEX DISPLACEMENT
    // We want the 'Shore Waves' to have height
    float dist = length(modelPosition.xz);
    
    // Wave Logic matching the fragment shader
    // Concentric waves moving outward
    float radius = dist + snoise(modelPosition.xz * 0.02 + uTime * 0.05) * 10.0;
    float waveHeight = sin(radius * 0.4 - uTime * 4.0);
    
    // Mask logic
    // We only want height near the shore, not in deep ocean
    // 160 -> 280 is the active zone.
    float heightMask = smoothstep(300.0, 150.0, dist);
    
    // Apply displacement to Y (Up)
    // We multiply by waveHeight (~ -1 to 1) and heightMask
    // Peak height: 1.5 units
    modelPosition.y += waveHeight * heightMask * 1.5;

    vPosition = modelPosition.xyz;
    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uLineColor;
  uniform float uScale;
  uniform float uThickness;
  uniform float uSpeed;

  varying vec2 vUv;
  varying vec3 vPosition;

  ${noiseFunctions}

  void main() {
    vec2 worldPos = vPosition.xz;
    float dist = length(worldPos);
    
    // ---------------------------------------------
    // PATTERN A: SHORE (Outward Ripples)
    // ---------------------------------------------
    // Distort the distance for organic shore shape
    float shoreDistortion = snoise(worldPos * 0.02 + uTime * 0.05) * 10.0;
    float radius = dist + shoreDistortion;
    
    // Concentric waves moving outward
    float waveCycle = sin(radius * 0.4 - uTime * 4.0); 
    float shoreLines = smoothstep(0.95 - 0.1, 0.95, waveCycle); 
    
    // Break up shore lines
    float shoreBreak = snoise(worldPos * 0.1 + uTime * 0.1);
    shoreLines *= smoothstep(0.2, 0.5, shoreBreak);

    // ---------------------------------------------
    // PATTERN B: DEEP OCEAN (Sparse Dashes)
    // ---------------------------------------------
    vec2 oceanUv = worldPos * 0.005;
    float oceanN = snoise(oceanUv * 0.8 + uTime * 0.2 * 0.5); 
    float oceanPattern = sin(oceanN * 5.0 + uTime * 0.2);
    float oceanLines = smoothstep(0.98 - 0.02, 0.98, oceanPattern); 
    
    // Cut ocean lines
    float oceanCut = snoise(oceanUv * 4.0 + uTime * 0.1);
    oceanLines *= smoothstep(0.3, 0.4, oceanCut);

    // ---------------------------------------------
    // MIXING ZONES
    // ---------------------------------------------
    
    // Shore Zone: 160 -> 280
    float mixFactor = smoothstep(160.0, 280.0, dist);
    
    // Center hole
    float centerHole = smoothstep(130.0, 150.0, dist);
    
    shoreLines *= (1.0 - mixFactor) * centerHole;
    oceanLines *= mixFactor;
    
    float finalLines = max(shoreLines, oceanLines);

    // Mix Colors
    vec3 color = mix(uBaseColor, uLineColor, finalLines);
    
    gl_FragColor = vec4(color, 0.95);
    #include <colorspace_fragment>
  }
`;

const WaterMaterial = shaderMaterial(
    {
        uTime: 0,
        uBaseColor: new THREE.Color('#3fabce'),
        uLineColor: new THREE.Color('#ffffff'),
        uScale: 1.0,
        uThickness: 0.1,
        uSpeed: 0.1
    },
    vertexShader,
    fragmentShader
);

extend({ WaterMaterial });

declare module '@react-three/fiber' {
    interface ThreeElements {
        waterMaterial: ThreeElement<typeof WaterMaterial>;
    }
}



export function Water({ timeOfDay = 0.75 }: { timeOfDay?: number }) {
    const materialRef = useRef<any>(null);

    const colors = useMemo(() => getCycleColors(timeOfDay), [timeOfDay]);

    useFrame((_, delta) => {
        if (materialRef.current) {
            materialRef.current.uTime += delta;

            // Dynamic color update
            materialRef.current.uBaseColor.lerp(colors.waterBase, 0.1);
            materialRef.current.uLineColor.lerp(colors.waterLine, 0.1);
        }
    });

    return (
        <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -2.8, 0]}
            receiveShadow
        >
            <planeGeometry args={[4000, 4000, 256, 256]} />
            <waterMaterial
                ref={materialRef}
                key={WaterMaterial.key}
                uBaseColor={colors.waterBase}
                uLineColor={colors.waterLine}
                uScale={1.0}
                uThickness={0.1}
                uSpeed={1.0}
                transparent
            />
        </mesh>
    );
}
