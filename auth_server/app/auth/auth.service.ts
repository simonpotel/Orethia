import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { verifyPassword } from '../utils/hashing';
import { SafeUser } from '../types/user.type';
import { Token } from '../types/token.type';
import { RegisterDto, LoginDto } from './dto/auth.dto';

export interface AuthResult {
  user: SafeUser;
  access_token: string;
  refresh_token: string;
}

export interface ValidateResult {
  valid: boolean;
  user_id: number;
  type: string;
  expires_at: Date;
}

@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService) {}

  // register new user
  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.db.findUserByEmail(dto.email);
    if (existing) {
      throw new ConflictException('email already registered');
    }

    const user = await this.db.createUser({
      email: dto.email,
      pseudo: dto.pseudo,
      password: dto.password,
    });

    const tokens = await this.createTokenPair(user.id);
    return this.buildAuthResult(user, tokens);
  }

  // login existing user
  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.db.findUserByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('invalid credentials');
    }

    const valid = verifyPassword(dto.password, user.salt, user.password);
    if (!valid) {
      throw new UnauthorizedException('invalid credentials');
    }

    await this.db.deleteUserTokens(user.id);
    const tokens = await this.createTokenPair(user.id);
    return this.buildAuthResult(user, tokens);
  }

  // logout (revoke token)
  async logout(accessToken: string): Promise<{ success: boolean }> {
    const token = await this.db.findToken(accessToken);
    if (!token) {
      throw new UnauthorizedException('invalid token');
    }
    await this.db.deleteUserTokens(token.user_id);
    return { success: true };
  }

  // validate token (for other services)
  async validate(accessToken: string): Promise<ValidateResult> {
    const token = await this.db.findToken(accessToken);
    if (!token || token.type !== 'access') {
      return { valid: false, user_id: 0, type: '', expires_at: new Date(0) };
    }
    return {
      valid: true,
      user_id: token.user_id,
      type: token.type,
      expires_at: token.expires_at,
    };
  }

  // refresh tokens using refresh token
  async refresh(refreshToken: string): Promise<AuthResult> {
    const token = await this.db.findToken(refreshToken);
    if (!token || token.type !== 'refresh') {
      throw new UnauthorizedException('invalid refresh token');
    }

    const user = await this.db.findUserById(token.user_id);
    if (!user) {
      throw new UnauthorizedException('user not found');
    }

    await this.db.deleteUserTokens(user.id);
    const tokens = await this.createTokenPair(user.id);
    return this.buildAuthResult(user, tokens);
  }

  // create access and refresh token pair
  private async createTokenPair(userId: number): Promise<{ access: Token & { rawToken: string }; refresh: Token & { rawToken: string } }> {
    const accessExpiry = new Date(Date.now() + 15 * 60 * 1000);
    const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const access = await this.db.createToken({
      user_id: userId,
      type: 'access',
      expires_at: accessExpiry,
    });

    const refresh = await this.db.createToken({
      user_id: userId,
      type: 'refresh',
      expires_at: refreshExpiry,
    });

    return { access, refresh };
  }

  // build auth response
  private buildAuthResult(
    user: { id: number; email: string; pseudo: string; created_at: Date },
    tokens: { access: Token & { rawToken: string }; refresh: Token & { rawToken: string } }
  ): AuthResult {
    return {
      user: {
        id: user.id,
        email: user.email,
        pseudo: user.pseudo,
        created_at: user.created_at,
      },
      access_token: tokens.access.rawToken,
      refresh_token: tokens.refresh.rawToken,
    };
  }
}
