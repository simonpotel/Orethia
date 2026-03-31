// session row insert
export interface CreateSessionInput {
    user_id: number;
    label: string | null;
    user_agent: string | null;
    ip_hash: string | null;
}

// session row from database
export interface SessionRow {
    id: number;
    user_id: number;
    label: string | null;
    user_agent: string | null;
    ip_hash: string | null;
    created_at: Date;
    last_seen_at: Date;
}

// optional client metadata from controller (ip hashed before db)
export interface AuthRequestMeta {
    device_label: string | null;
    user_agent: string | null;
    ip_hash: string | null;
}
