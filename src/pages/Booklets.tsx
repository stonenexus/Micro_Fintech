import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { BOOKLET_STATUS_LABELS, type BookletStatus } from '../types';
import { Card, Button, Input, Select, PageHeader, SearchBar, Modal, Badge, Alert, TextArea } from '../components/ui';
import { Plus, Upload, ArrowRight, Lock, XCircle, BookOpen } from 'lucide-react';

const STATUS_VARIANTS: Record<string, 'default' | 'success' | 'danger' | 'warning' | 'info'> = {
  EN_STOCK: 'default', AFFECTE_AGENCE: 'info', AFFECTE_COLLECTRICE: 'info',
  VENDU: 'success', ACTIF: 'success', BLOQUE: 'danger', PERDU: 'danger',
  REMPLACE: 'warning', CLOTURE: 'warning', ANNULE: 'danger',
};

const STATUS_OPTIONS = Object.entries(BOOKLET_STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }));

export default function Booklets() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddSingle, setShowAddSingle] = useState(false);
  const [showAddBulk, setShowAddBulk] = useState(false);
  const [showAffect, setShowAffect] = useState(false);
  const [showBlock, setShowBlock] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [selected, setSelected] = useState<ReturnType<typeof svc.getBookletById>>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const booklets = useMemo(() => svc.getBooklets(), [showAddSingle, showAddBulk, showAffect, showBlock, showClose]);
  const agencies = useMemo(() => svc.getAgencies(), []);
  const collectrices = useMemo(() => svc.getUsers().filter(u => u.role === 'COLLECTRICE' && u.isActive), []);
  const savers = useMemo(() => svc.getSavers(), []);

  const filtered = useMemo(() => {
    let result = booklets;
    if (filterStatus) result = result.filter(b => b.status === filterStatus);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(b => b.number.toLowerCase().includes(q));
    }
    return result;
  }, [booklets, filterStatus, search]);

  const clearMsg = () => { setError(''); setSuccess(''); };

  const handleAddSingle = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      svc.addBooklet(fd.get('number') as string, user!.id);
      setShowAddSingle(false);
      setSuccess('Livret ajouté avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleAddBulk = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.currentTarget);
    const prefix = fd.get('prefix') as string;
    const from = parseInt(fd.get('from') as string);
    const to = parseInt(fd.get('to') as string);
    if (!prefix || isNaN(from) || isNaN(to) || from > to) {
      setError('Veuillez remplir correctement les champs');
      return;
    }
    const numbers: string[] = [];
    for (let i = from; i <= to; i++) {
      numbers.push(`${prefix}-${String(i).padStart(4, '0')}`);
    }
    try {
      const result = svc.addBookletsBulk(numbers, user!.id);
      setShowAddBulk(false);
      setSuccess(`${result.added.length} livret(s) ajouté(s), ${result.duplicates.length} doublon(s) détecté(s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleAffect = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selected) return;
    clearMsg();
    const fd = new FormData(e.currentTarget);
    const action = fd.get('action') as string;
    try {
      if (action === 'agency') {
        svc.affectBookletToAgency(selected.id, fd.get('agencyId') as string, user!.id);
      } else if (action === 'collectrice') {
        svc.affectBookletToCollectrice(selected.id, fd.get('collectriceId') as string, user!.id);
      } else if (action === 'sell') {
        svc.sellBooklet(selected.id, fd.get('saverId') as string, user!.id);
      }
      setShowAffect(false);
      setSelected(null);
      setSuccess('Opération effectuée avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleBlock = () => {
    if (!selected) return;
    try {
      svc.blockBooklet(selected.id, user!.id);
      setShowBlock(false);
      setSelected(null);
      setSuccess('Livret bloqué');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleClose = () => {
    if (!selected) return;
    try {
      svc.closeBooklet(selected.id, user!.id);
      // Also close the saver account
      const booklet = svc.getBookletById(selected.id);
      if (booklet?.saverId) {
        const saver = svc.getSaverById(booklet.saverId);
        if (saver) svc.updateSaver(saver.id, { status: 'CLOTURE' }, user!.id);
      }
      setShowClose(false);
      setSelected(null);
      setSuccess('Livret clôturé');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const getAvailableActions = (status: BookletStatus) => {
    const actions: { key: string; label: string; icon: typeof ArrowRight }[] = [];
    if (status === 'EN_STOCK') actions.push({ key: 'agency', label: "Affecter à l'agence", icon: ArrowRight });
    if (status === 'AFFECTE_AGENCE') {
      actions.push({ key: 'collectrice', label: 'Affecter à la collectrice', icon: ArrowRight });
      actions.push({ key: 'sell', label: 'Vendre', icon: ArrowRight });
    }
    if (status === 'AFFECTE_COLLECTRICE') actions.push({ key: 'sell', label: 'Vendre', icon: ArrowRight });
    if (!['BLOQUE', 'CLOTURE', 'ANNULE', 'PERDU', 'REMPLACE'].includes(status)) {
      actions.push({ key: 'block', label: 'Bloquer', icon: Lock });
    }
    if (['VENDU', 'ACTIF'].includes(status)) {
      actions.push({ key: 'close', label: 'Clôturer', icon: XCircle });
    }
    return actions;
  };

  const countsByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    booklets.forEach(b => { counts[b.status] = (counts[b.status] || 0) + 1; });
    return counts;
  }, [booklets]);

  return (
    <div>
      <PageHeader
        title="Gestion des livrets"
        subtitle={`${booklets.length} livret(s) au total`}
        actions={
          <div className="flex gap-2">
            <Button onClick={() => { clearMsg(); setShowAddSingle(true); }}><Plus className="w-4 h-4 mr-2" />Ajouter</Button>
            <Button variant="secondary" onClick={() => { clearMsg(); setShowAddBulk(true); }}><Upload className="w-4 h-4 mr-2" />Ajout en masse</Button>
          </div>
        }
      />

      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

      {/* Status Summary */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => setFilterStatus('')} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${!filterStatus ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
          Tous ({booklets.length})
        </button>
        {STATUS_OPTIONS.map(opt => (
          <button key={opt.value} onClick={() => setFilterStatus(filterStatus === opt.value ? '' : opt.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filterStatus === opt.value ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {opt.label} ({countsByStatus[opt.value] || 0})
          </button>
        ))}
      </div>

      <Card>
        <div className="mb-4"><SearchBar value={search} onChange={setSearch} placeholder="Rechercher par numéro de livret..." /></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Numéro</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Statut</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Agence</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Collectrice</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Épargnant</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => {
                const actions = getAvailableActions(b.status);
                return (
                  <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-gray-400" />
                        <span className="font-mono font-medium text-gray-900">{b.number}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Badge variant={STATUS_VARIANTS[b.status]}>{BOOKLET_STATUS_LABELS[b.status]}</Badge></td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{b.agencyId ? agencies.find(a => a.id === b.agencyId)?.name || '-' : '-'}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{b.collectriceId ? collectrices.find(c => c.id === b.collectriceId)?.firstName || '-' : '-'}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{b.saverId ? savers.find(s => s.id === b.saverId)?.firstName || '-' : '-'}</td>
                    <td className="px-4 py-3">
                      {actions.length > 0 && (
                        <div className="flex items-center justify-end gap-1">
                          {actions.map(a => (
                            <Button key={a.key} variant="ghost" size="sm"
                              onClick={() => {
                                clearMsg();
                                setSelected(b);
                                if (a.key === 'block') setShowBlock(true);
                                else if (a.key === 'close') setShowClose(true);
                                else setShowAffect(true);
                              }}>
                              <a.icon className="w-3.5 h-3.5 mr-1" />{a.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Single */}
      <Modal isOpen={showAddSingle} onClose={() => setShowAddSingle(false)} title="Ajouter un livret" size="sm">
        <form onSubmit={handleAddSingle} className="space-y-4">
          <Input label="Numéro du livret" name="number" required placeholder="Ex: LIV-2026-0021" />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={() => setShowAddSingle(false)}>Annuler</Button>
            <Button type="submit">Ajouter</Button>
          </div>
        </form>
      </Modal>

      {/* Add Bulk */}
      <Modal isOpen={showAddBulk} onClose={() => setShowAddBulk(false)} title="Ajout en masse" size="md">
        <form onSubmit={handleAddBulk} className="space-y-4">
          <Input label="Préfixe" name="prefix" required placeholder="Ex: LIV-2026" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Numéro début" name="from" type="number" required placeholder="21" />
            <Input label="Numéro fin" name="to" type="number" required placeholder="40" />
          </div>
          <p className="text-xs text-gray-500">Les numéros seront générés sous la forme : PRÉFIXE-XXXX</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={() => setShowAddBulk(false)}>Annuler</Button>
            <Button type="submit">Générer</Button>
          </div>
        </form>
      </Modal>

      {/* Affect Modal */}
      <Modal isOpen={showAffect} onClose={() => { setShowAffect(false); setSelected(null); }} title="Affecter le livret" size="md">
        {selected && (
          <form onSubmit={handleAffect} className="space-y-4">
            <p className="text-sm text-gray-600">Livret : <strong>{selected.number}</strong></p>
            {selected.status === 'EN_STOCK' && (
              <>
                <input type="hidden" name="action" value="agency" />
                <Select label="Agence" name="agencyId" options={agencies.filter(a => a.isActive).map(a => ({ value: a.id, label: a.name }))} placeholder="Sélectionner une agence" required />
              </>
            )}
            {selected.status === 'AFFECTE_AGENCE' && (
              <div className="space-y-4">
                <Select label="Action" name="action" options={[{ value: 'collectrice', label: 'Affecter à une collectrice' }, { value: 'sell', label: 'Vendre directement' }]} required />
                <Select label="Collectrice" name="collectriceId" options={collectrices.filter(c => c.agencyId === selected.agencyId).map(c => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} placeholder="Sélectionner une collectrice" />
                <Select label="Épargnant" name="saverId" options={savers.filter(s => s.status === 'ACTIF' && !s.bookletId).map(s => ({ value: s.id, label: `${s.firstName} ${s.lastName}` }))} placeholder="Sélectionner un épargnant" />
              </div>
            )}
            {selected.status === 'AFFECTE_COLLECTRICE' && (
              <>
                <input type="hidden" name="action" value="sell" />
                <Select label="Épargnant" name="saverId" options={savers.filter(s => s.status === 'ACTIF' && !s.bookletId).map(s => ({ value: s.id, label: `${s.firstName} ${s.lastName}` }))} placeholder="Sélectionner un épargnant" required />
              </>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" type="button" onClick={() => { setShowAffect(false); setSelected(null); }}>Annuler</Button>
              <Button type="submit">Confirmer</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Block Modal */}
      <Modal isOpen={showBlock} onClose={() => { setShowBlock(false); setSelected(null); }} title="Bloquer le livret" size="sm">
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Voulez-vous bloquer le livret <strong>{selected.number}</strong> ?</p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => { setShowBlock(false); setSelected(null); }}>Annuler</Button>
              <Button variant="danger" onClick={handleBlock}>Bloquer</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Close Modal */}
      <Modal isOpen={showClose} onClose={() => { setShowClose(false); setSelected(null); }} title="Clôturer le livret" size="sm">
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Voulez-vous clôturer le livret <strong>{selected.number}</strong> ? Cette action est irréversible.</p>
            <TextArea label="Motif de clôture (optionnel)" name="reason" />
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => { setShowClose(false); setSelected(null); }}>Annuler</Button>
              <Button variant="danger" onClick={handleClose}>Clôturer</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
