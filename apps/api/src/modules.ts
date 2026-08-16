// ============================================
// Modules métier NestJS — Épargne Coopérative
// Chaque section = un module complet (module + controller + service + DTOs)
// ============================================

// ============================
// USERS MODULE
// ============================
import { Module, Controller, Get, Post, Put, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsString, IsEmail, IsEnum, IsOptional, IsBoolean, MinLength } from 'class-validator';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.module';
import { AuthService } from '../auth/auth.module';
import { Roles, RolesGuard, Permissions, PermissionsGuard } from '../auth/auth.module';
import * as bcrypt from 'bcrypt';

class CreateUserDto {
  @ApiProperty() @IsString() username: string;
  @ApiProperty() @MinLength(4) password: string;
  @ApiProperty() @IsString() firstName: string;
  @ApiProperty() @IsString() lastName: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() phone: string;
  @ApiProperty() @IsEnum(['SUPER_ADMIN','DIRECTION','CHEF_AGENCE','AGENT_AGENCE','COLLECTRICE','AUDITEUR']) role: string;
  @ApiProperty() @IsOptional() @IsString() agencyId?: string;
}

class UpdateUserDto {
  @IsOptional() @IsString() firstName?: string;
  @IsOptional() @IsString() lastName?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() role?: string;
  @IsOptional() @IsString() agencyId?: string;
}

class ResetPasswordDto {
  @MinLength(4) newPassword: string;
}

@ApiTags('Users')
@Controller('users')
@UseGuards(AuthGuard('jwt'), RolesGuard, PermissionsGuard)
export class UsersController {
  constructor(private prisma: PrismaService, private auth: AuthService) {}

  @Get()
  @Permissions('users:view')
  findAll(@Query('search') search?: string) {
    if (search) {
      return this.prisma.user.findMany({
        where: { OR: [{ firstName: { contains: search } }, { lastName: { contains: search } }, { username: { contains: search } }] },
        orderBy: { createdAt: 'desc' },
      });
    }
    return this.prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Get(':id')
  @Permissions('users:view')
  findOne(@Param('id') id: string) { return this.prisma.user.findUnique({ where: { id } }); }

  @Post()
  @Permissions('users:create')
  async create(@Body() dto: CreateUserDto, @Req() req: any) {
    const hash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({ data: { ...dto, password: hash, agencyId: dto.agencyId || null } });
    await this.audit(req.user.userId, 'CREATE_USER', 'USERS', null, JSON.stringify({ username: dto.username, role: dto.role }));
    return user;
  }

  @Put(':id')
  @Permissions('users:edit')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto, @Req() req: any) {
    const user = await this.prisma.user.update({ where: { id }, data: { ...dto, agencyId: dto.agencyId === '' ? null : dto.agencyId } });
    await this.audit(req.user.userId, 'UPDATE_USER', 'USERS', null, JSON.stringify(dto));
    return user;
  }

  @Put(':id/toggle-active')
  @Permissions('users:edit')
  async toggleActive(@Param('id') id: string, @Body() body: { isActive: boolean }, @Req() req: any) {
    const user = await this.prisma.user.update({ where: { id }, data: { isActive: body.isActive } });
    await this.audit(req.user.userId, body.isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', 'USERS', null, id);
    return user;
  }

  @Put(':id/reset-password')
  @Permissions('users:edit')
  async resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto, @Req() req: any) {
    const hash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({ where: { id }, data: { password: hash, loginAttempts: 0, lockedUntil: null } });
    await this.audit(req.user.userId, 'RESET_PASSWORD', 'USERS', null, id);
    return { message: 'Mot de passe réinitialisé' };
  }

  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}

@Module({ controllers: [UsersController], providers: [PrismaService, AuthService] })
export class UsersModule {}

// ============================
// AGENCIES MODULE
// ============================
class CreateAgencyDto {
  @IsString() name: string; @IsString() code: string; @IsString() address: string; @IsString() phone: string; @IsString() city: string;
}

