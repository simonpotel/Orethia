import { createXRStore } from '@react-three/xr';

// store XR partagé pour l'AR/VR
export const xrStore = createXRStore({
    frameRate: 'high',
    foveation: 1,
    depthSensing: false,
});
