import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'
import { todayIso } from '../mockData.js'

export default function UsersPage({ users = [], roles = [], onStoreUpdate }) {
  const [roleFilter, setRoleFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    role: 'Cashier',
    status: 'active',
  })

  const activeCount = users.filter((u) => u.status === 'active').length
  const adminCount = users.filter((u) => u.role === 'Admin' || u.role === 'Manager').length

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    return matchesRole && matchesSearch
  })

  function openCreate() {
    setEditingId(null)
    setForm({ fullName: '', username: '', email: '', phone: '', role: 'Cashier', status: 'active' })
    setShowModal(true)
  }

  function openEdit(u) {
    setEditingId(u.id)
    setForm({
      fullName: u.fullName,
      username: u.username,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
    })
    setShowModal(true)
  }

  function handleSave(e) {
    e.preventDefault()
    const nextStore = updateStoreSection(
      'users',
      (prev) => {
        if (editingId == null) {
          return [{ id: nextId(prev), ...form, lastLogin: todayIso() }, ...prev]
        }
        return prev.map((u) => (u.id === editingId ? { ...u, ...form } : u))
      },
      {
        action: editingId == null ? 'CREATE' : 'UPDATE',
        module: 'Users',
        target: form.username.trim(),
        detail: `${editingId == null ? 'Created' : 'Updated'} user ${form.fullName.trim()} (${form.role}).`,
      }
    )
    onStoreUpdate(nextStore)
    setShowModal(false)
  }

  function handleToggleStatus(user) {
    const nextStatus = user.status === 'active' ? 'inactive' : 'active'
    const nextStore = updateStoreSection(
      'users',
      (prev) => prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)),
      {
        action: 'UPDATE',
        module: 'Users',
        target: user.username,
        detail: `Set account status to ${nextStatus}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  function handleDelete(user) {
    if (user.username === 'admin') {
      window.alert('The default admin account cannot be deleted in demo mode.')
      return
    }
    if (!window.confirm(`Delete user ${user.fullName} (@${user.username})?`)) return
    const nextStore = updateStoreSection(
      'users',
      (prev) => prev.filter((u) => u.id !== user.id),
      {
        action: 'DELETE',
        module: 'Users',
        target: user.username,
        detail: `Deleted user ${user.fullName}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Users &amp; Staff Accounts</h2>
          <p className="muted">Manage cafe team accounts, assigned RBAC roles, and login status.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">TOTAL USERS</div>
          <div className="hero-kpi-value">{users.length}</div>
          <div className="hero-kpi-sub">Registered staff accounts</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">ACTIVE ACCOUNTS</div>
          <div className="hero-kpi-value">{activeCount}</div>
          <div className="hero-kpi-sub">{users.length - activeCount} inactive</div>
        </div>
        <div className="hero-kpi hero-kpi-purple">
          <div className="hero-kpi-label">ADMINS &amp; MANAGERS</div>
          <div className="hero-kpi-value">{adminCount}</div>
          <div className="hero-kpi-sub">Privileged access</div>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <span className="filter-label">Role:</span>
          <div className="filter-pills">
            {['all', ...roles.map((r) => r.name)].map((roleName) => (
              <button
                key={roleName}
                type="button"
                className={`filter-pill ${roleFilter === roleName ? 'active' : ''}`}
                onClick={() => setRoleFilter(roleName)}
              >
                {roleName === 'all' ? 'All' : roleName}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="filter-search"
            placeholder="Search name, username, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Username / Last Login</th>
                <th>Staff &amp; Status</th>
                <th>Contact &amp; Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <code>@{u.username}</code>
                    <div className="muted-sm">Last login {u.lastLogin}</div>
                  </td>
                  <td>
                    <div className="person-cell">
                      <span className="avatar avatar-purple">{u.fullName.slice(0, 2).toUpperCase()}</span>
                      <div>
                        <strong>{u.fullName}</strong>
                      </div>
                      <span className={u.status === 'active' ? 'badge badge-ok' : 'badge badge-muted'}>{u.status}</span>
                    </div>
                  </td>
                  <td>
                    <div>
                      <span className="badge badge-info">{u.role}</span> &nbsp;{u.email}
                    </div>
                    <div className="muted-sm">{u.phone}</div>
                  </td>
                  <td className="actions">
                    <button type="button" className="btn btn-sm" onClick={() => openEdit(u)}>Edit</button>
                    <button type="button" className="btn btn-sm" onClick={() => handleToggleStatus(u)}>
                      {u.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(u)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No users match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <h3>{editingId == null ? 'Create User' : 'Edit User'}</h3>
            <div className="form-grid">
              <label>
                Full Name
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </label>
              <label>
                Username
                <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </label>
              <label>
                Email
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </label>
              <label>
                Phone
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </label>
              <label>
                Role
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
                </select>
              </label>
              <label>
                Status
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
