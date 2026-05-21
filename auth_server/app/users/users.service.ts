import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { User, CreateUserInput } from '../types/user.type';
import { generateSalt, hashPassword } from '../utils/hashing';

const DEFAULT_AVATAR = '/avatars/Viking-blue.webp';

@Injectable()
export class UsersService {
    constructor(private readonly db: DatabaseService) {}

    // normalise les champs numériques issus de pg
    private normalizeUser(row: any): User {
        return {
            ...row,
            elo:                   Number(row.elo),
            unranked_wins:         Number(row.unranked_wins),
            unranked_losses:       Number(row.unranked_losses),
            unranked_playtime:     Number(row.unranked_playtime),
            ranked_wins:           Number(row.ranked_wins),
            ranked_losses:         Number(row.ranked_losses),
            ranked_playtime:       Number(row.ranked_playtime),
            failed_login_attempts: row.failed_login_attempts != null ? Number(row.failed_login_attempts) : 0,
            locked_until:          row.locked_until ? new Date(row.locked_until) : null,
            last_ranked_match_at:  row.last_ranked_match_at ? new Date(row.last_ranked_match_at) : null,
        } as User;
    }

    // recherche un utilisateur par email
    async findByEmail(email: string): Promise<User | null> {
        const { rows } = await this.db.query('SELECT * FROM users WHERE email = $1', [email]);
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // recherche un utilisateur par id
    async findById(id: number): Promise<User | null> {
        const { rows } = await this.db.query('SELECT * FROM users WHERE id = $1', [id]);
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // recherche un utilisateur par pseudo (exact)
    async findByPseudo(pseudo: string): Promise<User | null> {
        const { rows } = await this.db.query('SELECT * FROM users WHERE pseudo = $1', [pseudo]);
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // recherche des utilisateurs par fragment de pseudo
    async searchByPseudo(
        query: string,
        { excludeUserId, limit }: { excludeUserId: number; limit: number }
    ): Promise<Array<Pick<User, 'id' | 'pseudo'>>> {
        const lim = Math.max(1, Math.min(20, Math.floor(limit || 10)));
        const { rows } = await this.db.query(
            `SELECT id, pseudo
             FROM users
             WHERE id <> $1
               AND pseudo ILIKE $2
             ORDER BY pseudo ASC
             LIMIT $3`,
            [excludeUserId, `%${query}%`, lim]
        );
        return rows.map((r: any) => ({ id: Number(r.id), pseudo: String(r.pseudo) }));
    }

    // crée un nouvel utilisateur (hash du mot de passe ici)
    async create(input: CreateUserInput): Promise<User> {
        const salt           = generateSalt();
        const hashedPassword = await hashPassword(input.password, salt);

        const { rows } = await this.db.query(
            `INSERT INTO users (email, pseudo, password, salt, avatar, failed_login_attempts)
             VALUES ($1, $2, $3, $4, $5, 0)
             RETURNING *`,
            [input.email, input.pseudo, hashedPassword, salt, DEFAULT_AVATAR]
        );
        return this.normalizeUser(rows[0]);
    }

    // remplace le hash du mot de passe
    async updatePassword(userId: number, passwordHash: string): Promise<void> {
        await this.db.query('UPDATE users SET password = $1 WHERE id = $2', [passwordHash, userId]);
    }

    async updateAvatar(userId: number, avatar: string): Promise<User | null> {
        const { rows } = await this.db.query(
            'UPDATE users SET avatar = $1 WHERE id = $2 RETURNING *',
            [avatar, userId]
        );
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // incrémente le compteur d'échecs de connexion, retourne la valeur courante
    async incrementFailedLogin(userId: number): Promise<number> {
        const { rows } = await this.db.query(
            `UPDATE users
             SET failed_login_attempts = failed_login_attempts + 1
             WHERE id = $1
             RETURNING failed_login_attempts`,
            [userId]
        );
        return Number(rows[0].failed_login_attempts);
    }

    // verrouille le compte jusqu'à une date donnée (ou déverrouille si null)
    async setLockedUntil(userId: number, until: Date | null): Promise<void> {
        await this.db.query('UPDATE users SET locked_until = $1 WHERE id = $2', [until, userId]);
    }

    // remet à zéro le compteur d'échecs et le verrou
    async resetLockout(userId: number): Promise<void> {
        await this.db.query(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1',
            [userId]
        );
    }

    async getLastRankedMatchAt(userId: number): Promise<Date | null> {
        const { rows } = await this.db.query(
            `SELECT last_ranked_match_at FROM users WHERE id = $1`,
            [userId]
        );
        if (!rows[0]?.last_ranked_match_at) {
            return null;
        }
        return new Date(rows[0].last_ranked_match_at);
    }

    async setElo(userId: number, elo: number): Promise<void> {
        await this.db.query('UPDATE users SET elo = $1 WHERE id = $2', [elo, userId]);
    }
}
