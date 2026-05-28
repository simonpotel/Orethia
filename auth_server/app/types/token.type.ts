// token entity type
export interface Token {
    id: number;
    user_id: number;
    session_id: number;
    token: string;
    type: TokenType;
    expires_at: Date;
    created_at: Date;
}

export type TokenType = 'access' | 'refresh';

// token creation input
export interface CreateTokenInput {
    user_id: number;
    session_id: number;
    type: TokenType;
    expires_at: Date;
}

// result of token validation
export interface ValidateResult {
    valid: boolean;
    user_id: number;
    pseudo: string;
    avatar: string | null;
    session_id: number;
    type: string;
    expires_at: Date;
}
