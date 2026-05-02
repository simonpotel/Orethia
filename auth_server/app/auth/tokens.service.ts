import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Token, CreateTokenInput } from '../types/token.type';
import { generateToken, hashToken } from '../utils/hashing';

const CLEANUP_INTERVAL_MS = 60_000;

@Injectable()
export class TokensService implements OnModuleInit, OnModuleDestroy {
    private cleanupInterval?: NodeJS.Timeout;

    constructor(private readonly db: DatabaseService) {}

    // démarre le nettoyage périodique des tokens expirés
    async onModuleInit() {
        await this.cleanupExpired();
        this.cleanupInterval = setInterval(() => this.cleanupExpired(), CLEANUP_INTERVAL_MS);
        // évite de bloquer la fermeture du process pendant les tests
        this.cleanupInterval.unref?.();
    }

    async onModuleDestroy() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = undefined;
        }
    }

    // crée un nouveau token (stocke le hash, retourne aussi la valeur brute)
    async create(input: CreateTokenInput): Promise<Token & { rawToken: string }> {
        const rawToken    = generateToken();
        const hashedToken = hashToken(rawToken);

        const { rows } = await this.db.query(
            `INSERT INTO tokens (user_id, session_id, token, type, expires_at)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [input.user_id, input.session_id, hashedToken, input.type, input.expires_at]
        );
        return { ...(rows[0] as Token), rawToken };
    }

    // recherche un token valide par valeur brute (hache avant la requête)
    async findByRaw(rawToken: string): Promise<Token | null> {
        const hashedToken = hashToken(rawToken);
        const { rows } = await this.db.query(
            'SELECT * FROM tokens WHERE token = $1 AND expires_at > NOW()',
            [hashedToken]
        );
        return rows.length > 0 ? (rows[0] as Token) : null;
    }

    // supprime tous les tokens d'une session (rotation refresh)
    async deleteBySessionId(sessionId: number): Promise<void> {
        await this.db.query('DELETE FROM tokens WHERE session_id = $1', [sessionId]);
    }

    // supprime les tokens expirés
    async cleanupExpired(): Promise<void> {
        await this.db.query('DELETE FROM tokens WHERE expires_at <= NOW()');
    }
}
