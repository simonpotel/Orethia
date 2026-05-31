// vue partagée de la caméra : mise à jour par IsometricControls, lue par la minimap.
// on stocke un repère orthonormé xz (right, forward) pour que la minimap garde
// la même orientation que la vue 3D quelle que soit la rotation orbit.
export interface CameraView {
    targetX: number;
    targetZ: number;
    rightX: number;
    rightZ: number;
    forwardX: number;
    forwardZ: number;
    zoom: number;
}

export const cameraView: CameraView = {
    targetX: 0,
    targetZ: 0,
    rightX: 1,
    rightZ: 0,
    forwardX: 0,
    forwardZ: -1,
    zoom: 20,
};
