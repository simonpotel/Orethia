export interface User {
    id: number;
    email: string;
    pseudo: string;
    password: string;
    salt: string;
    avatar: string | null;
    coins: number;
    elo: number;
    unranked_wins: number;
    unranked_losses: number;
    unranked_playtime: number;
    ranked_wins: number;
    ranked_losses: number;
    ranked_playtime: number;
    failed_login_attempts: number;
    locked_until: Date | null;
    last_ranked_match_at: Date | null;
    created_at: Date;
    updated_at: Date;
}

// user creation input (database)
export interface CreateUserInput {
    email: string;
    pseudo: string;
    password: string;
}

export interface MatchRecord {
    id: number;
    type: 'ranked' | 'unranked';
    duration_seconds: number;
    created_at: Date;
    result: 'win' | 'loss';
    elo_before: number | null;
    elo_after: number | null;
}

// user without sensitive data
export interface SafeUser {
    id: number;
    email: string;
    pseudo: string;
    avatar: string | null;
    coins: number;
    owned_avatar_paths: string[];
    elo: number;
    unranked_wins: number;
    unranked_losses: number;
    unranked_playtime: number;
    ranked_wins: number;
    ranked_losses: number;
    ranked_playtime: number;
    rank: number;
    recent_matches?: MatchRecord[];
    last_ranked_match_at: Date | null;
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
