import { useEffect, useMemo, useRef } from 'react';
import { useFrame, extend, useThree } from '@react-three/fiber';
import type { ThreeElement } from '@react-three/fiber';
import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';
import { getCycleColors } from '@/components/game/render/Lightning';
import { useWavesMask } from './WavesMask';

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
  uniform sampler2D uCoastMask;
  uniform float uExtent;
  uniform vec2 uCenter;
  uniform mat4 uGameMatrix;

  varying vec3 vWorldPosition;

  ${noiseFunctions}

  void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    vec4 gamePosition = uGameMatrix * vec4(position, 1.0);
    vec2 worldPos = gamePosition.xz;

    // Calcul des UVs du masque côtier pour ce vertex
    vec2 coastUV = vec2(
      (worldPos.x - uCenter.x) / (uExtent * 2.0) + 0.5,
      -(worldPos.y - uCenter.y) / (uExtent * 2.0) + 0.5
    );

    float heightMask = 0.0;
    bool isOutOfBounds = coastUV.x < 0.0 || coastUV.x > 1.0 || coastUV.y < 0.0 || coastUV.y > 1.0;
    
    if (!isOutOfBounds) {
      float coastSample = texture2D(uCoastMask, coastUV).r;
      // On inverse le masque pour avoir 1.0 près de la côte et 0.0 au large
      float coastDist = clamp(1.0 - coastSample, 0.0, 1.0);
      
      // On veut que les vagues 3D soient uniquement près de la côte
      heightMask = smoothstep(0.4, 0.0, coastDist);
    }

    // Animation 3D de l'eau (identique à l'ancienne version)
    float dist = length(worldPos);
    float radius = dist + snoise(worldPos * 0.02 + uTime * 0.05) * 10.0;
    float waveHeight = sin(radius * 0.4 - uTime * 4.0);
    
    // Application de la hauteur uniquement là où heightMask est fort (sur la côte)
    float worldScale = length(modelMatrix[1].xyz);
    modelPosition.y += waveHeight * heightMask * 1.5 * worldScale;

    vWorldPosition = gamePosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * modelPosition;
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uLineColor;
  uniform sampler2D uCoastMask;
  uniform float uExtent;
  uniform vec2 uCenter;
  uniform float uZoom;

  uniform float uWaveSpeed;
  uniform float uWaveCount;
  uniform float uWaveOpacity;
  uniform float uWaveOffset;
  uniform float uShoreEdge;

  varying vec3 vWorldPosition;

  ${noiseFunctions}

  void main() {
    vec2 worldPos = vWorldPosition.xz;
    vec2 coastUV = vec2(
      (worldPos.x - uCenter.x) / (uExtent * 2.0) + 0.5,
      -(worldPos.y - uCenter.y) / (uExtent * 2.0) + 0.5
    );

    bool isOutOfBounds = coastUV.x < 0.0 || coastUV.x > 1.0 || coastUV.y < 0.0 || coastUV.y > 1.0;

    if (uZoom <= 3.0) {
      gl_FragColor = vec4(uBaseColor, 1.0);
      #include <colorspace_fragment>
      return;
    }

    float zoomFade = smoothstep(3.0, 5.0, uZoom);
    
    // Eau unie, sans dégradé de profondeur
    vec3 finalColor = uBaseColor;
    float detail = 0.0;
    float globalCoastDist = 1.0; // Par défaut (au large), la distance est maximale

    if (!isOutOfBounds) {
      float coastSample = texture2D(uCoastMask, coastUV).r;
      float coastDist = clamp(1.0 - coastSample, 0.0, 1.0);
      globalCoastDist = coastDist;

      // Noise pour casser la continuité des vagues
      float shoreBreak = snoise(worldPos * 0.1 + uTime * 0.1);
      float breakMask = smoothstep(0.2, 0.5, shoreBreak);

      // Ligne de rivage fine
      float shoreLine = step(coastDist, uShoreEdge) * breakMask;
      detail = max(detail, shoreLine * 0.85);

      // Vagues concentriques le long des côtes
      float waveStart = uWaveOffset;
      float waveEnd = waveStart + 0.55;
      float inRange = smoothstep(waveStart, waveStart + 0.04, coastDist)
        * (1.0 - smoothstep(waveEnd - 0.04, waveEnd, coastDist));
      float localDist = clamp((coastDist - waveStart) / max(waveEnd - waveStart, 0.001), 0.0, 1.0);
      float wavePhase = fract(localDist * uWaveCount - uTime * uWaveSpeed * 0.12);
      float waveLine = step(0.93, wavePhase) * breakMask;
      float nearCoast = smoothstep(0.0, 0.25, coastSample);
      detail = max(detail, waveLine * inRange * nearCoast * uWaveOpacity);
    }

    // Vagues du grand large
    vec2 oceanUv = worldPos * 0.045;
    float oceanN = snoise(oceanUv * 0.8 + uTime * 0.2 * 0.5); 
    float oceanPattern = sin(oceanN * 5.0 + uTime * 0.2);
    float oceanLines = smoothstep(0.98 - 0.02, 0.98, oceanPattern); 
    
    // Casser les vagues du grand large
    float oceanCut = snoise(oceanUv * 4.0 + uTime * 0.1);
    oceanLines *= smoothstep(0.3, 0.4, oceanCut);

    // Fade-in ultra précis basé sur la distance exacte de chaque bout de côte
    // Les vagues de la côte (concentriques) s'arrêtent vers 0.6
    // On commence l'apparition des vagues du large juste après
    float oceanMix = smoothstep(0.5, 0.85, globalCoastDist);

    // Ajouter les vagues du large avec une légère opacité
    detail = max(detail, oceanLines * oceanMix * 0.55);

    finalColor = mix(finalColor, uLineColor, detail * zoomFade);

    gl_FragColor = vec4(finalColor, 1.0);
    #include <colorspace_fragment>
  }
