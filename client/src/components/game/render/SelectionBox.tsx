interface SelectionBoxProps {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
}

export function SelectionBox({ startX, startY, endX, endY }: SelectionBoxProps) {
    const left = Math.min(startX, endX);
    const top = Math.min(startY, endY);
    const width = Math.abs(endX - startX);
    const height = Math.abs(endY - startY);

    if (width < 4 && height < 4) return null;

    return (
        <div
            className="fixed pointer-events-none z-[500]"
            style={{
                left,
                top,
                width,
                height,
                border: '1.5px solid #22c55e',
                backgroundColor: 'rgba(34,197,94,0.08)',
            }}
        />
    );
}
