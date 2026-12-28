import { useState } from 'react'
import { updateStoreSection } from '../api.js'

export default function PermissionsPage({ roles = [], modules = [], onStoreUpdate }) {
  const [selectedRoleId, setSelectedRoleId] = useState(roles[1]?.id || roles[0]?.id || 1)
  const selectedRole = roles.find((r) => r.id === selectedRoleId) || roles[0]

  const totalPerms = modules.reduce((s, m) => s + (m.permissions?.length || 0), 0)
  const grantedCount = selectedRole?.permissions?.length || 0

  function togglePermission(permCode) {
    if (!selectedRole) return
    if (selectedRole.name === 'Admin') {
      window.alert('Admin always keeps full permissions in demo mode.')
      return
    }
    const hasIt = selectedRole.permissions.includes(permCode)
    const nextStore = updateStoreSection(
      'roles',
      (prev) =>
        prev.map((r) => {
          if (r.id !== selectedRole.id) return r
          return {
            ...r,
            permissions: hasIt
              ? r.permissions.filter((p) => p !== permCode)
              : [...r.permissions, permCode],
          }
        }),
      {
        action: 'UPDATE',
        module: 'Permissions',
        target: `${selectedRole.name}:${permCode}`,
        detail: `${hasIt ? 'Revoked' : 'Granted'} "${permCode}" for role ${selectedRole.name}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Permissions Matrix</h2>
          <p className="muted">Toggle module permissions per role. Changes persist immediately in browser storage.</p>
        </div>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-purple">
          <div className="hero-kpi-label">SELECTED ROLE</div>
          <div className="hero-kpi-value">{selectedRole?.name || '—'}</div>
          <div className="hero-kpi-sub">{selectedRole?.description || ''}</div>
        </div>
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">GRANTED PERMISSIONS</div>
          <div className="hero-kpi-value">{grantedCount} / {totalPerms}</div>
          <div className="hero-kpi-sub">Active capabilities</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">MODULES COVERED</div>
          <div className="hero-kpi-value">{modules.length}</div>
          <div className="hero-kpi-sub">Grouped RBAC scopes</div>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <span className="filter-label">Select Role:</span>
          <div className="filter-pills">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`filter-pill ${selectedRole?.id === r.id ? 'active' : ''}`}
                onClick={() => setSelectedRoleId(r.id)}
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Module Key</th>
                <th>Group &amp; Status</th>
                <th>Permissions (Click to Toggle)</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((mod) => (
                <tr key={mod.id}>
                  <td>
                    <code>{mod.key}</code>
                    <div className="muted-sm">{mod.name}</div>
                  </td>
                  <td>
                    <span className="badge badge-info">{mod.group}</span>
                  </td>
                  <td>
                    <div className="perm-toggle-row">
                      {(mod.permissions || []).map((perm) => {
                        const checked = selectedRole?.permissions?.includes(perm) || false
                        return (
                          <button
                            key={perm}
                            type="button"
                            className={`perm-toggle ${checked ? 'on' : ''}`}
                            onClick={() => togglePermission(perm)}
                          >
                            <span>{checked ? '✓' : '○'}</span> {perm}
                          </button>
                        )
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
