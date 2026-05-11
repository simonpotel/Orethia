import { useEffect, useMemo, useRef } from 'react';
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
  varying vec3 vWorldPosition;
  
  void main() {
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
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

  varying vec3 vWorldPosition;

  ${noiseFunctions}

  void main() {
    vec2 worldPos = vWorldPosition.xz;
    vec2 coastUV = vec2(
        (worldPos.x - uCenter.x) / (uExtent * 2.0) + 0.5,
        -(worldPos.y - uCenter.y) / (uExtent * 2.0) + 0.5
    );

    bool isOutOfBounds = coastUV.x < 0.0 || coastUV.x > 1.0 || coastUV.y < 0.0 || coastUV.y > 1.0;

    if (!isOutOfBounds) {
        // Tile Masking (Captured B-Channel which is 1 for water, 0 for land if not water)
        vec4 maskSample = texture2D(uWaterMask, coastUV);
        bool isWater = maskSample.b > (maskSample.r * 2.0) && maskSample.b > (maskSample.g * 1.15) && (maskSample.b - maskSample.r) > 0.1;
        if (!isWater) discard;
    }

    float gradSample = 0.0;
    float outwardDist = 1.0;
    bool hasCoastalDetail = false;

    if (!isOutOfBounds) {
        gradSample = texture2D(uCoastMask, coastUV).r;
        outwardDist = clamp(1.0 - gradSample, 0.0, 1.0);
        float waveStart = uWaveOffset;
        float waveEnd = waveStart + 0.6;
        hasCoastalDetail = outwardDist >= (waveStart - 0.08) && outwardDist <= (waveEnd + 0.08);
    }

    // Dès qu'on dézoome très loin (uZoom <= 3.0), on coupe absolument TOUS les calculs
    if (uZoom <= 3.0) {
        gl_FragColor = vec4(uBaseColor, 1.0);
        #include <colorspace_fragment>
        return;
    }

    // Fondu progressif des effets de l'eau entre un zoom de 3.0 (plat) et 5.0 (effets complets)
    float zoomFade = smoothstep(3.0, 5.0, uZoom);

    bool useFastWater = uZoom <= 6.0;

    // ---- Sparkles ----
    // On augmente la vitesse (0.06 au lieu de 0.015) et uWaterSpeed pour un mouvement visible
    vec2 drift = vec2(cos(uWaterAngle), sin(uWaterAngle)) * uWaterSpeed * 0.06;
    
    float causticVal = 0.0;
    
    vec2 waterUV1 = worldPos * uWaterFreq * 0.025 + uTime * drift;
    float caustic1 = texture2D(uCausticTexture, waterUV1).r;
    
    // On active la 2e couche uniquement quand on est assez zoomé (useFastWater = false)
    if (!useFastWater) {
        vec2 waterUV2 = worldPos * uWaterFreq * 0.02 - uTime * drift * 0.8 + vec2(17.3, 9.1);
        float caustic2 = texture2D(uCausticTexture, waterUV2).r;
        causticVal = sqrt(caustic1 * caustic2) * 1.15;
    } else {
        causticVal = caustic1 * 1.15;
    }
    
    float sparkleMask = 1.0;
    float breakMask = 1.0;
    float waveAlpha = 0.0;

    if (useFastWater) {
        float waveStart = uWaveOffset;
        float waveEnd = waveStart + 0.6;
        float localDist = clamp((outwardDist - waveStart) / 0.6, 0.0, 1.0);
        float inRange = clamp((outwardDist - waveStart) * 20.0, 0.0, 1.0) * clamp((waveEnd - outwardDist) * 20.0, 0.0, 1.0);
        float wavePhase = sin(localDist * uWaveCount * 6.28318 - uTime * uWaveSpeed) * 0.5 + 0.5;
        float waveBand = smoothstep(max(uWaveWidth, 0.76), 1.0, wavePhase);
        float nearCoast = clamp(gradSample * 3.0, 0.0, 1.0);
        waveAlpha = waveBand * inRange * nearCoast * (uWaveOpacity * 0.82);
        sparkleMask = 1.0 - waveAlpha * 0.7;
    } else if (hasCoastalDetail) {
        float coveSample = texture2D(uCoveMask, coastUV).r;
        
        float waveStart = uWaveOffset;
        float waveEnd = waveStart + 0.6;
        float localDist = clamp((outwardDist - waveStart) / 0.6, 0.0, 1.0);
        float inRange = clamp((outwardDist - waveStart) * 20.0, 0.0, 1.0) * clamp((waveEnd - outwardDist) * 20.0, 0.0, 1.0);

        float wavePhase = sin(localDist * uWaveCount * 6.28318 - uTime * uWaveSpeed) * 0.5 + 0.5;
        
        float baseThreshold = mix(uWaveWidth, 0.99, localDist);
        float waveThreshold = mix(baseThreshold, 1.0, coveSample);
        float waveBand = clamp((wavePhase - waveThreshold) * 40.0, 0.0, 1.0);

        // Multi-scale animated breaks (Optimisé pour ne plus lagguer)
        // On utilise un seul snoise lourd et on simule le détail fin avec des sinus très légers
        float breakNoiseLo = snoise(vec3(worldPos.x * 0.6, worldPos.y * 0.6, uTime * 0.08)) * 0.5 + 0.5;
        float breakNoiseHi = sin(worldPos.x * 3.0 + uTime * 2.0) * sin(worldPos.y * 3.0 + uTime * 1.5) * 0.5 + 0.5;
        float noiseVal = breakNoiseHi * 0.4 + breakNoiseLo * 0.6;
        
        breakMask = clamp((noiseVal - uWaveNoiseBreak * 3.0) * 20.0, 0.0, 1.0);
        float broken = waveBand * breakMask;

        float fadeIn = clamp(localDist * 8.0, 0.0, 1.0);
        float fadeOut = clamp((1.0 - localDist) * 5.0, 0.0, 1.0);
        float nearCoast = clamp(gradSample * 3.0, 0.0, 1.0);
        
        waveAlpha = broken * fadeIn * fadeOut * inRange * nearCoast * uWaveOpacity;

        // U-shaped mask — sparkles near coast (rivers) + deep water, suppressed in wave zone
        float uMask = clamp((abs(outwardDist - 0.5) - 0.3) * 10.0, 0.0, 1.0);
        sparkleMask = mix(1.0, uMask, 1.0 - coveSample);
    }

    float sparkle = clamp((causticVal - uWaterBrightness) * uWaterContrast, 0.0, 1.0);
    // On multiplie par zoomFade pour faire apparaître les caustics en douceur
    float totalSparkleAlpha = sparkle * uWaterOpacity * zoomFade;
    vec3 caustics = vec3(sparkle) * totalSparkleAlpha * sparkleMask * breakMask;

    vec3 finalColor = uBaseColor;
    
    // Additive blending for caustics and waves, pondéré par le zoom
    finalColor += caustics;
    finalColor += vec3(waveAlpha) * uLineColor * zoomFade;
    
    // Optional gradient tint from original, pondéré par le zoom
    vec3 gradientColor = vec3(0.8, 0.7, 0.2);
    finalColor += gradientColor * gradSample * 0.1 * zoomFade;

    gl_FragColor = vec4(finalColor, 1.0);
    #include <colorspace_fragment>
  }
`;

const WaterMaterial = shaderMaterial(
    {
        uTime: 0,
        uBaseColor: new THREE.Color('#3fabce'),
        uLineColor: new THREE.Color('#ffffff'),
        uCoastMask: null as THREE.Texture | null,
        uCoveMask: null as THREE.Texture | null,
        uWaterMask: null as THREE.Texture | null,
        uCausticTexture: null as THREE.Texture | null,
        uExtent: 90.0,
        uCenter: new THREE.Vector2(0, 0),
        uZoom: 20.0,

        uWaterOpacity: 0.15,
        uWaterSpeed: 1.2,
        uWaterFreq: 0.9,
        uWaterAngle: 0.0,
        uWaterBrightness: 0.25,
        uWaterContrast: 10.0,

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
        };
    }
}

export function Water({ timeOfDay = 0.75 }: { timeOfDay?: number }) {
    const materialRef = useRef<any>(null);
    const masks = useWavesMask();
    const causticTex = useLoader(THREE.TextureLoader, '/textures/caustic.webp');
    const { gl, camera } = useThree();
    const lastMaskStateRef = useRef<{ coastMask: THREE.Texture | null; coveMask: THREE.Texture | null; waterMask: THREE.Texture | null; extent: number; centerX: number; centerY: number }>({
        coastMask: null,
        coveMask: null,
        waterMask: null,
        extent: Number.NaN,
        centerX: Number.NaN,
        centerY: Number.NaN
    });

    useEffect(() => {
        causticTex.wrapS = causticTex.wrapT = THREE.RepeatWrapping;
        causticTex.generateMipmaps = true;
        causticTex.minFilter = THREE.LinearMipmapLinearFilter;
        causticTex.magFilter = THREE.LinearFilter;
        causticTex.anisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
        causticTex.needsUpdate = true;
    }, [causticTex, gl]);

    const colors = useMemo(() => getCycleColors(timeOfDay), [timeOfDay]);

    useEffect(() => {
        if (!materialRef.current || !masks) return;

        const last = lastMaskStateRef.current;
        const hasChanged =
            last.coastMask !== masks.coastMask ||
            last.coveMask !== masks.coveMask ||
            last.waterMask !== masks.waterMask ||
            last.extent !== masks.extent ||
            last.centerX !== masks.center.x ||
            last.centerY !== masks.center.y;

        if (!hasChanged) return;

        materialRef.current.uCoastMask = masks.coastMask;
        materialRef.current.uCoveMask = masks.coveMask;
        materialRef.current.uWaterMask = masks.waterMask;
        materialRef.current.uExtent = masks.extent;
        materialRef.current.uCenter.copy(masks.center);

        lastMaskStateRef.current = {
            coastMask: masks.coastMask,
            coveMask: masks.coveMask,
            waterMask: masks.waterMask,
            extent: masks.extent,
            centerX: masks.center.x,
            centerY: masks.center.y
        };
    }, [masks]);

    useFrame((_, delta) => {
        if (!materialRef.current) return;
        materialRef.current.uTime += delta;
        materialRef.current.uBaseColor.lerp(colors.waterBase, 0.1);
        materialRef.current.uLineColor.lerp(colors.waterLine, 0.1);
        if (camera.type === 'OrthographicCamera') {
            materialRef.current.uZoom = (camera as THREE.OrthographicCamera).zoom;
        }
    });

    return (
        <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -1.8, 0]} // Lowered slightly more for safety
            renderOrder={-10}
            castShadow={false}
            receiveShadow={false}
        >
            <planeGeometry args={[20000, 20000]} />
            <waterMaterial
                ref={materialRef}
                key={WaterMaterial.key}
                uBaseColor={colors.waterBase}
                uLineColor={colors.waterLine}
                uCausticTexture={causticTex}
                uCoastMask={masks?.coastMask}
                uCoveMask={masks?.coveMask}
                uWaterMask={masks?.waterMask}
                uExtent={masks?.extent}
                uCenter={masks?.center}
                uZoom={camera.type === 'OrthographicCamera' ? (camera as THREE.OrthographicCamera).zoom : 20}
            />
        </mesh>
    );
}
