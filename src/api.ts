// ============================================
// Client API — Communication avec le backend NestJS
// Remplace le localStorage quand l'API est disponible
// ============================================
import type { User, Agency, Booklet, Saver, Operation, CommissionTier, DailyControl, AuditLog, SaverBalance, DashboardStats, Role, OperationType, CommissionType } from './types';

const API_BASE = (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_URL) || 'http://localhost:3000/api';

let authToken: string | null = localStorage.getItem('epargne_token');

// ============================
// Fetch helper
// ============================
async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as Record<string, string> || {}) };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erreur réseau' }));
    throw new Error(error.message || `Erreur ${response.status}`);
  }
  return response.json();
}

// ============================
// Auth
// ============================
export async function apiLogin(username: string, password: string): Promise<{ accessToken: string; user: User }> {
  const result = await apiFetch<{ accessToken: string; user: any }>('/auth/login', {
    method: 'POST', body: JSON.stringify({ username, password }),
  });
  authToken = result.accessToken;
  localStorage.setItem('epargne_token', authToken);
  return result as any;
}

export async function apiLogout(): Promise<void> {
  try { await apiFetch('/auth/logout', { method: 'POST' }); } catch {}
  authToken = null;
  localStorage.removeItem('epargne_token');
}

// ============================
// Users
// ============================
export async function apiGetUsers(search?: string): Promise<User[]> {
  return apiFetch(`/users${search ? `?search=${encodeURIComponent(search)}` : ''}`);
}

export async function apiCreateUser(data: { username: string; password: string; firstName: string; lastName: string; email: string; phone: string; role: Role; agencyId?: string }): Promise<User> {
  return apiFetch('/users', { method: 'POST', body: JSON.stringify(data) });
}

