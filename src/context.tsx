import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User } from './types';
import * as svc from './services';
import type { Lang } from './i18n';
import { translations } from './i18n';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
  refreshUser: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('epargne_lang');
    return (saved === 'en' || saved === 'fr') ? saved : 'fr';
  });

  useEffect(() => {
    svc.initializeData();
    const currentUser = svc.getCurrentUser();
    if (currentUser) setUser(currentUser);
  }, []);

  const setLang = useCallback((newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem('epargne_lang', newLang);
  }, []);

  const t = useCallback((key: string): string => {
    return translations[lang][key] || translations['fr'][key] || key;
  }, [lang]);

  const loginFn = useCallback((username: string, password: string) => {
    const result = svc.login(username, password);
    if (result.success && result.user) {
      setUser(result.user);
    }
    return { success: result.success, error: result.error };
  }, []);

  const logoutFn = useCallback(() => {
    svc.logout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(() => {
    const currentUser = svc.getCurrentUser();
    if (currentUser) setUser(currentUser);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      login: loginFn,
      logout: logoutFn,
      refreshUser,
      lang,
      setLang,
      t,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
