import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { Card, Button, Input, PageHeader, SearchBar, Modal, Badge, Alert } from '../components/ui';
import { Plus, Building2 } from 'lucide-react';

export default function Agencies() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<ReturnType<typeof svc.getAgencyById>>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const agencies = useMemo(() => svc.getAgencies(), [showCreate, showEdit]);
  const users = useMemo(() => svc.getUsers(), []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return agencies.filter(a => a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q) || a.city.toLowerCase().includes(q));
  }, [agencies, search]);

  const clearMsg = () => { setError(''); setSuccess(''); };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      svc.createAgency({
        name: fd.get('name') as string,
        code: fd.get('code') as string,
        address: fd.get('address') as string,
        phone: fd.get('phone') as string,
        city: fd.get('city') as string,
        isActive: true,
      }, user!.id);
      setShowCreate(false);
      setSuccess('Agence créée avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selected) return;
    clearMsg();
    const fd = new FormData(e.currentTarget);
    try {
      svc.updateAgency(selected.id, {
        name: fd.get('name') as string,
        code: fd.get('code') as string,
        address: fd.get('address') as string,
        phone: fd.get('phone') as string,
        city: fd.get('city') as string,
      }, user!.id);
      setShowEdit(false);
      setSelected(null);
      setSuccess('Agence modifiée avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const getAgencyStats = (agencyId: string) => {
    const agencyUsers = users.filter(u => u.agencyId === agencyId && u.isActive);
    const savers = svc.getSavers().filter(s => s.agencyId === agencyId && s.status === 'ACTIF');
    return { users: agencyUsers.length, savers: savers.length };
  };

  return (
    <div>
      <PageHeader
        title="Gestion des agences"
        subtitle={`${agencies.length} agence(s)`}
        actions={<Button onClick={() => { clearMsg(); setShowCreate(true); }}><Plus className="w-4 h-4 mr-2" />Nouvelle agence</Button>}
      />

      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

      <div className="mb-4"><SearchBar value={search} onChange={setSearch} placeholder="Rechercher une agence..." /></div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(a => {
          const stats = getAgencyStats(a.id);
          return (
            <Card key={a.id} className="hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{a.name}</h3>
                    <p className="text-xs text-gray-400 font-mono">{a.code}</p>
                  </div>
                </div>
                {a.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="danger">Inactive</Badge>}
              </div>
              <div className="space-y-2 text-sm text-gray-600">
                <p>📍 {a.address}</p>
                <p>🏙️ {a.city}</p>
                <p>📞 {a.phone}</p>
              </div>
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100 text-sm">
                <span className="text-gray-500">{stats.users} utilisateur(s)</span>
                <span className="text-gray-500">{stats.savers} épargnant(s)</span>
              </div>
              <div className="mt-4">
                <Button variant="secondary" size="sm" onClick={() => { clearMsg(); setSelected(a); setShowEdit(true); }}>Modifier</Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Nouvelle agence" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nom" name="name" required />
            <Input label="Code" name="code" required placeholder="Ex: DLC-001" />
          </div>
          <Input label="Adresse" name="address" required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Ville" name="city" required />
            <Input label="Téléphone" name="phone" required />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Annuler</Button>
            <Button type="submit">Créer l'agence</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showEdit} onClose={() => { setShowEdit(false); setSelected(null); }} title="Modifier l'agence" size="md">
        {selected && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Nom" name="name" defaultValue={selected.name} required />
              <Input label="Code" name="code" defaultValue={selected.code} required />
            </div>
            <Input label="Adresse" name="address" defaultValue={selected.address} required />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Ville" name="city" defaultValue={selected.city} required />
              <Input label="Téléphone" name="phone" defaultValue={selected.phone} required />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" type="button" onClick={() => { setShowEdit(false); setSelected(null); }}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
