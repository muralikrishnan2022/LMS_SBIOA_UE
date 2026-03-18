import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { Modal, Spinner, Pagination, useToast } from '../components/UI';
import { useAuth } from '../context/AuthContext';

function IssueBookModal({ open, onClose, onSave }) {

  const toast = useToast();

  const [form, setForm] = useState({
    book_id: '',
    user_id: '',
    due_days: 14,
    notes: ''
  });

  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookSearch, setBookSearch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {

    if (open) {

      api.getUsers()
        .then(setUsers)
        .catch(() => {});

    }

  }, [open]);

  useEffect(() => {

    if (bookSearch.length >= 2) {

      api.getBooks({
        search: bookSearch,
        available: 'true',
        limit: 10
      })
      .then(d => setBooks(d.books))
      .catch(() => {});

    } else {

      setBooks([]);

    }

  }, [bookSearch]);

  const save = async () => {

    if (!form.book_id || !form.user_id) {

      toast('Select book and member', 'error');
      return;

    }

    setSaving(true);

    try {

      const res = await api.issueBook(form);

      toast(
        `✅ Book issued! Due: ${new Date(res.due_date).toLocaleDateString()}`,
        'success'
      );

      setForm({
        book_id: '',
        user_id: '',
        due_days: 14,
        notes: ''
      });

      setBookSearch('');

      onSave();
      onClose();

    } catch (e) {

      toast(e.message, 'error');

    }

    setSaving(false);

  };

  const selectedBook = books.find(
    b => b.id === parseInt(form.book_id)
  );

  return (

    <Modal
      open={open}
      onClose={onClose}
      title="Issue Book to Member"
      footer={
        <>
          <button
            className="btn btn-secondary"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            className="btn btn-accent"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Issuing...' : '📤 Issue Book'}
          </button>
        </>
      }
    >

      {/* Book Search */}

      <div className="form-group">

        <label>Search Book</label>

        <input
          value={bookSearch}
          onChange={e => {
            setBookSearch(e.target.value);
            setForm(p => ({ ...p, book_id: '' }));
          }}
          placeholder="Type title, author or book ID..."
        />

        {books.length > 0 && (

          <div style={{
            border: '1px solid var(--border)',
            borderRadius: 7,
            marginTop: 4,
            overflow: 'hidden',
            maxHeight: 200,
            overflowY: 'auto'
          }}>

            {books.map(b => (

              <div
                key={b.id}
                onClick={() => {

                  setForm(p => ({ ...p, book_id: b.id }));
                  setBookSearch(b.title);
                  setBooks([]);

                }}
                style={{
                  padding: '9px 12px',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--border)',
                  background:
                    form.book_id === b.id
                      ? 'var(--brand-pale)'
                      : 'white',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center'
                }}
              >

                <span className="book-id">
                  {b.book_id}
                </span>

                <div>

                  <div
                    style={{
                      fontWeight: 500,
                      fontSize: 13
                    }}
                  >
                    {b.title}
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--text-muted)'
                    }}
                  >
                    {b.author} · {b.available_copies} available
                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

        {selectedBook && (

          <div style={{
            marginTop: 6,
            padding: '8px 10px',
            background: 'var(--success-bg)',
            borderRadius: 6,
            fontSize: 12.5,
            color: 'var(--success)'
          }}>

            ✅ Selected: <strong>{selectedBook.title}</strong>
            {' '}({selectedBook.available_copies} copies available)

          </div>

        )}

      </div>


      {/* Member Select */}

      <div className="form-group">

        <label>Member</label>

        <select
          value={form.user_id}
          onChange={e =>
            setForm(p => ({
              ...p,
              user_id: e.target.value
            }))
          }
        >

          <option value="">
            — Select Member —
          </option>

          {users
            .filter(
              u =>
                u.role === 'member' &&
                u.status !== 'inactive'
            )
            .map(u => (

              <option
                key={u.id}
                value={u.user_id}
              >

                {u.name} ({u.user_id})

              </option>

            ))}

        </select>

      </div>


      {/* Loan Period */}

      <div className="form-row">

        <div className="form-group">

          <label>Loan Period (days)</label>

          <select
            value={form.due_days}
            onChange={e =>
              setForm(p => ({
                ...p,
                due_days: e.target.value
              }))
            }
          >

            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="21">21 days</option>
            <option value="30">30 days</option>

          </select>

        </div>

      </div>


      {/* Notes */}

      <div className="form-group">

        <label>Notes (optional)</label>

        <input
          value={form.notes}
          onChange={e =>
            setForm(p => ({
              ...p,
              notes: e.target.value
            }))
          }
          placeholder="Any notes..."
        />

      </div>

    </Modal>

  );

}


