import { useRef, useMemo } from 'react';
import { useFrame, extend, useLoader } from '@react-three/fiber';
import type { ThreeElement } from '@react-three/fiber';
import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';
import { getCycleColors } from '@/components/game/render/Lightning';
import { useWavesMask } from './WavesMask';

// 3D Simplex Noise for dynamic wave breaks
const noiseFunctions = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy) );
  vec3 x0 =   v - i + dot(i, C.xxx) ;

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute( permute( permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));

  float n_ = 0.142857142857;
  vec3  ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_ );

  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4( x.xy, y.xy );
  vec4 b1 = vec4( x.zw, y.zw );

  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;

  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1),
                                dot(p2,x2), dot(p3,x3) ) );
}
`;

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vLocalPosition;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vLocalPosition = position;
    vPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uLineColor;
  uniform sampler2D uCoastMask;
  uniform sampler2D uCoveMask;
  uniform sampler2D uWaterMask;
  uniform sampler2D uCausticTexture;
  uniform float uExtent;
  uniform vec2 uCenter;

  // Animation settings
  uniform float uWaterOpacity;
  uniform float uWaterSpeed;
  uniform float uWaterFreq;
  uniform float uWaterAngle;
  uniform float uWaterBrightness;
  uniform float uWaterContrast;

  uniform float uWaveSpeed;
  uniform float uWaveCount;
  uniform float uWaveOpacity;
  uniform float uWaveNoiseBreak;
  uniform float uWaveWidth;
  uniform float uWaveOffset;

  varying vec2 vUv;
  varying vec3 vLocalPosition;
  varying vec3 vPosition;

  ${noiseFunctions}

  void main() {
    // Correct mapping by centering on the map's bounding box center
    // local_x = World X, local_y = World Z (since rotated horizontal)
    vec2 pos = vLocalPosition.xy; 
    vec2 coastUV = (pos - uCenter) / (uExtent * 2.0) + 0.5;

    // Strict boundary check
    if (coastUV.x < 0.0 || coastUV.x > 1.0 || coastUV.y < 0.0 || coastUV.y > 1.0) discard;

    // Tile Masking (Captured B-Channel which is 1 for water, 0 for land if not water)
    vec4 maskSample = texture2D(uWaterMask, coastUV);
    bool isWater = maskSample.b > (maskSample.r * 2.0) && maskSample.b > (maskSample.g * 1.15) && (maskSample.b - maskSample.r) > 0.1;
    if (!isWater) discard;

    // ---- Sparkles ----
    vec2 drift = vec2(cos(uWaterAngle), sin(uWaterAngle)) * uWaterSpeed * 0.015;
    vec2 waterUV = pos * uWaterFreq * 0.1 + uTime * drift;
    float causticVal = texture2D(uCausticTexture, waterUV).r;
    float sparkle = clamp((causticVal - uWaterBrightness) * uWaterContrast, 0.0, 1.0);
    vec3 waterSparkleColor = vec3(sparkle);
    float totalSparkleAlpha = sparkle * uWaterOpacity;

    // ---- Waves ----
    float gradSample = texture2D(uCoastMask, coastUV).r;
    float coveSample = texture2D(uCoveMask, coastUV).r;

    float outwardDist = clamp(1.0 - gradSample, 0.0, 1.0);
    float wavePhase = sin(outwardDist * uWaveCount * 6.28318 - uTime * uWaveSpeed) * 0.5 + 0.5;
    float baseThreshold = mix(uWaveWidth, 0.99, outwardDist);
    float waveThreshold = mix(baseThreshold, 1.0, coveSample);
    float waveBand = clamp((wavePhase - waveThreshold) * 40.0, 0.0, 1.0);

    float noiseVal = snoise(vec3(pos.x * 1.5, pos.y * 1.5, uTime * 0.12)) * 0.5 + 0.5;
    float breakMask = clamp((noiseVal - uWaveNoiseBreak * 2.0) * 10.0, 0.0, 1.0);
    float waveAlpha = waveBand * breakMask * clamp(outwardDist * 8.0, 0.0, 1.0) * clamp((1.0 - outwardDist) * 5.0, 0.0, 1.0) * uWaveOpacity * (1.0 - coveSample);

    vec3 finalColor = uBaseColor;
    finalColor += waterSparkleColor * totalSparkleAlpha * breakMask;
    finalColor = mix(finalColor, uLineColor, waveAlpha);

    gl_FragColor = vec4(finalColor, 0.98);
    #include <colorspace_fragment>
  }
`;

