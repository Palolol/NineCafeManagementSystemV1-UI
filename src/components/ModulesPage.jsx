import { updateStoreSection } from '../api.js'

export default function ModulesPage({ modules = [], onStoreUpdate }) {
  const enabledCount = modules.filter((m) => m.enabled).length
  const totalPerms = modules.reduce((s, m) => s + (m.permissions?.length || 0), 0)

  function toggleModule(mod) {
    const nextEnabled = !mod.enabled
    const nextStore = updateStoreSection(
      'modules',
      (prev) => prev.map((m) => (m.id === mod.id ? { ...m, enabled: nextEnabled } : m)),
      {
        action: 'UPDATE',
        module: 'Modules',
        target: mod.key,
        detail: `${nextEnabled ? 'Enabled' : 'Disabled'} module ${mod.name}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>System Modules</h2>
          <p className="muted">Registry of functional modules powering Nine Café Management System.</p>
        </div>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">TOTAL MODULES</div>
          <div className="hero-kpi-value">{modules.length}</div>
          <div className="hero-kpi-sub">Registered feature groups</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">ENABLED</div>
          <div className="hero-kpi-value">{enabledCount}</div>
          <div className="hero-kpi-sub">{modules.length - enabledCount} disabled</div>
        </div>
        <div className="hero-kpi hero-kpi-purple">
          <div className="hero-kpi-label">PERMISSION KEYS</div>
          <div className="hero-kpi-value">{totalPerms}</div>
          <div className="hero-kpi-sub">Linked to RBAC roles</div>
        </div>
      </div>

      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Module Key</th>
                <th>Group &amp; Status</th>
                <th>Description &amp; Permissions</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((mod) => (
                <tr key={mod.id}>
                  <td>
                    <code>{mod.key}</code>
                    <div><strong>{mod.name}</strong></div>
                  </td>
                  <td>
                    <div className="actions">
                      <span className="badge badge-info">{mod.group}</span>
                      <span className={mod.enabled ? 'badge badge-ok' : 'badge badge-muted'}>
                        {mod.enabled ? 'enabled' : 'disabled'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div>{mod.description}</div>
                    <div className="muted-sm" style={{ marginTop: 4 }}>
                      {(mod.permissions || []).length} permission(s): {(mod.permissions || []).join(', ')}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={mod.enabled ? 'btn btn-sm' : 'btn btn-sm btn-soft-primary'}
                      onClick={() => toggleModule(mod)}
                    >
                      {mod.enabled ? 'Disable' : 'Enable'}
                    </button>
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
