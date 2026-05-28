import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameState } from '@/hooks/useGameState';
import { axialToWorld } from '@/game/grid';
import type { PacketMapTile } from '@/network/client/messageTypes';

const savedClearColor = new THREE.Color();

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

const blurFragment = `
  uniform sampler2D tDiffuse;
  uniform vec2 uDir;
  uniform vec2 uTexelSize;
  uniform int uBlurRadius;
  varying vec2 vUv;

  void main() {
    vec3 sum = texture2D(tDiffuse, vUv).rgb;
    for (int i = 1; i <= 32; i++) {
        if (i > uBlurRadius) break;
        float fi = float(i);
        vec2 off = uDir * uTexelSize * fi;
        sum += texture2D(tDiffuse, vUv + off).rgb;
        sum += texture2D(tDiffuse, vUv - off).rgb;
    }
    gl_FragColor = vec4(sum / float(uBlurRadius * 2 + 1), 1.0);
  }
`;

export interface WavesMaskData {
    coastMask: THREE.Texture;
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
        scene: THREE.Scene;
        camera: THREE.OrthographicCamera;
        postScene: THREE.Scene;
        postCamera: THREE.OrthographicCamera;
        quad: THREE.Mesh;
        dilateMat: THREE.ShaderMaterial;
        blurMat: THREE.ShaderMaterial;
        instancedMesh: THREE.InstancedMesh;
        extent: number;
        center: THREE.Vector2;
    } | null>(null);

    useEffect(() => {
        const rtOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
        const rtA = new THREE.WebGLRenderTarget(size, size, rtOpts);
        const rtB = new THREE.WebGLRenderTarget(size, size, rtOpts);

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

        const blurMat = new THREE.ShaderMaterial({
            vertexShader: dilationVertex,
            fragmentShader: blurFragment,
            uniforms: {
                tDiffuse: { value: null },
                uDir: { value: new THREE.Vector2(1, 0) },
                uTexelSize: { value: new THREE.Vector2(1 / size, 1 / size) },
                uBlurRadius: { value: 12 }
            }
        });

        const hexGeom = new THREE.CircleGeometry(1.15, 6);
        hexGeom.rotateX(-Math.PI / 2);
        hexGeom.rotateY(Math.PI / 6);
        const instancedMesh = new THREE.InstancedMesh(hexGeom, new THREE.MeshBasicMaterial(), 100000);
        scene.add(instancedMesh);

        refs.current = {
            rtA, rtB, scene, camera, postScene, postCamera, quad,
            dilateMat, blurMat, instancedMesh,
            extent: 500, center: new THREE.Vector2(0, 0)
        };

        return () => {
            rtA.dispose();
            rtB.dispose();
            dilateMat.dispose();
            blurMat.dispose();
            (instancedMesh.material as THREE.Material).dispose();
            quad.geometry.dispose();
            hexGeom.dispose();
        };
    }, [size]);

    useEffect(() => {
        if (!refs.current || !map.tiles) return;
        const {
            rtA, rtB, scene, camera, postScene, postCamera, quad,
            dilateMat, blurMat, instancedMesh
        } = refs.current;

        const tiles = map.tiles as PacketMapTile[];

        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        tiles.forEach(tile => {
            const world = axialToWorld({ q: tile.q, r: tile.r }, 1.12);
            minX = Math.min(minX, world.x); maxX = Math.max(maxX, world.x);
            minZ = Math.min(minZ, world.z); maxZ = Math.max(maxZ, world.z);
        });

        const centerX = (minX + maxX) / 2;
        const centerZ = (minZ + maxZ) / 2;
        const width = (maxX - minX) + 60;
        const depth = (maxZ - minZ) + 60;
        const extent = Math.max(width, depth) / 2;

        refs.current.extent = extent;
        refs.current.center.set(centerX, centerZ);

        camera.left = -extent; camera.right = extent;
        camera.top = extent; camera.bottom = -extent;
        camera.position.set(centerX, 1000, centerZ);
        camera.up.set(0, 0, -1);
        camera.lookAt(centerX, 0, centerZ);
        camera.updateProjectionMatrix();

        const mat = new THREE.Matrix4();
        const color = new THREE.Color();
        instancedMesh.count = Math.min(tiles.length, 100000);

        tiles.forEach((tile, i) => {
            if (i >= 100000) return;
            const world = axialToWorld({ q: tile.q, r: tile.r }, 1.12);
            mat.makeTranslation(world.x, 0, world.z);
            instancedMesh.setMatrixAt(i, mat);

            const isWater = tile.mesh === 'hex_water' || tile.mesh.includes('river') || tile.mesh.includes('coast');
            instancedMesh.setColorAt(i, isWater ? color.set(0x0000ff) : color.set(0xffffff));
        });
        instancedMesh.instanceMatrix.needsUpdate = true;
        if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;

        const previousRenderTarget = gl.getRenderTarget();
        gl.getClearColor(savedClearColor);
        const previousClearAlpha = gl.getClearAlpha();

        gl.setRenderTarget(rtA);
        gl.setClearColor(0x0000ff, 1);
        gl.clear();
        gl.render(scene, camera);

        // Masque côtier serré pour vagues / ligne de rivage
        quad.material = dilateMat;
        dilateMat.uniforms.tDiffuse.value = rtA.texture;
        dilateMat.uniforms.uDir.value.set(1, 0);
        gl.setRenderTarget(rtB);
        gl.render(postScene, postCamera);
        dilateMat.uniforms.tDiffuse.value = rtB.texture;
        dilateMat.uniforms.uDir.value.set(0, 1);
        gl.setRenderTarget(rtA);
        gl.render(postScene, postCamera);

        quad.material = blurMat;
        for (let i = 0; i < 2; i++) {
            blurMat.uniforms.tDiffuse.value = rtA.texture;
            blurMat.uniforms.uDir.value.set(1, 0);
            gl.setRenderTarget(rtB);
            gl.render(postScene, postCamera);
            blurMat.uniforms.tDiffuse.value = rtB.texture;
            blurMat.uniforms.uDir.value.set(0, 1);
            gl.setRenderTarget(rtA);
            gl.render(postScene, postCamera);
        }

        gl.setRenderTarget(previousRenderTarget);
        gl.setClearColor(savedClearColor, previousClearAlpha);
    }, [map.tiles, gl]);

    if (!refs.current) return null;
    return {
        coastMask: refs.current.rtA.texture,
        extent: refs.current.extent,
        center: refs.current.center
    };
}
