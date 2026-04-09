"use client";

import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";

mermaid.initialize({
    startOnLoad: true,
    theme: "dark",
    securityLevel: "loose",
    themeVariables: {
        fontFamily: "var(--font-mono)",
        primaryColor: "#3b82f6",
        lineColor: "#64748b",
        textColor: "#f8fafc",
    }
});

interface MermaidProps {
    chart: string;
}

export const Mermaid: React.FC<MermaidProps> = ({ chart }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [id] = useState(() => `mermaid-${Math.random().toString(36).substr(2, 9)}`);
    const [svg, setSvg] = useState<string>("");

    useEffect(() => {
        if (ref.current && chart) {
            async function render() {
                try {
                    const { svg } = await mermaid.render(id, chart);
                    setSvg(svg);
                } catch (error) {
                    console.error("Mermaid rendering failed:", error);
                }
            }
            render();
        }
    }, [chart, id]);

    return (
        <div
            className="flex justify-center p-6 bg-[var(--bg-hover)] border border-[var(--border-muted)] rounded-lg my-6 overflow-x-auto"
            ref={ref}
            dangerouslySetInnerHTML={{ __html: svg }}
        />
    );
};