const WaterMaterial = shaderMaterial(
    {
        uTime: 0,
        uBaseColor: new THREE.Color('#3fabce'),
        uLineColor: new THREE.Color('#ffffff'),
        uCoastMask: new THREE.Texture(),
        uCoveMask: new THREE.Texture(),
        uWaterMask: new THREE.Texture(),
        uCausticTexture: new THREE.Texture(),
        uExtent: 90.0,
        uCenter: new THREE.Vector2(0, 0),

        uWaterOpacity: 0.15,
        uWaterSpeed: 0.3,
        uWaterFreq: 0.9,
        uWaterAngle: 0.0,
        uWaterBrightness: 0.29,
        uWaterContrast: 17.5,

        uWaveSpeed: 2.0,
        uWaveCount: 4.0,
        uWaveOpacity: 0.5,
        uWaveNoiseBreak: 0.135,
        uWaveWidth: 0.61,
        uWaveOffset: 0.3,
    },
    vertexShader,
    fragmentShader
);

extend({ WaterMaterial });

declare module '@react-three/fiber' {
    interface ThreeElements {
        waterMaterial: ThreeElement<typeof WaterMaterial> & {
            uBaseColor?: THREE.Color;
            uLineColor?: THREE.Color;
            uCausticTexture?: THREE.Texture | null;
            uCoastMask?: THREE.Texture | null;
            uCoveMask?: THREE.Texture | null;
            uWaterMask?: THREE.Texture | null;
            uExtent?: number;
            uCenter?: THREE.Vector2;
            transparent?: boolean;
            depthWrite?: boolean;
        };
    }
}

export function Water({ timeOfDay = 0.75 }: { timeOfDay?: number }) {
    const materialRef = useRef<any>(null);
    const masks = useWavesMask();
    const causticTex = useLoader(THREE.TextureLoader, '/textures/caustic.png');
    
    useMemo(() => {
        if (causticTex) {
            causticTex.wrapS = causticTex.wrapT = THREE.RepeatWrapping;
            causticTex.minFilter = THREE.LinearFilter;
            causticTex.magFilter = THREE.LinearFilter;
        }
    }, [causticTex]);

    const colors = useMemo(() => getCycleColors(timeOfDay), [timeOfDay]);

    useFrame((_, delta) => {
        if (materialRef.current) {
            materialRef.current.uTime += delta;
            materialRef.current.uBaseColor.lerp(colors.waterBase, 0.1);
            materialRef.current.uLineColor.lerp(colors.waterLine, 0.1);
            
            if (masks) {
                materialRef.current.uCoastMask = masks.coastMask;
                materialRef.current.uCoveMask = masks.coveMask;
                materialRef.current.uWaterMask = masks.waterMask;
                materialRef.current.uExtent = masks.extent;
                materialRef.current.uCenter.copy(masks.center);
            }
        }
    });

    return (
        <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -1.8, 0]} // Lowered slightly more for safety
            renderOrder={-10}
        >
            <planeGeometry args={[20000, 20000]} />
            <waterMaterial
                ref={materialRef}
                key={WaterMaterial.key}
                uBaseColor={colors.waterBase}
                uLineColor={colors.waterLine}
                uCausticTexture={causticTex}
                uCoastMask={masks?.coastMask || undefined}
                uCoveMask={masks?.coveMask || undefined}
                uWaterMask={masks?.waterMask || undefined}
                uExtent={masks?.extent || 90}
                uCenter={masks?.center || new THREE.Vector2(0, 0)}
                transparent
                depthWrite={true}
            />
        </mesh>
    );
}
