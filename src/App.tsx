import { AuthProvider, useAuth } from './context';
import { MainLayout } from './components/layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Agencies from './pages/Agencies';
import Booklets from './pages/Booklets';
import Savers from './pages/Savers';
import Collections from './pages/Collections';
import Withdrawals from './pages/Withdrawals';
import Operations from './pages/Operations';
import Commissions from './pages/Commissions';
import DailyControl from './pages/DailyControl';
import Reports from './pages/Reports';
import AuditLog from './pages/AuditLog';
import Backup from './pages/Backup';
import { useState } from 'react';

function AppContent() {
  const { isAuthenticated } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <Dashboard />;
      case 'users': return <Users />;
      case 'agencies': return <Agencies />;
      case 'booklets': return <Booklets />;
      case 'savers': return <Savers />;
      case 'collections': return <Collections />;
      case 'withdrawals': return <Withdrawals />;
      case 'operations': return <Operations />;
      case 'commissions': return <Commissions />;
      case 'daily-control': return <DailyControl />;
      case 'reports': return <Reports />;
      case 'audit': return <AuditLog />;
      case 'backup': return <Backup />;
      default: return <Dashboard />;
    }
  };

  return (
    <MainLayout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </MainLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
