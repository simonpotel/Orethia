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

// user creation input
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
