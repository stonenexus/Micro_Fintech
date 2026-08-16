import { useState, useMemo } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { formatDateTime } from '../utils';
import { ROLE_LABELS, type Role } from '../types';
import { Card, Button, Input, Select, PageHeader, SearchBar, Modal, Badge, ConfirmDialog, Alert } from '../components/ui';
import { UserPlus, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

export default function Users() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [showConfirm, setShowConfirm] = useState<{ type: 'activate' | 'deactivate'; userId: string } | null>(null);
  const [selectedUser, setSelectedUser] = useState<ReturnType<typeof svc.getUserById>>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const users = useMemo(() => svc.getUsers(), [showCreate, showEdit, showConfirm]);
  const agencies = useMemo(() => svc.getAgencies(), []);
  const agencyOptions = [{ value: '', label: 'Aucune agence' }, ...agencies.map(a => ({ value: a.id, label: a.name }))];

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter(u =>
      u.firstName.toLowerCase().includes(q) ||
      u.lastName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  const clearMessages = () => { setError(''); setSuccess(''); };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMessages();
    const fd = new FormData(e.currentTarget);
    try {
      svc.createUser({
        username: fd.get('username') as string,
        password: fd.get('password') as string,
        firstName: fd.get('firstName') as string,
        lastName: fd.get('lastName') as string,
        email: fd.get('email') as string,
        phone: fd.get('phone') as string,
        role: fd.get('role') as Role,
        agencyId: (fd.get('agencyId') as string) || null,
        isActive: true,
      }, currentUser!.id);
      setShowCreate(false);
      setSuccess('Utilisateur créé avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedUser) return;
    clearMessages();
    const fd = new FormData(e.currentTarget);
    try {
      svc.updateUser(selectedUser.id, {
        firstName: fd.get('firstName') as string,
        lastName: fd.get('lastName') as string,
        email: fd.get('email') as string,
        phone: fd.get('phone') as string,
        role: fd.get('role') as Role,
        agencyId: (fd.get('agencyId') as string) || null,
      }, currentUser!.id);
      setShowEdit(false);
      setSelectedUser(null);
      setSuccess('Utilisateur modifié avec succès');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleResetPassword = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedUser) return;
    const fd = new FormData(e.currentTarget);
    const newPwd = fd.get('newPassword') as string;
    if (!newPwd || newPwd.length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères');
      return;
    }
    svc.resetUserPassword(selectedUser.id, newPwd, currentUser!.id);
    setShowReset(false);
    setSelectedUser(null);
    setSuccess('Mot de passe réinitialisé avec succès');
  };

  const openEdit = (u: NonNullable<typeof selectedUser>) => {
    setSelectedUser(u);
    setShowEdit(true);
  };

  return (
    <div>
      <PageHeader
        title="Gestion des utilisateurs"
        subtitle={`${users.length} utilisateur(s) enregistré(s)`}
        actions={<Button onClick={() => { clearMessages(); setShowCreate(true); }}><UserPlus className="w-4 h-4 mr-2" />Nouvel utilisateur</Button>}
      />

      {success && <Alert variant="success">{success}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <div className="mb-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Rechercher un utilisateur..." />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Nom complet</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Identifiant</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Rôle</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Agence</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Statut</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Dernière connexion</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600 bg-gray-50/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-xs font-semibold text-primary-700">
                        {u.firstName[0]}{u.lastName[0]}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{u.firstName} {u.lastName}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">{u.username}</td>
                  <td className="px-4 py-3"><Badge variant={u.role === 'SUPER_ADMIN' ? 'danger' : u.role === 'DIRECTION' ? 'info' : 'default'}>{ROLE_LABELS[u.role]}</Badge></td>
                  <td className="px-4 py-3 text-gray-600">{u.agencyId ? agencies.find(a => a.id === u.agencyId)?.name || '-' : '-'}</td>
                  <td className="px-4 py-3">
                    {u.isActive ? <Badge variant="success">Actif</Badge> : <Badge variant="danger">Inactif</Badge>}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Jamais'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { clearMessages(); openEdit(u); }}>Modifier</Button>
                      <Button variant="ghost" size="sm" onClick={() => { clearMessages(); setSelectedUser(u); setShowReset(true); }}>
                        <KeyRound className="w-3.5 h-3.5" />
                      </Button>
                      {u.isActive ? (
                        <Button variant="ghost" size="sm" onClick={() => { clearMessages(); setShowConfirm({ type: 'deactivate', userId: u.id }); }}>
                          <ShieldAlert className="w-3.5 h-3.5 text-danger-500" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => { clearMessages(); setShowConfirm({ type: 'activate', userId: u.id }); }}>
                          <ShieldCheck className="w-3.5 h-3.5 text-success-500" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create User Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Nouvel utilisateur" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Prénom" name="firstName" required />
            <Input label="Nom" name="lastName" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Identifiant" name="username" required />
            <Input label="Mot de passe" name="password" type="password" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" name="email" type="email" />
            <Input label="Téléphone" name="phone" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Rôle" name="role" options={ROLE_OPTIONS} placeholder="Sélectionner un rôle" required />
            <Select label="Agence" name="agencyId" options={agencyOptions} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Annuler</Button>
            <Button type="submit">Créer l'utilisateur</Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={showEdit} onClose={() => { setShowEdit(false); setSelectedUser(null); }} title="Modifier l'utilisateur" size="lg">
        {selectedUser && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Prénom" name="firstName" defaultValue={selectedUser.firstName} required />
              <Input label="Nom" name="lastName" defaultValue={selectedUser.lastName} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Email" name="email" defaultValue={selectedUser.email} type="email" />
              <Input label="Téléphone" name="phone" defaultValue={selectedUser.phone} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Rôle" name="role" options={ROLE_OPTIONS} defaultValue={selectedUser.role} required />
              <Select label="Agence" name="agencyId" options={agencyOptions} defaultValue={selectedUser.agencyId || ''} />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" type="button" onClick={() => { setShowEdit(false); setSelectedUser(null); }}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={showReset} onClose={() => { setShowReset(false); setSelectedUser(null); }} title="Réinitialiser le mot de passe" size="sm">
        {selectedUser && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-sm text-gray-600">Utilisateur : <strong>{selectedUser.firstName} {selectedUser.lastName}</strong></p>
            <Input label="Nouveau mot de passe" name="newPassword" type="password" required />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" type="button" onClick={() => { setShowReset(false); setSelectedUser(null); }}>Annuler</Button>
              <Button type="submit">Réinitialiser</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Confirm Dialog */}
      {showConfirm && (
        <ConfirmDialog
          isOpen={!!showConfirm}
          onClose={() => setShowConfirm(null)}
          onConfirm={() => {
            svc.toggleUserActive(showConfirm.userId, showConfirm.type === 'activate', currentUser!.id);
            setShowConfirm(null);
            setSuccess(showConfirm.type === 'activate' ? 'Utilisateur activé' : 'Utilisateur désactivé');
          }}
          title={showConfirm.type === 'activate' ? 'Activer l\'utilisateur' : 'Désactiver l\'utilisateur'}
          message={showConfirm.type === 'activate' ? 'Voulez-vous activer cet utilisateur ?' : 'Voulez-vous désactiver cet utilisateur ? Il ne pourra plus se connecter.'}
          confirmLabel={showConfirm.type === 'activate' ? 'Activer' : 'Désactiver'}
          variant={showConfirm.type === 'activate' ? 'primary' : 'danger'}
        />
      )}
    </div>
  );
}
