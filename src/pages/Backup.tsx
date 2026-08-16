import { useState, useMemo, useRef } from 'react';
import { useAuth } from '../context';
import * as svc from '../services';
import { formatDateTime } from '../utils';
import { Card, Button, PageHeader, Alert, Badge } from '../components/ui';
import { Download, Upload, RefreshCw, Database } from 'lucide-react';

export default function Backup() {
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [restoring, setRestoring] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const backups = useMemo(() => svc.getBackups(), [success]);
  const users = useMemo(() => svc.getUsers(), []);

  const handleBackup = () => {
    try {
      svc.createBackup(user!.id);
      setSuccess('Sauvegarde créée et téléchargée');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Voulez-vous vraiment restaurer cette sauvegarde ? Les données actuelles seront remplacées.')) {
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setRestoring(true);
    try {
      await svc.restoreBackup(file, user!.id);
      setSuccess('Sauvegarde restaurée avec succès. Veuillez recharger la page.');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la restauration');
    } finally {
      setRestoring(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleReset = () => {
    if (!confirm('ATTENTION : Cela supprimera toutes les données et réinitialisera le système. Continuer ?')) return;
    svc.resetData();
    setSuccess('Données réinitialisées. Veuillez recharger la page.');
  };

  return (
    <div>
      <PageHeader title="Sauvegardes" subtitle="Gestion des sauvegardes et restauration" />

      {success && <div className="mb-4"><Alert variant="success">{success}</Alert></div>}
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="text-center">
          <Database className="w-10 h-10 text-primary-500 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900 mb-2">Créer une sauvegarde</h3>
          <p className="text-sm text-gray-500 mb-4">Exportez toutes les données au format JSON</p>
          <Button onClick={handleBackup}><Download className="w-4 h-4 mr-2" />Sauvegarder</Button>
        </Card>

        <Card className="text-center">
          <Upload className="w-10 h-10 text-success-500 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900 mb-2">Restaurer une sauvegarde</h3>
          <p className="text-sm text-gray-500 mb-4">Importez un fichier de sauvegarde JSON</p>
          <input type="file" accept=".json" onChange={handleRestore} ref={fileRef} className="hidden" />
          <Button variant="success" onClick={() => fileRef.current?.click()} disabled={restoring}>
            {restoring ? 'Restauration...' : <><Upload className="w-4 h-4 mr-2" />Restaurer</>}
          </Button>
        </Card>

        <Card className="text-center">
          <RefreshCw className="w-10 h-10 text-danger-500 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900 mb-2">Réinitialiser les données</h3>
          <p className="text-sm text-gray-500 mb-4">Remettre les données d'origine (démo)</p>
          <Button variant="danger" onClick={handleReset}><RefreshCw className="w-4 h-4 mr-2" />Réinitialiser</Button>
        </Card>
      </div>

      {/* Backup History */}
      <Card title="Historique des sauvegardes">
        {backups.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Aucune sauvegarde effectuée</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Fichier</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Taille</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Créé par</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600 bg-gray-50/50">Date</th>
                </tr>
              </thead>
              <tbody>
                {backups.map(b => {
                  const u = users.find(u2 => u2.id === b.createdBy);
                  return (
                    <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Download className="w-4 h-4 text-gray-400" />
                          <span className="font-mono text-xs">{b.filename}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><Badge>{b.size}</Badge></td>
                      <td className="px-4 py-3 text-gray-600">{u ? `${u.firstName} ${u.lastName}` : '-'}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDateTime(b.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Info */}
      <div className="mt-4">
        <Alert variant="info">
          <p><strong>Production :</strong> En production, les sauvegardes doivent utiliser MySQL dump (mysqldump) et être planifiées automatiquement chaque jour.</p>
          <p className="mt-1">Cette interface de démonstration exporte les données au format JSON. Pour un déploiement réel, utilisez un script de sauvegarde MySQL côté serveur.</p>
        </Alert>
      </div>
    </div>
  );
}
