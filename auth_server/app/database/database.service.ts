import { Injectable, OnModuleInit } from '@nestjs/common';
import { createPool, Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { User, CreateUserInput } from '../types/user.type';
import { Token, CreateTokenInput } from '../types/token.type';
import { generateSalt, hashPassword, generateToken, hashToken } from '../utils/hashing';

const required_env = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
for (const key of required_env) {
    if (!process.env[key]) {
        throw new Error(`${key} environment variable is required`);
    }
}

@Injectable()
export class DatabaseService implements OnModuleInit {
    private pool: Pool;

    constructor() {
        this.pool = createPool({
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT || '3306'),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            waitForConnections: true,
            connectionLimit: 10,
        });
    }

    // cleanup expired tokens on startup
    async onModuleInit() {
        await this.cleanupExpiredTokens();
        setInterval(() => this.cleanupExpiredTokens(), 60000);
    }

    // find user by email
    async findUserByEmail(email: string): Promise<User | null> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        return rows.length > 0 ? (rows[0] as User) : null;
    }

    // find user by id
    async findUserById(id: number): Promise<User | null> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM users WHERE id = ?',
            [id]
        );
        return rows.length > 0 ? (rows[0] as User) : null;
    }

    // create new user
    async createUser(input: CreateUserInput): Promise<User> {
        const salt = generateSalt();
        const hashedPassword = hashPassword(input.password, salt);

        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO users (email, pseudo, password, salt) VALUES (?, ?, ?, ?)',
            [input.email, input.pseudo, hashedPassword, salt]
        );

        const user = await this.findUserById(result.insertId);
        if (!user) throw new Error('failed to create user');
        return user;
    }

    // create new token (stores hashed version)
    async createToken(input: CreateTokenInput): Promise<Token & { rawToken: string }> {
        const rawToken = generateToken();
        const hashedToken = hashToken(rawToken);

        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO tokens (user_id, token, type, expires_at) VALUES (?, ?, ?, ?)',
            [input.user_id, hashedToken, input.type, input.expires_at]
        );

        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM tokens WHERE id = ?',
            [result.insertId]
        );
        return { ...(rows[0] as Token), rawToken };
    }

    // find token by raw value (hashes before lookup)
    async findToken(rawToken: string): Promise<Token | null> {
        const hashedToken = hashToken(rawToken);
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM tokens WHERE token = ? AND expires_at > NOW()',
            [hashedToken]
        );
        return rows.length > 0 ? (rows[0] as Token) : null;
    }

    // revoke specific token
    async revokeToken(rawToken: string): Promise<boolean> {
        const hashedToken = hashToken(rawToken);
        const [result] = await this.pool.execute<ResultSetHeader>(
            'DELETE FROM tokens WHERE token = ?',
            [hashedToken]
        );
        return result.affectedRows > 0;
    }

    // delete expired tokens
    async cleanupExpiredTokens(): Promise<void> {
        await this.pool.execute('DELETE FROM tokens WHERE expires_at <= NOW()');
    }

    // delete user tokens
    async deleteUserTokens(userId: number): Promise<void> {
        await this.pool.execute('DELETE FROM tokens WHERE user_id = ?', [userId]);
    }
}