@ApiTags('Agencies')
@Controller('agencies')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class AgenciesController {
  constructor(private prisma: PrismaService) {}
  @Get() @Permissions('agencies:view') findAll() { return this.prisma.agency.findMany({ orderBy: { name: 'asc' } }); }
  @Get(':id') @Permissions('agencies:view') findOne(@Param('id') id: string) { return this.prisma.agency.findUnique({ where: { id } }); }
  @Post() @Permissions('agencies:create') async create(@Body() dto: CreateAgencyDto, @Req() req: any) {
    const agency = await this.prisma.agency.create({ data: dto });
    await this.audit(req.user.userId, 'CREATE_AGENCY', 'AGENCIES', null, JSON.stringify(dto));
    return agency;
  }
  @Put(':id') @Permissions('agencies:edit') async update(@Param('id') id: string, @Body() dto: Partial<CreateAgencyDto>, @Req() req: any) {
    const agency = await this.prisma.agency.update({ where: { id }, data: dto });
    await this.audit(req.user.userId, 'UPDATE_AGENCY', 'AGENCIES', null, JSON.stringify(dto));
    return agency;
  }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [AgenciesController], providers: [PrismaService] })
export class AgenciesModule {}

// ============================
// BOOKLETS MODULE
// ============================
class AddBookletDto { @IsString() number: string; }
class BulkBookletsDto { @IsString() prefix: string; from: number; to: number; }
class AffectBookletDto { @IsString() targetId: string; } // agencyId, collectriceId, or saverId

@ApiTags('Booklets')
@Controller('booklets')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class BookletsController {
  constructor(private prisma: PrismaService) {}
  @Get() @Permissions('booklets:view') findAll(@Query('status') status?: string, @Query('search') search?: string) {
    const where: any = {};
    if (status) where.status = status;
    if (search) where.number = { contains: search };
    return this.prisma.booklet.findMany({ where, include: { agency: true, saver: true }, orderBy: { number: 'asc' } });
  }
  @Post() @Permissions('booklets:create') async addOne(@Body() dto: AddBookletDto, @Req() req: any) {
    const existing = await this.prisma.booklet.findUnique({ where: { number: dto.number } });
    if (existing) throw new Error(`Le livret ${dto.number} existe déjà`);
    const booklet = await this.prisma.booklet.create({ data: { number: dto.number } });
    await this.audit(req.user.userId, 'CREATE_BOOKLET', 'BOOKLETS', null, dto.number);
    return booklet;
  }
  @Post('bulk') @Permissions('booklets:create') async addBulk(@Body() dto: BulkBookletsDto, @Req() req: any) {
    const numbers: string[] = [];
    for (let i = dto.from; i <= dto.to; i++) numbers.push(`${dto.prefix}-${String(i).padStart(4, '0')}`);
    const existing = await this.prisma.booklet.findMany({ where: { number: { in: numbers } }, select: { number: true } });
    const existingSet = new Set(existing.map(b => b.number));
    const added = numbers.filter(n => !existingSet.has(n));
    await this.prisma.booklet.createMany({ data: added.map(n => ({ number: n })) });
    await this.audit(req.user.userId, 'BULK_CREATE_BOOKLETS', 'BOOKLETS', null, `Ajoutés: ${added.length}, Doublons: ${existingSet.size}`);
    return { added: added.length, duplicates: existingSet.size };
  }
  @Put(':id/affect-agency') @Permissions('booklets:affect') async affectAgency(@Param('id') id: string, @Body() dto: { agencyId: string }, @Req() req: any) {
    return this.changeStatus(id, 'AFFECTE_AGENCE', { agencyId: dto.agencyId }, req.user.userId);
  }
  @Put(':id/affect-collectrice') @Permissions('booklets:affect') async affectCollectrice(@Param('id') id: string, @Body() dto: { collectriceId: string }, @Req() req: any) {
    return this.changeStatus(id, 'AFFECTE_COLLECTRICE', { collectriceId: dto.collectriceId }, req.user.userId);
  }
  @Put(':id/sell') @Permissions('booklets:sell') async sell(@Param('id') id: string, @Body() dto: { saverId: string }, @Req() req: any) {
    return this.changeStatus(id, 'VENDU', { saverId: dto.saverId, soldAt: new Date() }, req.user.userId);
  }
  @Put(':id/block') @Permissions('booklets:edit') async block(@Param('id') id: string, @Req() req: any) { return this.changeStatus(id, 'BLOQUE', {}, req.user.userId); }
  @Put(':id/close') @Permissions('booklets:edit') async close(@Param('id') id: string, @Req() req: any) { return this.changeStatus(id, 'CLOTURE', {}, req.user.userId); }

  private async changeStatus(id: string, newStatus: string, data: any, userId: string) {
    const booklet = await this.prisma.booklet.findUnique({ where: { id } });
    if (!booklet) throw new Error('Livret introuvable');
    const oldStatus = booklet.status;
    const updated = await this.prisma.booklet.update({ where: { id }, data: { status: newStatus as any, ...data } });
    await this.prisma.bookletHistory.create({ data: { bookletId: id, fromStatus: oldStatus as any, toStatus: newStatus as any, changedBy: userId } });
    await this.audit(userId, 'UPDATE_BOOKLET_STATUS', 'BOOKLETS', oldStatus, newStatus);
    return updated;
  }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [BookletsController], providers: [PrismaService] })
