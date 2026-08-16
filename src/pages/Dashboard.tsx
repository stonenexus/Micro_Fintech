import { useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { formatCurrency } from '../utils';
import { StatCard, Card, Badge, PageHeader } from '../components/ui';
import { getRoleLabels, getOperationTypeLabels, getOperationStatusLabels } from '../types';
import type { Operation } from '../types';
import { Users, Wallet, TrendingDown, TrendingUp, BookOpen, AlertTriangle, Building2, DollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const PIE_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function Dashboard() {
  const { user, lang, t } = useAuth();
  if (!user) return null;

  const ROLE_LABELS = getRoleLabels(lang);
  const OT_LABELS = getOperationTypeLabels(lang);
  const OS_LABELS = getOperationStatusLabels(lang);

  const agencyId = ['CHEF_AGENCE', 'AGENT_AGENCE', 'COLLECTRICE'].includes(user.role) ? user.agencyId : undefined;
  const stats = useMemo(() => svc.getDashboardStats(agencyId), [agencyId]);
  const recentOps = useMemo(() => svc.getOperations().filter(op => !agencyId || op.agencyId === agencyId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10), [agencyId]);

  const operationsByType = useMemo(() => {
    const counts: Record<string, number> = {};
    svc.getOperations().filter(op => op.status === 'VALIDATED' && (!agencyId || op.agencyId === agencyId)).forEach(op => { counts[op.type] = (counts[op.type] || 0) + 1; });
    return Object.entries(counts).map(([type, count]) => ({ name: OT_LABELS[type as keyof typeof OT_LABELS] || type, value: count }));
  }, [agencyId, OT_LABELS]);

  const dailyCollections = useMemo(() => {
    const ops = svc.getOperations().filter(op => op.type === 'COLLECTE' && op.status === 'VALIDATED');
    const byDate: Record<string, number> = {};
    ops.forEach(op => { byDate[op.operationDate] = (byDate[op.operationDate] || 0) + op.amount; });
    return Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).slice(-7).map(([date, amount]) => ({ date: date.substring(5), amount }));
  }, []);

  const renderOpStatus = (status: Operation['status']) => {
    const v: Record<string, 'success' | 'warning' | 'danger'> = { VALIDATED: 'success', PENDING: 'warning', CANCELLED: 'danger' };
    return <Badge variant={v[status] || 'default'}>{OS_LABELS[status]}</Badge>;
  };

  return (
    <div>
      <PageHeader title={t('dashboard.title')} subtitle={`${t('dashboard.connectedAs')} ${user.firstName} ${user.lastName} — ${ROLE_LABELS[user.role]}`} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title={t('dashboard.activeSavers')} value={stats.totalSavers} icon={<Users className="w-5 h-5" />} variant="default" />
        <StatCard title={t('dashboard.totalSavings')} value={formatCurrency(stats.totalSavings)} icon={<Wallet className="w-5 h-5" />} variant="success" />
        <StatCard title={t('dashboard.todayCollections')} value={formatCurrency(stats.todayCollections)} icon={<TrendingUp className="w-5 h-5" />} variant="default" />
        <StatCard title={t('dashboard.todayWithdrawals')} value={formatCurrency(stats.todayWithdrawals)} icon={<TrendingDown className="w-5 h-5" />} variant="warning" />
        <StatCard title={t('dashboard.monthCollections')} value={formatCurrency(stats.monthCollections)} icon={<DollarSign className="w-5 h-5" />} />
        <StatCard title={t('dashboard.commissionsGenerated')} value={formatCurrency(stats.commissionsGenerated)} icon={<DollarSign className="w-5 h-5" />} variant="success" />
        <StatCard title={t('dashboard.bookletsAvailable')} value={stats.bookletsAvailable} icon={<BookOpen className="w-5 h-5" />} />
        <StatCard title={t('dashboard.bookletsBlocked')} value={stats.bookletsBlocked} icon={<AlertTriangle className="w-5 h-5" />} variant={stats.bookletsBlocked > 0 ? 'danger' : 'default'} />
      </div>

      {(user.role === 'SUPER_ADMIN' || user.role === 'DIRECTION') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <StatCard title={t('dashboard.activeAgencies')} value={stats.activeAgencies} icon={<Building2 className="w-5 h-5" />} />
          <StatCard title={t('dashboard.bookletsSold')} value={stats.bookletsSold} icon={<BookOpen className="w-5 h-5" />} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card title={t('dashboard.dailyCollections')}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyCollections}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} name={t('dashboard.amount')} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title={t('dashboard.opsDistribution')}>
          <div className="h-64 flex items-center justify-center">
            {operationsByType.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={operationsByType} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                    {operationsByType.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-gray-400 text-sm">{t('dashboard.noData')}</p>}
          </div>
        </Card>
      </div>

      <Card title={t('dashboard.recentOps')}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-200">
              <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('collections.ref')}</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Type</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('dashboard.amount')}</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('collections.date')}</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('users.status')}</th>
            </tr></thead>
            <tbody>
              {recentOps.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">{t('common.noData')}</td></tr>
              ) : recentOps.map(op => (
                <tr key={op.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3 text-gray-700 font-mono text-xs">{op.reference}</td>
                  <td className="px-4 py-3"><Badge variant={op.direction === 'IN' ? 'success' : 'warning'}>{OT_LABELS[op.type]}</Badge></td>
                  <td className="px-4 py-3 font-medium">{formatCurrency(op.amount)}</td>
                  <td className="px-4 py-3 text-gray-500">{op.operationDate}</td>
                  <td className="px-4 py-3">{renderOpStatus(op.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
