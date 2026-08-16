import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { getOperationStatusLabels } from '../types';
import { formatCurrency, formatDate, todayDate } from '../utils';
import { Card, Button, Input, Select, PageHeader, SearchBar, Badge, Alert, Modal } from '../components/ui';
import { Plus } from 'lucide-react';

export default function Withdrawals() {
  const { user, lang, t } = useAuth();
  const OS_LABELS = getOperationStatusLabels(lang);
  const [showForm, setShowForm] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState(todayDate());
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lastOp, setLastOp] = useState<ReturnType<typeof svc.createOperation> | null>(null);
  const [selectedBookletId, setSelectedBookletId] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const operations = useMemo(() => svc.getOperations().filter(op => op.type === 'RETRAIT'), [showForm, success]);
  const savers = useMemo(() => svc.getSavers(), []);
  const booklets = useMemo(() => svc.getBooklets(), []);
  const activeBooklets = useMemo(() => booklets.filter(b => (b.status === 'VENDU' || b.status === 'ACTIF') && b.saverId), [booklets]);
  const selectedSaver = useMemo(() => { if (!selectedBookletId) return null; const b = booklets.find(b2 => b2.id === selectedBookletId); return b?.saverId ? savers.find(s => s.id === b.saverId) || null : null; }, [selectedBookletId, booklets, savers]);
  const selectedBalance = useMemo(() => selectedSaver ? svc.getSaverBalance(selectedSaver.id) : null, [selectedSaver]);
  const commissionAmount = useMemo(() => { const amt = parseInt(withdrawAmount) || 0; return amt > 0 ? svc.calculateCommission('COMMISSION_RETRAIT', amt) : 0; }, [withdrawAmount]);
  const filteredOps = useMemo(() => { let r = operations.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); if (filterDate) r = r.filter(op => op.operationDate === filterDate); if (search) { const q = search.toLowerCase(); r = r.filter(op => op.reference.toLowerCase().includes(q)); } return r; }, [operations, filterDate, search]);
  const todayTotal = useMemo(() => operations.filter(op => op.operationDate === todayDate() && op.status === 'VALIDATED').reduce((s, op) => s + op.amount, 0), [operations]);
  const clearMsg = () => { setError(''); setSuccess(''); };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); clearMsg();
    const fd = new FormData(e.currentTarget);
    const bookletId = fd.get('bookletId') as string;
    const amount = parseInt(fd.get('amount') as string);
    const operationDate = fd.get('operationDate') as string;
    const comment = fd.get('comment') as string;
    if (!bookletId || !amount || amount <= 0) { setError(lang === 'en' ? 'Please fill all fields correctly' : 'Veuillez remplir tous les champs correctement'); return; }
    const booklet = booklets.find(b => b.id === bookletId);
    const saver = savers.find(s => s.id === booklet?.saverId);
    if (!booklet || !saver) { setError(lang === 'en' ? 'Booklet or saver not found' : 'Livret ou épargnant introuvable'); return; }
    try {
      const op = svc.createOperation({ saverId: saver.id, bookletId: booklet.id, agencyId: saver.agencyId, collectriceId: null, type: 'RETRAIT', amount, direction: 'OUT', operationDate, createdBy: user!.id, comment });
      if (commissionAmount > 0) { svc.createOperation({ saverId: saver.id, bookletId: booklet.id, agencyId: saver.agencyId, collectriceId: null, type: 'COMMISSION_RETRAIT', amount: commissionAmount, direction: 'OUT', operationDate, createdBy: user!.id, comment: `Commission sur retrait ${op.reference}` }); }
      setShowForm(false); setLastOp(op); setShowReceipt(true); setSuccess(t('withdrawals.createSuccess')); setSelectedBookletId(''); setWithdrawAmount('');
    } catch (err) { setError(err instanceof Error ? err.message : ''); }
  };

  const lbl = (fr: string, en: string) => lang === 'en' ? en : fr;

  return (
    <div>
      <PageHeader title={t('withdrawals.title')} subtitle={`${t('withdrawals.todayTotal')}: ${formatCurrency(todayTotal)}`} actions={<Button onClick={() => { clearMsg(); setShowForm(true); setSelectedBookletId(''); setWithdrawAmount(''); }}><Plus className="w-4 h-4 mr-2" />{t('withdrawals.newWithdrawal')}</Button>} />
      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder={t('withdrawals.search')} /></div>
          <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-auto" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="border-b border-gray-200">
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('collections.ref')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lbl('Épargnant','Saver')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lbl('Livret','Booklet')}</th>
            <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">{lbl('Montant','Amount')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('collections.date')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('users.status')}</th>
          </tr></thead><tbody>
            {filteredOps.map(op => { const s = savers.find(s2 => s2.id === op.saverId); const b = booklets.find(b2 => b2.id === op.bookletId); return (
              <tr key={op.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-3 font-mono text-xs">{op.reference}</td>
                <td className="px-4 py-3">{s ? `${s.firstName} ${s.lastName}` : '-'}</td>
                <td className="px-4 py-3 font-mono text-xs">{b?.number || '-'}</td>
                <td className="px-4 py-3 text-right font-medium text-danger-600">{formatCurrency(op.amount)}</td>
                <td className="px-4 py-3 text-gray-500">{formatDate(op.operationDate)}</td>
                <td className="px-4 py-3"><Badge variant={op.status === 'VALIDATED' ? 'success' : op.status === 'PENDING' ? 'warning' : 'danger'}>{OS_LABELS[op.status]}</Badge></td>
              </tr>); })}
          </tbody></table>
        </div>
      </Card>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={t('withdrawals.newWithdrawal')} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label={t('collections.bookletNumber')} name="bookletId" options={activeBooklets.map(b => { const s = savers.find(s2 => s2.id === b.saverId); const bal = s ? svc.getSaverBalance(s.id) : null; return { value: b.id, label: `${b.number} — ${s ? `${s.firstName} ${s.lastName} (${bal ? formatCurrency(bal.balance) : ''})` : 'N/A'}` }; })} placeholder={lbl('Sélectionner un livret','Select a booklet')} value={selectedBookletId} onChange={e => { setSelectedBookletId(e.target.value); setWithdrawAmount(''); }} required />
          {selectedSaver && selectedBalance && <div className="p-3 bg-primary-50 rounded-lg text-sm"><p className="font-medium text-primary-700">{selectedSaver.firstName} {selectedSaver.lastName}</p><p className="text-primary-600">{t('withdrawals.availableBalance')}: <strong>{formatCurrency(selectedBalance.balance)}</strong></p></div>}
          <Input label={t('withdrawals.withdrawAmount')} name="amount" type="number" min="1" max={selectedBalance?.balance || 0} value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} required />
          {commissionAmount > 0 && <div className="p-3 bg-warning-50 rounded-lg text-sm"><p className="text-warning-600">{t('withdrawals.commission')}: <strong>{formatCurrency(commissionAmount)}</strong></p><p className="text-xs text-gray-500 mt-1">{t('withdrawals.totalDebited')}: {formatCurrency((parseInt(withdrawAmount) || 0) + commissionAmount)}</p></div>}
          <Input label={t('collections.operationDate')} name="operationDate" type="date" defaultValue={todayDate()} required />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>{t('common.cancel')}</Button>
            <Button variant="danger" type="submit">{t('withdrawals.confirmWithdrawal')}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showReceipt} onClose={() => setShowReceipt(false)} title={t('withdrawals.receipt')} size="sm">
        {lastOp && (() => { const s = savers.find(s2 => s2.id === lastOp.saverId); const b = booklets.find(b2 => b2.id === lastOp.bookletId); return (
          <div className="space-y-4 text-sm">
            <div className="text-center border-b border-gray-200 pb-3"><p className="font-bold text-gray-900">{t('app.title')}</p><p className="text-xs text-gray-500">{t('withdrawals.receiptTitle')}</p></div>
            <div className="space-y-1">
              <p><span className="text-gray-500">{t('collections.ref')}:</span> <strong>{lastOp.reference}</strong></p>
              <p><span className="text-gray-500">{lbl('Épargnant','Saver')}:</span> {s ? `${s.firstName} ${s.lastName}` : '-'}</p>
              <p><span className="text-gray-500">{lbl('Livret','Booklet')}:</span> {b?.number}</p>
              <p><span className="text-gray-500">{lbl('Montant','Amount')}:</span> <strong className="text-danger-600">{formatCurrency(lastOp.amount)}</strong></p>
              <p><span className="text-gray-500">{t('collections.date')}:</span> {formatDate(lastOp.operationDate)}</p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setShowReceipt(false)}>{t('common.close')}</Button>
              <Button onClick={() => window.print()}>{t('common.print')}</Button>
            </div>
          </div>); })()}
      </Modal>
    </div>
  );
}