export class BookletsModule {}

// ============================
// SAVERS MODULE
// ============================
class CreateSaverDto {
  @IsString() firstName: string; @IsString() lastName: string; @IsString() phone: string;
  @IsString() address: string; @IsString() cni: string; @IsString() bookletId: string;
  @IsString() agencyId: string; @IsOptional() @IsString() collectriceId?: string;
}

@ApiTags('Savers')
@Controller('savers')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class SaversController {
  constructor(private prisma: PrismaService) {}
  @Get() @Permissions('savers:view') findAll(@Query('search') search?: string) {
    const where: any = {};
    if (search) where.OR = [{ firstName: { contains: search } }, { lastName: { contains: search } }, { phone: { contains: search } }, { cni: { contains: search } }];
    return this.prisma.saver.findMany({ where, include: { booklet: true, agency: true }, orderBy: { createdAt: 'desc' } });
  }
  @Get(':id') @Permissions('savers:view') findOne(@Param('id') id: string) { return this.prisma.saver.findUnique({ where: { id }, include: { booklet: true, agency: true, collectrice: true } }); }
  @Get(':id/balance') @Permissions('savers:view') async getBalance(@Param('id') id: string) {
    const ops = await this.prisma.operation.findMany({ where: { saverId: id, status: 'VALIDATED' } });
    const totalIn = ops.filter(o => o.direction === 'IN').reduce((s, o) => s + o.amount, 0);
    const totalOut = ops.filter(o => o.direction === 'OUT').reduce((s, o) => s + o.amount, 0);
    return { totalCollected: ops.filter(o => o.type === 'COLLECTE').reduce((s, o) => s + o.amount, 0), totalWithdrawn: ops.filter(o => o.type === 'RETRAIT').reduce((s, o) => s + o.amount, 0), totalFees: ops.filter(o => ['FRAIS_CARNET','COMMISSION_MENSUELLE','COMMISSION_RETRAIT','PENALITE'].includes(o.type)).reduce((s, o) => s + o.amount, 0), balance: totalIn - totalOut };
  }
  @Get(':id/operations') @Permissions('savers:view') getOperations(@Param('id') id: string) { return this.prisma.operation.findMany({ where: { saverId: id }, orderBy: { operationDate: 'desc' } }); }
  @Post() @Permissions('savers:create') async create(@Body() dto: CreateSaverDto, @Req() req: any) {
    const existing = await this.prisma.saver.findUnique({ where: { cni: dto.cni } });
    if (existing) throw new Error('CNI déjà enregistrée');
    const saver = await this.prisma.saver.create({ data: { ...dto, collectriceId: dto.collectriceId || null, status: 'ACTIF' } });
    // Mettre à jour le livret
    await this.prisma.booklet.update({ where: { id: dto.bookletId }, data: { status: 'VENDU', saverId: saver.id, soldAt: new Date() } });
    await this.audit(req.user.userId, 'CREATE_SAVER', 'SAVERS', null, JSON.stringify({ name: `${dto.firstName} ${dto.lastName}` }));
    return saver;
  }
  @Put(':id') @Permissions('savers:edit') async update(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
    const saver = await this.prisma.saver.update({ where: { id }, data: dto });
    await this.audit(req.user.userId, 'UPDATE_SAVER', 'SAVERS', null, JSON.stringify(dto));
    return saver;
  }
  @Put(':id/block') @Permissions('savers:edit') async block(@Param('id') id: string, @Req() req: any) {
    const saver = await this.prisma.saver.update({ where: { id }, data: { status: 'BLOQUE' } });
    await this.audit(req.user.userId, 'BLOCK_SAVER', 'SAVERS', 'ACTIF', 'BLOQUE');
    return saver;
  }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [SaversController], providers: [PrismaService] })
