// ============================================
// Auth Module — Authentification JWT + Guards
// Connexion, déconnexion, refresh token
// ============================================
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }), JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}

// ============================
// DTOs
// ============================
import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty() @IsString() @IsNotEmpty() username: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MinLength(4) password: string;
}

export class LoginResponseDto {
  accessToken: string;
  user: { id: string; username: string; firstName: string; lastName: string; role: string; agencyId: string | null };
}

// ============================
// Service
// ============================
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.module';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly MAX_ATTEMPTS = 5;
  private readonly LOCK_DURATION_MS = 30 * 60 * 1000; // 30 min

  constructor(private prisma: PrismaService, private jwtService: JwtService) {}

  async login(dto: LoginDto, ip: string): Promise<LoginResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (!user) {
      await this.auditLog(null, 'LOGIN_FAILED', 'AUTH', null, `Tentative: ${dto.username}`, ip);
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }

    if (!user.isActive) throw new UnauthorizedException('Compte désactivé. Contactez un administrateur.');
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) throw new UnauthorizedException('Compte temporairement bloqué. Réessayez plus tard.');

    const passwordValid = await bcrypt.compare(dto.password, user.password);
    if (!passwordValid) {
      const attempts = user.loginAttempts + 1;
      const lockUntil = attempts >= this.MAX_ATTEMPTS ? new Date(Date.now() + this.LOCK_DURATION_MS) : null;
      await this.prisma.user.update({ where: { id: user.id }, data: { loginAttempts: attempts, lockedUntil: lockUntil } });
      await this.auditLog(user.id, 'LOGIN_FAILED', 'AUTH', null, `Tentative ${attempts}`, ip);
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }

    // Succès
    await this.prisma.user.update({ where: { id: user.id }, data: { loginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() } });
    const payload = { sub: user.id, username: user.username, role: user.role };
    const accessToken = this.jwtService.sign(payload);

    await this.auditLog(user.id, 'LOGIN_SUCCESS', 'AUTH', null, null, ip);

    return {
      accessToken,
      user: { id: user.id, username: user.username, firstName: user.firstName, lastName: user.lastName, role: user.role, agencyId: user.agencyId },
    };
  }

  async logout(userId: string, ip: string) {
    await this.auditLog(userId, 'LOGOUT', 'AUTH', null, null, ip);
    return { message: 'Déconnexion réussie' };
  }

  private async auditLog(userId: string | null, action: string, module: string, oldValue: string | null, newValue: string | null, ip: string) {
    try {
      if (userId) {
        await this.prisma.auditLog.create({ data: { userId, action, module, oldValue, newValue, ipAddress: ip } });
      }
    } catch { this.logger.warn('Impossible d\'écrire dans l\'audit log'); }
  }
}

// ============================
// Controller
// ============================
import { Controller, Post, Body, Req, Res, UseGuards, HttpCode } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    return this.authService.login(dto, ip);
  }

  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  async logout(@Req() req: any) {
    const ip = req.ip || '127.0.0.1';
    return this.authService.logout(req.user.userId, ip);
  }
}

// ============================
// JWT Strategy
// ============================
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends Strategy {
  constructor() {
    super(
      {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        ignoreExpiration: false,
        secretOrKey: process.env.JWT_SECRET || 'dev-secret-change-me',
      },
      (payload: any, done: any) => {
        return done(null, { userId: payload.sub, username: payload.username, role: payload.role });
      },
    );
    passport.use('jwt', this as any);
  }
}

// ============================
// Guards réutilisables
// ============================
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredRoles) return true;
    const { role } = context.switchToHttp().getRequest().user;
    if (role === 'SUPER_ADMIN') return true;
    return requiredRoles.includes(role);
  }
}

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);
    if (!required) return true;
    const { role } = context.switchToHttp().getRequest().user;
    const ROLE_PERMISSIONS: Record<string, string[]> = {
      SUPER_ADMIN: ['all'],
      DIRECTION: ['dashboard:view','users:view','users:create','users:edit','agencies:view','agencies:create','agencies:edit','booklets:view','booklets:create','booklets:edit','booklets:affect','booklets:sell','savers:view','savers:create','savers:edit','collections:view','collections:create','collections:validate','withdrawals:view','withdrawals:create','withdrawals:validate','operations:view','operations:validate','operations:cancel','commissions:view','commissions:configure','daily-control:view','daily-control:validate','daily-control:close','reports:view','reports:export','audit:view','backup:manage'],
      CHEF_AGENCE: ['dashboard:view','users:view','agencies:view','booklets:view','booklets:create','booklets:edit','booklets:affect','booklets:sell','savers:view','savers:create','savers:edit','collections:view','collections:create','collections:validate','withdrawals:view','withdrawals:create','withdrawals:validate','operations:view','operations:validate','operations:cancel','commissions:view','daily-control:view','daily-control:validate','daily-control:close','reports:view','reports:export','audit:view'],
      AGENT_AGENCE: ['dashboard:view','agencies:view','booklets:view','booklets:create','booklets:affect','booklets:sell','savers:view','savers:create','collections:view','collections:create','collections:validate','withdrawals:view','withdrawals:create','withdrawals:validate','operations:view','operations:validate','commissions:view','daily-control:view','daily-control:validate','reports:view','reports:export'],
      COLLECTRICE: ['dashboard:view','savers:view','booklets:view','collections:view','collections:create','operations:view','daily-control:view','reports:view'],
      AUDITEUR: ['dashboard:view','users:view','agencies:view','booklets:view','savers:view','collections:view','withdrawals:view','operations:view','commissions:view','daily-control:view','reports:view','reports:export','audit:view'],
    };
    const perms = ROLE_PERMISSIONS[role] || [];
    if (perms.includes('all')) return true;
    return required.every(p => perms.includes(p));
  }
}

// ============================
// Import manquant
// ============================
import * as passport from 'passport';
