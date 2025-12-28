import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import Stats from 'stats.js';
import { renderDebugStore } from '@/store/renderDebugStore';

// affiche les panneaux stats.js (fps/ms/mb) en haut à gauche
export function StatsMonitor() {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const fpsStats = useRef<Stats | null>(null);
    const msStats = useRef<Stats | null>(null);
    const mbStats = useRef<Stats | null>(null);

    useEffect(() => {
        const container = document.createElement('div');
        container.style.cssText = 'position:fixed;top:40px;left:10px;z-index:10000;display:flex;flex-direction:column;gap:2px;';
        document.body.appendChild(container);
        containerRef.current = container;

        fpsStats.current = new Stats();
        fpsStats.current.showPanel(0);
        fpsStats.current.dom.style.cssText = 'position:relative;';
        container.appendChild(fpsStats.current.dom);

        msStats.current = new Stats();
        msStats.current.showPanel(1);
        msStats.current.dom.style.cssText = 'position:relative;';
        container.appendChild(msStats.current.dom);

        mbStats.current = new Stats();
        mbStats.current.showPanel(2);
        mbStats.current.dom.style.cssText = 'position:relative;';
        container.appendChild(mbStats.current.dom);

        return () => {
            if (containerRef.current) {
                document.body.removeChild(containerRef.current);
            }
        };
    }, []);

    useFrame(() => {
        fpsStats.current?.update();
        msStats.current?.update();
        mbStats.current?.update();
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
