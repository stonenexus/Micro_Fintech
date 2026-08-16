import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { getOperationStatusLabels } from '../types';
import { formatCurrency, formatDate, todayDate } from '../utils';
import { Card, Button, Input, Select, PageHeader, SearchBar, Badge, Alert, Modal } from '../components/ui';
import { Plus } from 'lucide-react';

export default function Collections() {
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

  const operations = useMemo(() => svc.getOperations().filter(op => op.type === 'COLLECTE'), [showForm, success]);
  const savers = useMemo(() => svc.getSavers(), []);
  const booklets = useMemo(() => svc.getBooklets(), []);
  const collectrices = useMemo(() => svc.getUsers().filter(u => u.role === 'COLLECTRICE' && u.isActive), []);

  const activeBooklets = useMemo(() => booklets.filter(b => (b.status === 'VENDU' || b.status === 'ACTIF' || b.status === 'AFFECTE_COLLECTRICE') && b.saverId), [booklets]);
  const selectedSaver = useMemo(() => { if (!selectedBookletId) return null; const b = booklets.find(b2 => b2.id === selectedBookletId); return b?.saverId ? savers.find(s => s.id === b.saverId) || null : null; }, [selectedBookletId, booklets, savers]);

  const filteredOps = useMemo(() => {
    let r = operations.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (filterDate) r = r.filter(op => op.operationDate === filterDate);
    if (search) { const q = search.toLowerCase(); r = r.filter(op => op.reference.toLowerCase().includes(q)); }
    return r;
  }, [operations, filterDate, search]);

  const todayTotal = useMemo(() => operations.filter(op => op.operationDate === todayDate() && op.status === 'VALIDATED').reduce((s, op) => s + op.amount, 0), [operations]);
  const clearMsg = () => { setError(''); setSuccess(''); };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); clearMsg();
    const fd = new FormData(e.currentTarget);
    const bookletId = fd.get('bookletId') as string;
    const amount = parseInt(fd.get('amount') as string);
    const operationDate = fd.get('operationDate') as string;
    const collectriceId = fd.get('collectriceId') as string;
    if (!bookletId || !amount || amount <= 0) { setError(lang === 'en' ? 'Please fill all fields correctly' : 'Veuillez remplir tous les champs correctement'); return; }
    const booklet = booklets.find(b => b.id === bookletId);
    const saver = savers.find(s => s.id === booklet?.saverId);
    if (!booklet || !saver) { setError(lang === 'en' ? 'Booklet or saver not found' : 'Livret ou épargnant introuvable'); return; }
    try {
      const op = svc.createOperation({ saverId: saver.id, bookletId: booklet.id, agencyId: saver.agencyId, collectriceId: collectriceId || saver.collectriceId, type: 'COLLECTE', amount, direction: 'IN', operationDate, createdBy: user!.id });
      setShowForm(false); setLastOp(op); setShowReceipt(true);
      setSuccess(t('collections.createSuccess'));
    } catch (err) { setError(err instanceof Error ? err.message : ''); }
  };

  return (
    <div>
      <PageHeader title={t('collections.title')} subtitle={`${t('collections.todayTotal')} : ${formatCurrency(todayTotal)}`} actions={<Button onClick={() => { clearMsg(); setShowForm(true); setSelectedBookletId(''); }}><Plus className="w-4 h-4 mr-2" />{t('collections.newCollection')}</Button>} />
      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder={t('collections.search')} /></div>
          <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-auto" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="border-b border-gray-200">
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('collections.ref')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lang === 'en' ? 'Saver' : 'Épargnant'}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lang === 'en' ? 'Booklet' : 'Livret'}</th>
            <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">{lang === 'en' ? 'Amount' : 'Montant'}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('collections.date')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('users.status')}</th>
          </tr></thead><tbody>
            {filteredOps.map(op => { const s = savers.find(s2 => s2.id === op.saverId); const b = booklets.find(b2 => b2.id === op.bookletId); return (
              <tr key={op.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-3 font-mono text-xs">{op.reference}</td>
                <td className="px-4 py-3">{s ? `${s.firstName} ${s.lastName}` : '-'}</td>
                <td className="px-4 py-3 font-mono text-xs">{b?.number || '-'}</td>
                <td className="px-4 py-3 text-right font-medium">{formatCurrency(op.amount)}</td>
                <td className="px-4 py-3 text-gray-500">{formatDate(op.operationDate)}</td>
                <td className="px-4 py-3"><Badge variant={op.status === 'VALIDATED' ? 'success' : op.status === 'PENDING' ? 'warning' : 'danger'}>{OS_LABELS[op.status]}</Badge></td>
              </tr>); })}
          </tbody></table>
        </div>
      </Card>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={t('collections.newCollection')} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label={t('collections.bookletNumber')} name="bookletId" options={activeBooklets.map(b => { const s = savers.find(s2 => s2.id === b.saverId); return { value: b.id, label: `${b.number} — ${s ? `${s.firstName} ${s.lastName}` : 'N/A'}` }; })} placeholder={lang === 'en' ? 'Select a booklet' : 'Sélectionner un livret'} value={selectedBookletId} onChange={e => setSelectedBookletId(e.target.value)} required />
          {selectedSaver && <div className="p-3 bg-primary-50 rounded-lg text-sm"><p className="font-medium text-primary-700">{selectedSaver.firstName} {selectedSaver.lastName}</p><p className="text-primary-600 text-xs">{lang === 'en' ? 'Phone' : 'Tél'}: {selectedSaver.phone} — {lang === 'en' ? 'Balance' : 'Solde'}: {formatCurrency(svc.getSaverBalance(selectedSaver.id).balance)}</p></div>}
          <Input label={t('collections.amount')} name="amount" type="number" min="1" required placeholder="5000" />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('collections.operationDate')} name="operationDate" type="date" defaultValue={todayDate()} required />
            <Select label={t('collections.collectrice')} name="collectriceId" options={collectrices.map(c => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} placeholder={lang === 'en' ? 'Select' : 'Sélectionner'} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>{t('common.cancel')}</Button>
            <Button type="submit">{t('collections.recordCollection')}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showReceipt} onClose={() => setShowReceipt(false)} title={t('collections.receipt')} size="sm">
        {lastOp && (() => { const s = savers.find(s2 => s2.id === lastOp.saverId); const b = booklets.find(b2 => b2.id === lastOp.bookletId); return (
          <div className="space-y-4 text-sm">
            <div className="text-center border-b border-gray-200 pb-3"><p className="font-bold text-gray-900">{t('app.title')}</p><p className="text-xs text-gray-500">{t('collections.receiptTitle')}</p></div>
            <div className="space-y-1">
              <p><span className="text-gray-500">{t('collections.ref')}:</span> <strong>{lastOp.reference}</strong></p>
              <p><span className="text-gray-500">{lang === 'en' ? 'Saver' : 'Épargnant'}:</span> {s ? `${s.firstName} ${s.lastName}` : '-'}</p>
              <p><span className="text-gray-500">{lang === 'en' ? 'Booklet' : 'Livret'}:</span> {b?.number}</p>
              <p><span className="text-gray-500">{lang === 'en' ? 'Amount' : 'Montant'}:</span> <strong className="text-success-600">{formatCurrency(lastOp.amount)}</strong></p>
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
