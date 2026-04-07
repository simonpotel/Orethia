export type Axial = { q: number; r: number };

export function generateAxialCoords(radius: number): Axial[] {
    const out: Axial[] = [];
    for (let q = -radius; q <= radius; q++) {
        const rMin = Math.max(-radius, -q - radius);
        const rMax = Math.min(radius, -q + radius);
        for (let r = rMin; r <= rMax; r++) {
            out.push({ q, r });
        }
    }
    return out;
}

export function axialToWorld({ q, r }: Axial, size: number): { x: number; z: number } {
    const x = size * Math.sqrt(3) * (q + r / 2);
    const z = size * 1.5 * r;
    return { x, z };
}

