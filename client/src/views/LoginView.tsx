import { Button } from '../components/ui/Button';

interface LoginViewProps {
    onConnect: (host: string, port: number) => void;
}

export function LoginView({ onConnect }: LoginViewProps) {
    return (
        <div className="flex flex-col gap-4 items-center">
            <p className="text-gray-400">Connect to server to play</p>
            <Button onClick={() => {
                const host = window.location.hostname;
                const port = 3041;
                onConnect(host, port);
            }}>
                Connect
            </Button>
        </div>
    );
}
