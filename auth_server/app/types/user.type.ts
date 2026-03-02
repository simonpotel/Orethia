// user entity type
export interface User {
    id: number;
    email: string;
    pseudo: string;
    password: string;
    salt: string;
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
    created_at: Date;
}

// result of authentication
export interface AuthResult {
    user: SafeUser;
    access_token: string;
    refresh_token: string;
}
