import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { OPERATION_TYPE_LABELS, OPERATION_STATUS_LABELS } from '../types';
import { formatCurrency, formatDate, todayDate, exportToCSV } from '../utils';
import { Card, Button, Input, Select, PageHeader, SearchBar, Badge, Alert, Modal, TextArea, ExportButtons } from '../components/ui';


const TYPE_OPTIONS = Object.entries(OPERATION_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));
const STATUS_OPTIONS = Object.entries(OPERATION_STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }));

export default function Operations() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [selectedOp, setSelectedOp] = useState<ReturnType<typeof svc.getOperationById>>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const operations = useMemo(() =>
    svc.getOperations().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [showCancel, success]
  );
  const savers = useMemo(() => svc.getSavers(), []);
  const booklets = useMemo(() => svc.getBooklets(), []);

  const filtered = useMemo(() => {
    let result = operations;
    if (filterType) result = result.filter(op => op.type === filterType);
    if (filterStatus) result = result.filter(op => op.status === filterStatus);
    if (filterDateFrom) result = result.filter(op => op.operationDate >= filterDateFrom);
    if (filterDateTo) result = result.filter(op => op.operationDate <= filterDateTo);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(op =>
        op.reference.toLowerCase().includes(q) ||
        savers.find(s => s.id === op.saverId)?.firstName.toLowerCase().includes(q) ||
        booklets.find(b => b.id === op.bookletId)?.number.toLowerCase().includes(q)
      );
    }
    return result;
  }, [operations, filterType, filterStatus, filterDateFrom, filterDateTo, search, savers, booklets]);

  const totalIn = useMemo(() => filtered.filter(op => op.direction === 'IN' && op.status === 'VALIDATED').reduce((s, op) => s + op.amount, 0), [filtered]);
  const totalOut = useMemo(() => filtered.filter(op => op.direction === 'OUT' && op.status === 'VALIDATED').reduce((s, op) => s + op.amount, 0), [filtered]);

  const handleCancel = (reason: string) => {
    if (!selectedOp) return;
    try {
      svc.cancelOperation(selectedOp.id, reason, user!.id);
      setShowCancel(false);
      setSelectedOp(null);
      setSuccess('Opération annulée avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleExportCSV = () => {
    const data = filtered.map(op => ({
      Référence: op.reference,
      Épargnant: savers.find(s => s.id === op.saverId)?.firstName + ' ' + savers.find(s => s.id === op.saverId)?.lastName,
      Livret: booklets.find(b => b.id === op.bookletId)?.number,
      Type: OPERATION_TYPE_LABELS[op.type],
      Montant: op.amount,
      Direction: op.direction,
      Date: op.operationDate,
      Statut: OPERATION_STATUS_LABELS[op.status],
    }));
    exportToCSV(data, `operations_${todayDate()}`);
  };

  return (
    <div>
      <PageHeader title="Journal des opérations" subtitle={`${filtered.length} opération(s)`} />

      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card className="border-l-4 border-l-success-500"><p className="text-sm text-gray-500">Total entrées</p><p className="text-xl font-bold text-success-600">{formatCurrency(totalIn)}</p></Card>
        <Card className="border-l-4 border-l-danger-500"><p className="text-sm text-gray-500">Total sorties</p><p className="text-xl font-bold text-danger-600">{formatCurrency(totalOut)}</p></Card>
        <Card className="border-l-4 border-l-primary-500"><p className="text-sm text-gray-500">Solde net</p><p className="text-xl font-bold text-primary-600">{formatCurrency(totalIn - totalOut)}</p></Card>
      </div>

      <Card>
        <div className="flex flex-col lg:flex-row gap-4 mb-4">
          <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder="Référence, épargnant, livret..." /></div>
          <Select options={TYPE_OPTIONS} value={filterType} onChange={e => setFilterType(e.target.value)} placeholder="Tous les types" />
          <Select options={STATUS_OPTIONS} value={filterStatus} onChange={e => setFilterStatus(e.target.value)} placeholder="Tous les statuts" />
          <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className="w-auto" />
          <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className="w-auto" />
          <ExportButtons onCSV={handleExportCSV} onPrint={() => window.print()} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Réf.</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Épargnant</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Livret</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Type</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Montant</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Direction</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Date</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Statut</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 50).map(op => {
                const saver = savers.find(s => s.id === op.saverId);
                const booklet = booklets.find(b => b.id === op.bookletId);
                return (
                  <tr key={op.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-mono text-xs">{op.reference}</td>
                    <td className="px-4 py-3">{saver ? `${saver.firstName} ${saver.lastName}` : '-'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{booklet?.number || '-'}</td>
                    <td className="px-4 py-3"><Badge variant={op.direction === 'IN' ? 'success' : 'warning'}>{OPERATION_TYPE_LABELS[op.type]}</Badge></td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(op.amount)}</td>
                    <td className="px-4 py-3"><Badge variant={op.direction === 'IN' ? 'info' : 'danger'}>{op.direction === 'IN' ? 'Entrée' : 'Sortie'}</Badge></td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(op.operationDate)}</td>
                    <td className="px-4 py-3"><Badge variant={op.status === 'VALIDATED' ? 'success' : op.status === 'PENDING' ? 'warning' : 'danger'}>{OPERATION_STATUS_LABELS[op.status]}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      {op.status !== 'CANCELLED' && (
                        <Button variant="ghost" size="sm" onClick={() => { setError(''); setSelectedOp(op); setShowCancel(true); }}>
                          Annuler
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length > 50 && <p className="text-sm text-gray-400 text-center py-2">Affichage des 50 premières opérations sur {filtered.length}</p>}
        </div>
      </Card>

      {/* Cancel Modal */}
      <Modal isOpen={showCancel} onClose={() => { setShowCancel(false); setSelectedOp(null); }} title="Annuler l'opération" size="md">
        {selectedOp && <CancelForm op={selectedOp} onConfirm={handleCancel} onCancel={() => { setShowCancel(false); setSelectedOp(null); }} />}
      </Modal>
    </div>
  );
}

function CancelForm({ op, onConfirm, onCancel }: { op: NonNullable<ReturnType<typeof svc.getOperationById>>; onConfirm: (reason: string) => void; onCancel: () => void }) {
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-4">
      <div className="p-3 bg-danger-50 rounded-lg text-sm">
        <p className="font-medium text-danger-600">Opération : {op.reference}</p>
        <p className="text-xs text-gray-600">Montant : {formatCurrency(op.amount)} — {OPERATION_TYPE_LABELS[op.type]}</p>
      </div>
      <TextArea label="Motif d'annulation (obligatoire)" value={reason} onChange={e => setReason(e.target.value)} required />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>Retour</Button>
        <Button variant="danger" onClick={() => { if (reason.trim()) onConfirm(reason); }} disabled={!reason.trim()}>Confirmer l'annulation</Button>
      </div>
    </div>
  );
}
