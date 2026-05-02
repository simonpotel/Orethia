import { useEffect, useRef, useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameState } from '@/hooks/useGameState';
import { axialToWorld } from '@/game/grid';
import type { PacketMapTile } from '@/network/client/messageTypes';

// Dilation Shader: expands the "Bright" (1.0) values.
// Blue (isWater) is 0, Land is 1.
const dilationVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const dilationFragment = `
  uniform sampler2D tDiffuse;
  uniform vec2 uDir;
  uniform vec2 uTexelSize;
  varying vec2 vUv;

  float sampleMask(vec2 uv) {
    vec4 s = texture2D(tDiffuse, uv);
    // Blue detection (matching original)
    // Water is Pure Blue (0,0,1). Land is White (1,1,1) or Grass.
    bool isBlue = s.b > (s.r * 1.5) && s.b > (s.g * 1.5);
    float lum = dot(s.rgb, vec3(0.2126, 0.7152, 0.0722));
    return isBlue ? 0.0 : (lum > 0.03 ? 1.0 : 0.0);
  }

  void main() {
    float maxVal = sampleMask(vUv);
    const int radius = 14;
    for (int i = 1; i <= radius; i++) {
        float fi = float(i);
        vec2 off = uDir * uTexelSize * fi;
        maxVal = max(maxVal, sampleMask(vUv + off));
        maxVal = max(maxVal, sampleMask(vUv - off));
    }
    gl_FragColor = vec4(vec3(maxVal), 1.0);
  }
`;

const simpleDilateFragment = `
  uniform sampler2D tDiffuse;
  uniform vec2 uDir;
  uniform vec2 uTexelSize;
  varying vec2 vUv;

  void main() {
    float maxVal = texture2D(tDiffuse, vUv).r;
    const int radius = 14;
    for (int i = 1; i <= radius; i++) {
        float fi = float(i);
        vec2 off = uDir * uTexelSize * fi;
        maxVal = max(maxVal, texture2D(tDiffuse, vUv + off).r);
        maxVal = max(maxVal, texture2D(tDiffuse, vUv - off).r);
    }
    gl_FragColor = vec4(vec3(maxVal), 1.0);
  }
`;

const blurFragment = `
  uniform sampler2D tDiffuse;
  uniform vec2 uDir;
  uniform vec2 uTexelSize;
  varying vec2 vUv;

  void main() {
    vec3 sum = texture2D(tDiffuse, vUv).rgb;
    const int radius = 12;
    for (int i = 1; i <= radius; i++) {
        float fi = float(i);
        vec2 off = uDir * uTexelSize * fi;
        sum += texture2D(tDiffuse, vUv + off).rgb;
        sum += texture2D(tDiffuse, vUv - off).rgb;
    }
    gl_FragColor = vec4(sum / float(radius * 2 + 1), 1.0);
  }
`;

export interface WavesMaskData {
    coastMask: THREE.Texture;
    coveMask: THREE.Texture;
    waterMask: THREE.Texture;
    extent: number;
    center: THREE.Vector2;
}

