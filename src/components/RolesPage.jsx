import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'

export default function RolesPage({ roles = [], users = [], onNavigate, onStoreUpdate }) {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', color: '#0284c7' })

  function handleCreate(e) {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) return
    const nextStore = updateStoreSection(
      'roles',
      (prev) => [
        ...prev,
        {
          id: nextId(prev),
          name,
          description: form.description.trim() || 'Custom role',
          color: form.color,
          permissions: ['dashboard.read'],
        },
      ],
      {
        action: 'CREATE',
        module: 'Roles',
        target: name,
        detail: `Created new RBAC role "${name}".`,
      }
    )
    onStoreUpdate(nextStore)
    setForm({ name: '', description: '', color: '#0284c7' })
    setShowModal(false)
  }

  function handleDelete(role) {
    if (role.name === 'Admin') {
      window.alert('The built-in Admin role cannot be deleted.')
      return
    }
    if (!window.confirm(`Delete role "${role.name}"?`)) return
    const nextStore = updateStoreSection(
      'roles',
      (prev) => prev.filter((r) => r.id !== role.id),
      {
        action: 'DELETE',
        module: 'Roles',
        target: role.name,
        detail: `Removed role "${role.name}".`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Roles &amp; Access Levels</h2>
          <p className="muted">Define who can view, create, edit, and delete records across modules.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => onNavigate('permissions')}>
            Edit Permission Matrix →
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Role
          </button>
        </div>
      </div>

      <div className="card-grid-2">
        {roles.map((role) => {
          const memberCount = users.filter((u) => u.role === role.name).length
          return (
            <div className="panel role-card" key={role.id} style={{ borderTop: `4px solid ${role.color || '#6d28d9'}` }}>
              <div className="panel-header">
                <div>
                  <h3 style={{ margin: '0 0 4px' }}>♙ {role.name}</h3>
                  <p className="muted-sm">{role.description}</p>
                </div>
                <span className="badge badge-info">{memberCount} user(s)</span>
              </div>

              <div className="perm-chip-wrap">
                {role.permissions.slice(0, 8).map((perm) => (
                  <code key={perm} className="chip">{perm}</code>
                ))}
                {role.permissions.length > 8 && (
                  <span className="badge badge-muted">+{role.permissions.length - 8} more</span>
                )}
              </div>

              <div className="role-card-footer">
                <span className="muted-sm">{role.permissions.length} permission(s) granted</span>
                <div className="actions">
                  <button type="button" className="btn btn-sm btn-soft-primary" onClick={() => onNavigate('permissions')}>
                    Manage Permissions
                  </button>
                  {role.name !== 'Admin' && (
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(role)}>
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleCreate}>
            <h3>Create Role</h3>
            <div className="form-grid">
              <label>
                Role Name
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Supervisor" />
              </label>
              <label>
                Accent Color
                <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} style={{ height: 38, padding: 2 }} />
              </label>
              <label className="full-width">
                Description
                <textarea rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe what this role manages..." />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Create Role</button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
