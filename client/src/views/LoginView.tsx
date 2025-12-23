import { Button } from '@/components/ui/Button';

interface LoginViewProps {
    onConnect: (host: string, port: number) => void;
    onEditor: () => void;
}

export function LoginView({ onConnect, onEditor }: LoginViewProps) {
    return (
        <div className="flex flex-col gap-4 items-center">
            <p className="text-gray-400">Connect to server to play</p>
            <div className="flex gap-2">
                <Button onClick={() => {
                    const host = window.location.hostname;
                    const port = 3041;
                    onConnect(host, port);
                }}>
                    Connect
                </Button>
                <Button onClick={onEditor}>
                    Editor
                </Button>
            </div>
        </div>
    );
}
