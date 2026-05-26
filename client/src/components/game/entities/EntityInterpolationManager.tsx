import { useFrame } from '@react-three/fiber';
import { tickAll } from './interpolationRegistry';

export function EntityInterpolationManager() {
    useFrame((_, dt) => tickAll(dt));
    return null;
}
