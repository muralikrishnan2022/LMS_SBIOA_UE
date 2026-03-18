import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Modal, useToast, Spinner } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function CategoriesPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setCats(await api.getCategories()); } catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name || !form.code) { toast('Name and code required', 'error'); return; }
    if (form.code.length > 6) { toast('Code must be 6 chars max', 'error'); return; }
    setSaving(true);
    try {
      await api.addCategory(form);
      toast('Category added!', 'success');
      setForm({ name: '', code: '', description: '' });
      setModal(false);
      load();
    } catch (e) { toast(e.message, 'error'); }
    setSaving(false);
  };

  return (
    <div className="page-body">
      <div className="section-header">
        <div>
          <h2 style={{ fontFamily: 'Playfair Display', color: 'var(--brand)', fontSize: 22 }}>Book Categories</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>Category codes are used to auto-generate unique book IDs</p>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={() => setModal(true)}>＋ Add Category</button>}
      </div>

      {/* How IDs work */}
      <div className="card" style={{ marginBottom: 20, background: 'var(--brand-pale)', border: '1px solid var(--brand-light)' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 24 }}>🏷️</span>
          <div>
            <strong style={{ color: 'var(--brand)' }}>How Book IDs Work</strong>
            <p style={{ fontSize: 13, color: 'var(--brand)', marginTop: 4, lineHeight: 1.6 }}>
              Each book gets a unique ID in the format <code style={{ background: 'white', padding: '1px 5px', borderRadius: 4 }}>CODE-NNNN</code> where <em>CODE</em> is the category code and <em>NNNN</em> is a sequential number.
              For example, the 42nd Science book gets ID <strong>SCI-0042</strong>, the 5th Computer Science book gets <strong>CSC-0005</strong>.
              IDs are permanent and never reused.
            </p>
          </div>
        </div>
      </div>

      {loading ? <Spinner /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {cats.map(cat => (
            <div key={cat.id} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: 5, background: 'var(--brand)' }} />
              <div style={{ paddingLeft: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <h3 style={{ fontSize: 15, color: 'var(--brand)', marginBottom: 2 }}>{cat.name}</h3>
                    {cat.description && <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{cat.description}</p>}
                  </div>
                  <span className="book-id" style={{ fontSize: 13 }}>{cat.code}</span>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand)', fontFamily: 'Playfair Display' }}>{cat.book_count}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Titles</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--success)', fontFamily: 'Playfair Display' }}>{cat.available || 0}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Available</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent)', fontFamily: 'Playfair Display' }}>
                      {cat.code}-{String(cat.book_count + 1).padStart(4, '0')}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Next ID</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Add New Category"
        footer={<><button className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Adding...' : 'Add Category'}</button></>}>
        <div className="form-group">
          <label>Category Name *</label>
          <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Environmental Science" />
        </div>
        <div className="form-group">
          <label>Code * (2–6 uppercase letters)</label>
          <input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="e.g. ENV" maxLength={6} />
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            Books in this category will be ID'd as <strong>{form.code || 'XXX'}-0001</strong>, <strong>{form.code || 'XXX'}-0002</strong>, etc.
          </div>
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional description..." rows={3} />
        </div>
      </Modal>
    </div>
  );
}
