import { useState, useMemo } from 'react';
import * as svc from '../services';
import { COMMISSION_TYPE_LABELS } from '../types';
import { formatCurrency, formatDate, todayDate, exportToCSV, printElement } from '../utils';
import { Card, Button, Input, Select, PageHeader, Tabs } from '../components/ui';
import { FileText } from 'lucide-react';

const REPORT_TYPES = [
  { value: 'collectes', label: 'Rapport des collectes' },
  { value: 'retraits', label: 'Rapport des retraits' },
  { value: 'commissions', label: 'Rapport des commissions' },
  { value: 'frais_carnet', label: 'Rapport des frais de carnet' },
  { value: 'stock_livrets', label: 'Stock de livrets' },
  { value: 'ecarts', label: 'Rapport des écarts' },
  { value: 'journalier_agence', label: 'Rapport journalier agence' },
  { value: 'global', label: 'Rapport global direction' },
];

export default function Reports() {
  const [reportType, setReportType] = useState('collectes');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState(todayDate());
  const [tab, setTab] = useState('config');

  const agencies = useMemo(() => svc.getAgencies(), []);
  const [agencyFilter, setAgencyFilter] = useState('');
  const savers = useMemo(() => svc.getSavers(), []);
  const booklets = useMemo(() => svc.getBooklets(), []);
  const operations = useMemo(() => svc.getOperations(), []);
  const controls = useMemo(() => svc.getDailyControls(), []);
  const users = useMemo(() => svc.getUsers(), []);

  const reportData = useMemo(() => {
    const filteredOps = operations.filter(op => {
      if (dateFrom && op.operationDate < dateFrom) return false;
      if (dateTo && op.operationDate > dateTo) return false;
      if (agencyFilter && op.agencyId !== agencyFilter) return false;
      if (op.status !== 'VALIDATED') return false;
      return true;
    });

    switch (reportType) {
      case 'collectes': {
        const data = filteredOps.filter(op => op.type === 'COLLECTE').map(op => ({
          id: op.id, reference: op.reference,
          saver: savers.find(s => s.id === op.saverId),
          booklet: booklets.find(b => b.id === op.bookletId),
          amount: op.amount, date: op.operationDate,
        }));
        const total = data.reduce((s, d) => s + d.amount, 0);
        return { data, total, count: data.length };
      }
      case 'retraits': {
        const data = filteredOps.filter(op => op.type === 'RETRAIT').map(op => ({
          id: op.id, reference: op.reference,
          saver: savers.find(s => s.id === op.saverId),
          booklet: booklets.find(b => b.id === op.bookletId),
          amount: op.amount, date: op.operationDate,
        }));
        const total = data.reduce((s, d) => s + d.amount, 0);
        return { data, total, count: data.length };
      }
      case 'commissions': {
        const data = filteredOps.filter(op => ['COMMISSION_MENSUELLE', 'COMMISSION_RETRAIT'].includes(op.type)).map(op => ({
          id: op.id, reference: op.reference,
          saver: savers.find(s => s.id === op.saverId),
          type: COMMISSION_TYPE_LABELS[op.type as keyof typeof COMMISSION_TYPE_LABELS] || op.type,
          amount: op.amount, date: op.operationDate,
        }));
        const total = data.reduce((s, d) => s + d.amount, 0);
        return { data, total, count: data.length };
      }
      case 'frais_carnet': {
        const data = filteredOps.filter(op => op.type === 'FRAIS_CARNET').map(op => ({
          id: op.id, reference: op.reference,
          saver: savers.find(s => s.id === op.saverId),
          amount: op.amount, date: op.operationDate,
        }));
        const total = data.reduce((s, d) => s + d.amount, 0);
        return { data, total, count: data.length };
      }
      case 'stock_livrets': {
        const filteredBooklets = agencyFilter ? booklets.filter(b => b.agencyId === agencyFilter) : booklets;
        const byStatus: Record<string, number> = {};
        filteredBooklets.forEach(b => { byStatus[b.status] = (byStatus[b.status] || 0) + 1; });
        return { byStatus, total: filteredBooklets.length, data: [] };
      }
      case 'ecarts': {
        const data = controls.filter(c => {
          if (dateFrom && c.controlDate < dateFrom) return false;
          if (dateTo && c.controlDate > dateTo) return false;
          if (agencyFilter && c.agencyId !== agencyFilter) return false;
          return c.difference !== 0;
        }).map(c => ({
          id: c.id,
          collectrice: users.find(u => u.id === c.collectriceId),
          agency: agencies.find(a => a.id === c.agencyId),
          date: c.controlDate,
          collected: c.totalCollected,
          reversed: c.totalReversed,
          difference: c.difference,
        }));
        return { data, count: data.length };
      }
      case 'journalier_agence': {
        const agencyId = agencyFilter || agencies[0]?.id;
        if (!agencyId) return { data: [], stats: null };
        const date = dateTo || todayDate();
        const summary = svc.getAgencyDailySummary(agencyId, date);
        return { data: [], stats: { ...summary, date, agency: agencies.find(a => a.id === agencyId)?.name } };
      }
      case 'global': {
        const stats = svc.getDashboardStats(agencyFilter || undefined);
        return { data: [], stats };
      }
      default:
        return { data: [], total: 0, count: 0 };
    }
  }, [reportType, dateFrom, dateTo, agencyFilter, operations, savers, booklets, controls, users, agencies]);

  const handleExport = () => {
    const d = reportData;
    if ('data' in d && Array.isArray(d.data) && d.data.length > 0) {
      const csvData = d.data.map((item: Record<string, unknown>) => {
        const row: Record<string, string> = {};
        Object.entries(item).forEach(([key, value]) => {
          if (typeof value === 'object' && value !== null && 'firstName' in (value as object)) {
            row[key] = `${(value as { firstName: string; lastName: string }).firstName} ${(value as { firstName: string; lastName: string }).lastName}`;
          } else if (typeof value === 'object' && value !== null && 'number' in (value as object)) {
            row[key] = (value as { number: string }).number;
          } else {
            row[key] = String(value ?? '');
          }
        });
        return row;
      });
      exportToCSV(csvData, `rapport_${reportType}_${todayDate()}`);
    }
  };

  return (
    <div>
      <PageHeader title="Rapports et exports" subtitle="Générez et exportez vos rapports" />

      <Tabs
        tabs={[{ key: 'config', label: 'Configuration' }, { key: 'preview', label: 'Aperçu' }]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'config' && (
        <Card className="mt-4">
          <div className="space-y-4">
            <Select label="Type de rapport" options={REPORT_TYPES} value={reportType} onChange={e => setReportType(e.target.value)} />
            <div className="grid grid-cols-3 gap-4">
              <Input label="Date début" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
              <Input label="Date fin" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
              <Select label="Agence" options={[{ value: '', label: 'Toutes les agences' }, ...agencies.map(a => ({ value: a.id, label: a.name }))]} value={agencyFilter} onChange={e => setAgencyFilter(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <Button onClick={() => setTab('preview')}>Générer l'aperçu</Button>
              <Button variant="secondary" onClick={handleExport}><FileText className="w-4 h-4 mr-2" />Exporter CSV</Button>
              <Button variant="secondary" onClick={() => printElement('report-content')}>Imprimer</Button>
            </div>
          </div>
        </Card>
      )}

      {tab === 'preview' && (
        <div id="report-content" className="mt-4">
          <Card>
            <div className="text-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">{REPORT_TYPES.find(r => r.value === reportType)?.label}</h2>
              <p className="text-sm text-gray-500">{dateFrom && `Du ${formatDate(dateFrom)}`} {dateTo && `au ${formatDate(dateTo)}`}</p>
            </div>

            {reportType === 'global' && 'stats' in reportData && reportData.stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Épargnants</p>
                  <p className="text-lg font-bold">{(reportData.stats as Record<string, unknown>).totalSavers as number}</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Épargne totale</p>
                  <p className="text-lg font-bold">{formatCurrency((reportData.stats as Record<string, unknown>).totalSavings as number)}</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Commissions</p>
                  <p className="text-lg font-bold">{formatCurrency((reportData.stats as Record<string, unknown>).commissionsGenerated as number)}</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Livrets vendus</p>
                  <p className="text-lg font-bold">{(reportData.stats as Record<string, unknown>).bookletsSold as number}</p>
                </div>
              </div>
            )}

            {reportType === 'stock_livrets' && 'byStatus' in reportData && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                {Object.entries(reportData.byStatus as Record<string, number>).map(([status, count]) => (
                  <div key={status} className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500">{status}</p>
                    <p className="text-lg font-bold">{count}</p>
                  </div>
                ))}
              </div>
            )}

            {'data' in reportData && Array.isArray(reportData.data) && reportData.data.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="px-3 py-2 text-left font-semibold text-gray-600 bg-gray-50/50">Réf.</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600 bg-gray-50/50">Épargnant</th>
                      <th className="px-3 py-2 text-right font-semibold text-gray-600 bg-gray-50/50">Montant</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600 bg-gray-50/50">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(reportData.data as Array<Record<string, unknown>>).slice(0, 50).map((item, idx) => (
                      <tr key={String(item.id) || idx} className="border-b border-gray-50">
                        <td className="px-3 py-2 font-mono text-xs">{String(item.reference || '')}</td>
                        <td className="px-3 py-2">{item.saver && typeof item.saver === 'object' ? `${(item.saver as { firstName: string; lastName: string }).firstName} ${(item.saver as { firstName: string; lastName: string }).lastName}` : '-'}</td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(Number(item.amount || 0))}</td>
                        <td className="px-3 py-2 text-gray-500">{String(item.date || '')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {'total' in reportData && (
                  <div className="text-right mt-3 pt-3 border-t border-gray-200">
                    <span className="text-sm text-gray-500">Total : </span>
                    <span className="text-lg font-bold">{formatCurrency(Number(reportData.total || 0))}</span>
                    <span className="text-sm text-gray-400 ml-2">({Number(reportData.count || 0)} opération(s))</span>
                  </div>
                )}
              </div>
            )}

            {reportType === 'journalier_agence' && 'stats' in reportData && reportData.stats && (
              <div className="space-y-3">
                <p className="text-sm text-gray-600">Agence : <strong>{(reportData.stats as Record<string, unknown>).agency as string}</strong> — Date : {(reportData.stats as Record<string, unknown>).date as string}</p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-success-50 rounded-lg">
                    <p className="text-xs text-gray-500">Collectes</p>
                    <p className="text-lg font-bold text-success-600">{formatCurrency(Number((reportData.stats as Record<string, unknown>).collections || 0))}</p>
                  </div>
                  <div className="text-center p-3 bg-danger-50 rounded-lg">
                    <p className="text-xs text-gray-500">Retraits</p>
                    <p className="text-lg font-bold text-danger-600">{formatCurrency(Number((reportData.stats as Record<string, unknown>).withdrawals || 0))}</p>
                  </div>
                  <div className="text-center p-3 bg-primary-50 rounded-lg">
                    <p className="text-xs text-gray-500">Opérations</p>
                    <p className="text-lg font-bold">{Number((reportData.stats as Record<string, unknown>).count || 0)}</p>
                  </div>
                </div>
              </div>
            )}

            {reportType === 'ecarts' && 'data' in reportData && Array.isArray(reportData.data) && reportData.data.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-400">Aucun écart détecté ✅</p>
              </div>
            )}

            {'data' in reportData && Array.isArray(reportData.data) && reportData.data.length === 0 && reportType !== 'ecarts' && (
              <div className="text-center py-8">
                <p className="text-gray-400">Aucune donnée pour cette période</p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
