import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Modal, ConfirmDialog, Spinner, useToast } from '../components/UI';

export default function UsersPage() {

  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const [deleteUser, setDeleteUser] = useState(null);

  const [historyUser, setHistoryUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    block: '',
    flat: '',
    password: '',
    confirm: '',
    role: 'member'
  });

  const [saving, setSaving] = useState(false);

  /* Blocks A → Q */
  const blocks = Array.from({ length: 21 }, (_, i) =>
    String.fromCharCode(65 + i)
  );

  const load = async () => {

    setLoading(true);

    try {

      const data = await api.getUsers();
      setUsers(data);

    } catch (e) {

      toast(e.message, 'error');

    }

    setLoading(false);

  };

  useEffect(() => { load(); }, []);

  /* =========================
     HISTORY
  ========================= */

  const openHistory = async (user) => {

    setHistoryUser(user);
    setHistoryLoading(true);

    try {

      const data = await api.getUserHistory(user.id);
      setHistory(data);

    } catch (e) {

      toast(e.message, 'error');

    }

    setHistoryLoading(false);

  };

  /* =========================
     EDIT USER
  ========================= */

  const openEdit = (user) => {

    setEditUser(user);

    setForm({
      name: user.name,
      phone: user.phone || '',
      block: user.block,
      flat: user.flat,
      password: '',
      confirm: '',
      role: user.role
    });

    setModal(true);

  };

  /* =========================
     ADD USER
  ========================= */

  const openAdd = () => {

    setEditUser(null);

    setForm({
      name: '',
      phone: '',
      block: '',
      flat: '',
      password: '',
      confirm: '',
      role: 'member'
    });

    setModal(true);

  };

  /* =========================
     SAVE USER
  ========================= */

  const save = async () => {

    if (!form.name || !form.block || !form.flat) {
      toast('Name, block and flat required', 'error');
      return;
    }

    if (!form.phone) {
      toast('Phone number required', 'error');
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      toast('Enter valid 10 digit phone number', 'error');
      return;
    }

    if (!editUser) {

      if (!form.password) {
        toast('Password required for new user', 'error');
        return;
      }

      if (form.password.length < 6) {
        toast('Password must be at least 6 characters', 'error');
        return;
      }

      if (form.password !== form.confirm) {
        toast('Passwords do not match', 'error');
        return;
      }

    }

    setSaving(true);

    try {

      if (editUser) {

        const update = {
          name: form.name,
          phone: form.phone,
          block: form.block,
          flat: form.flat,
          role: form.role
        };

        if (form.password) update.password = form.password;

        await api.updateUser(editUser.id, update);

        toast('User updated!', 'success');

      } else {

        await api.register({
          name: form.name,
          phone: form.phone,
          block: form.block,
          flat: form.flat,
          password: form.password,
          role: form.role
        });

        toast('User created!', 'success');

      }

      setModal(false);
      load();

    } catch (e) {

      toast(e.message, 'error');

    }

    setSaving(false);

  };

  /* =========================
     DELETE USER
  ========================= */

  const doDelete = async () => {

    try {

      await api.deleteUser(deleteUser.id);

      toast('User deleted', 'success');

      load();

    } catch (e) {

      toast(e.message, 'error');

    }

  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-body">

      <div className="section-header">

        <div>
          <h2 style={{ fontFamily: 'Playfair Display', color: 'var(--brand)', fontSize: 22 }}>
            User Management
          </h2>

          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            {users.length} registered users
          </p>
        </div>

        <button className="btn btn-primary" onClick={openAdd}>
          ＋ Add User
        </button>

      </div>

      {loading ? <Spinner /> : (

        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>User ID</th>
                <th>Phone</th>
                <th>Block</th>
                <th>Flat</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {users.map(u => (

                <tr key={u.id}>

                  <td>{u.id}</td>

                  <td><strong>{u.name}</strong></td>

                  <td>{u.user_id}</td>

                  <td>{u.phone}</td>

                  <td>{u.block}</td>

                  <td>{u.flat}</td>

                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge-warning' : 'badge-info'}`}>
                      {u.role === 'admin' ? '🔑 Admin' : '👤 Member'}
                    </span>
                  </td>

                  <td>{new Date(u.created_at).toLocaleDateString()}</td>

                  <td>

                    <div style={{ display: 'flex', gap: 6 }}>

                      <button
                        className="btn btn-info btn-sm"
                        onClick={() => openHistory(u)}
                      >
                        📚 History
                      </button>

                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEdit(u)}
                      >
                        ✏️ Edit
                      </button>

                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteUser(u)}
                      >
                        🗑
                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

      {/* HISTORY MODAL */}

      <Modal
        open={!!historyUser}
        onClose={() => setHistoryUser(null)}
        title={`Borrow History - ${historyUser?.name}`}
      >

        {historyLoading ? (

          <Spinner />

        ) : history.length === 0 ? (

          <p>No transactions found.</p>

        ) : (

          <table>

            <thead>
              <tr>
                <th>Book</th>
                <th>Issued</th>
                <th>Due</th>
                <th>Returned</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {history.map(h => (

                <tr key={h.id}>

                  <td>{h.title}</td>

                  <td>{new Date(h.issue_date).toLocaleDateString()}</td>

                  <td>{new Date(h.due_date).toLocaleDateString()}</td>

                  <td>
                    {h.return_date
                      ? new Date(h.return_date).toLocaleDateString()
                      : '-'}
                  </td>

                  <td>{h.status}</td>

                </tr>

              ))}

            </tbody>

          </table>

        )}

      </Modal>

      {/* ADD / EDIT USER MODAL */}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editUser ? 'Edit User' : 'Add New User'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModal(false)}>
              Cancel
            </button>

            <button
              className="btn btn-primary"
              onClick={save}
              disabled={saving}
            >
              {saving ? 'Saving...' : editUser ? 'Update' : 'Create User'}
            </button>
          </>
        }
      >

        <div className="form-row">

          <div className="form-group">
            <label>Full Name *</label>
            <input value={form.name} onChange={f('name')} />
          </div>

          <div className="form-group">
            <label>Phone *</label>
            <input value={form.phone} onChange={f('phone')} />
          </div>

        </div>

        <div className="form-row">

          <div className="form-group">
            <label>Block *</label>

            <select value={form.block} onChange={f('block')}>
              <option value="">Select Block</option>

              {blocks.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

          </div>

          <div className="form-group">
            <label>Flat *</label>

            <input
              type="number"
              value={form.flat}
              onChange={f('flat')}
            />

          </div>

        </div>

        <div className="form-row">

          <div className="form-group">

            <label>Password {editUser && '(leave blank to keep)'}</label>

            <input
              type="password"
              value={form.password}
              onChange={f('password')}
            />

          </div>

          {!editUser && (

            <div className="form-group">

              <label>Confirm Password *</label>

              <input
                type="password"
                value={form.confirm}
                onChange={f('confirm')}
              />

            </div>

          )}

        </div>

        <div className="form-group">

          <label>Role</label>

          <select value={form.role} onChange={f('role')}>

            <option value="member">👤 Member</option>

            <option value="admin">🔑 Admin</option>

          </select>

        </div>

      </Modal>

      <ConfirmDialog
        open={!!deleteUser}
        onClose={() => setDeleteUser(null)}
        onConfirm={doDelete}
        title="Delete User"
        message={`Delete user "${deleteUser?.name}"?`}
      />

    </div>
  );

}

