import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { DAILY_CONTROL_STATUS_LABELS } from '../types';
import { formatCurrency, todayDate } from '../utils';
import { Card, Button, Input, Select, PageHeader, Badge, Alert, Modal, TextArea } from '../components/ui';
import { Plus, CheckCircle, Lock } from 'lucide-react';

const STATUS_VARIANTS: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
  OPEN: 'warning', VALIDATED: 'success', CLOSED: 'default',
};

export default function DailyControl() {
  const { user } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterDate, setFilterDate] = useState(todayDate());

  const controls = useMemo(() => svc.getDailyControls(), [showCreate, success]);
  const collectrices = useMemo(() => svc.getUsers().filter(u => u.role === 'COLLECTRICE' && u.isActive), []);
  const agencies = useMemo(() => svc.getAgencies(), []);

  const filtered = useMemo(() => {
    if (!filterDate) return controls;
    return controls.filter(c => c.controlDate === filterDate);
  }, [controls, filterDate]);

  const clearMsg = () => { setError(''); setSuccess(''); };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      svc.createDailyControl({
        collectriceId: fd.get('collectriceId') as string,
        agencyId: fd.get('agencyId') as string,
        controlDate: fd.get('controlDate') as string,
        totalReversed: parseInt(fd.get('totalReversed') as string) || 0,
        comment: (fd.get('comment') as string) || undefined,
      }, user!.id);
      setShowCreate(false);
      setSuccess('Contrôle journalier créé');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleValidate = (id: string) => {
    try {
      svc.validateDailyControl(id, user!.id);
      setSuccess('Contrôle validé');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleClose = (id: string) => {
    try {
      svc.closeDailyControl(id, user!.id);
      setSuccess('Journée clôturée');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  return (
    <div>
      <PageHeader
        title="Contrôle journalier des collecteurs"
        subtitle="Vérification des collectes vs montants reversés"
        actions={<Button onClick={() => { clearMsg(); setShowCreate(true); }}><Plus className="w-4 h-4 mr-2" />Nouveau contrôle</Button>}
      />

      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

      {/* Unvalidated count */}
      {filtered.filter(c => c.status === 'OPEN').length > 0 && (
        <div className="mb-4">
          <Alert variant="warning">{filtered.filter(c => c.status === 'OPEN').length} contrôle(s) en attente de validation</Alert>
        </div>
      )}

      <Card>
        <div className="flex items-center gap-4 mb-4">
          <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-auto" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Collecteur</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Agence</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Date</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Collecté</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Reversé</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Écart</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Statut</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const col = collectrices.find(u => u.id === c.collectriceId);
                const ag = agencies.find(a => a.id === c.agencyId);
                return (
                  <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium">{col ? `${col.firstName} ${col.lastName}` : '-'}</td>
                    <td className="px-4 py-3 text-gray-600">{ag?.name || '-'}</td>
                    <td className="px-4 py-3 text-gray-500">{c.controlDate}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(c.totalCollected)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(c.totalReversed)}</td>
                    <td className={`px-4 py-3 text-right font-bold ${c.difference === 0 ? 'text-success-600' : c.difference > 0 ? 'text-danger-600' : 'text-warning-600'}`}>
                      {c.difference === 0 ? '✓ 0' : c.difference > 0 ? `+${formatCurrency(c.difference)}` : formatCurrency(c.difference)}
                    </td>
                    <td className="px-4 py-3"><Badge variant={STATUS_VARIANTS[c.status]}>{DAILY_CONTROL_STATUS_LABELS[c.status]}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {c.status === 'OPEN' && (
                          <Button variant="ghost" size="sm" onClick={() => handleValidate(c.id)}>
                            <CheckCircle className="w-4 h-4 text-success-500 mr-1" />Valider
                          </Button>
                        )}
                        {c.status === 'VALIDATED' && (
                          <Button variant="ghost" size="sm" onClick={() => handleClose(c.id)}>
                            <Lock className="w-4 h-4 mr-1" />Clôturer
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Aucun contrôle pour cette date</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Nouveau contrôle journalier" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select label="Collecteur" name="collectriceId" options={collectrices.map(c => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} placeholder="Sélectionner" required />
          <Select label="Agence" name="agencyId" options={agencies.map(a => ({ value: a.id, label: a.name }))} placeholder="Sélectionner" required />
          <Input label="Date" name="controlDate" type="date" defaultValue={todayDate()} required />
          <Input label="Montant reversé (FCFA)" name="totalReversed" type="number" min="0" required placeholder="Montant remis à l'agence" />
          <TextArea label="Commentaire (optionnel)" name="comment" />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Annuler</Button>
            <Button type="submit">Créer le contrôle</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
