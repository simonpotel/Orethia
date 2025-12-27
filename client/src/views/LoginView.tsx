import { Button } from '@/components/ui/Button';
import { BACKEND_CONFIG } from '@/config';

interface LoginViewProps {
    onConnect: (host: string, port: number, secure: boolean) => void;
}

export function LoginView({ onConnect }: LoginViewProps) {
    return (
        <div className="flex flex-col gap-4 items-center">
            <p className="text-gray-400">Connect to server to play</p>
            <div className="flex gap-2">
                <Button onClick={() => {
                    onConnect(BACKEND_CONFIG.host, BACKEND_CONFIG.port, BACKEND_CONFIG.secure);
                }}>
                    Connect
                </Button>
            </div>
        </div>
    );
}