`;

const WaterMaterial = shaderMaterial(
  {
    uTime: 0,
    uBaseColor: new THREE.Color('#123f66'),
    uLineColor: new THREE.Color('#f2fbff'),
    uCoastMask: null as THREE.Texture | null,
    uExtent: 90.0,
    uCenter: new THREE.Vector2(0, 0),
    uZoom: 20.0,
    uGameMatrix: new THREE.Matrix4(),

    uWaveSpeed: 2.0,
    uWaveCount: 5.0,
    uWaveOpacity: 0.45,
    uWaveOffset: 0.02,
    uShoreEdge: 0.06,
  },
  vertexShader,
  fragmentShader
);

extend({ WaterMaterial });

const WATER_GAME_MATRIX = new THREE.Matrix4().compose(
  new THREE.Vector3(0, -2.8, 0),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
  new THREE.Vector3(1, 1, 1),
);

declare module '@react-three/fiber' {
  interface ThreeElements {
    waterMaterial: ThreeElement<typeof WaterMaterial> & {
      uBaseColor?: THREE.Color;
      uLineColor?: THREE.Color;
      uCoastMask?: THREE.Texture | null;
      uExtent?: number;
      uCenter?: THREE.Vector2;
      uZoom?: number;
      uGameMatrix?: THREE.Matrix4;
    };
  }
}

export function Water({ timeOfDay = 0.75 }: { timeOfDay?: number }) {
  const materialRef = useRef<InstanceType<typeof WaterMaterial>>(null);
  const masks = useWavesMask();
  const { camera } = useThree();
  const lastMaskStateRef = useRef({
    coastMask: null as THREE.Texture | null,
    extent: Number.NaN,
    centerX: Number.NaN,
    centerY: Number.NaN,
  });

  const colors = useMemo(() => getCycleColors(timeOfDay), [timeOfDay]);

  useEffect(() => {
    if (!materialRef.current || !masks) return;

    const last = lastMaskStateRef.current;
    const hasChanged =
      last.coastMask !== masks.coastMask ||
      last.extent !== masks.extent ||
      last.centerX !== masks.center.x ||
      last.centerY !== masks.center.y;

    if (!hasChanged) return;

    materialRef.current.uCoastMask = masks.coastMask;
    materialRef.current.uExtent = masks.extent;
    materialRef.current.uCenter.copy(masks.center);

    lastMaskStateRef.current = {
      coastMask: masks.coastMask,
      extent: masks.extent,
      centerX: masks.center.x,
      centerY: masks.center.y,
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
      position={[0, -2.8, 0]}
      renderOrder={-10}
      castShadow={false}
      receiveShadow={false}
    >
      <planeGeometry args={[20000, 20000, 512, 512]} />
      <waterMaterial
        ref={materialRef}
        key={WaterMaterial.key}
        uBaseColor={colors.waterBase}
        uLineColor={colors.waterLine}
        uCoastMask={masks?.coastMask}
        uExtent={masks?.extent}
        uCenter={masks?.center}
        uZoom={
          camera.type === 'OrthographicCamera'
            ? (camera as THREE.OrthographicCamera).zoom
            : 20
        }
        uGameMatrix={WATER_GAME_MATRIX}
      />
    </mesh>
  );
}