/* =====================================================
   MAIN ISSUES PAGE
===================================================== */

export default function IssuesPage() {

  const { isAdmin } = useAuth();
  const toast = useToast();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState('issued');

  const [issueModal, setIssueModal] = useState(false);

  const LIMIT = 20;

  const load = useCallback(async () => {

    setLoading(true);

    try {

      const params = {
        page,
        limit: LIMIT
      };

      if (statusFilter)
        params.status = statusFilter;

      const data = await api.getIssues(params);

      setIssues(data.issues);
      setTotal(data.total);

    } catch (e) {

      toast(e.message, 'error');

    }

    setLoading(false);

  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => { setPage(1); }, [statusFilter]);


  return (

    <div className="page-body">

      <div className="section-header">

        <div>

          <h2 style={{
            fontFamily: 'Playfair Display',
            color: 'var(--brand)',
            fontSize: 22
          }}>
            Book Issues & Returns
          </h2>

          <p style={{
            color: 'var(--text-muted)',
            fontSize: 13,
            marginTop: 2
          }}>
            {total} record{total !== 1 ? 's' : ''} found
          </p>

        </div>

        {isAdmin && (

          <button
            className="btn btn-accent"
            onClick={() => setIssueModal(true)}
          >

            📤 Issue Book

          </button>

        )}

      </div>


      {/* FILTER */}

      <div className="search-bar">

        {['issued','returned',''].map(s => (

          <button
            key={s || 'all'}
            className={`btn ${
              statusFilter === s
                ? 'btn-primary'
                : 'btn-secondary'
            }`}
            onClick={() => setStatusFilter(s)}
          >

            {s === 'issued'
              ? '📤 Currently Issued'
              : s === 'returned'
              ? '📥 Returned'
              : '📋 All Records'}

          </button>

        ))}

      </div>


      {/* TABLE */}

      {loading ? <Spinner /> : (

        <>
          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>#</th>
                  <th>Book</th>
                  <th>Member</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Return Date</th>
                  <th>Fine</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {issues.map(issue => (

                  <tr key={issue.id}>

                    <td>#{issue.id}</td>

                    <td>
                      <span className="book-id">
                        {issue.book_code}
                      </span>
                      <div>{issue.title}</div>
                    </td>

                    <td>
                      <div>{issue.member_name}</div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--text-muted)'
                        }}
                      >
                        {issue.member_user_id}
                      </div>
                    </td>

                    <td>
                      {new Date(issue.issue_date)
                        .toLocaleDateString()}
                    </td>

                    <td>
                      {new Date(issue.due_date)
                        .toLocaleDateString()}
                    </td>

                    <td>
                      {issue.return_date
                        ? new Date(issue.return_date)
                          .toLocaleDateString()
                        : '—'}
                    </td>

                    <td>
                      {issue.fine_amount > 0
                        ? `$${issue.fine_amount}`
                        : '—'}
                    </td>

                    <td>
                      {issue.status === 'issued'
                        ? '📤 Issued'
                        : '📥 Returned'}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          <Pagination
            page={page}
            total={total}
            limit={LIMIT}
            onChange={setPage}
          />

        </>

      )}

      <IssueBookModal
        open={issueModal}
        onClose={() => setIssueModal(false)}
        onSave={load}
      />

    </div>

  );

}
