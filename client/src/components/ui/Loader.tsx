import { Html } from '@react-three/drei';
import { ui } from './theme';

export function Loader() {
    return (
        <Html center>
            <div className={`${ui.window} px-6 py-3`}>
                <div className={`${ui.title} text-sm`}>
                    LOADING...
                </div>
            </div>
        </Html>
    );
}
