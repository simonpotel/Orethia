import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import Stats from 'stats.js';
import { renderDebugStore } from '@/store/renderDebugStore';

// affiche un seul panneau stats.js (fps) en haut à gauche
export function StatsMonitor() {
    const statsRef = useRef<Stats | null>(null);

    useEffect(() => {
        const stats = new Stats();
        stats.showPanel(0); // 0: fps
        stats.dom.style.cssText = 'position:fixed;top:40px;left:10px;z-index:10000;';
        document.body.appendChild(stats.dom);
        statsRef.current = stats;

        return () => {
            document.body.removeChild(stats.dom);
        };
    }, []);

    useFrame(() => {
        statsRef.current?.update();
    });

    return null;
}

// capture les stats gpu du renderer et les envoie au store
export function GpuStatsCapture() {
    const { gl } = useThree();

    useFrame(() => {
        renderDebugStore.updateGpuStats({
            drawCalls: gl.info.render.calls,
            triangles: gl.info.render.triangles,
            textures: gl.info.memory.textures,
            geometries: gl.info.memory.geometries
        });
    });

    return null;
}
