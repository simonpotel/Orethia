import { OrthographicCamera as DreiOrthographicCamera } from '@react-three/drei';

interface IsometricCameraProps {
    zoom?: number;
}

// caméra orthographique isométrique fixe
export function IsometricCamera({ zoom = 20 }: IsometricCameraProps) {
    return (
        <DreiOrthographicCamera
            makeDefault
            position={[30, 30, 30]} // positionné à 45 degrés
            zoom={zoom}
            near={-5000}
            far={10000}
            onUpdate={c => c.lookAt(0, 0, 0)} // regarde toujours le centre
        />
    );
}
