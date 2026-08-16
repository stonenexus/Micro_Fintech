// ============================================
// Module racine — Organisation par domaine métier
// ============================================
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AgenciesModule } from './agencies/agencies.module';
import { BookletsModule } from './booklets/booklets.module';
import { SaversModule } from './savers/savers.module';
import { OperationsModule } from './operations/operations.module';
import { CommissionsModule } from './commissions/commissions.module';
import { DailyControlModule } from './daily-control/daily-control.module';
import { AuditModule } from './audit/audit.module';
import { BackupModule } from './backup/backup.module';
import { ReportsModule } from './reports/reports.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),

    // JWT
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-secret-change-me',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '2h' },
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),

    // Base de données
    PrismaModule,

    // Modules métier
    AuthModule,
    UsersModule,
    AgenciesModule,
    BookletsModule,
    SaversModule,
    OperationsModule,
    CommissionsModule,
    DailyControlModule,
    AuditModule,
    BackupModule,
    ReportsModule,
    DashboardModule,
  ],
})
export class AppModule {}
