import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { Modal, ConfirmDialog, Spinner, Pagination, useToast } from '../components/UI';
import { useAuth } from '../context/AuthContext';

function BookModal({ open, onClose, book, categories, onSave }) {
  const toast = useToast();
  const isEdit = !!book;
  const empty = { title: '', author: '', isbn: '', category_id: '', publisher: '', year: '', total_copies: 1, shelf_location: '', description: '' };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(book ? {
      title: book.title, author: book.author, isbn: book.isbn || '', category_id: book.category_id,
      publisher: book.publisher || '', year: book.year || '', total_copies: book.total_copies,
      shelf_location: book.shelf_location || '', description: book.description || ''
    } : empty);
  }, [book, open]);

  const f = (k) => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    if (!form.title || !form.author || !form.category_id) { toast('Title, author & category required', 'error'); return; }
    setSaving(true);
    try {
      if (isEdit) await api.updateBook(book.id, form);
      else await api.addBook(form);
      toast(isEdit ? 'Book updated!' : 'Book added!', 'success');
      onSave(); onClose();
    } catch (e) { toast(e.message, 'error'); }
    setSaving(false);
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Book' : 'Add New Book'}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : isEdit ? 'Update Book' : 'Add Book'}</button></>}>
      <div className="form-row">
        <div className="form-group"><label>Title *</label><input value={form.title} onChange={f('title')} placeholder="Book title" /></div>
        <div className="form-group"><label>Author *</label><input value={form.author} onChange={f('author')} placeholder="Author name" /></div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Category *</label>
          <select value={form.category_id} onChange={f('category_id')}>
            <option value="">— Select category —</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>ISBN</label><input value={form.isbn} onChange={f('isbn')} placeholder="978-..." /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Publisher</label><input value={form.publisher} onChange={f('publisher')} /></div>
        <div className="form-group"><label>Year</label><input type="number" value={form.year} onChange={f('year')} placeholder="2024" /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Total Copies</label><input type="number" min="1" value={form.total_copies} onChange={f('total_copies')} /></div>
        <div className="form-group"><label>Shelf Location</label><input value={form.shelf_location} onChange={f('shelf_location')} placeholder="e.g. SCI-3" /></div>
      </div>
      <div className="form-group"><label>Description</label><textarea value={form.description} onChange={f('description')} placeholder="Optional description..." /></div>
    </Modal>
  );
}

export default function BooksPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editBook, setEditBook] = useState(null);
  const [deleteBook, setDeleteBook] = useState(null);
  const [viewBook, setViewBook] = useState(null);
  const LIMIT = 25;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (search) params.search = search;
      if (catFilter) params.category = catFilter;
      if (availFilter) params.available = availFilter;
      const data = await api.getBooks(params);
      setBooks(data.books);
      setTotal(data.total);
    } catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }, [page, search, catFilter, availFilter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.getCategories().then(setCategories).catch(() => {}); }, []);
  useEffect(() => { setPage(1); }, [search, catFilter, availFilter]);

  const handleDelete = async () => {
    try {
      await api.deleteBook(deleteBook.id);
      toast('Book deleted', 'success');
      load();
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="page-body">
      <div className="section-header">
        <div>
          <h2 style={{ fontFamily: 'Playfair Display', color: 'var(--brand)', fontSize: 22 }}>Book Catalog</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>{total.toLocaleString()} books in library</p>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={() => { setEditBook(null); setModalOpen(true); }}>＋ Add Book</button>}
      </div>

      <div className="search-bar">
        <div className="search-input-wrap">
          <span className="search-icon">🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title, author, book ID, ISBN..." />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} style={{ width: 180 }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
        </select>
        <select value={availFilter} onChange={e => setAvailFilter(e.target.value)} style={{ width: 140 }}>
          <option value="">All Availability</option>
          <option value="true">Available Only</option>
        </select>
        {(search || catFilter || availFilter) && (
          <button className="btn btn-secondary btn-sm" onClick={() => { setSearch(''); setCatFilter(''); setAvailFilter(''); }}>✕ Clear</button>
        )}
      </div>

      {loading ? <Spinner /> : (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Book ID</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Category</th>
                  <th>Availability</th>
                  <th>Shelf</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {books.length === 0 ? (
                  <tr><td colSpan={isAdmin ? 8 : 7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No books found.</td></tr>
                ) : books.map(b => (
                  <tr key={b.id}>
                    <td><span className="book-id">{b.book_id}</span></td>
                    <td>
                      <div style={{ fontWeight: 500, cursor: 'pointer', color: 'var(--brand)' }} onClick={() => setViewBook(b)}>{b.title}</div>
                      {b.isbn && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>ISBN: {b.isbn}</div>}
                    </td>
                    <td>{b.author}</td>
                    <td><span className="badge badge-info">{b.category_code}</span></td>
                    <td>
                      {b.available_copies > 0
                        ? <span className="badge badge-success">✓ available</span>
                        : <span className="badge badge-danger">✗ All issued</span>}
                    </td>
                    <td className="text-muted">{b.shelf_location || '—'}</td>
                    {isAdmin && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => { setEditBook(b); setModalOpen(true); }}>✏️</button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteBook(b)}>🗑</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
        </>
      )}

      {/* Add/Edit Modal */}
      <BookModal open={modalOpen} onClose={() => setModalOpen(false)} book={editBook} categories={categories} onSave={load} />

      {/* View Book Modal */}
      <Modal open={!!viewBook} onClose={() => setViewBook(null)} title="Book Details"
        footer={<button className="btn btn-secondary" onClick={() => setViewBook(null)}>Close</button>}>
        {viewBook && (
          <div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: 20, color: 'var(--brand)', marginBottom: 4 }}>{viewBook.title}</h3>
                <p style={{ color: 'var(--text-muted)' }}>by {viewBook.author}</p>
              </div>
              <span className="book-id" style={{ fontSize: 14 }}>{viewBook.book_id}</span>
            </div>
            <div className="divider" />
            <div className="grid-2" style={{ gap: 12 }}>
              {[['Category', viewBook.category_name], ['Publisher', viewBook.publisher || '—'], ['Year', viewBook.year || '—'],
                ['ISBN', viewBook.isbn || '—'], ['Total Copies', viewBook.total_copies], ['Available', viewBook.available_copies],
                ['Shelf', viewBook.shelf_location || '—']].map(([k, v]) => (
                <div key={k}><label>{k}</label><div style={{ marginTop: 2 }}>{v}</div></div>
              ))}
            </div>
            {viewBook.description && <><div className="divider" /><div><label>Description</label><p style={{ marginTop: 4, lineHeight: 1.6, color: 'var(--text-muted)' }}>{viewBook.description}</p></div></>}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog open={!!deleteBook} onClose={() => setDeleteBook(null)} onConfirm={handleDelete}
        title="Delete Book" message={`Delete "${deleteBook?.title}"? This cannot be undone.`} />
    </div>
  );
}