export class SaversModule {}

// ============================
// OPERATIONS MODULE (Journal unique)
// ============================
class CreateOperationDto {
  @IsString() saverId: string; @IsString() bookletId: string; @IsString() agencyId: string;
  @IsOptional() @IsString() collectriceId?: string;
  @IsEnum(['COLLECTE','RETRAIT','FRAIS_CARNET','COMMISSION_MENSUELLE','COMMISSION_RETRAIT','CORRECTION','ANNULATION']) type: string;
  amount: number; operationDate: string;
  @IsOptional() @IsString() comment?: string;
}

@ApiTags('Operations')
@Controller('operations')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class OperationsController {
  constructor(private prisma: PrismaService) {}
  @Get() @Permissions('operations:view') findAll(@Query('type') type?: string, @Query('status') status?: string, @Query('from') from?: string, @Query('to') to?: string) {
    const where: any = {};
    if (type) where.type = type;
    if (status) where.status = status;
    if (from || to) { where.operationDate = {}; if (from) where.operationDate.gte = new Date(from); if (to) where.operationDate.lte = new Date(to); }
    return this.prisma.operation.findMany({ where, include: { saver: true, booklet: true }, orderBy: { createdAt: 'desc' }, take: 100 });
  }
  @Post() @Permissions('collections:create') async create(@Body() dto: CreateOperationDto, @Req() req: any) {
    // Validation retrait
    if (dto.type === 'RETRAIT') {
      const ops = await this.prisma.operation.findMany({ where: { saverId: dto.saverId, status: 'VALIDATED' } });
      const balance = ops.filter(o => o.direction === 'IN').reduce((s, o) => s + o.amount, 0) - ops.filter(o => o.direction === 'OUT').reduce((s, o) => s + o.amount, 0);
      if (dto.amount > balance) throw new Error('Montant supérieur au solde disponible');
    }
    // Validation livret actif pour collecte
    if (dto.type === 'COLLECTE') {
      const booklet = await this.prisma.booklet.findUnique({ where: { id: dto.bookletId } });
      if (booklet && !['VENDU','ACTIF','AFFECTE_COLLECTRICE'].includes(booklet.status)) throw new Error('Le livret doit être actif pour effectuer une collecte');
    }
    const direction = ['COLLECTE','CORRECTION'].includes(dto.type) ? 'IN' : 'OUT';
    const reference = `${dto.type.substring(0,3)}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2,7).toUpperCase()}`;
    const operation = await this.prisma.operation.create({ data: { reference, saverId: dto.saverId, bookletId: dto.bookletId, agencyId: dto.agencyId, collectriceId: dto.collectriceId || null, type: dto.type as any, amount: dto.amount, direction: direction as any, operationDate: new Date(dto.operationDate), status: 'VALIDATED', createdBy: req.user.userId, validatedBy: req.user.userId, comment: dto.comment || null } });
    await this.audit(req.user.userId, `CREATE_OPERATION_${dto.type}`, 'OPERATIONS', null, JSON.stringify({ reference, amount: dto.amount }));
    return operation;
  }
  @Put(':id/validate') @Permissions('operations:validate') async validate(@Param('id') id: string, @Req() req: any) {
    const op = await this.prisma.operation.update({ where: { id }, data: { status: 'VALIDATED', validatedBy: req.user.userId } });
    await this.audit(req.user.userId, 'VALIDATE_OPERATION', 'OPERATIONS', 'PENDING', 'VALIDATED');
    return op;
  }
  @Put(':id/cancel') @Permissions('operations:cancel') async cancel(@Param('id') id: string, @Body() body: { reason: string }, @Req() req: any) {
    if (!body.reason?.trim()) throw new Error('Le motif d\'annulation est obligatoire');
    const op = await this.prisma.operation.update({ where: { id }, data: { status: 'CANCELLED', cancellationReason: body.reason } });
    await this.audit(req.user.userId, 'CANCEL_OPERATION', 'OPERATIONS', op.status, `ANNULÉ: ${body.reason}`);
    return op;
  }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [OperationsController], providers: [PrismaService] })