export function useWavesMask(): WavesMaskData | null {
    const { gl } = useThree();
    const map = useGameState(s => s.map);
    const size = 2048;

    const refs = useRef<{
        rtA: THREE.WebGLRenderTarget;
        rtB: THREE.WebGLRenderTarget;
        rtCove: THREE.WebGLRenderTarget;
        rtWaterMask: THREE.WebGLRenderTarget;
        scene: THREE.Scene;
        camera: THREE.OrthographicCamera;
        postScene: THREE.Scene;
        postCamera: THREE.OrthographicCamera;
        quad: THREE.Mesh;
        dilateMat: THREE.ShaderMaterial;
        simpleDilateMat: THREE.ShaderMaterial;
        blurMat: THREE.ShaderMaterial;
        coveInstanced: THREE.InstancedMesh;
        instancedMesh: THREE.InstancedMesh;
        extent: number;
        center: THREE.Vector2;
    } | null>(null);

    // Initial setup
    useEffect(() => {
        const rtA = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        const rtB = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        const rtCove = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        const rtWaterMask = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-500, 500, 500, -500, 0.1, 2000);
        camera.position.set(0, 1000, 0);

        const postScene = new THREE.Scene();
        const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
        postScene.add(quad);

        const dilateMat = new THREE.ShaderMaterial({
            vertexShader: dilationVertex,
            fragmentShader: dilationFragment,
            uniforms: {
                tDiffuse: { value: null },
                uDir: { value: new THREE.Vector2(1, 0) },
                uTexelSize: { value: new THREE.Vector2(1 / size, 1 / size) }
            }
        });

        const simpleDilateMat = new THREE.ShaderMaterial({
            vertexShader: dilationVertex,
            fragmentShader: simpleDilateFragment,
            uniforms: {
                tDiffuse: { value: null },
                uDir: { value: new THREE.Vector2(1, 0) },
                uTexelSize: { value: new THREE.Vector2(1 / size, 1 / size) }
            }
        });

        const blurMat = new THREE.ShaderMaterial({
            vertexShader: dilationVertex,
            fragmentShader: blurFragment,
            uniforms: {
                tDiffuse: { value: null },
                uDir: { value: new THREE.Vector2(1, 0) },
                uTexelSize: { value: new THREE.Vector2(1 / size, 1 / size) }
            }
        });

        const hexGeom = new THREE.CircleGeometry(1.15, 6);
        hexGeom.rotateX(-Math.PI / 2);
        hexGeom.rotateY(Math.PI / 6);
        const instancedMesh = new THREE.InstancedMesh(hexGeom, new THREE.MeshBasicMaterial(), 100000);
        scene.add(instancedMesh);

        const coveMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const coveInstanced = new THREE.InstancedMesh(hexGeom, coveMat, 40000);

        refs.current = {
            rtA, rtB, rtCove, rtWaterMask, scene, camera, postScene, postCamera, quad,
            dilateMat, simpleDilateMat, blurMat, coveInstanced, instancedMesh,
            extent: 500, center: new THREE.Vector2(0, 0)
        };

        return () => {
            rtA.dispose(); rtB.dispose(); rtCove.dispose(); rtWaterMask.dispose();
            hexGeom.dispose();
        };
    }, [size]);

    // 1. Precompute extent and center synchronously during render so they're available to consumers immediately
    const { extent, center } = useMemo(() => {
        if (!map.tiles || map.tiles.length === 0) return { extent: 500, center: new THREE.Vector2(0, 0) };
        const tiles = map.tiles as PacketMapTile[];
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (let i = 0; i < tiles.length; i++) {
            const t = tiles[i];
            const world = axialToWorld({ q: t.q, r: t.r }, 1.12);
            if (world.x < minX) minX = world.x; if (world.x > maxX) maxX = world.x;
            if (world.z < minZ) minZ = world.z; if (world.z > maxZ) maxZ = world.z;
        }
        const cX = (minX + maxX) / 2;
        const cZ = (minZ + maxZ) / 2;
        // Add significant padding (80 units) and quantize to 20-unit steps to prevent frequent camera jumps during spawning
        const rawExtent = Math.max((maxX - minX) + 80, (maxZ - minZ) + 80) / 2;
        const quantizedExtent = Math.ceil(rawExtent / 20) * 20;
        return { extent: quantizedExtent, center: new THREE.Vector2(cX, cZ) };
    }, [map.tiles]);

    // Update masks when map changes - useLayoutEffect to ensure textures are ready before the browser paints
    useLayoutEffect(() => {
        if (!refs.current || !map.tiles) return;
        const { rtA, rtB, rtCove, rtWaterMask, scene, camera, postScene, postCamera, quad, dilateMat, simpleDilateMat, blurMat, instancedMesh, coveInstanced } = refs.current;

        const tiles = map.tiles as PacketMapTile[];
        
        refs.current.extent = extent;
        refs.current.center.copy(center);

        camera.left = -extent; camera.right = extent;
        camera.top = extent; camera.bottom = -extent;
        camera.position.set(center.x, 1000, center.y);
        camera.up.set(0, 0, -1);
        camera.lookAt(center.x, 0, center.y);
        camera.updateProjectionMatrix();

        const mat = new THREE.Matrix4();
        const color = new THREE.Color();
        instancedMesh.count = Math.min(tiles.length, 100000);
        
        const waterCells: PacketMapTile[] = [];
        const cellMap = new Map<string, PacketMapTile>();

        tiles.forEach((tile, i) => {
            if (i >= 100000) return;
            const world = axialToWorld({ q: tile.q, r: tile.r }, 1.12);
            mat.makeTranslation(world.x, 0, world.z);
            instancedMesh.setMatrixAt(i, mat);

            const isWater = tile.mesh === 'hex_water' || tile.mesh.includes('river') || tile.mesh.includes('coast');
            // Land is White, Water is Pure Blue
            instancedMesh.setColorAt(i, isWater ? color.set(0x0000ff) : color.set(0xffffff));
            
            if (isWater) waterCells.push(tile);
            cellMap.set(`${tile.q},${tile.r}`, tile);
        });
        instancedMesh.instanceMatrix.needsUpdate = true;
        if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;

        gl.setRenderTarget(rtA);
        gl.setClearColor(0x0000ff, 1); 
        gl.clear();
        gl.render(scene, camera);

        quad.material = new THREE.MeshBasicMaterial({ map: rtA.texture });
        gl.setRenderTarget(rtWaterMask); gl.render(postScene, postCamera);

        quad.material = dilateMat;
        dilateMat.uniforms.tDiffuse.value = rtA.texture;
        dilateMat.uniforms.uDir.value.set(1, 0); gl.setRenderTarget(rtB); gl.render(postScene, postCamera);
        dilateMat.uniforms.tDiffuse.value = rtB.texture;
        dilateMat.uniforms.uDir.value.set(0, 1); gl.setRenderTarget(rtA); gl.render(postScene, postCamera);

        quad.material = blurMat;
        for (let i = 0; i < 2; i++) {
            blurMat.uniforms.tDiffuse.value = rtA.texture;
            blurMat.uniforms.uDir.value.set(1, 0); gl.setRenderTarget(rtB); gl.render(postScene, postCamera);
            blurMat.uniforms.tDiffuse.value = rtB.texture;
            blurMat.uniforms.uDir.value.set(0, 1); gl.setRenderTarget(rtA); gl.render(postScene, postCamera);
        }

        const coveCutoff = 0.978;
        const radius = 2.041;
        const dirs = [{ dq: 1, dr: 0 }, { dq: 1, dr: -1 }, { dq: 0, dr: -1 }, { dq: -1, dr: 0 }, { dq: -1, dr: 1 }, { dq: 0, dr: 1 }];
        const covePositions: THREE.Vector3[] = [];
        waterCells.forEach(cell => {
            const weights = [0, 0, 0, 0, 0, 0];
            for (let d = 0; d < 6; d++) {
                const dir = dirs[d];
                for (let step = 1; step <= 3; step++) {
                    const n = cellMap.get(`${cell.q + dir.dq * step},${cell.r + dir.dr * step}`);
                    if (!n) break; 
                    if (n.mesh !== 'hex_water' && !n.mesh.includes('river') && !n.mesh.includes('coast')) { weights[d] = Math.max(0, 1 - (step - 1) / radius); break; }
                }
            }
            if (Math.min(weights[0], weights[3]) + Math.min(weights[1], weights[4]) + Math.min(weights[2], weights[5]) >= coveCutoff) {
                const world = axialToWorld({ q: cell.q, r: cell.r }, 1.12);
                covePositions.push(new THREE.Vector3(world.x, 0, world.z));
            }
        });
        coveInstanced.count = Math.min(covePositions.length, 40000);
        covePositions.forEach((pos, i) => { if (i < 40000) { mat.makeTranslation(pos.x, 0.1, pos.z); coveInstanced.setMatrixAt(i, mat); } });
        coveInstanced.instanceMatrix.needsUpdate = true;
        gl.setRenderTarget(rtCove); gl.setClearColor(0x000000, 1); gl.clear();
        coveInstanced.renderOrder = 1;
        const coveScene = new THREE.Scene();
        coveScene.add(coveInstanced); gl.render(coveScene, camera);

        quad.material = simpleDilateMat;
        simpleDilateMat.uniforms.tDiffuse.value = rtCove.texture;
        simpleDilateMat.uniforms.uDir.value.set(1, 0); gl.setRenderTarget(rtB); gl.render(postScene, postCamera);
        simpleDilateMat.uniforms.tDiffuse.value = rtB.texture;
        simpleDilateMat.uniforms.uDir.value.set(0, 1); gl.setRenderTarget(rtCove); gl.render(postScene, postCamera);
        quad.material = blurMat;
        blurMat.uniforms.tDiffuse.value = rtCove.texture;
        blurMat.uniforms.uDir.value.set(1, 0); gl.setRenderTarget(rtB); gl.render(postScene, postCamera);
        blurMat.uniforms.tDiffuse.value = rtB.texture;
        blurMat.uniforms.uDir.value.set(0, 1); gl.setRenderTarget(rtCove); gl.render(postScene, postCamera);
        gl.setRenderTarget(null);
    }, [map.tiles, gl, extent, center]);

    if (!refs.current) return null;
    return {
        coastMask: refs.current.rtA.texture,
        coveMask: refs.current.rtCove.texture,
        waterMask: refs.current.rtWaterMask.texture,
        extent,
        center
    };
}
