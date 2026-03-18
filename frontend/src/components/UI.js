import React, { createContext, useContext, useState, useCallback } from 'react';

// ───── Toast ─────
const ToastCtx = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((msg, type = 'info') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={add}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ───── Modal ─────
export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ───── Confirm Dialog ─────
export function ConfirmDialog({ open, onClose, onConfirm, message, title = 'Confirm Action' }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-danger" onClick={() => { onConfirm(); onClose(); }}>Confirm</button>
      </>}>
      <p>{message}</p>
    </Modal>
  );
}

// ───── Loading Spinner ─────
export function Spinner() {
  return <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: 24 }}>⏳</div>;
}

// ───── Pagination ─────
export function Pagination({ page, total, limit, onChange }) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <span>Showing {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} of {total}</span>
      <button className="page-btn" onClick={() => onChange(page - 1)} disabled={page === 1}>‹</button>
      {Array.from({ length: Math.min(5, pages) }, (_, i) => {
        let p;
        if (pages <= 5) p = i + 1;
        else if (page <= 3) p = i + 1;
        else if (page >= pages - 2) p = pages - 4 + i;
        else p = page - 2 + i;
        return (
          <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onChange(p)}>{p}</button>
        );
      })}
      <button className="page-btn" onClick={() => onChange(page + 1)} disabled={page === pages}>›</button>
    </div>
  );
}
