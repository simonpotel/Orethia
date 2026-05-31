import { Component, type ReactNode } from 'react';
import { clear } from 'suspend-react';

interface Props {
    children: ReactNode;
    maxRetries?: number;
}

interface State {
    failed: boolean;
    attempt: number;
}

const DEFAULT_MAX_RETRIES = 6;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 15000;

export class AssetErrorBoundary extends Component<Props, State> {
    private retryTimer: ReturnType<typeof setTimeout> | null = null;
    state: State = { failed: false, attempt: 0 };

    static getDerivedStateFromError(): Partial<State> {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        const max = this.props.maxRetries ?? DEFAULT_MAX_RETRIES;
        if (this.state.attempt >= max) {
            console.error(`[Assets] load failed permanently after ${max} retries:`, error);
            return;
        }
        const attempt = this.state.attempt + 1;
        const delay = Math.min(BASE_DELAY_MS * 2 ** (attempt - 1), MAX_DELAY_MS);
        console.warn(`[Assets] load error, retry ${attempt}/${max} in ${delay}ms:`, error);
        clear();
        this.retryTimer = setTimeout(() => {
            this.setState({ failed: false, attempt });
        }, delay);
    }

    componentWillUnmount() {
        if (this.retryTimer) clearTimeout(this.retryTimer);
    }

    render() {
        if (this.state.failed) return null;
        return this.props.children;
    }
}