export async function apiUpdateUser(id: string, data: Partial<User>): Promise<User> {
  return apiFetch(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function apiToggleUserActive(id: string, isActive: boolean): Promise<User> {
  return apiFetch(`/users/${id}/toggle-active`, { method: 'PUT', body: JSON.stringify({ isActive }) });
}

export async function apiResetPassword(id: string, newPassword: string): Promise<void> {
  await apiFetch(`/users/${id}/reset-password`, { method: 'PUT', body: JSON.stringify({ newPassword }) });
}

// ============================
// Agencies
// ============================
export async function apiGetAgencies(): Promise<Agency[]> { return apiFetch('/agencies'); }
export async function apiCreateAgency(data: Omit<Agency, 'id' | 'createdAt' | 'updatedAt' | 'isActive'>): Promise<Agency> {
  return apiFetch('/agencies', { method: 'POST', body: JSON.stringify(data) });
}
export async function apiUpdateAgency(id: string, data: Partial<Agency>): Promise<Agency> {
  return apiFetch(`/agencies/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

// ============================
// Booklets
// ============================
export async function apiGetBooklets(status?: string, search?: string): Promise<Booklet[]> {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  return apiFetch(`/booklets?${params.toString()}`);
}
export async function apiAddBooklet(number: string): Promise<Booklet> {
  return apiFetch('/booklets', { method: 'POST', body: JSON.stringify({ number }) });
}
export async function apiAddBookletsBulk(prefix: string, from: number, to: number): Promise<{ added: number; duplicates: number }> {
  return apiFetch('/booklets/bulk', { method: 'POST', body: JSON.stringify({ prefix, from, to }) });
}
export async function apiAffectBookletToAgency(id: string, agencyId: string): Promise<Booklet> {
  return apiFetch(`/booklets/${id}/affect-agency`, { method: 'PUT', body: JSON.stringify({ agencyId }) });
}
export async function apiAffectBookletToCollectrice(id: string, collectriceId: string): Promise<Booklet> {
  return apiFetch(`/booklets/${id}/affect-collectrice`, { method: 'PUT', body: JSON.stringify({ collectriceId }) });
}
export async function apiSellBooklet(id: string, saverId: string): Promise<Booklet> {
  return apiFetch(`/booklets/${id}/sell`, { method: 'PUT', body: JSON.stringify({ saverId }) });
}
export async function apiBlockBooklet(id: string): Promise<Booklet> {
  return apiFetch(`/booklets/${id}/block`, { method: 'PUT' });
}
export async function apiCloseBooklet(id: string): Promise<Booklet> {
  return apiFetch(`/booklets/${id}/close`, { method: 'PUT' });
}

// ============================
// Savers
// ============================
export async function apiGetSavers(search?: string): Promise<Saver[]> {
  return apiFetch(`/savers${search ? `?search=${encodeURIComponent(search)}` : ''}`);
}
export async function apiGetSaver(id: string): Promise<Saver> { return apiFetch(`/savers/${id}`); }
export async function apiGetSaverBalance(id: string): Promise<SaverBalance> { return apiFetch(`/savers/${id}/balance`); }
export async function apiGetSaverOperations(id: string): Promise<Operation[]> { return apiFetch(`/savers/${id}/operations`); }
export async function apiCreateSaver(data: any): Promise<Saver> {
  return apiFetch('/savers', { method: 'POST', body: JSON.stringify(data) });
}
export async function apiUpdateSaver(id: string, data: any): Promise<Saver> {
  return apiFetch(`/savers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function apiBlockSaver(id: string): Promise<Saver> {
  return apiFetch(`/savers/${id}/block`, { method: 'PUT' });
}

// ============================
// Operations
// ============================
export async function apiGetOperations(filters?: { type?: string; status?: string; from?: string; to?: string }): Promise<Operation[]> {
  const params = new URLSearchParams();
  if (filters) Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
  return apiFetch(`/operations?${params.toString()}`);
}
export async function apiCreateOperation(data: {
  saverId: string; bookletId: string; agencyId: string; collectriceId?: string;
  type: OperationType; amount: number; operationDate: string; comment?: string;
}): Promise<Operation> {
  return apiFetch('/operations', { method: 'POST', body: JSON.stringify(data) });
}
export async function apiValidateOperation(id: string): Promise<Operation> {
  return apiFetch(`/operations/${id}/validate`, { method: 'PUT' });
}
export async function apiCancelOperation(id: string, reason: string): Promise<Operation> {
  return apiFetch(`/operations/${id}/cancel`, { method: 'PUT', body: JSON.stringify({ reason }) });
}

// ============================
// Commissions
// ============================
export async function apiGetCommissionTiers(): Promise<CommissionTier[]> { return apiFetch('/commissions/tiers'); }
export async function apiCreateCommissionTier(data: any): Promise<CommissionTier> {
  return apiFetch('/commissions/tiers', { method: 'POST', body: JSON.stringify(data) });
}
export async function apiUpdateCommissionTier(id: string, data: any): Promise<CommissionTier> {
  return apiFetch(`/commissions/tiers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function apiCalculateCommission(type: CommissionType, amount: number): Promise<number> {
  const result = await apiFetch<{ commission: number }>('/commissions/calculate', { method: 'POST', body: JSON.stringify({ type, amount }) });
  return result.commission;
}

// ============================
// Daily Controls
// ============================
export async function apiGetDailyControls(date?: string): Promise<DailyControl[]> {
  return apiFetch(`/daily-controls${date ? `?date=${date}` : ''}`);
}
export async function apiCreateDailyControl(data: any): Promise<DailyControl> {
  return apiFetch('/daily-controls', { method: 'POST', body: JSON.stringify(data) });
}
export async function apiValidateDailyControl(id: string): Promise<DailyControl> {
  return apiFetch(`/daily-controls/${id}/validate`, { method: 'PUT' });
}
export async function apiCloseDailyControl(id: string): Promise<DailyControl> {
  return apiFetch(`/daily-controls/${id}/close`, { method: 'PUT' });
}

// ============================
// Audit Logs
// ============================
export async function apiGetAuditLogs(module?: string, from?: string): Promise<AuditLog[]> {
  const params = new URLSearchParams();
  if (module) params.set('module', module);
  if (from) params.set('from', from);
  return apiFetch(`/audit-logs?${params.toString()}`);
}

// ============================
// Backup
// ============================
export async function apiCreateBackup(): Promise<{ filename: string; size: number }> {
  return apiFetch('/backup/create', { method: 'POST' });
}
export async function apiGetBackups(): Promise<any[]> { return apiFetch('/backup'); }

// ============================
// Reports
// ============================
export async function apiGetReport(type: string, filters?: Record<string, string>): Promise<any[]> {
  const params = new URLSearchParams(filters);
  return apiFetch(`/reports/${type}?${params.toString()}`);
}

// ============================
// Dashboard
// ============================
export async function apiGetDashboardStats(): Promise<DashboardStats> {
  return apiFetch('/dashboard/stats');
}
