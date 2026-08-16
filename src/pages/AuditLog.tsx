import { useState, useMemo } from 'react';
import * as svc from '../services';
import { formatDateTime, exportToCSV, todayDate } from '../utils';
import { Card, Input, Select, PageHeader, SearchBar, Badge, ExportButtons } from '../components/ui';

const MODULE_OPTIONS = [
  { value: '', label: 'Tous les modules' },
  { value: 'AUTH', label: 'Authentification' },
  { value: 'USERS', label: 'Utilisateurs' },
  { value: 'AGENCIES', label: 'Agences' },
  { value: 'BOOKLETS', label: 'Livrets' },
  { value: 'SAVERS', label: 'Épargnants' },
  { value: 'OPERATIONS', label: 'Opérations' },
  { value: 'COMMISSIONS', label: 'Commissions' },
  { value: 'DAILY_CONTROL', label: 'Contrôle journalier' },
  { value: 'BACKUP', label: 'Sauvegardes' },
  { value: 'SYSTEM', label: 'Système' },
];

export default function AuditLog() {
  const [search, setSearch] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const logs = useMemo(() => svc.getAuditLogs(), []);
  const users = useMemo(() => svc.getUsers(), []);

  const filtered = useMemo(() => {
    let result = logs;
    if (filterModule) result = result.filter(l => l.module === filterModule);
    if (filterDate) result = result.filter(l => l.createdAt.startsWith(filterDate));
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(l =>
        l.action.toLowerCase().includes(q) ||
        users.find(u => u.id === l.userId)?.firstName.toLowerCase().includes(q) ||
        (l.oldValue || '').toLowerCase().includes(q) ||
        (l.newValue || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [logs, filterModule, filterDate, search, users]);

  const handleExportCSV = () => {
    const data = filtered.map(l => {
      const u = users.find(u2 => u2.id === l.userId);
      return {
        Date: formatDateTime(l.createdAt),
        Utilisateur: u ? `${u.firstName} ${u.lastName}` : l.userId,
        Action: l.action,
        Module: l.module,
        'Ancienne valeur': l.oldValue || '',
        'Nouvelle valeur': l.newValue || '',
        'Adresse IP': l.ipAddress,
      };
    });
    exportToCSV(data, `audit_log_${todayDate()}`);
  };

  const getActionVariant = (action: string): 'default' | 'success' | 'danger' | 'warning' | 'info' => {
    if (action.includes('LOGIN_SUCCESS') || action.includes('CREATE')) return 'success';
    if (action.includes('LOGIN_FAILED') || action.includes('CANCEL') || action.includes('BLOCK')) return 'danger';
    if (action.includes('UPDATE') || action.includes('VALIDATE')) return 'info';
    if (action.includes('DELETE')) return 'danger';
    return 'default';
  };

  return (
    <div>
      <PageHeader
        title="Journal d'audit"
        subtitle={`${filtered.length} entrée(s)`}
        actions={<ExportButtons onCSV={handleExportCSV} onPrint={() => window.print()} />}
      />

      <Card>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder="Rechercher dans les logs..." /></div>
          <Select options={MODULE_OPTIONS} value={filterModule} onChange={e => setFilterModule(e.target.value)} />
          <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-auto" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Date/Heure</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Utilisateur</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Action</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Module</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Détails</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map(l => {
                const u = users.find(u2 => u2.id === l.userId);
                return (
                  <tr key={l.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                    <td className="px-4 py-3">{u ? `${u.firstName} ${u.lastName}` : <span className="text-gray-400">Système</span>}</td>
                    <td className="px-4 py-3"><Badge variant={getActionVariant(l.action)}>{l.action}</Badge></td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{l.module}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">
                      {l.newValue && <span title={l.newValue}>{l.newValue.substring(0, 80)}{l.newValue.length > 80 ? '...' : ''}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length > 100 && <p className="text-sm text-gray-400 text-center py-2">Affichage des 100 premières entrées sur {filtered.length}</p>}
        </div>
      </Card>
    </div>
  );
}
