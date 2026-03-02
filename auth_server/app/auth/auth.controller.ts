import { Controller, Post, Body, Headers, UnauthorizedException, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthResult } from '../types/user.type';
import { ValidateResult } from '../types/token.type';
import { RegisterDto, LoginDto } from '../dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<AuthResult> {
    return this.authService.register(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginDto): Promise<AuthResult> {
    return this.authService.login(dto);
  }

  @Post('logout')
  async logout(@Headers('authorization') auth: string): Promise<{ success: boolean }> {
    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException('missing access token');
    }
    const token = auth.substring(7);
    return this.authService.logout(token);
  }

  @Get('validate')
  async validate(@Headers('authorization') auth: string): Promise<ValidateResult> {
    if (!auth || !auth.startsWith('Bearer ')) {
      return { valid: false, user_id: 0, type: '', expires_at: new Date(0) };
    }
    const token = auth.substring(7);
    return this.authService.validate(token);
  }

  @Post('refresh')
  async refresh(@Headers('authorization') auth: string): Promise<AuthResult> {
    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException('missing refresh token');
    }
    const token = auth.substring(7);
    return this.authService.refresh(token);
  }
}
