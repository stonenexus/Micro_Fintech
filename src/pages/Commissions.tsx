import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { COMMISSION_TYPE_LABELS, type CommissionType } from '../types';
import { formatCurrency } from '../utils';
import { Card, Button, Input, Select, PageHeader, Modal, Badge, Alert } from '../components/ui';
import { Plus } from 'lucide-react';

const TYPE_OPTIONS = Object.entries(COMMISSION_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));

export default function Commissions() {
  const { user } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selectedTier, setSelectedTier] = useState<ReturnType<typeof svc.getCommissionTiers>[0] | null>(null);
  const [filterType, setFilterType] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const tiers = useMemo(() => svc.getCommissionTiers(), [showCreate, showEdit]);

  const filtered = useMemo(() => {
    if (!filterType) return tiers;
    return tiers.filter(t => t.type === filterType);
  }, [tiers, filterType]);

  const clearMsg = () => { setError(''); setSuccess(''); };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      const rate = parseFloat(fd.get('rate') as string);
      const minAmount = parseInt(fd.get('minAmount') as string) || 0;
      const maxAmountStr = fd.get('maxAmount') as string;
      const maxAmount = maxAmountStr ? parseInt(maxAmountStr) : null;

      svc.createCommissionTier({
        type: fd.get('type') as CommissionType,
        minAmount,
        maxAmount,
        rate,
        isActive: true,
      }, user!.id);
      setShowCreate(false);
      setSuccess('Palier créé avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedTier) return;
    clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      const rate = parseFloat(fd.get('rate') as string);
      const minAmount = parseInt(fd.get('minAmount') as string) || 0;
      const maxAmountStr = fd.get('maxAmount') as string;
      const maxAmount = maxAmountStr ? parseInt(maxAmountStr) : null;

      svc.updateCommissionTier(selectedTier.id, {
        minAmount,
        maxAmount,
        rate,
        isActive: fd.get('isActive') === 'true',
      }, user!.id);
      setShowEdit(false);
      setSelectedTier(null);
      setSuccess('Palier modifié avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleToggle = (tier: typeof selectedTier) => {
    if (!tier) return;
    svc.updateCommissionTier(tier.id, { isActive: !tier.isActive }, user!.id);
    setSuccess(tier.isActive ? 'Palier désactivé' : 'Palier activé');
  };

  return (
    <div>
      <PageHeader
        title="Gestion des commissions"
        subtitle="Configuration des paliers et taux"
        actions={<Button onClick={() => { clearMsg(); setShowCreate(true); }}><Plus className="w-4 h-4 mr-2" />Nouveau palier</Button>}
      />

      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

      {/* Commission Calculator */}
      <Card title="Simulateur de commission" className="mb-6">
        <CommissionCalculator />
      </Card>

      {/* Filter */}
      <div className="mb-4">
        <Select options={TYPE_OPTIONS} value={filterType} onChange={e => setFilterType(e.target.value)} placeholder="Tous les types" />
      </div>

      {/* Tiers Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Montant min</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Montant max</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Taux</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Statut</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(tier => (
                <tr key={tier.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3"><Badge variant="info">{COMMISSION_TYPE_LABELS[tier.type]}</Badge></td>
                  <td className="px-4 py-3">{formatCurrency(tier.minAmount)}</td>
                  <td className="px-4 py-3">{tier.maxAmount ? formatCurrency(tier.maxAmount) : '∞'}</td>
                  <td className="px-4 py-3 font-medium">{tier.rate}%</td>
                  <td className="px-4 py-3">
                    <Badge variant={tier.isActive ? 'success' : 'danger'}>{tier.isActive ? 'Actif' : 'Inactif'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { clearMsg(); setSelectedTier(tier); setShowEdit(true); }}>Modifier</Button>
                      <Button variant="ghost" size="sm" onClick={() => handleToggle(tier)}>
                        {tier.isActive ? 'Désactiver' : 'Activer'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Nouveau palier" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select label="Type de commission" name="type" options={TYPE_OPTIONS} placeholder="Sélectionner" required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Montant minimum (FCFA)" name="minAmount" type="number" defaultValue="0" required />
            <Input label="Montant maximum (FCFA)" name="maxAmount" type="number" placeholder="Laisser vide = illimité" />
          </div>
          <Input label="Taux (%)" name="rate" type="number" step="0.1" required placeholder="Ex: 1.5" />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Annuler</Button>
            <Button type="submit">Créer</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEdit} onClose={() => { setShowEdit(false); setSelectedTier(null); }} title="Modifier le palier" size="md">
        {selectedTier && (
          <form onSubmit={handleEdit} className="space-y-4">
            <p className="text-sm text-gray-500">Type : <strong>{COMMISSION_TYPE_LABELS[selectedTier.type]}</strong></p>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Montant minimum (FCFA)" name="minAmount" type="number" defaultValue={selectedTier.minAmount} required />
              <Input label="Montant maximum (FCFA)" name="maxAmount" type="number" defaultValue={selectedTier.maxAmount || ''} placeholder="Laisser vide = illimité" />
            </div>
            <Input label="Taux (%)" name="rate" type="number" step="0.1" defaultValue={selectedTier.rate} required />
            <Select label="Statut" name="isActive" options={[{ value: 'true', label: 'Actif' }, { value: 'false', label: 'Inactif' }]} defaultValue={String(selectedTier.isActive)} />
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" type="button" onClick={() => { setShowEdit(false); setSelectedTier(null); }}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function CommissionCalculator() {
  const [calcType, setCalcType] = useState<CommissionType>('COMMISSION_MENSUELLE');
  const [calcAmount, setCalcAmount] = useState('');

  const commission = useMemo(() => {
    const amt = parseInt(calcAmount) || 0;
    if (amt <= 0) return 0;
    return svc.calculateCommission(calcType, amt);
  }, [calcType, calcAmount]);

  return (
    <div className="flex flex-col sm:flex-row gap-4 items-end">
      <Select label="Type" options={TYPE_OPTIONS} value={calcType} onChange={e => setCalcType(e.target.value as CommissionType)} />
      <Input label="Montant (FCFA)" type="number" value={calcAmount} onChange={e => setCalcAmount(e.target.value)} placeholder="Ex: 100000" />
      <div className="pb-1">
        <p className="text-sm text-gray-500">Commission calculée</p>
        <p className="text-xl font-bold text-primary-600">{formatCurrency(commission)}</p>
      </div>
    </div>
  );
}
