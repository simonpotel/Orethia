import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function WorldPostFX({ weatherCurrent = 0 }: { weatherCurrent?: number }) {
    const { gl, scene, camera, size } = useThree();

    const composer = useMemo(() => {
        const nextComposer = new EffectComposer(gl);
        nextComposer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.28, 0.48, 0.82);
        nextComposer.addPass(bloom);
        nextComposer.addPass(new OutputPass());
        return nextComposer;
    }, [camera, gl, scene, size.height, size.width]);

    useEffect(() => {
        const oldToneMapping = gl.toneMapping;
        const oldExposure = gl.toneMappingExposure;
        const oldColorSpace = gl.outputColorSpace;
        const oldBackground = scene.background;

        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        scene.background = new THREE.Color('#090711');

        return () => {
            gl.toneMapping = oldToneMapping;
            gl.toneMappingExposure = oldExposure;
            gl.outputColorSpace = oldColorSpace;
            scene.background = oldBackground;
            composer.dispose();
        };
    }, [composer, gl, scene]);

    useEffect(() => {
        composer.setSize(size.width, size.height);
        composer.setPixelRatio(gl.getPixelRatio());
    }, [composer, gl, size.height, size.width]);

    useFrame((_, delta) => {
        const bloom = composer.passes[1] as UnrealBloomPass;
        bloom.strength = THREE.MathUtils.lerp(bloom.strength, weatherCurrent === 1 ? 0.36 : 0.28, 0.08);
        bloom.radius = THREE.MathUtils.lerp(bloom.radius, weatherCurrent === 2 ? 0.58 : 0.48, 0.08);
        composer.render(delta);
    }, 1);

    return null;
}
