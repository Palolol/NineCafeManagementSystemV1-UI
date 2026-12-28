import { useState } from 'react'

const ACTION_FILTERS = ['ALL', 'CREATE', 'UPDATE', 'DELETE', 'AUTH']

const ACTION_BADGE = {
  CREATE: 'badge-ok',
  UPDATE: 'badge-info',
  DELETE: 'badge-danger',
  AUTH: 'badge-purple',
}

function fmtTime(iso) {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return String(iso)
  }
}

export default function AuditLogsPage({ auditLogs = [] }) {
  const [actionFilter, setActionFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const filtered = auditLogs.filter((log) => {
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      (log.actor || '').toLowerCase().includes(q) ||
      (log.module || '').toLowerCase().includes(q) ||
      (log.target || '').toLowerCase().includes(q) ||
      (log.detail || '').toLowerCase().includes(q)
    return matchesAction && matchesSearch
  })

  const createCount = auditLogs.filter((l) => l.action === 'CREATE').length
  const deleteCount = auditLogs.filter((l) => l.action === 'DELETE').length

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Audit Logs</h2>
          <p className="muted">Every create, update, delete, and login action performed in the app is logged here automatically.</p>
        </div>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">TOTAL EVENTS</div>
          <div className="hero-kpi-value">{auditLogs.length}</div>
          <div className="hero-kpi-sub">Recorded in local session</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">CREATIONS</div>
          <div className="hero-kpi-value">{createCount}</div>
          <div className="hero-kpi-sub">New records added</div>
        </div>
        <div className="hero-kpi hero-kpi-coral">
          <div className="hero-kpi-label">DELETIONS</div>
          <div className="hero-kpi-value">{deleteCount}</div>
          <div className="hero-kpi-sub">Records removed</div>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <span className="filter-label">Action:</span>
          <div className="filter-pills">
            {ACTION_FILTERS.map((a) => (
              <button
                key={a}
                type="button"
                className={`filter-pill ${actionFilter === a ? 'active' : ''}`}
                onClick={() => setActionFilter(a)}
              >
                {a}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="filter-search"
            placeholder="Search actor, module, target, or detail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor &amp; Action</th>
                <th>Module &amp; Detail</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="muted-sm">{fmtTime(log.timestamp)}</td>
                  <td>
                    <div className="person-cell">
                      <span className="avatar avatar-slate">{String(log.actor || 'SY').slice(0, 2).toUpperCase()}</span>
                      <strong>@{log.actor}</strong>
                      <span className={`badge ${ACTION_BADGE[log.action] || 'badge-muted'}`}>{log.action}</span>
                    </div>
                  </td>
                  <td>
                    <strong>{log.module}</strong>
                    <div className="muted-sm">{log.detail}</div>
                  </td>
                  <td><code>{log.target}</code></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No audit events match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
