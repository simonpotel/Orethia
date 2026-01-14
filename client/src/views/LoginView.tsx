import { Button } from '@/components/ui/Button';
import { BACKEND_CONFIG } from '@/config';
import { LobbyScene } from '@/components/lobby/LobbyScene';

interface LoginViewProps {
    onConnect: (host: string, port: number, secure: boolean) => void;
}

export function LoginView({ onConnect }: LoginViewProps) {
    return (
        <LobbyScene>
            <div className="backdrop-blur-md bg-black/40 rounded-2xl p-8 border border-white/10 shadow-2xl flex flex-col gap-6 items-center">
                <p className="text-white/60 text-lg">Connect to server to play</p>
                <Button
                    onClick={() => {
                        onConnect(BACKEND_CONFIG.host, BACKEND_CONFIG.port, BACKEND_CONFIG.secure);
                    }}
                    variant="primary"
                >
                    Connect
                </Button>
            </div>
        </LobbyScene>
    );
}
