export type Axial = { q: number; r: number };

export const DEFAULT_HEX_SIZE = 1.12;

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

function axialRound(q: number, r: number): Axial {
    let x = q;
    let z = r;
    let y = -x - z;

    let rx = Math.round(x);
    let ry = Math.round(y);
    let rz = Math.round(z);

    const xDiff = Math.abs(rx - x);
    const yDiff = Math.abs(ry - y);
    const zDiff = Math.abs(rz - z);

    if (xDiff > yDiff && xDiff > zDiff) {
        rx = -ry - rz;
    } else if (yDiff > zDiff) {
        ry = -rx - rz;
    } else {
        rz = -rx - ry;
    }

    return { q: rx, r: rz };
}

export function worldToAxial(x: number, z: number, size: number): Axial {
    const q = ((Math.sqrt(3) / 3) * x - (1 / 3) * z) / size;
    const r = ((2 / 3) * z) / size;
    return axialRound(q, r);
}