export class OperationsModule {}

// ============================
// COMMISSIONS MODULE
// ============================
class CreateTierDto {
  @IsEnum(['FRAIS_CARNET','COMMISSION_MENSUELLE','COMMISSION_RETRAIT','PENALITE']) type: string;
  minAmount: number; maxAmount?: number; rate: number;
}

@Controller('commissions')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class CommissionsController {
  constructor(private prisma: PrismaService) {}
  @Get('tiers') @Permissions('commissions:view') findAll() { return this.prisma.commissionTier.findMany({ orderBy: [{ type: 'asc' }, { minAmount: 'asc' }] }); }
  @Post('tiers') @Permissions('commissions:configure') async create(@Body() dto: CreateTierDto, @Req() req: any) {
    const tier = await this.prisma.commissionTier.create({ data: { type: dto.type as any, minAmount: dto.minAmount, maxAmount: dto.maxAmount || null, rate: dto.rate } });
    await this.audit(req.user.userId, 'CREATE_COMMISSION_TIER', 'COMMISSIONS', null, JSON.stringify(dto));
    return tier;
  }
  @Put('tiers/:id') @Permissions('commissions:configure') async update(@Param('id') id: string, @Body() dto: Partial<CreateTierDto> & { isActive?: boolean }, @Req() req: any) {
    const tier = await this.prisma.commissionTier.update({ where: { id }, data: dto as any });
    await this.audit(req.user.userId, 'UPDATE_COMMISSION_TIER', 'COMMISSIONS', null, JSON.stringify(dto));
    return tier;
  }
  @Post('calculate') @Permissions('commissions:view') async calculate(@Body() body: { type: string; amount: number }) {
    const tier = await this.prisma.commissionTier.findFirst({ where: { type: body.type as any, isActive: true, minAmount: { lte: body.amount }, OR: [{ maxAmount: null }, { maxAmount: { gte: body.amount } }] } });
    if (!tier || tier.rate === 0) return { commission: 0 };
    return { commission: Math.round(body.amount * tier.rate / 100) };
  }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [CommissionsController], providers: [PrismaService] })
export class CommissionsModule {}

// ============================
// DAILY CONTROL MODULE (Contrôle journalier des collecteurs)
// ============================
class CreateDailyControlDto {
  @IsString() collectriceId: string; @IsString() agencyId: string; operationDate: string; totalReversed: number; @IsOptional() comment?: string;
}

