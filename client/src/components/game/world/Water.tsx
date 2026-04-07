import { useRef, useMemo } from 'react';
import { useFrame, extend, useLoader, useThree } from '@react-three/fiber';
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
  uniform float uZoom;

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
    vec2 worldPos = vPosition.xz;
    vec2 coastUV = vec2(
        (worldPos.x - uCenter.x) / (uExtent * 2.0) + 0.5,
        -(worldPos.y - uCenter.y) / (uExtent * 2.0) + 0.5
    );

    // Strict boundary check (avoid holes inside by clamping or discarding out of bounds properly, though discard is fine outside camera)
    if (coastUV.x < 0.0 || coastUV.x > 1.0 || coastUV.y < 0.0 || coastUV.y > 1.0) discard;

    // Tile Masking (Captured B-Channel which is 1 for water, 0 for land if not water)
    vec4 maskSample = texture2D(uWaterMask, coastUV);
    bool isWater = maskSample.b > (maskSample.r * 2.0) && maskSample.b > (maskSample.g * 1.15) && (maskSample.b - maskSample.r) > 0.1;
    if (!isWater) discard;

    // ---- Sparkles (Mixed Layers to break honeycomb repetition) ----
    vec2 drift = vec2(cos(uWaterAngle), sin(uWaterAngle)) * uWaterSpeed * 0.015;
    
    // Primary layer
    vec2 waterUV1 = worldPos * uWaterFreq * 0.04 + uTime * drift;
    float caustic1 = texture2D(uCausticTexture, waterUV1).r;
    
    // Secondary layer: different scale and opposite drift to break the grid
    vec2 waterUV2 = worldPos * uWaterFreq * 0.032 - uTime * drift * 0.7 + vec2(12.5, 7.1);
    float caustic2 = texture2D(uCausticTexture, waterUV2).r;
    
    // Combine them with a multiplicative approach for more "web-like" intersections
    float causticVal = sqrt(caustic1 * caustic2) * 1.3;
    
    float sparkle = clamp((causticVal - uWaterBrightness) * (uWaterContrast * 0.6), 0.0, 1.0);
    vec3 waterSparkleColor = vec3(sparkle);
    
    // Fade out caustics when zoomed out
    float zoomFade = smoothstep(10.0, 16.0, uZoom);
    float totalSparkleAlpha = sparkle * uWaterOpacity * zoomFade;

    // ---- Waves ----
    float gradSample = texture2D(uCoastMask, coastUV).r;
    float coveSample = texture2D(uCoveMask, coastUV).r;

    float outwardDist = clamp(1.0 - gradSample, 0.0, 1.0);
    
    // Limits the wave to a specific band
    float waveStart = uWaveOffset;
    float waveEnd = uWaveOffset + 0.6;
    float localDist = clamp((outwardDist - waveStart) / 0.6, 0.0, 1.0);
    float inRange = clamp((outwardDist - waveStart) * 20.0, 0.0, 1.0) * clamp((waveEnd - outwardDist) * 20.0, 0.0, 1.0);

    float wavePhase = sin(localDist * uWaveCount * 6.28318 - uTime * uWaveSpeed) * 0.5 + 0.5;
    float baseThreshold = mix(uWaveWidth, 0.99, localDist);
    float waveThreshold = mix(baseThreshold, 1.0, coveSample);
    float waveBand = clamp((wavePhase - waveThreshold) * 40.0, 0.0, 1.0);

    // Modified frequencies to get much broader and distinct wave gaps
    float noiseValHi = snoise(vec3(worldPos.x * 0.45, worldPos.y * 0.45, uTime * 0.15));
    float noiseValLo = snoise(vec3(worldPos.x * 0.15, worldPos.y * 0.15, uTime * 0.08));
    float noiseValComb = (noiseValHi * 0.6 + noiseValLo * 0.4) * 0.5 + 0.5;
    
    // Higher threshold multiplier (3.8) to push more areas into 0.0, creating gaps
    float breakMask = clamp((noiseValComb - uWaveNoiseBreak * 3.8) * 15.0, 0.0, 1.0);
    float broken = waveBand * breakMask;

    float fadeIn = clamp(localDist * 8.0, 0.0, 1.0);
    float fadeOut = clamp((1.0 - localDist) * 5.0, 0.0, 1.0);
    float nearCoast = clamp(gradSample * 3.0, 0.0, 1.0);
    float coveFadeMask = 1.0 - coveSample;

    // ---- Global Frequency Mask (to have waves only on some parts of the map) ----
    // This removes the "everywhere" look and cleans up small isolated islands
    float globalPresence = snoise(vec3(worldPos.x * 0.03, worldPos.y * 0.03, uTime * 0.02)) * 0.5 + 0.5;
    float globalWaveMask = smoothstep(0.45, 0.7, globalPresence);
    
    // Additional island filter to suppress waves around small objects
    float islandNoise = snoise(vec3(worldPos.x * 0.08, worldPos.y * 0.08, 10.0)) * 0.5 + 0.5;
    float islandFilter = smoothstep(0.4, 0.6, islandNoise);

    float waveAlpha = broken * fadeIn * fadeOut * inRange * nearCoast * uWaveOpacity * coveFadeMask * globalWaveMask * islandFilter;

    // ---- Caustic Masking (suppress caustics where waves are) ----
    float uMask = clamp((abs(outwardDist - 0.5) - 0.3) * 10.0, 0.0, 1.0);
    float sparkleMask = mix(1.0, uMask, 1.0 - coveSample);
    
    vec3 caustics = waterSparkleColor * totalSparkleAlpha * sparkleMask * breakMask;

    vec3 finalColor = uBaseColor;
    finalColor += caustics;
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
        uZoom: 20.0,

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
            uZoom?: number;
            transparent?: boolean;
            depthWrite?: boolean;
        };
    }
}

export function Water({ timeOfDay = 0.75 }: { timeOfDay?: number }) {
    const materialRef = useRef<any>(null);
    const masks = useWavesMask();
    const causticTex = useLoader(THREE.TextureLoader, '/textures/caustic.png');
    const { camera } = useThree();
    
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
            
            if (camera.type === 'OrthographicCamera') {
                materialRef.current.uZoom = (camera as THREE.OrthographicCamera).zoom;
            }
            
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
