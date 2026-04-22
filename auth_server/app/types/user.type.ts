export interface User {
    id: number;
    email: string;
    pseudo: string;
    password: string;
    salt: string;
    avatar: string | null;
    elo: number;
    unranked_wins: number;
    unranked_losses: number;
    ranked_wins: number;
    ranked_losses: number;
    failed_login_attempts: number;
    locked_until: Date | null;
    created_at: Date;
    updated_at: Date;
}

// user creation input (database)
export interface CreateUserInput {
    email: string;
    pseudo: string;
    password: string;
}

// user without sensitive data
export interface SafeUser {
    id: number;
    email: string;
    pseudo: string;
    avatar: string | null;
    elo: number;
    unranked_wins: number;
    unranked_losses: number;
    ranked_wins: number;
    ranked_losses: number;
    rank: number;
    created_at: Date;
}

// result of authentication
export interface AuthResult {
    user: SafeUser;
    access_token: string;
    refresh_token: string;
    game_server?: {
        host: string;
        port: number;
        secure: boolean;
    };
}

// one device session for list endpoint
export interface SessionListItem {
    id: number;
    label: string | null;
    user_agent: string | null;
    created_at: Date;
    last_seen_at: Date;
    current: boolean;
}
