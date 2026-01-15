import { useThree, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

export function MinimapRenderer({ containerId }: { containerId: string }) {
    const virtualCam = useRef<THREE.OrthographicCamera>(null);
    const { gl, scene, size } = useThree();

    // Init camera
    if (!virtualCam.current) {
        // Broad view: 100 units wide/tall. Adjust '50' to zoom in/out.
        const frustumSize = 100;
        virtualCam.current = new THREE.OrthographicCamera(
            -frustumSize / 2, frustumSize / 2,
            frustumSize / 2, -frustumSize / 2,
            1, 1000
        );
        virtualCam.current.position.set(0, 100, 0);
        virtualCam.current.lookAt(0, 0, 0);
        virtualCam.current.up.set(0, 0, -1); // Rotate to align North with Up
        virtualCam.current.layers.enableAll();
    }

    useFrame(() => {
        const miniMapContainer = document.getElementById(containerId);
        if (!miniMapContainer || !virtualCam.current) return;

        const rect = miniMapContainer.getBoundingClientRect();

        // Ensure DOM element is visible
        if (rect.width <= 0 || rect.height <= 0) return;

        // Calculate standard viewport (GL uses bottom-left origin)
        const bottom = size.height - rect.bottom;
        const left = rect.left;
        const width = rect.width;
        const height = rect.height;

        // 1. Save critical state
        const originalAutoClear = gl.autoClear;
        const originalViewport = new THREE.Vector4();
        gl.getViewport(originalViewport);
        const originalScissor = new THREE.Vector4();
        gl.getScissor(originalScissor);
        const originalScissorTest = gl.getScissorTest();
        const originalClearColor = new THREE.Color();
        gl.getClearColor(originalClearColor);
        const originalClearAlpha = gl.getClearAlpha();

        // 2. Prepare Minimap Render
        gl.autoClear = false; // Don't wipe main screen
        gl.setViewport(left, bottom, width, height);
        gl.setScissor(left, bottom, width, height);
        gl.setScissorTest(true);

        // 3. Clear Minimap Region
        gl.setClearColor(new THREE.Color('#050805'));
        gl.setClearAlpha(1);
        gl.clear(true, true, false);

        // 4. Render
        gl.render(scene, virtualCam.current);

        // 5. Restore State
        gl.setClearColor(originalClearColor);
        gl.setClearAlpha(originalClearAlpha);
        gl.setScissorTest(originalScissorTest);
        gl.setScissor(originalScissor);
        gl.setViewport(originalViewport);
        gl.autoClear = originalAutoClear;
    }, 1); // Render Priority 1 (after default 0)

    return null;
}