@Controller('daily-controls')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class DailyControlController {
  constructor(private prisma: PrismaService) {}
  @Get() @Permissions('daily-control:view') findAll(@Query('date') date?: string) {
    const where: any = {};
    if (date) where.controlDate = new Date(date);
    return this.prisma.dailyControl.findMany({ where, include: { collectrice: true, agency: true }, orderBy: { controlDate: 'desc' } });
  }
  @Post() @Permissions('daily-control:view') async create(@Body() dto: CreateDailyControlDto, @Req() req: any) {
    const totalCollected = await this.prisma.operation.aggregate({ where: { collectriceId: dto.collectriceId, operationDate: new Date(dto.operationDate), type: 'COLLECTE', status: 'VALIDATED' }, _sum: { amount: true } });
    const collected = totalCollected._sum.amount || 0;
    const control = await this.prisma.dailyControl.create({ data: { collectriceId: dto.collectriceId, agencyId: dto.agencyId, controlDate: new Date(dto.operationDate), totalCollected: collected, totalReversed: dto.totalReversed, difference: collected - dto.totalReversed, comment: dto.comment || null } });
    await this.audit(req.user.userId, 'CREATE_DAILY_CONTROL', 'DAILY_CONTROL', null, JSON.stringify(control));
    return control;
  }
  @Put(':id/validate') @Permissions('daily-control:validate') async validate(@Param('id') id: string, @Req() req: any) {
    const control = await this.prisma.dailyControl.update({ where: { id }, data: { status: 'VALIDATED', validatedBy: req.user.userId } });
    await this.audit(req.user.userId, 'VALIDATE_DAILY_CONTROL', 'DAILY_CONTROL', 'OPEN', 'VALIDATED');
    return control;
  }
  @Put(':id/close') @Permissions('daily-control:close') async close(@Param('id') id: string, @Req() req: any) {
    const control = await this.prisma.dailyControl.update({ where: { id }, data: { status: 'CLOSED' } });
    await this.audit(req.user.userId, 'CLOSE_DAILY_CONTROL', 'DAILY_CONTROL', 'VALIDATED', 'CLOSED');
    return control;
  }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [DailyControlController], providers: [PrismaService] })
export class DailyControlModule {}

// ============================
// AUDIT MODULE
// ============================
@Controller('audit-logs')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class AuditController {
  constructor(private prisma: PrismaService) {}
  @Get() @Permissions('audit:view') findAll(@Query('module') module?: string, @Query('from') from?: string, @Query('take') take?: string) {
    const where: any = {};
    if (module) where.module = module;
    if (from) where.createdAt = { gte: new Date(from) };
    return this.prisma.auditLog.findMany({ where, include: { user: { select: { firstName: true, lastName: true, username: true } } }, orderBy: { createdAt: 'desc' }, take: parseInt(take || '100') });
  }
}
@Module({ controllers: [AuditController], providers: [PrismaService] })
export class AuditModule {}

// ============================
// BACKUP MODULE
// ============================
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

@Controller('backup')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('SUPER_ADMIN', 'DIRECTION')
export class BackupController {
  constructor(private prisma: PrismaService) {}
  @Post('create') async create(@Req() req: any) {
    const dir = process.env.BACKUP_DIR || './backups';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const filename = `backup_epargne_${timestamp}.sql`;
    const filepath = path.join(dir, filename);
    const dbUrl = process.env.DATABASE_URL || '';
    try {
      await execAsync(`mysqldump --single-transaction --routines --triggers epargne_coop > "${filepath}"`);
      const stats = fs.statSync(filepath);
      await this.prisma.backupRecord.create({ data: { filename, filepath, size: stats.size, createdBy: req.user.userId } });
      await this.audit(req.user.userId, 'CREATE_BACKUP', 'BACKUP', null, filename);
      return { filename, size: stats.size };
    } catch (err: any) {
      throw new Error(`Erreur de sauvegarde: ${err.message}`);
    }
  }
  @Get() async list() { return this.prisma.backupRecord.findMany({ include: { creator: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } }); }
  private async audit(userId: string, action: string, module: string, oldVal: string | null, newVal: string | null) {
    await this.prisma.auditLog.create({ data: { userId, action, module, oldValue: oldVal, newValue: newVal, ipAddress: '127.0.0.1' } }).catch(() => {});
  }
}
@Module({ controllers: [BackupController], providers: [PrismaService] })
export class BackupModule {}

