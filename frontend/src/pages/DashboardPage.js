import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Spinner } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [myIssues, setMyIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (isAdmin) {
          const data = await api.getDashboard();
          setStats(data);
        } else {
          const data = await api.getIssues({ status: 'issued', limit: 10 });
          setMyIssues(data.issues);
        }
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, [isAdmin]);

  if (loading) return <Spinner />;

  if (!isAdmin) {
    return (
      <div className="page-body">
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontFamily: 'Playfair Display', color: 'var(--brand)', fontSize: 24 }}>Welcome back, {user.name}! 👋</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Here are your currently issued books.</p>
        </div>
        {myIssues.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">📖</div>
            <p>No books currently issued to you.</p>
          </div>
        ) : (
          <div className="card">
            <div className="section-header"><h3>My Issued Books</h3></div>
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Book ID</th><th>Title</th><th>Author</th><th>Due Date</th><th>Status</th></tr></thead>
                <tbody>
                  {myIssues.map(issue => {
                    const isOverdue = issue.is_overdue;
                    return (
                      <tr key={issue.id} className={isOverdue ? 'overdue-row' : ''}>
                        <td><span className="book-id">{issue.book_code}</span></td>
                        <td><strong>{issue.title}</strong></td>
                        <td className="text-muted">{issue.author}</td>
                        <td>{new Date(issue.due_date).toLocaleDateString()}</td>
                        <td>
                          {isOverdue
                            ? <span className="badge badge-danger">⚠️ Overdue {issue.days_left < 0 ? `(${Math.abs(issue.days_left)}d late)` : ''}</span>
                            : <span className="badge badge-success">Due in {issue.days_left}d</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page-body">
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: 'Playfair Display', color: 'var(--brand)', fontSize: 24 }}>Library Dashboard</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Overview of your library's current status.</p>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon">📚</div>
          <div className="stat-value">{stats.totalBooks.toLocaleString()}</div>
          <div className="stat-label">Total Titles</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-value">{stats.totalCopies.toLocaleString()}</div>
          <div className="stat-label">Total Copies</div>
        </div>
        <div className="stat-card success">
          <div className="stat-icon">✅</div>
          <div className="stat-value">{stats.availableCopies.toLocaleString()}</div>
          <div className="stat-label">Available</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📤</div>
          <div className="stat-value">{stats.activeIssues}</div>
          <div className="stat-label">Issued Out</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-icon">⚠️</div>
          <div className="stat-value">{stats.overdueIssues}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-value">{stats.totalMembers}</div>
          <div className="stat-label">Members</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-icon">💰</div>
          <div className="stat-value">${parseFloat(stats.totalFines).toFixed(0)}</div>
          <div className="stat-label">Fines Collected</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-header"><h3>Recent Activity</h3></div>
          {stats.recentIssues.length === 0 ? <p className="text-muted">No recent activity.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats.recentIssues.map(issue => (
                <div key={issue.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span className="book-id">{issue.book_code}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{issue.member_name} · {new Date(issue.issue_date).toLocaleDateString()}</div>
                  </div>
                  <span className={`badge ${issue.status === 'issued' ? 'badge-info' : 'badge-success'}`}>{issue.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header"><h3>Books by Category</h3></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {stats.categoryStats.filter(c => c.book_count > 0).map(cat => (
              <div key={cat.code} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="book-id" style={{ minWidth: 44 }}>{cat.code}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 3 }}>
                    <span>{cat.name}</span>
                    <span className="text-muted">{cat.book_count} titles</span>
                  </div>
                  <div style={{ height: 5, background: 'var(--border)', borderRadius: 3 }}>
                    <div style={{ height: '100%', background: 'var(--brand-light)', borderRadius: 3, width: `${Math.min(100, (cat.book_count / stats.totalBooks) * 100 * 5)}%`, transition: 'width 0.4s' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
