
interface ColorBlindFiltersProps {
    intensity: number; // 0 to 100
}

const interpolate = (start: number, end: number, factor: number) => {
    return start + (end - start) * factor;
};

const getMatrixValues = (targetMatrix: number[], intensity: number) => {
    const factor = intensity / 100;
    const identityMatrix = [
        1, 0, 0, 0, 0,
        0, 1, 0, 0, 0,
        0, 0, 1, 0, 0,
        0, 0, 0, 1, 0
    ];

    const result = identityMatrix.map((val, index) => {
        return interpolate(val, targetMatrix[index], factor).toFixed(3);
    });

    return result.join(' ');
};

const matrices = {
    deuteranopia: [
        0.625, 0.375, 0, 0, 0,
        0.7, 0.3, 0, 0, 0,
        0, 0.3, 0.7, 0, 0,
        0, 0, 0, 1, 0
    ],
    protanopia: [
        0.567, 0.433, 0, 0, 0,
        0.558, 0.442, 0, 0, 0,
        0, 0.242, 0.758, 0, 0,
        0, 0, 0, 1, 0
    ],
    tritanopia: [
        0.95, 0.05, 0, 0, 0,
        0, 0.433, 0.567, 0, 0,
        0, 0.475, 0.525, 0, 0,
        0, 0, 0, 1, 0
    ],
    achromatopsia: [
        0.299, 0.587, 0.114, 0, 0,
        0.299, 0.587, 0.114, 0, 0,
        0.299, 0.587, 0.114, 0, 0,
        0, 0, 0, 1, 0
    ]
};

export const ColorBlindFilters = ({ intensity }: ColorBlindFiltersProps) => (
    <svg style={{ display: 'none' }}>
        <defs>
            <filter id="deuteranopia">
                <feColorMatrix
                    type="matrix"
                    values={getMatrixValues(matrices.deuteranopia, intensity)}
                />
            </filter>
            <filter id="protanopia">
                <feColorMatrix
                    type="matrix"
                    values={getMatrixValues(matrices.protanopia, intensity)}
                />
            </filter>
            <filter id="tritanopia">
                <feColorMatrix
                    type="matrix"
                    values={getMatrixValues(matrices.tritanopia, intensity)}
                />
            </filter>
            <filter id="achromatopsia">
                <feColorMatrix
                    type="matrix"
                    values={getMatrixValues(matrices.achromatopsia, intensity)}
                />
            </filter>
        </defs>
    </svg>
);
