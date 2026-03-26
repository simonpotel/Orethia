import { SplashLoader } from '@/components/ui/SplashLoader';

export function LoadingView({ message = "Loading..." }: { message?: string }) {
    return <SplashLoader message={message} />;
}
