import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { getSaverStatusLabels, getOperationTypeLabels, getOperationStatusLabels } from '../types';
import { formatCurrency, formatDate, exportToCSV, printElement } from '../utils';
import { Card, Button, Input, Select, PageHeader, SearchBar, Modal, Badge, Alert, Tabs } from '../components/ui';
import { UserPlus, Eye, Lock, Download } from 'lucide-react';

export default function Savers() {
  const { user, lang, t } = useAuth();
  const SS_LABELS = getSaverStatusLabels(lang);
  const OT_LABELS = getOperationTypeLabels(lang);
  const OS_LABELS = getOperationStatusLabels(lang);
  const lbl = (fr: string, en: string) => lang === 'en' ? en : fr;
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [detailTab, setDetailTab] = useState('info');

  const savers = useMemo(() => svc.getSavers(), [showCreate, showEdit, showDetail]);
  const agencies = useMemo(() => svc.getAgencies(), []);
  const collectrices = useMemo(() => svc.getUsers().filter(u => u.role === 'COLLECTRICE' && u.isActive), []);
  const booklets = useMemo(() => svc.getBooklets(), []);
  const allOperations = useMemo(() => svc.getOperations(), [showDetail]);

  const filtered = useMemo(() => {
    if (!search) return savers;
    const q = search.toLowerCase();
    return savers.filter(s => s.firstName.toLowerCase().includes(q) || s.lastName.toLowerCase().includes(q) || s.phone.includes(q) || s.cni.toLowerCase().includes(q) || booklets.find(b => b.id === s.bookletId)?.number.toLowerCase().includes(q));
  }, [savers, search, booklets]);

  const selectedSaver = useMemo(() => selectedId ? svc.getSaverById(selectedId) : null, [selectedId, savers]);
  const selectedBalance = useMemo(() => selectedId ? svc.getSaverBalance(selectedId) : null, [selectedId, allOperations]);
  const selectedOps = useMemo(() => selectedId ? svc.getSaverOperations(selectedId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) : [], [selectedId, allOperations]);
  const clearMsg = () => { setError(''); setSuccess(''); };
  const availableBooklets = useMemo(() => booklets.filter(b => (b.status === 'AFFECTE_COLLECTRICE' || b.status === 'AFFECTE_AGENCE' || b.status === 'VENDU') && (!selectedSaver || b.id !== selectedSaver.bookletId)), [booklets, selectedSaver]);

  const STATUS_VARIANTS: Record<string, 'success' | 'danger' | 'warning'> = { ACTIF: 'success', BLOQUE: 'danger', CLOTURE: 'warning' };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      svc.createSaver({ firstName: fd.get('firstName') as string, lastName: fd.get('lastName') as string, phone: fd.get('phone') as string, address: fd.get('address') as string, cni: fd.get('cni') as string, bookletId: fd.get('bookletId') as string, agencyId: fd.get('agencyId') as string, collectriceId: (fd.get('collectriceId') as string) || null, status: 'ACTIF' }, user!.id);
      setShowCreate(false); setSuccess(t('savers.createSuccess'));
    } catch (err) { setError(err instanceof Error ? err.message : ''); }
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!selectedSaver) return; clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      svc.updateSaver(selectedSaver.id, { firstName: fd.get('firstName') as string, lastName: fd.get('lastName') as string, phone: fd.get('phone') as string, address: fd.get('address') as string, cni: fd.get('cni') as string, collectriceId: (fd.get('collectriceId') as string) || null }, user!.id);
      setShowEdit(false); setSuccess(t('savers.editSuccess'));
    } catch (err) { setError(err instanceof Error ? err.message : ''); }
  };

  const handleExportCSV = () => {
    if (!selectedSaver || !selectedBalance) return;
    exportToCSV(selectedOps.map(op => ({ [lbl('Référence','Ref')]: op.reference, [lbl('Type','Type')]: OT_LABELS[op.type], [lbl('Montant','Amount')]: op.amount, [lbl('Direction','Direction')]: op.direction, [lbl('Date','Date')]: op.operationDate, [lbl('Statut','Status')]: OS_LABELS[op.status] })), `situation_${selectedSaver.firstName}_${selectedSaver.lastName}`);
  };

  return (
    <div>
      <PageHeader title={t('savers.title')} subtitle={`${savers.filter(s => s.status === 'ACTIF').length} ${t('savers.activeCount')}`} actions={<Button onClick={() => { clearMsg(); setShowCreate(true); }}><UserPlus className="w-4 h-4 mr-2" />{t('savers.newSaver')}</Button>} />
      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
      <Card>
        <div className="mb-4"><SearchBar value={search} onChange={setSearch} placeholder={t('savers.search')} /></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="border-b border-gray-200">
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lbl('Nom complet','Full Name')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lbl('Téléphone','Phone')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lbl('Livret','Booklet')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{lbl('Agence','Agency')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('savers.balance')}</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">{t('users.status')}</th>
            <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">{t('users.actions')}</th>
          </tr></thead><tbody>
            {filtered.map(s => { const bal = svc.getSaverBalance(s.id); const bk = booklets.find(b => b.id === s.bookletId); const ag = agencies.find(a => a.id === s.agencyId); return (
              <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-3"><p className="font-medium text-gray-900">{s.firstName} {s.lastName}</p><p className="text-xs text-gray-400">CNI: {s.cni}</p></td>
                <td className="px-4 py-3 text-gray-600">{s.phone}</td>
                <td className="px-4 py-3 font-mono text-xs">{bk?.number || '-'}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{ag?.name || '-'}</td>
                <td className="px-4 py-3 font-medium">{formatCurrency(bal.balance)}</td>
                <td className="px-4 py-3"><Badge variant={STATUS_VARIANTS[s.status]}>{SS_LABELS[s.status]}</Badge></td>
                <td className="px-4 py-3"><div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => { clearMsg(); setSelectedId(s.id); setShowDetail(true); setDetailTab('info'); }}><Eye className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => { clearMsg(); setSelectedId(s.id); setShowEdit(true); }}>{t('users.edit')}</Button>
                  {s.status === 'ACTIF' && <Button variant="ghost" size="sm" onClick={() => { svc.updateSaver(s.id, { status: 'BLOQUE' }, user!.id); if (s.bookletId) svc.blockBooklet(s.bookletId, user!.id); setSuccess(t('savers.blockSuccess')); }}><Lock className="w-3.5 h-3.5 text-danger-500" /></Button>}
                </div></td>
              </tr>); })}
          </tbody></table>
        </div>
      </Card>

      {/* Create */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title={t('savers.newSaver')} size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><Input label={lbl('Prénom','First Name')} name="firstName" required /><Input label={lbl('Nom','Last Name')} name="lastName" required /></div>
          <div className="grid grid-cols-2 gap-4"><Input label={lbl('Téléphone','Phone')} name="phone" required /><Input label="CNI" name="cni" required /></div>
          <Input label={lbl('Adresse','Address')} name="address" required />
          <div className="grid grid-cols-2 gap-4"><Select label={lbl('Agence','Agency')} name="agencyId" options={agencies.filter(a => a.isActive).map(a => ({ value: a.id, label: a.name }))} placeholder={lbl('Sélectionner','Select')} required /><Select label={lbl('Collectrice','Collectrice')} name="collectriceId" options={collectrices.map(c => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} placeholder={lbl('Sélectionner','Select')} /></div>
          <Select label={lbl('Livret','Booklet')} name="bookletId" options={availableBooklets.map(b => ({ value: b.id, label: b.number }))} placeholder={lbl('Sélectionner un livret','Select a booklet')} required />
          <div className="flex justify-end gap-3 pt-4"><Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>{t('common.cancel')}</Button><Button type="submit">{t('savers.createSaver')}</Button></div>
        </form>
      </Modal>

      {/* Edit */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title={lbl("Modifier l'épargnant",'Edit Saver')} size="lg">
        {selectedSaver && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4"><Input label={lbl('Prénom','First Name')} name="firstName" defaultValue={selectedSaver.firstName} required /><Input label={lbl('Nom','Last Name')} name="lastName" defaultValue={selectedSaver.lastName} required /></div>
            <div className="grid grid-cols-2 gap-4"><Input label={lbl('Téléphone','Phone')} name="phone" defaultValue={selectedSaver.phone} required /><Input label="CNI" name="cni" defaultValue={selectedSaver.cni} required /></div>
            <Input label={lbl('Adresse','Address')} name="address" defaultValue={selectedSaver.address} required />
            <Select label={lbl('Collectrice','Collectrice')} name="collectriceId" options={collectrices.map(c => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} placeholder={lbl('Sélectionner','Select')} defaultValue={selectedSaver.collectriceId || ''} />
            <div className="flex justify-end gap-3 pt-4"><Button variant="secondary" type="button" onClick={() => setShowEdit(false)}>{t('common.cancel')}</Button><Button type="submit">{t('users.save')}</Button></div>
          </form>
        )}
      </Modal>

      {/* Detail */}
      <Modal isOpen={showDetail} onClose={() => { setShowDetail(false); setSelectedId(null); }} title={t('savers.situation')} size="lg">
        {selectedSaver && selectedBalance && (
          <div id="saver-detail">
            <Tabs tabs={[{ key: 'info', label: t('savers.info') }, { key: 'balance', label: t('savers.balanceTab') }, { key: 'history', label: t('savers.history') }]} activeKey={detailTab} onChange={setDetailTab} />
            {detailTab === 'info' && (
              <div className="mt-4 space-y-3"><div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500">{lbl('Nom','Name')}:</span> <strong>{selectedSaver.firstName} {selectedSaver.lastName}</strong></div>
                <div><span className="text-gray-500">{lbl('Téléphone','Phone')}:</span> {selectedSaver.phone}</div>
                <div><span className="text-gray-500">CNI:</span> {selectedSaver.cni}</div>
                <div><span className="text-gray-500">{lbl('Adresse','Address')}:</span> {selectedSaver.address}</div>
                <div><span className="text-gray-500">{lbl('Livret','Booklet')}:</span> {booklets.find(b => b.id === selectedSaver.bookletId)?.number}</div>
                <div><span className="text-gray-500">{lbl('Agence','Agency')}:</span> {agencies.find(a => a.id === selectedSaver.agencyId)?.name}</div>
                <div><span className="text-gray-500">{t('users.status')}:</span> <Badge variant={STATUS_VARIANTS[selectedSaver.status]}>{SS_LABELS[selectedSaver.status]}</Badge></div>
              </div></div>
            )}
            {detailTab === 'balance' && (
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Card className="border-l-4 border-l-success-500"><p className="text-sm text-gray-500">{t('savers.totalCollected')}</p><p className="text-xl font-bold text-success-600">{formatCurrency(selectedBalance.totalCollected)}</p></Card>
                <Card className="border-l-4 border-l-danger-500"><p className="text-sm text-gray-500">{t('savers.totalWithdrawn')}</p><p className="text-xl font-bold text-danger-600">{formatCurrency(selectedBalance.totalWithdrawn)}</p></Card>
                <Card className="border-l-4 border-l-warning-500"><p className="text-sm text-gray-500">{t('savers.totalFees')}</p><p className="text-xl font-bold text-warning-600">{formatCurrency(selectedBalance.totalFees)}</p></Card>
                <Card className="border-l-4 border-l-primary-500"><p className="text-sm text-gray-500">{t('savers.currentBalance')}</p><p className="text-xl font-bold text-primary-600">{formatCurrency(selectedBalance.balance)}</p></Card>
              </div>
            )}
            {detailTab === 'history' && (
              <div className="mt-4">
                <div className="flex justify-end mb-3 gap-2">
                  <Button variant="secondary" size="sm" onClick={handleExportCSV}><Download className="w-4 h-4 mr-1" />CSV</Button>
                  <Button variant="secondary" size="sm" onClick={() => printElement('saver-detail')}>{t('common.print')}</Button>
                </div>
                <div className="overflow-x-auto max-h-64 overflow-y-auto">
                  <table className="w-full text-xs"><thead className="sticky top-0 bg-gray-50"><tr>
                    <th className="px-3 py-2 text-left">{t('collections.date')}</th><th className="px-3 py-2 text-left">{lbl('Type','Type')}</th><th className="px-3 py-2 text-right">{lbl('Montant','Amount')}</th><th className="px-3 py-2 text-left">{lbl('Direction','Direction')}</th><th className="px-3 py-2 text-left">{t('users.status')}</th>
                  </tr></thead><tbody>
                    {selectedOps.map(op => (
                      <tr key={op.id} className="border-b border-gray-50">
                        <td className="px-3 py-2">{formatDate(op.operationDate)}</td>
                        <td className="px-3 py-2">{OT_LABELS[op.type]}</td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(op.amount)}</td>
                        <td className="px-3 py-2"><Badge variant={op.direction === 'IN' ? 'success' : 'danger'}>{op.direction === 'IN' ? (lang === 'en' ? 'In' : 'Entrée') : (lang === 'en' ? 'Out' : 'Sortie')}</Badge></td>
                        <td className="px-3 py-2"><Badge variant={op.status === 'VALIDATED' ? 'success' : op.status === 'PENDING' ? 'warning' : 'danger'}>{OS_LABELS[op.status]}</Badge></td>
                      </tr>))}
                  </tbody></table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
