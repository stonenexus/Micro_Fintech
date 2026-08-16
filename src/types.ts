import type { Lang } from './i18n';

export type Role = 'SUPER_ADMIN' | 'DIRECTION' | 'CHEF_AGENCE' | 'AGENT_AGENCE' | 'COLLECTRICE' | 'AUDITEUR';

export type BookletStatus =
  | 'EN_STOCK' | 'AFFECTE_AGENCE' | 'AFFECTE_COLLECTRICE'
  | 'VENDU' | 'ACTIF' | 'BLOQUE' | 'PERDU' | 'REMPLACE' | 'CLOTURE' | 'ANNULE';

export type SaverStatus = 'ACTIF' | 'BLOQUE' | 'CLOTURE';

export type OperationType =
  | 'COLLECTE' | 'RETRAIT' | 'FRAIS_CARNET'
  | 'COMMISSION_MENSUELLE' | 'COMMISSION_RETRAIT' | 'CORRECTION' | 'ANNULATION';

export type OperationDirection = 'IN' | 'OUT';

export type OperationStatus = 'PENDING' | 'VALIDATED' | 'CANCELLED';

export type DailyControlStatus = 'OPEN' | 'VALIDATED' | 'CLOSED';

export type CommissionType = 'FRAIS_CARNET' | 'COMMISSION_MENSUELLE' | 'COMMISSION_RETRAIT' | 'PENALITE';

// ============================
// Entités
// ============================
export interface User {
  id: string; username: string; password: string; firstName: string; lastName: string;
  email: string; phone: string; role: Role; agencyId: string | null; isActive: boolean;
  loginAttempts: number; lockedUntil: string | null; lastLoginAt: string | null;
  createdAt: string; updatedAt: string;
}
export interface Agency {
  id: string; name: string; code: string; address: string; phone: string;
  city: string; isActive: boolean; createdAt: string; updatedAt: string;
}
export interface Booklet {
  id: string; number: string; status: BookletStatus; agencyId: string | null;
  collectriceId: string | null; saverId: string | null; soldAt: string | null;
  createdAt: string; updatedAt: string;
}
export interface Saver {
  id: string; firstName: string; lastName: string; phone: string; address: string;
  cni: string; bookletId: string; agencyId: string; collectriceId: string | null;
  status: SaverStatus; createdAt: string; updatedAt: string;
}
export interface Operation {
  id: string; reference: string; saverId: string; bookletId: string; agencyId: string;
  collectriceId: string | null; type: OperationType; amount: number;
  direction: OperationDirection; operationDate: string; status: OperationStatus;
  createdBy: string; validatedBy: string | null; cancellationReason: string | null;
  comment: string | null; createdAt: string; updatedAt: string;
}
export interface CommissionTier {
  id: string; type: CommissionType; minAmount: number; maxAmount: number | null;
  rate: number; isActive: boolean; createdAt: string; updatedAt: string;
}
export interface DailyControl {
  id: string; collectriceId: string; agencyId: string; controlDate: string;
  totalCollected: number; totalReversed: number; difference: number;
  status: DailyControlStatus; validatedBy: string | null; comment: string | null;
  createdAt: string; updatedAt: string;
}
export interface AuditLog {
  id: string; userId: string; action: string; module: string;
  oldValue: string | null; newValue: string | null; ipAddress: string; createdAt: string;
}
export interface BackupRecord {
  id: string; filename: string; size: string; createdBy: string; createdAt: string;
}

// ============================
// Types utilitaires
// ============================
export interface AuthState { user: User | null; token: string | null; isAuthenticated: boolean; }
export interface LoginCredentials { username: string; password: string; }
export interface SaverBalance { totalCollected: number; totalWithdrawn: number; totalFees: number; balance: number; }
export interface DashboardStats {
  totalSavers: number; totalSavings: number; todayCollections: number; monthCollections: number;
  todayWithdrawals: number; monthWithdrawals: number; commissionsGenerated: number;
  bookletsAvailable: number; bookletsSold: number; bookletsBlocked: number; activeAgencies: number;
}

// ============================
// Permissions
// ============================
export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  SUPER_ADMIN: ['all'],
  DIRECTION: ['dashboard:view','users:view','users:create','users:edit','agencies:view','agencies:create','agencies:edit','booklets:view','booklets:create','booklets:edit','booklets:affect','booklets:sell','savers:view','savers:create','savers:edit','collections:view','collections:create','collections:validate','withdrawals:view','withdrawals:create','withdrawals:validate','operations:view','operations:validate','operations:cancel','commissions:view','commissions:configure','daily-control:view','daily-control:validate','daily-control:close','reports:view','reports:export','audit:view','backup:manage'],
  CHEF_AGENCE: ['dashboard:view','users:view','agencies:view','booklets:view','booklets:create','booklets:edit','booklets:affect','booklets:sell','savers:view','savers:create','savers:edit','collections:view','collections:create','collections:validate','withdrawals:view','withdrawals:create','withdrawals:validate','operations:view','operations:validate','operations:cancel','commissions:view','daily-control:view','daily-control:validate','daily-control:close','reports:view','reports:export','audit:view'],
  AGENT_AGENCE: ['dashboard:view','agencies:view','booklets:view','booklets:create','booklets:affect','booklets:sell','savers:view','savers:create','collections:view','collections:create','collections:validate','withdrawals:view','withdrawals:create','withdrawals:validate','operations:view','operations:validate','commissions:view','daily-control:view','daily-control:validate','reports:view','reports:export'],
  COLLECTRICE: ['dashboard:view','savers:view','booklets:view','collections:view','collections:create','operations:view','daily-control:view','reports:view'],
  AUDITEUR: ['dashboard:view','users:view','agencies:view','booklets:view','savers:view','collections:view','withdrawals:view','operations:view','commissions:view','daily-control:view','reports:view','reports:export','audit:view'],
};

