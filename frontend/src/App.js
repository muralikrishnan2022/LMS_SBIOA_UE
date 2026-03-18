import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/UI';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import BooksPage from './pages/BooksPage';
import IssuesPage from './pages/IssuesPage';
import CategoriesPage from './pages/CategoriesPage';
import UsersPage from './pages/UsersPage';
import './index.css';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', adminOnly: false },
  { id: 'books', label: 'Book Catalog', icon: '📚', adminOnly: false },
  { id: 'issues', label: 'Issues & Returns', icon: '📤', adminOnly: false },
  { id: 'categories', label: 'Categories', icon: '🏷️', adminOnly: true },
  { id: 'users', label: 'User Management', icon: '👥', adminOnly: true },
];

function AppLayout() {
  const { user, logout, isAdmin } = useAuth();
  const [page, setPage] = useState('dashboard');

  const visibleNav = NAV.filter(n => !n.adminOnly || isAdmin);

  const pages = {
    dashboard: <DashboardPage />,
    books: <BooksPage />,
    issues: <IssuesPage />,
    categories: <CategoriesPage />,
    users: <UsersPage />,
  };

  const currentNav = NAV.find(n => n.id === page);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>📚 SBIOA Unity Enclave</h1>
          <span>Library</span>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {visibleNav.map(n => (
            <div key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => setPage(n.id)}>
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <strong>{user.name}</strong>
          <span className={`role-badge ${user.role}`}>{user.role}</span>
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={logout} style={{ width: '100%', justifyContent: 'center', fontSize: 12 }}>
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h2>{currentNav?.icon} {currentNav?.label}</h2>
          <div className="topbar-actions">
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </header>
        {pages[page] || <DashboardPage />}
      </main>
    </div>
  );
}

function AppInner() {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 32 }}>⏳</div>;
  return user ? <AppLayout /> : <LoginPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppInner />
      </ToastProvider>
    </AuthProvider>
  );
}
