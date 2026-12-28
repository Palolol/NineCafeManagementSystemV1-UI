import { useState } from 'react'
import { apiRequest } from '../api.js'

const EMPTY_FORM = {
  ruleCode: '',
  triggerSku: '',
  targetSku: '',
  priority: '10',
  reason: '',
  status: 'active',
}

export default function RulesTab({ rules, products, onRefresh, canWrite }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const filtered = rules.filter((r) => {
    const term = search.trim().toLowerCase()
    const matchesSearch =
      !term ||
      r.ruleCode.toLowerCase().includes(term) ||
      r.triggerSku.toLowerCase().includes(term) ||
      r.targetSku.toLowerCase().includes(term) ||
      r.reason.toLowerCase().includes(term)
    const matchesStatus = !statusFilter || r.status === statusFilter
    return matchesSearch && matchesStatus
  })

  function openCreate() {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      triggerSku: products[0]?.sku || '',
      targetSku: products[1]?.sku || '',
    })
    setError('')
    setShowForm(true)
  }

  function openEdit(rule) {
    setEditingId(rule.id)
    setForm({
      ruleCode: rule.ruleCode,
      triggerSku: rule.triggerSku,
      targetSku: rule.targetSku,
      priority: String(rule.priority),
      reason: rule.reason,
      status: rule.status,
    })
    setError('')
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    const payload = {
      ruleCode: form.ruleCode.trim().toUpperCase(),
      triggerSku: form.triggerSku.trim().toUpperCase(),
      targetSku: form.targetSku.trim().toUpperCase(),
      priority: Number(form.priority),
      reason: form.reason.trim(),
      status: form.status,
    }
    try {
      if (editingId == null) {
        await apiRequest('/recommendation-rules', { method: 'POST', body: JSON.stringify(payload) })
      } else {
        await apiRequest(`/recommendation-rules/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) })
      }
      setShowForm(false)
      await onRefresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(rule) {
    setError('')
    try {
      await apiRequest(`/recommendation-rules/${rule.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ruleCode: rule.ruleCode,
          triggerSku: rule.triggerSku,
          targetSku: rule.targetSku,
          priority: rule.priority,
          reason: rule.reason,
          status: rule.status === 'active' ? 'inactive' : 'active',
        }),
      })
      await onRefresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(rule) {
    if (!window.confirm(`Delete rule ${rule.ruleCode}?`)) return
    setError('')
    try {
      await apiRequest(`/recommendation-rules/${rule.id}`, { method: 'DELETE' })
      await onRefresh()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Knowledge Base Rules (IF–THEN)</h2>
          <p className="muted">
            Ordered by <strong>Priority DESC</strong>, then <strong>Rule ID ASC</strong> during conflict resolution.
          </p>
        </div>
        {canWrite('rule.create') && (
          <button className="btn btn-primary" onClick={openCreate} disabled={products.length < 2}>
            + Add Rule
          </button>
        )}
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search rule code, SKU, or reason..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Rule Code</th>
              <th>IF (Trigger)</th>
              <th>THEN (Target)</th>
              <th>Priority</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>#{r.id}</td>
                <td><code>{r.ruleCode}</code></td>
                <td>
                  <div className="sku-cell">
                    <code>{r.triggerSku}</code>
                    <span className="muted-sm">{r.triggerProductName}</span>
                  </div>
                </td>
                <td>
                  <div className="sku-cell">
                    <code>{r.targetSku}</code>
                    <span className="muted-sm">
                      {r.targetProductName} · Stock {r.targetStock} · {r.targetStatus}
                    </span>
                  </div>
                </td>
                <td><span className="badge badge-info">{r.priority}</span></td>
                <td className="reason-cell">{r.reason}</td>
                <td>
                  <span className={r.status === 'active' ? 'badge badge-ok' : 'badge badge-muted'}>
                    {r.status}
                  </span>
                </td>
                <td className="actions">
                  {canWrite('rule.update') && (
                    <>
                      <button className="btn btn-sm" onClick={() => openEdit(r)}>Edit</button>
                      <button className="btn btn-sm" onClick={() => handleToggleStatus(r)}>
                        {r.status === 'active' ? 'Disable' : 'Enable'}
                      </button>
                    </>
                  )}
                  {canWrite('rule.delete') && (
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-cell">No recommendation rules match your filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
            <h3>{editingId == null ? 'Create Rule' : 'Edit Rule'}</h3>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-grid">
              <label>
                Rule Code
                <input
                  required
                  value={form.ruleCode}
                  onChange={(e) => setForm({ ...form, ruleCode: e.target.value })}
                  placeholder="REC-009"
                />
              </label>
              <label>
                Priority (higher wins)
                <input
                  type="number"
                  min="1"
                  max="1000"
                  required
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                />
              </label>
              <label>
                IF Trigger SKU
                <select
                  required
                  value={form.triggerSku}
                  onChange={(e) => setForm({ ...form, triggerSku: e.target.value })}
                >
                  <option value="">Select Trigger...</option>
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.sku} — {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                THEN Target SKU
                <select
                  required
                  value={form.targetSku}
                  onChange={(e) => setForm({ ...form, targetSku: e.target.value })}
                >
                  <option value="">Select Target...</option>
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.sku} — {p.name} (stock: {p.stock}, {p.status})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </label>
              <label className="full-width">
                Reason (Explainability)
                <textarea
                  required
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Explain why this target product is recommended..."
                />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