// ============================
// Labels bilingues
// ============================
const ROLE_LABELS_FR: Record<Role, string> = {
  SUPER_ADMIN: 'Super Administrateur', DIRECTION: 'Direction', CHEF_AGENCE: "Chef d'Agence",
  AGENT_AGENCE: "Agent d'Agence", COLLECTRICE: 'Collectrice', AUDITEUR: 'Auditeur',
};
const ROLE_LABELS_EN: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin', DIRECTION: 'Direction', CHEF_AGENCE: 'Agency Manager',
  AGENT_AGENCE: 'Agency Agent', COLLECTRICE: 'Collectrice', AUDITEUR: 'Auditor',
};
export function getRoleLabels(lang: Lang): Record<Role, string> {
  return lang === 'en' ? ROLE_LABELS_EN : ROLE_LABELS_FR;
}
export const ROLE_LABELS = ROLE_LABELS_FR;

const BS_FR: Record<BookletStatus, string> = { EN_STOCK:'En stock',AFFECTE_AGENCE:"Affecté à l'agence",AFFECTE_COLLECTRICE:'Affecté à la collectrice',VENDU:'Vendu',ACTIF:'Actif',BLOQUE:'Bloqué',PERDU:'Perdu',REMPLACE:'Remplacé',CLOTURE:'Clôturé',ANNULE:'Annulé' };
const BS_EN: Record<BookletStatus, string> = { EN_STOCK:'In stock',AFFECTE_AGENCE:'Assigned to agency',AFFECTE_COLLECTRICE:'Assigned to collectrice',VENDU:'Sold',ACTIF:'Active',BLOQUE:'Blocked',PERDU:'Lost',REMPLACE:'Replaced',CLOTURE:'Closed',ANNULE:'Cancelled' };
export function getBookletStatusLabels(lang: Lang): Record<BookletStatus, string> { return lang === 'en' ? BS_EN : BS_FR; }
export const BOOKLET_STATUS_LABELS = BS_FR;

const SS_FR: Record<SaverStatus, string> = { ACTIF:'Actif',BLOQUE:'Bloqué',CLOTURE:'Clôturé' };
const SS_EN: Record<SaverStatus, string> = { ACTIF:'Active',BLOQUE:'Blocked',CLOTURE:'Closed' };
export function getSaverStatusLabels(lang: Lang): Record<SaverStatus, string> { return lang === 'en' ? SS_EN : SS_FR; }
export const SAVER_STATUS_LABELS = SS_FR;

const OT_FR: Record<OperationType, string> = { COLLECTE:'Collecte',RETRAIT:'Retrait',FRAIS_CARNET:'Frais de carnet',COMMISSION_MENSUELLE:'Commission mensuelle',COMMISSION_RETRAIT:'Commission sur retrait',CORRECTION:'Correction',ANNULATION:'Annulation' };
const OT_EN: Record<OperationType, string> = { COLLECTE:'Collection',RETRAIT:'Withdrawal',FRAIS_CARNET:'Booklet fee',COMMISSION_MENSUELLE:'Monthly commission',COMMISSION_RETRAIT:'Withdrawal commission',CORRECTION:'Correction',ANNULATION:'Cancellation' };
export function getOperationTypeLabels(lang: Lang): Record<OperationType, string> { return lang === 'en' ? OT_EN : OT_FR; }
export const OPERATION_TYPE_LABELS = OT_FR;

const OS_FR: Record<OperationStatus, string> = { PENDING:'En attente',VALIDATED:'Validé',CANCELLED:'Annulé' };
const OS_EN: Record<OperationStatus, string> = { PENDING:'Pending',VALIDATED:'Validated',CANCELLED:'Cancelled' };
export function getOperationStatusLabels(lang: Lang): Record<OperationStatus, string> { return lang === 'en' ? OS_EN : OS_FR; }
export const OPERATION_STATUS_LABELS = OS_FR;

const CT_FR: Record<CommissionType, string> = { FRAIS_CARNET:'Frais de carnet',COMMISSION_MENSUELLE:'Commission mensuelle',COMMISSION_RETRAIT:'Commission sur retrait',PENALITE:'Pénalité' };
const CT_EN: Record<CommissionType, string> = { FRAIS_CARNET:'Booklet fee',COMMISSION_MENSUELLE:'Monthly commission',COMMISSION_RETRAIT:'Withdrawal commission',PENALITE:'Penalty' };
export function getCommissionTypeLabels(lang: Lang): Record<CommissionType, string> { return lang === 'en' ? CT_EN : CT_FR; }
export const COMMISSION_TYPE_LABELS = CT_FR;

const DC_FR: Record<DailyControlStatus, string> = { OPEN:'Ouvert',VALIDATED:'Validé',CLOSED:'Clôturé' };
const DC_EN: Record<DailyControlStatus, string> = { OPEN:'Open',VALIDATED:'Validated',CLOSED:'Closed' };
export function getDailyControlStatusLabels(lang: Lang): Record<DailyControlStatus, string> { return lang === 'en' ? DC_EN : DC_FR; }
export const DAILY_CONTROL_STATUS_LABELS = DC_FR;