// ============================
// REPORTS MODULE
// ============================
@Controller('reports')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
export class ReportsController {
  constructor(private prisma: PrismaService) {}
  @Get('collectes') @Permissions('reports:view') async collectes(@Query('from') from?: string, @Query('to') to?: string, @Query('agencyId') agencyId?: string) {
    const where: any = { type: 'COLLECTE', status: 'VALIDATED' };
    if (from) where.operationDate = { ...where.operationDate, gte: new Date(from) };
    if (to) where.operationDate = { ...where.operationDate, lte: new Date(to) };
    if (agencyId) where.agencyId = agencyId;
    return this.prisma.operation.findMany({ where, include: { saver: true, booklet: true }, orderBy: { operationDate: 'desc' } });
  }
  @Get('retraits') @Permissions('reports:view') async retraits(@Query('from') from?: string, @Query('to') to?: string) {
    return this.prisma.operation.findMany({ where: { type: 'RETRAIT', status: 'VALIDATED' }, include: { saver: true, booklet: true }, orderBy: { operationDate: 'desc' } });
  }
  @Get('commissions') @Permissions('reports:view') async commissions() {
    return this.prisma.operation.findMany({ where: { type: { in: ['COMMISSION_MENSUELLE', 'COMMISSION_RETRAIT', 'FRAIS_CARNET'] }, status: 'VALIDATED' }, orderBy: { operationDate: 'desc' } });
  }
  @Get('stock-livrets') @Permissions('reports:view') async stockLivrets() {
    return this.prisma.booklet.groupBy({ by: ['status'], _count: { id: true } });
  }
  @Get('ecarts') @Permissions('reports:view') async ecarts() {
    return this.prisma.dailyControl.findMany({ where: { difference: { not: 0 } }, include: { collectrice: true, agency: true }, orderBy: { controlDate: 'desc' } });
  }
}
@Module({ controllers: [ReportsController], providers: [PrismaService] })
export class ReportsModule {}

// ============================
// DASHBOARD MODULE
// ============================
@Controller('dashboard')
@UseGuards(AuthGuard('jwt'))
export class DashboardController {
  constructor(private prisma: PrismaService) {}
  @Get('stats') async stats(@Req() req: any) {
    const user = req.user;
    const agencyFilter = ['CHEF_AGENCE','AGENT_AGENCE','COLLECTRICE'].includes(user.role) ? user.agencyId : undefined;
    const today = new Date(); today.setHours(0,0,0,0);
    const [totalSavers, todayCollections, todayWithdrawals, monthCollections, monthWithdrawals, commissions, bookletStats] = await Promise.all([
      this.prisma.saver.count({ where: { status: 'ACTIF', ...(agencyFilter ? { agencyId: agencyFilter } : {}) } }),
      this.prisma.operation.aggregate({ where: { type: 'COLLECTE', status: 'VALIDATED', operationDate: { gte: today }, ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } }),
      this.prisma.operation.aggregate({ where: { type: 'RETRAIT', status: 'VALIDATED', operationDate: { gte: today }, ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } }),
      this.prisma.operation.aggregate({ where: { type: 'COLLECTE', status: 'VALIDATED', ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } }),
      this.prisma.operation.aggregate({ where: { type: 'RETRAIT', status: 'VALIDATED', ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } }),
      this.prisma.operation.aggregate({ where: { type: { in: ['FRAIS_CARNET','COMMISSION_MENSUELLE','COMMISSION_RETRAIT'] }, status: 'VALIDATED', ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } }),
      this.prisma.booklet.groupBy({ by: ['status'], _count: { id: true }, ...(agencyFilter ? { where: { agencyId: agencyFilter } } : {}) }),
    ]);
    const totalIn = await this.prisma.operation.aggregate({ where: { direction: 'IN', status: 'VALIDATED', ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } });
    const totalOut = await this.prisma.operation.aggregate({ where: { direction: 'OUT', status: 'VALIDATED', ...(agencyFilter ? { agencyId: agencyFilter } : {}) }, _sum: { amount: true } });
    return {
      totalSavers,
      totalSavings: (totalIn._sum.amount || 0) - (totalOut._sum.amount || 0),
      todayCollections: todayCollections._sum.amount || 0,
      todayWithdrawals: todayWithdrawals._sum.amount || 0,
      monthCollections: monthCollections._sum.amount || 0,
      monthWithdrawals: monthWithdrawals._sum.amount || 0,
      commissionsGenerated: commissions._sum.amount || 0,
      bookletStats: bookletStats.reduce((acc: any, b: any) => { acc[b.status] = b._count.id; return acc; }, {}),
    };
  }
}
@Module({ controllers: [DashboardController], providers: [PrismaService] })
export class DashboardModule {}
