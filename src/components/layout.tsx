import { type ReactNode, useState } from 'react';
import { useAuth } from '../context';
import { hasPermission } from '../utils';
import { cn } from '../utils';
import {
  LayoutDashboard, Users, Building2, BookOpen, UserCheck,
  ArrowDownCircle, ArrowUpCircle, List, Settings, Shield,
  FileBarChart, Database, LogOut, Menu, X, ChevronDown,
  ClipboardCheck, Globe,
} from 'lucide-react';
import { ROLE_LABELS } from '../types';

const NAV_KEYS = [
  { key: 'dashboard', icon: LayoutDashboard, permission: 'dashboard:view', labelKey: 'nav.dashboard' },
  { key: 'users', icon: Users, permission: 'users:view', labelKey: 'nav.users' },
  { key: 'agencies', icon: Building2, permission: 'agencies:view', labelKey: 'nav.agencies' },
  { key: 'booklets', icon: BookOpen, permission: 'booklets:view', labelKey: 'nav.booklets' },
  { key: 'savers', icon: UserCheck, permission: 'savers:view', labelKey: 'nav.savers' },
  { key: 'collections', icon: ArrowDownCircle, permission: 'collections:view', labelKey: 'nav.collections' },
  { key: 'withdrawals', icon: ArrowUpCircle, permission: 'withdrawals:view', labelKey: 'nav.withdrawals' },
  { key: 'operations', icon: List, permission: 'operations:view', labelKey: 'nav.operations' },
  { key: 'commissions', icon: Settings, permission: 'commissions:view', labelKey: 'nav.commissions' },
  { key: 'daily-control', icon: ClipboardCheck, permission: 'daily-control:view', labelKey: 'nav.dailyControl' },
  { key: 'reports', icon: FileBarChart, permission: 'reports:view', labelKey: 'nav.reports' },
  { key: 'audit', icon: Shield, permission: 'audit:view', labelKey: 'nav.audit' },
  { key: 'backup', icon: Database, permission: 'backup:manage', labelKey: 'nav.backup' },
];

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  collapsed: boolean;
  onToggle: () => void;
}

function Sidebar({ activePage, onNavigate, collapsed, onToggle }: SidebarProps) {
  const { user, t } = useAuth();
  if (!user) return null;

  const visibleItems = NAV_KEYS.filter(item => hasPermission(user.role, item.permission));

  return (
    <>
      {!collapsed && <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={onToggle} />}
      <aside className={cn(
        'fixed top-0 left-0 h-full bg-white border-r border-gray-200 z-50 transition-all duration-300 flex flex-col',
        collapsed ? '-translate-x-full lg:translate-x-0 lg:w-20' : 'w-64 translate-x-0'
      )}>
        <div className="h-16 flex items-center px-4 border-b border-gray-100 shrink-0">
          {!collapsed ? (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-gray-900 leading-tight">{t('app.title')}</h1>
                <p className="text-[10px] text-gray-400">{t('app.subtitle')}</p>
              </div>
            </div>
          ) : (
            <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center mx-auto">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {visibleItems.map(item => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <button
                key={item.key}
                onClick={() => { onNavigate(item.key); if (window.innerWidth < 1024) onToggle(); }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
                title={collapsed ? t(item.labelKey) : undefined}
              >
                <Icon className={cn('w-5 h-5 shrink-0', isActive ? 'text-primary-600' : 'text-gray-400')} />
                {!collapsed && <span>{t(item.labelKey)}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="mx-3 mb-3 px-3 py-3 rounded-lg bg-gradient-to-r from-primary-600 to-primary-700">
            <p className="text-[11px] font-semibold text-white text-center leading-tight tracking-wide">Powered by</p>
            <p className="text-sm font-bold text-white text-center leading-tight">Stone Nexus</p>
            <div className="flex items-center justify-center gap-2 mt-1.5">
              <span className="text-[10px] font-medium text-primary-100">📞 674727292</span>
              <span className="text-primary-300">/</span>
              <span className="text-[10px] font-medium text-primary-100">690756918</span>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="mx-2 mb-2 px-1 py-2 rounded-md bg-primary-600">
            <p className="text-[7px] font-bold text-white text-center leading-tight">SN</p>
          </div>
        )}
      </aside>
    </>
  );
}

interface HeaderProps {
  onToggleSidebar: () => void;
  sidebarCollapsed: boolean;
}

function Header({ onToggleSidebar, sidebarCollapsed }: HeaderProps) {
  const { user, logout, lang, setLang, t } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  if (!user) return null;

  return (
    <header className={cn(
      'h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30 transition-all duration-300',
      !sidebarCollapsed ? 'lg:ml-64' : 'lg:ml-20'
    )}>
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="p-2 rounded-lg hover:bg-gray-100 transition-colors lg:hidden">
          {sidebarCollapsed ? <Menu className="w-5 h-5" /> : <X className="w-5 h-5" />}
        </button>
        <button onClick={onToggleSidebar} className="p-2 rounded-lg hover:bg-gray-100 transition-colors hidden lg:block">
          <Menu className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        {/* Language Switcher */}
        <button
          onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-600"
          title={lang === 'fr' ? 'Switch to English' : 'Passer en Français'}
        >
          <Globe className="w-4 h-4 text-gray-400" />
          <span className="font-medium">{lang === 'fr' ? 'FR' : 'EN'}</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-sm font-semibold text-primary-700">{user.firstName[0]}{user.lastName[0]}</span>
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
              <p className="text-[10px] text-gray-400">{ROLE_LABELS[user.role]}</p>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-400" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-100 py-2 z-50">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-gray-400">{user.username} — {ROLE_LABELS[user.role]}</p>
                </div>
                <button
                  onClick={() => { logout(); setShowMenu(false); }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger-500 hover:bg-danger-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />{t('nav.logout')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <div className="bg-gradient-to-r from-primary-700 via-primary-600 to-primary-700 py-2.5 px-6 flex items-center justify-center gap-3">
      <span className="text-white/60 text-xs">Powered by</span>
      <span className="text-white text-sm font-bold tracking-wide">Stone Nexus</span>
      <span className="text-primary-200 text-lg">—</span>
      <span className="text-white text-xs font-medium">📞 674727292</span>
      <span className="text-primary-300">/</span>
      <span className="text-white text-xs font-medium">690756918</span>
    </div>
  );
}

interface MainLayoutProps {
  children: ReactNode;
  activePage: string;
  onNavigate: (page: string) => void;
}

export function MainLayout({ children, activePage, onNavigate }: MainLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const toggleSidebar = () => setSidebarCollapsed(prev => !prev);

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Sidebar activePage={activePage} onNavigate={onNavigate} collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      <div className={cn('transition-all duration-300', !sidebarCollapsed ? 'lg:ml-64' : 'lg:ml-20')}>
        <Header onToggleSidebar={toggleSidebar} sidebarCollapsed={sidebarCollapsed} />
        <main className="p-4 lg:p-6 min-h-[calc(100vh-4rem-52px)]">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
