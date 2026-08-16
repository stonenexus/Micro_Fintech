import { useState, type FormEvent } from 'react';
import { useAuth } from '../context';
import { BookOpen, Eye, EyeOff } from 'lucide-react';
import { Button, Input, Alert } from '../components/ui';

export default function Login() {
  const { login, t } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setTimeout(() => {
      const result = login(username, password);
      if (!result.success) setError(result.error || '');
      setLoading(false);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-50/30 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary-200">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{t('app.title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('app.subtitle')}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">{t('auth.login')}</h2>

          {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label={t('auth.username')} type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder={t('auth.username')} required autoComplete="username" />

            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">{t('auth.password')}</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={t('auth.password')} className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading || !username || !password}>
              {loading ? t('auth.logging') : t('auth.submit')}
            </Button>
          </form>

          <div className="mt-6 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-400 text-center mb-2">{t('auth.demoAccounts')}</p>
            <div className="grid grid-cols-2 gap-1 text-[11px] text-gray-500">
              <span>admin / admin123</span><span>Super Admin</span>
              <span>direction / dir123</span><span>Direction</span>
              <span>chef1 / chef123</span><span>Chef Agence</span>
              <span>col1 / col123</span><span>Collectrice</span>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-gradient-to-r from-primary-700 via-primary-600 to-primary-700 rounded-xl py-3 px-4 text-center">
          <span className="text-white/60 text-xs">Powered by</span>
          <span className="text-white text-sm font-bold tracking-wide ml-1">Stone Nexus</span>
          <span className="text-primary-200 mx-2">—</span>
          <span className="text-white text-xs font-medium">📞 674727292</span>
          <span className="text-primary-300 mx-1">/</span>
          <span className="text-white text-xs font-medium">690756918</span>
        </div>
      </div>
    </div>
  );
}
