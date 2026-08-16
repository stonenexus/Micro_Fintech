import {
  type User, type Agency, type Booklet, type Saver, type Operation,
  type CommissionTier, type DailyControl, type AuditLog, type BackupRecord,
  type SaverBalance, type DashboardStats, type BookletStatus,
  type OperationType, type OperationDirection, type OperationStatus,
  type CommissionType,
} from './types';
import { generateId, generateReference, nowISO, todayDate } from './utils';

// ============================
// LocalStorage helpers
// ============================
const KEYS = {
  users: 'epargne_users',
  agencies: 'epargne_agencies',
  booklets: 'epargne_booklets',
  savers: 'epargne_savers',
  operations: 'epargne_operations',
  commissionTiers: 'epargne_commission_tiers',
  dailyControls: 'epargne_daily_controls',
  auditLogs: 'epargne_audit_logs',
  backups: 'epargne_backups',
  auth: 'epargne_auth',
  seeded: 'epargne_seeded',
};

function getAll<T>(key: string): T[] {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

function setAll<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

function getOne<T>(key: string): T | null {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

function setOne<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// ============================
// Seed Data
// ============================
function createSeedData() {
  const now = nowISO();

  // Agencies
  const agencies: Agency[] = [
    { id: 'ag1', name: 'Agence Douala Centre', code: 'DLC-001', address: '35 Rue Joss, Douala', phone: '699112233', city: 'Douala', isActive: true, createdAt: now, updatedAt: now },
    { id: 'ag2', name: 'Agence Yaoundé Centre', code: 'YDE-001', address: '12 Ave Kennedy, Yaoundé', phone: '699445566', city: 'Yaoundé', isActive: true, createdAt: now, updatedAt: now },
    { id: 'ag3', name: 'Agence Bafoussam', code: 'BAF-001', address: '8 Rue du Marché, Bafoussam', phone: '699778899', city: 'Bafoussam', isActive: true, createdAt: now, updatedAt: now },
  ];

  // Users
  const users: User[] = [
    { id: 'u1', username: 'admin', password: 'admin123', firstName: 'Super', lastName: 'Admin', email: 'admin@epargne.cm', phone: '690000001', role: 'SUPER_ADMIN', agencyId: null, isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u2', username: 'direction', password: 'dir123', firstName: 'Marie', lastName: 'Nkoulou', email: 'direction@epargne.cm', phone: '690000002', role: 'DIRECTION', agencyId: null, isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u3', username: 'chef1', password: 'chef123', firstName: 'Paul', lastName: 'Mbarga', email: 'chef1@epargne.cm', phone: '690000003', role: 'CHEF_AGENCE', agencyId: 'ag1', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u4', username: 'chef2', password: 'chef123', firstName: 'Jeanne', lastName: 'Fotso', email: 'chef2@epargne.cm', phone: '690000004', role: 'CHEF_AGENCE', agencyId: 'ag2', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u5', username: 'agent1', password: 'agent123', firstName: 'Alain', lastName: 'Ngassa', email: 'agent1@epargne.cm', phone: '690000005', role: 'AGENT_AGENCE', agencyId: 'ag1', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u6', username: 'agent2', password: 'agent123', firstName: 'Brigitte', lastName: 'Kamga', email: 'agent2@epargne.cm', phone: '690000006', role: 'AGENT_AGENCE', agencyId: 'ag2', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u7', username: 'col1', password: 'col123', firstName: 'Chantal', lastName: 'Belo', email: 'col1@epargne.cm', phone: '690000007', role: 'COLLECTRICE', agencyId: 'ag1', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u8', username: 'col2', password: 'col123', firstName: 'Denise', lastName: 'Effa', email: 'col2@epargne.cm', phone: '690000008', role: 'COLLECTRICE', agencyId: 'ag1', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u9', username: 'col3', password: 'col123', firstName: 'Eveline', lastName: 'Guingan', email: 'col3@epargne.cm', phone: '690000009', role: 'COLLECTRICE', agencyId: 'ag2', isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
    { id: 'u10', username: 'auditeur', password: 'aud123', firstName: 'Félix', lastName: 'Happi', email: 'auditeur@epargne.cm', phone: '690000010', role: 'AUDITEUR', agencyId: null, isActive: true, loginAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: now, updatedAt: now },
  ];

  // Booklets
  const booklets: Booklet[] = [];
  const statuses: BookletStatus[] = ['EN_STOCK','EN_STOCK','EN_STOCK','EN_STOCK','EN_STOCK',
    'AFFECTE_AGENCE','AFFECTE_AGENCE','AFFECTE_AGENCE',
    'AFFECTE_COLLECTRICE','AFFECTE_COLLECTRICE',
    'VENDU','VENDU','VENDU','VENDU','VENDU','VENDU','VENDU','VENDU',
    'ACTIF','ACTIF'];
  for (let i = 1; i <= 20; i++) {
    const num = `LIV-2026-${String(i).padStart(4, '0')}`;
    const st = statuses[i - 1] || 'EN_STOCK';
    let agencyId: string | null = null;
    let collectriceId: string | null = null;
    let saverId: string | null = null;
    if (st === 'AFFECTE_AGENCE' || st === 'AFFECTE_COLLECTRICE' || st === 'VENDU' || st === 'ACTIF') {
      agencyId = i % 2 === 0 ? 'ag2' : 'ag1';
    }
    if (st === 'AFFECTE_COLLECTRICE') {
      collectriceId = i % 2 === 0 ? 'u8' : 'u7';
    }
    if (st === 'VENDU' || st === 'ACTIF') {
      saverId = `s${i - 10}`;
      collectriceId = i % 3 === 0 ? 'u9' : (i % 2 === 0 ? 'u8' : 'u7');
    }
    booklets.push({
      id: `b${i}`, number: num, status: st, agencyId, collectriceId, saverId,
      soldAt: (st === 'VENDU' || st === 'ACTIF') ? now : null,
      createdAt: now, updatedAt: now,
    });
  }

  // Savers
  const firstNames = ['Amadou','Blandine','Célestin','Divine','Emmanuel','Fatoumata','Ghislain','Hortense','Ibrahim','Jacqueline'];
  const lastNames = ['Ndongo','Penda','Rostand','Simo','Tchinda','Umba','Voundi','Wanko','Xavier','Yogo'];
  const savers: Saver[] = [];
  for (let i = 1; i <= 8; i++) {
    savers.push({
      id: `s${i}`, firstName: firstNames[i - 1], lastName: lastNames[i - 1],
      phone: `69500${String(i).padStart(4, '0')}`,
      address: `Quartier ${i}, Douala`, cni: `CNI-${String(i).padStart(6, '0')}`,
      bookletId: `b${i + 10}`, agencyId: i % 2 === 0 ? 'ag2' : 'ag1',
      collectriceId: i % 3 === 0 ? 'u9' : (i % 2 === 0 ? 'u8' : 'u7'),
      status: 'ACTIF', createdAt: now, updatedAt: now,
    });
  }

  // Operations - sample data
  const operations: Operation[] = [];
  const opTypes: { type: OperationType; direction: OperationDirection }[] = [
    { type: 'COLLECTE', direction: 'IN' },
    { type: 'COLLECTE', direction: 'IN' },
    { type: 'RETRAIT', direction: 'OUT' },
    { type: 'FRAIS_CARNET', direction: 'OUT' },
    { type: 'COLLECTE', direction: 'IN' },
  ];
  for (let i = 1; i <= 8; i++) {
    const saver = savers[i - 1];
    for (let j = 0; j < 5; j++) {
      const op = opTypes[j];
      const amount = op.type === 'COLLECTE' ? (j + 1) * 5000 : (j === 2 ? 3000 : 500);
      operations.push({
        id: `op${(i - 1) * 5 + j + 1}`,
        reference: generateReference(op.type.substring(0, 3)),
        saverId: saver.id,
        bookletId: saver.bookletId,
        agencyId: saver.agencyId,
        collectriceId: saver.collectriceId,
        type: op.type,
        amount,
        direction: op.direction,
        operationDate: todayDate(),
        status: 'VALIDATED',
        createdBy: saver.collectriceId || 'u5',
        validatedBy: 'u3',
        cancellationReason: null,
        comment: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Commission Tiers
  const commissionTiers: CommissionTier[] = [
    { id: 'ct1', type: 'COMMISSION_MENSUELLE', minAmount: 0, maxAmount: 49999, rate: 1.0, isActive: true, createdAt: now, updatedAt: now },
    { id: 'ct2', type: 'COMMISSION_MENSUELLE', minAmount: 50000, maxAmount: 99999, rate: 1.5, isActive: true, createdAt: now, updatedAt: now },
    { id: 'ct3', type: 'COMMISSION_MENSUELLE', minAmount: 100000, maxAmount: 199999, rate: 2.0, isActive: true, createdAt: now, updatedAt: now },
    { id: 'ct4', type: 'COMMISSION_MENSUELLE', minAmount: 200000, maxAmount: null, rate: 2.5, isActive: true, createdAt: now, updatedAt: now },
    { id: 'ct5', type: 'COMMISSION_RETRAIT', minAmount: 0, maxAmount: null, rate: 1.0, isActive: true, createdAt: now, updatedAt: now },
    { id: 'ct6', type: 'FRAIS_CARNET', minAmount: 0, maxAmount: null, rate: 0, isActive: true, createdAt: now, updatedAt: now },
  ];

  const auditLogs: AuditLog[] = [
    { id: 'al1', userId: 'u1', action: 'SEED_DATA', module: 'SYSTEM', oldValue: null, newValue: 'Initialisation des données', ipAddress: '127.0.0.1', createdAt: now },
  ];

  const dailyControls: DailyControl[] = [];
  const backups: BackupRecord[] = [];

  setAll(KEYS.agencies, agencies);
  setAll(KEYS.users, users);
  setAll(KEYS.booklets, booklets);
  setAll(KEYS.savers, savers);
  setAll(KEYS.operations, operations);
  setAll(KEYS.commissionTiers, commissionTiers);
  setAll(KEYS.auditLogs, auditLogs);
  setAll(KEYS.dailyControls, dailyControls);
  setAll(KEYS.backups, backups);
  localStorage.setItem(KEYS.seeded, 'true');
}

export function initializeData(): void {
  if (!localStorage.getItem(KEYS.seeded)) {
    createSeedData();
  }
}

export function resetData(): void {
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
  createSeedData();
}

// ============================
// Audit Logger
// ============================
function logAudit(userId: string, action: string, module: string, oldValue: string | null = null, newValue: string | null = null): void {
  const logs = getAll<AuditLog>(KEYS.auditLogs);
  logs.push({
    id: generateId(),
    userId,
    action,
    module,
    oldValue,
    newValue,
    ipAddress: '127.0.0.1',
    createdAt: nowISO(),
  });
  setAll(KEYS.auditLogs, logs);
}

// ============================
// Auth Service
// ============================
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30 * 60 * 1000;

export function login(username: string, password: string): { success: boolean; user?: User; error?: string } {
  const users = getAll<User>(KEYS.users);
  const user = users.find(u => u.username === username);

  if (!user) {
    return { success: false, error: 'Identifiant ou mot de passe incorrect' };
  }

  if (!user.isActive) {
    return { success: false, error: 'Compte désactivé. Contactez un administrateur.' };
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    return { success: false, error: 'Compte temporairement bloqué. Réessayez plus tard.' };
  }

  if (user.password !== password) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS).toISOString();
    }
    const idx = users.findIndex(u => u.id === user.id);
    users[idx] = user;
    setAll(KEYS.users, users);
    logAudit(user.id, 'LOGIN_FAILED', 'AUTH');
    return { success: false, error: 'Identifiant ou mot de passe incorrect' };
  }

  // Success
  user.loginAttempts = 0;
  user.lockedUntil = null;
  user.lastLoginAt = nowISO();
  const idx = users.findIndex(u => u.id === user.id);
  users[idx] = user;
  setAll(KEYS.users, users);

  const token = generateId();
  setOne(KEYS.auth, { userId: user.id, token });
  logAudit(user.id, 'LOGIN_SUCCESS', 'AUTH');

  return { success: true, user };
}

export function logout(): void {
  const auth = getOne<{ userId: string }>(KEYS.auth);
  if (auth) {
    logAudit(auth.userId, 'LOGOUT', 'AUTH');
  }
  localStorage.removeItem(KEYS.auth);
}

export function getCurrentUser(): User | null {
  const auth = getOne<{ userId: string; token: string }>(KEYS.auth);
  if (!auth) return null;
  const users = getAll<User>(KEYS.users);
  return users.find(u => u.id === auth.userId) || null;
}

// ============================
// User Service
// ============================
export function getUsers(): User[] {
  return getAll<User>(KEYS.users);
}

export function getUserById(id: string): User | null {
  return getAll<User>(KEYS.users).find(u => u.id === id) || null;
}

export function createUser(data: Omit<User, 'id' | 'loginAttempts' | 'lockedUntil' | 'lastLoginAt' | 'createdAt' | 'updatedAt'>, createdBy: string): User {
  const users = getAll<User>(KEYS.users);
  if (users.some(u => u.username === data.username)) {
    throw new Error("Nom d'utilisateur déjà utilisé");
  }
  const user: User = {
    ...data,
    id: generateId(),
    loginAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  users.push(user);
  setAll(KEYS.users, users);
  logAudit(createdBy, 'CREATE_USER', 'USERS', null, JSON.stringify({ username: data.username, role: data.role }));
  return user;
}

export function updateUser(id: string, data: Partial<User>, updatedBy: string): User {
  const users = getAll<User>(KEYS.users);
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) throw new Error('Utilisateur introuvable');
  const oldUser = { ...users[idx] };
  users[idx] = { ...users[idx], ...data, id, updatedAt: nowISO() };
  setAll(KEYS.users, users);
  logAudit(updatedBy, 'UPDATE_USER', 'USERS', JSON.stringify(oldUser), JSON.stringify(data));
  return users[idx];
}

export function toggleUserActive(id: string, active: boolean, updatedBy: string): void {
  updateUser(id, { isActive: active }, updatedBy);
}

export function resetUserPassword(id: string, newPassword: string, updatedBy: string): void {
  updateUser(id, { password: newPassword }, updatedBy);
  logAudit(updatedBy, 'RESET_PASSWORD', 'USERS', null, `userId: ${id}`);
}

// ============================
// Agency Service
// ============================
export function getAgencies(): Agency[] {
  return getAll<Agency>(KEYS.agencies);
}

export function getAgencyById(id: string): Agency | null {
  return getAll<Agency>(KEYS.agencies).find(a => a.id === id) || null;
}

export function createAgency(data: Omit<Agency, 'id' | 'createdAt' | 'updatedAt'>, createdBy: string): Agency {
  const agencies = getAll<Agency>(KEYS.agencies);
  if (agencies.some(a => a.code === data.code)) {
    throw new Error('Code agence déjà utilisé');
  }
  const agency: Agency = { ...data, id: generateId(), createdAt: nowISO(), updatedAt: nowISO() };
  agencies.push(agency);
  setAll(KEYS.agencies, agencies);
  logAudit(createdBy, 'CREATE_AGENCY', 'AGENCIES', null, JSON.stringify(data));
  return agency;
}

export function updateAgency(id: string, data: Partial<Agency>, updatedBy: string): Agency {
  const agencies = getAll<Agency>(KEYS.agencies);
  const idx = agencies.findIndex(a => a.id === id);
  if (idx === -1) throw new Error('Agence introuvable');
  agencies[idx] = { ...agencies[idx], ...data, id, updatedAt: nowISO() };
  setAll(KEYS.agencies, agencies);
  logAudit(updatedBy, 'UPDATE_AGENCY', 'AGENCIES', null, JSON.stringify(data));
  return agencies[idx];
}

// ============================
// Booklet Service
// ============================
export function getBooklets(): Booklet[] {
  return getAll<Booklet>(KEYS.booklets);
}

export function getBookletById(id: string): Booklet | null {
  return getAll<Booklet>(KEYS.booklets).find(b => b.id === id) || null;
}

export function getBookletByNumber(number: string): Booklet | null {
  return getAll<Booklet>(KEYS.booklets).find(b => b.number === number) || null;
}

export function addBooklet(number: string, createdBy: string): Booklet {
  const booklets = getAll<Booklet>(KEYS.booklets);
  if (booklets.some(b => b.number === number)) {
    throw new Error(`Le livret ${number} existe déjà`);
  }
  const booklet: Booklet = {
    id: generateId(), number, status: 'EN_STOCK',
    agencyId: null, collectriceId: null, saverId: null, soldAt: null,
    createdAt: nowISO(), updatedAt: nowISO(),
  };
  booklets.push(booklet);
  setAll(KEYS.booklets, booklets);
  logAudit(createdBy, 'CREATE_BOOKLET', 'BOOKLETS', null, number);
  return booklet;
}

export function addBookletsBulk(numbers: string[], createdBy: string): { added: string[]; duplicates: string[] } {
  const booklets = getAll<Booklet>(KEYS.booklets);
  const existingNums = new Set(booklets.map(b => b.number));
  const added: string[] = [];
  const duplicates: string[] = [];
  for (const num of numbers) {
    if (existingNums.has(num)) {
      duplicates.push(num);
    } else {
      booklets.push({
        id: generateId(), number: num, status: 'EN_STOCK',
        agencyId: null, collectriceId: null, saverId: null, soldAt: null,
        createdAt: nowISO(), updatedAt: nowISO(),
      });
      existingNums.add(num);
      added.push(num);
    }
  }
  setAll(KEYS.booklets, booklets);
  logAudit(createdBy, 'BULK_CREATE_BOOKLETS', 'BOOKLETS', null, `Ajoutés: ${added.length}, Doublons: ${duplicates.length}`);
  return { added, duplicates };
}

export function updateBookletStatus(id: string, status: BookletStatus, extra: Partial<Booklet> = {}, updatedBy: string): Booklet {
  const booklets = getAll<Booklet>(KEYS.booklets);
  const idx = booklets.findIndex(b => b.id === id);
  if (idx === -1) throw new Error('Livret introuvable');
  const oldStatus = booklets[idx].status;
  booklets[idx] = { ...booklets[idx], ...extra, status, id, updatedAt: nowISO() };
  setAll(KEYS.booklets, booklets);
  logAudit(updatedBy, 'UPDATE_BOOKLET_STATUS', 'BOOKLETS', oldStatus, status);
  return booklets[idx];
}

export function affectBookletToAgency(id: string, agencyId: string, updatedBy: string): Booklet {
  const booklet = getBookletById(id);
  if (!booklet) throw new Error('Livret introuvable');
  if (booklet.status !== 'EN_STOCK') throw new Error('Seul un livret en stock peut être affecté');
  return updateBookletStatus(id, 'AFFECTE_AGENCE', { agencyId }, updatedBy);
}

export function affectBookletToCollectrice(id: string, collectriceId: string, updatedBy: string): Booklet {
  const booklet = getBookletById(id);
  if (!booklet) throw new Error('Livret introuvable');
  if (booklet.status !== 'AFFECTE_AGENCE') throw new Error("Le livret doit être affecté à une agence d'abord");
  return updateBookletStatus(id, 'AFFECTE_COLLECTRICE', { collectriceId }, updatedBy);
}

export function sellBooklet(id: string, saverId: string, updatedBy: string): Booklet {
  const booklet = getBookletById(id);
  if (!booklet) throw new Error('Livret introuvable');
  if (booklet.status !== 'AFFECTE_COLLECTRICE' && booklet.status !== 'AFFECTE_AGENCE') {
    throw new Error("Le livret doit être affecté avant d'être vendu");
  }
  return updateBookletStatus(id, 'VENDU', { saverId, soldAt: nowISO() }, updatedBy);
}

export function blockBooklet(id: string, updatedBy: string): Booklet {
  const booklet = getBookletById(id);
  if (!booklet) throw new Error('Livret introuvable');
  if (booklet.status === 'CLOTURE' || booklet.status === 'ANNULE') throw new Error('Action impossible sur ce livret');
  return updateBookletStatus(id, 'BLOQUE', {}, updatedBy);
}

export function closeBooklet(id: string, updatedBy: string): Booklet {
  const booklet = getBookletById(id);
  if (!booklet) throw new Error('Livret introuvable');
  return updateBookletStatus(id, 'CLOTURE', {}, updatedBy);
}

// ============================
// Saver Service
// ============================
export function getSavers(): Saver[] {
  return getAll<Saver>(KEYS.savers);
}

export function getSaverById(id: string): Saver | null {
  return getAll<Saver>(KEYS.savers).find(s => s.id === id) || null;
}

export function createSaver(data: Omit<Saver, 'id' | 'createdAt' | 'updatedAt'>, createdBy: string): Saver {
  const savers = getAll<Saver>(KEYS.savers);
  if (data.cni && savers.some(s => s.cni === data.cni)) {
    throw new Error('CNI déjà enregistrée');
  }
  const saver: Saver = { ...data, id: generateId(), createdAt: nowISO(), updatedAt: nowISO() };
  savers.push(saver);
  setAll(KEYS.savers, savers);

  // Update booklet status to VENDU/ACTIF
  if (data.bookletId) {
    const booklet = getBookletById(data.bookletId);
    if (booklet && booklet.status !== 'VENDU' && booklet.status !== 'ACTIF') {
      updateBookletStatus(data.bookletId, 'VENDU', { saverId: saver.id, soldAt: nowISO() }, createdBy);
    }
  }

  logAudit(createdBy, 'CREATE_SAVER', 'SAVERS', null, JSON.stringify({ name: `${data.firstName} ${data.lastName}` }));
  return saver;
}

export function updateSaver(id: string, data: Partial<Saver>, updatedBy: string): Saver {
  const savers = getAll<Saver>(KEYS.savers);
  const idx = savers.findIndex(s => s.id === id);
  if (idx === -1) throw new Error('Épargnant introuvable');
  savers[idx] = { ...savers[idx], ...data, id, updatedAt: nowISO() };
  setAll(KEYS.savers, savers);
  logAudit(updatedBy, 'UPDATE_SAVER', 'SAVERS', null, JSON.stringify(data));
  return savers[idx];
}

export function getSaverBalance(saverId: string): SaverBalance {
  const operations = getAll<Operation>(KEYS.operations).filter(
    op => op.saverId === saverId && op.status === 'VALIDATED'
  );
  const totalCollected = operations.filter(op => op.type === 'COLLECTE').reduce((s, op) => s + op.amount, 0);
  const totalWithdrawn = operations.filter(op => op.type === 'RETRAIT').reduce((s, op) => s + op.amount, 0);
  const totalFees = operations
    .filter(op => ['FRAIS_CARNET', 'COMMISSION_MENSUELLE', 'COMMISSION_RETRAIT', 'PENALITE'].includes(op.type))
    .reduce((s, op) => s + op.amount, 0);
  const balance = operations
    .filter(op => op.direction === 'IN')
    .reduce((s, op) => s + op.amount, 0)
    - operations
      .filter(op => op.direction === 'OUT')
      .reduce((s, op) => s + op.amount, 0);
  return { totalCollected, totalWithdrawn, totalFees, balance };
}

export function getSaverOperations(saverId: string): Operation[] {
  return getAll<Operation>(KEYS.operations).filter(op => op.saverId === saverId);
}

// ============================
// Operation Service
// ============================
export function getOperations(): Operation[] {
  return getAll<Operation>(KEYS.operations);
}

export function getOperationById(id: string): Operation | null {
  return getAll<Operation>(KEYS.operations).find(op => op.id === id) || null;
}

export function createOperation(data: {
  saverId: string; bookletId: string; agencyId: string; collectriceId: string | null;
  type: OperationType; amount: number; direction: OperationDirection;
  operationDate: string; status?: OperationStatus; createdBy: string;
  comment?: string | null;
}): Operation {
  const operations = getAll<Operation>(KEYS.operations);

  // Validate for withdrawals
  if (data.type === 'RETRAIT') {
    const balance = getSaverBalance(data.saverId);
    if (data.amount > balance.balance) {
      throw new Error('Montant supérieur au solde disponible');
    }
  }

  // Validate booklet is active for collectes
  if (data.type === 'COLLECTE') {
    const booklet = getBookletById(data.bookletId);
    if (booklet && booklet.status !== 'VENDU' && booklet.status !== 'ACTIF' && booklet.status !== 'AFFECTE_COLLECTRICE') {
      throw new Error('Le livret doit être actif pour effectuer une collecte');
    }
    const saver = getSaverById(data.saverId);
    if (saver && saver.status !== 'ACTIF') {
      throw new Error("Le compte de l'épargnant n'est pas actif");
    }
  }

  const operation: Operation = {
    id: generateId(),
    reference: generateReference(data.type.substring(0, 3)),
    saverId: data.saverId,
    bookletId: data.bookletId,
    agencyId: data.agencyId,
    collectriceId: data.collectriceId,
    type: data.type,
    amount: data.amount,
    direction: data.direction,
    operationDate: data.operationDate,
    status: data.status || 'VALIDATED',
    createdBy: data.createdBy,
    validatedBy: data.status === 'VALIDATED' ? data.createdBy : null,
    cancellationReason: null,
    comment: data.comment || null,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  operations.push(operation);
  setAll(KEYS.operations, operations);
  logAudit(data.createdBy, `CREATE_OPERATION_${data.type}`, 'OPERATIONS', null, JSON.stringify({ reference: operation.reference, amount: data.amount }));
  return operation;
}

export function validateOperation(id: string, validatedBy: string): Operation {
  const operations = getAll<Operation>(KEYS.operations);
  const idx = operations.findIndex(op => op.id === id);
  if (idx === -1) throw new Error('Opération introuvable');
  if (operations[idx].status !== 'PENDING') throw new Error('Seule une opération en attente peut être validée');
  operations[idx].status = 'VALIDATED';
  operations[idx].validatedBy = validatedBy;
  operations[idx].updatedAt = nowISO();
  setAll(KEYS.operations, operations);
  logAudit(validatedBy, 'VALIDATE_OPERATION', 'OPERATIONS', 'PENDING', 'VALIDATED');
  return operations[idx];
}

export function cancelOperation(id: string, reason: string, cancelledBy: string): Operation {
  const operations = getAll<Operation>(KEYS.operations);
  const idx = operations.findIndex(op => op.id === id);
  if (idx === -1) throw new Error('Opération introuvable');
  if (operations[idx].status === 'CANCELLED') throw new Error('Opération déjà annulée');
  const oldStatus = operations[idx].status;
  operations[idx].status = 'CANCELLED';
  operations[idx].cancellationReason = reason;
  operations[idx].updatedAt = nowISO();
  setAll(KEYS.operations, operations);
  logAudit(cancelledBy, 'CANCEL_OPERATION', 'OPERATIONS', oldStatus, `ANNULÉ: ${reason}`);
  return operations[idx];
}

// ============================
// Commission Service
// ============================
export function getCommissionTiers(): CommissionTier[] {
  return getAll<CommissionTier>(KEYS.commissionTiers);
}

export function createCommissionTier(data: Omit<CommissionTier, 'id' | 'createdAt' | 'updatedAt'>, createdBy: string): CommissionTier {
  const tiers = getAll<CommissionTier>(KEYS.commissionTiers);
  // Check overlaps
  const sameType = tiers.filter(t => t.type === data.type && t.isActive);
  const hasOverlap = sameType.some(t =>
    (data.maxAmount === null || t.minAmount <= data.maxAmount) &&
    (t.maxAmount === null || t.maxAmount >= data.minAmount)
  );
  if (hasOverlap) throw new Error('Les paliers ne doivent pas se chevaucher');

  const tier: CommissionTier = { ...data, id: generateId(), createdAt: nowISO(), updatedAt: nowISO() };
  tiers.push(tier);
  setAll(KEYS.commissionTiers, tiers);
  logAudit(createdBy, 'CREATE_COMMISSION_TIER', 'COMMISSIONS', null, JSON.stringify(data));
  return tier;
}

export function updateCommissionTier(id: string, data: Partial<CommissionTier>, updatedBy: string): CommissionTier {
  const tiers = getAll<CommissionTier>(KEYS.commissionTiers);
  const idx = tiers.findIndex(t => t.id === id);
  if (idx === -1) throw new Error('Palier introuvable');
  tiers[idx] = { ...tiers[idx], ...data, id, updatedAt: nowISO() };
  setAll(KEYS.commissionTiers, tiers);
  logAudit(updatedBy, 'UPDATE_COMMISSION_TIER', 'COMMISSIONS', null, JSON.stringify(data));
  return tiers[idx];
}

export function calculateCommission(type: CommissionType, amount: number): number {
  const tiers = getCommissionTiers().filter(t => t.type === type && t.isActive);
  const tier = tiers.find(t =>
    amount >= t.minAmount && (t.maxAmount === null || amount <= t.maxAmount)
  );
  if (!tier || tier.rate === 0) return 0;
  return Math.round(amount * tier.rate / 100);
}

// ============================
// Daily Control Service
// ============================
export function getDailyControls(): DailyControl[] {
  return getAll<DailyControl>(KEYS.dailyControls);
}

export function createDailyControl(data: { collectriceId: string; agencyId: string; controlDate: string; totalReversed: number; comment?: string }, createdBy: string): DailyControl {
  const operations = getAll<Operation>(KEYS.operations);
  const totalCollected = operations
    .filter(op => op.collectriceId === data.collectriceId &&
      op.operationDate === data.controlDate &&
      op.type === 'COLLECTE' &&
      op.status === 'VALIDATED')
    .reduce((s, op) => s + op.amount, 0);

  const control: DailyControl = {
    id: generateId(),
    collectriceId: data.collectriceId,
    agencyId: data.agencyId,
    controlDate: data.controlDate,
    totalCollected,
    totalReversed: data.totalReversed,
    difference: totalCollected - data.totalReversed,
    status: 'OPEN',
    validatedBy: null,
    comment: data.comment || null,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  const controls = getAll<DailyControl>(KEYS.dailyControls);
  controls.push(control);
  setAll(KEYS.dailyControls, controls);
  logAudit(createdBy, 'CREATE_DAILY_CONTROL', 'DAILY_CONTROL', null, JSON.stringify(control));
  return control;
}

export function validateDailyControl(id: string, validatedBy: string): DailyControl {
  const controls = getAll<DailyControl>(KEYS.dailyControls);
  const idx = controls.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Contrôle introuvable');
  controls[idx].status = 'VALIDATED';
  controls[idx].validatedBy = validatedBy;
  controls[idx].updatedAt = nowISO();
  setAll(KEYS.dailyControls, controls);
  logAudit(validatedBy, 'VALIDATE_DAILY_CONTROL', 'DAILY_CONTROL', 'OPEN', 'VALIDATED');
  return controls[idx];
}

export function closeDailyControl(id: string, closedBy: string): DailyControl {
  const controls = getAll<DailyControl>(KEYS.dailyControls);
  const idx = controls.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Contrôle introuvable');
  if (controls[idx].status !== 'VALIDATED') throw new Error('Le contrôle doit être validé avant clôture');
  controls[idx].status = 'CLOSED';
  controls[idx].updatedAt = nowISO();
  setAll(KEYS.dailyControls, controls);
  logAudit(closedBy, 'CLOSE_DAILY_CONTROL', 'DAILY_CONTROL', 'VALIDATED', 'CLOSED');
  return controls[idx];
}

// ============================
// Audit Log Service
// ============================
export function getAuditLogs(): AuditLog[] {
  return getAll<AuditLog>(KEYS.auditLogs).sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

// ============================
// Dashboard Stats
// ============================
export function getDashboardStats(agencyId?: string | null): DashboardStats {
  const savers = getAll<Saver>(KEYS.savers).filter(s => !agencyId || s.agencyId === agencyId);
  const operations = getAll<Operation>(KEYS.operations).filter(op => !agencyId || op.agencyId === agencyId);
  const booklets = getAll<Booklet>(KEYS.booklets).filter(b => !agencyId || b.agencyId === agencyId);
  const today = todayDate();

  const validatedOps = operations.filter(op => op.status === 'VALIDATED');
  const todayOps = validatedOps.filter(op => op.operationDate === today);

  const totalSavings = validatedOps
    .filter(op => op.direction === 'IN')
    .reduce((s, op) => s + op.amount, 0)
    - validatedOps
      .filter(op => op.direction === 'OUT')
      .reduce((s, op) => s + op.amount, 0);

  return {
    totalSavers: savers.filter(s => s.status === 'ACTIF').length,
    totalSavings: Math.max(totalSavings, 0),
    todayCollections: todayOps.filter(op => op.type === 'COLLECTE').reduce((s, op) => s + op.amount, 0),
    monthCollections: validatedOps.filter(op => op.type === 'COLLECTE').reduce((s, op) => s + op.amount, 0),
    todayWithdrawals: todayOps.filter(op => op.type === 'RETRAIT').reduce((s, op) => s + op.amount, 0),
    monthWithdrawals: validatedOps.filter(op => op.type === 'RETRAIT').reduce((s, op) => s + op.amount, 0),
    commissionsGenerated: validatedOps
      .filter(op => ['FRAIS_CARNET', 'COMMISSION_MENSUELLE', 'COMMISSION_RETRAIT'].includes(op.type))
      .reduce((s, op) => s + op.amount, 0),
    bookletsAvailable: booklets.filter(b => b.status === 'EN_STOCK' || b.status === 'AFFECTE_AGENCE' || b.status === 'AFFECTE_COLLECTRICE').length,
    bookletsSold: booklets.filter(b => b.status === 'VENDU' || b.status === 'ACTIF').length,
    bookletsBlocked: booklets.filter(b => b.status === 'BLOQUE').length,
    activeAgencies: getAll<Agency>(KEYS.agencies).filter(a => a.isActive).length,
  };
}

// ============================
// Backup Service
// ============================
export function getBackups(): BackupRecord[] {
  return getAll<BackupRecord>(KEYS.backups);
}

export function createBackup(createdBy: string): BackupRecord {
  const data: Record<string, unknown> = {};
  Object.entries(KEYS).forEach(([key, storageKey]) => {
    if (storageKey !== KEYS.seeded) {
      data[key] = JSON.parse(localStorage.getItem(storageKey) || '[]');
    }
  });
  const content = JSON.stringify(data, null, 2);
  const filename = `backup_epargne_${formatDateFilename()}.json`;
  const size = new Blob([content]).size;
  const sizeStr = size > 1048576 ? `${(size / 1048576).toFixed(1)} Mo` : `${(size / 1024).toFixed(1)} Ko`;

  // Download file
  const blob = new Blob([content], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);

  const backup: BackupRecord = {
    id: generateId(), filename, size: sizeStr, createdBy, createdAt: nowISO(),
  };
  const backups = getAll<BackupRecord>(KEYS.backups);
  backups.push(backup);
  setAll(KEYS.backups, backups);
  logAudit(createdBy, 'CREATE_BACKUP', 'BACKUP', null, filename);
  return backup;
}

function formatDateFilename(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
}

export function restoreBackup(file: File, restoredBy: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string) as Record<string, unknown>;
        Object.entries(data).forEach(([key, value]) => {
          const storageKey = KEYS[key as keyof typeof KEYS];
          if (storageKey) {
            localStorage.setItem(storageKey, JSON.stringify(value));
          }
        });
        logAudit(restoredBy, 'RESTORE_BACKUP', 'BACKUP', null, file.name);
        resolve();
      } catch {
        reject(new Error('Fichier de sauvegarde invalide'));
      }
    };
    reader.onerror = () => reject(new Error('Erreur lors de la lecture du fichier'));
    reader.readAsText(file);
  });
}

// ============================
// Reports helpers
// ============================
export function getOperationsByType(type: OperationType, dateFrom?: string, dateTo?: string): Operation[] {
  return getAll<Operation>(KEYS.operations).filter(op =>
    op.type === type &&
    (!dateFrom || op.operationDate >= dateFrom) &&
    (!dateTo || op.operationDate <= dateTo)
  );
}

export function getCollectriceDailySummary(collectriceId: string, date: string): { total: number; count: number } {
  const ops = getAll<Operation>(KEYS.operations).filter(op =>
    op.collectriceId === collectriceId &&
    op.operationDate === date &&
    op.type === 'COLLECTE' &&
    op.status === 'VALIDATED'
  );
  return { total: ops.reduce((s, op) => s + op.amount, 0), count: ops.length };
}

export function getAgencyDailySummary(agencyId: string, date: string): { collections: number; withdrawals: number; count: number } {
  const ops = getAll<Operation>(KEYS.operations).filter(op =>
    op.agencyId === agencyId &&
    op.operationDate === date &&
    op.status === 'VALIDATED'
  );
  return {
    collections: ops.filter(op => op.type === 'COLLECTE').reduce((s, op) => s + op.amount, 0),
    withdrawals: ops.filter(op => op.type === 'RETRAIT').reduce((s, op) => s + op.amount, 0),
    count: ops.length,
  };
}
