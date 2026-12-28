import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'
import { EXCHANGE_RATE, todayIso } from '../mockData.js'

const PERIOD_FILTERS = ['all', 'today', 'week', 'month', 'year']
const CATEGORIES = ['Ingredients', 'Milk & Ice', 'Packaging', 'Utilities', 'Salary', 'Operations', 'Rent', 'Other']

function fmtUsd(val) {
  return `$${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtKhr(val) {
  return `${Math.round((Number(val) || 0) * EXCHANGE_RATE).toLocaleString('en-US')} ៛`
}

function inPeriod(dateStr, period) {
  if (period === 'all') return true
  const now = new Date()
  const dt = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`)
  const diffDays = (now - dt) / 86400000
  if (period === 'today') return String(dateStr).slice(0, 10) === todayIso()
  if (period === 'week') return diffDays >= -1 && diffDays <= 7
  if (period === 'month') return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth()
  if (period === 'year') return dt.getFullYear() === now.getFullYear()
  return true
}

export default function ExpensesPage({ expenses = [], onStoreUpdate }) {
  const [period, setPeriod] = useState('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    code: '',
    date: todayIso(),
    title: '',
    category: 'Ingredients',
    supplier: '',
    paymentMethod: 'cash',
    amountUsd: '',
    note: '',
  })

  const filtered = expenses.filter((e) => {
    const matchesPeriod = inPeriod(e.date, period)
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      e.code.toLowerCase().includes(q) ||
      e.title.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      (e.supplier || '').toLowerCase().includes(q)
    return matchesPeriod && matchesSearch
  })

  const totalUsd = filtered.reduce((s, e) => s + Number(e.amountUsd || 0), 0)
  const avgUsd = filtered.length > 0 ? totalUsd / filtered.length : 0
  const maxExpense = filtered.reduce((m, e) => (Number(e.amountUsd) > Number(m?.amountUsd || 0) ? e : m), null)

  function openCreate() {
    setEditingId(null)
    setForm({
      code: `EXP-${String(nextId(expenses)).padStart(3, '0')}`,
      date: todayIso(),
      title: '',
      category: 'Ingredients',
      supplier: '',
      paymentMethod: 'cash',
      amountUsd: '',
      note: '',
    })
    setShowModal(true)
  }

  function openEdit(exp) {
    setEditingId(exp.id)
    setForm({
      code: exp.code,
      date: exp.date,
      title: exp.title,
      category: exp.category,
      supplier: exp.supplier || '',
      paymentMethod: exp.paymentMethod,
      amountUsd: String(exp.amountUsd),
      note: exp.note || '',
    })
    setShowModal(true)
  }

  function handleSave(e) {
    e.preventDefault()
    const code = form.code.trim().toUpperCase()
    const amountUsd = Math.round((Number(form.amountUsd) || 0) * 100) / 100
    const nextStore = updateStoreSection(
      'expenses',
      (prev) => {
        if (editingId == null) {
          return [{ id: nextId(prev), ...form, code, amountUsd }, ...prev]
        }
        return prev.map((x) => (x.id === editingId ? { ...x, ...form, code, amountUsd } : x))
      },
      {
        action: editingId == null ? 'CREATE' : 'UPDATE',
        module: 'Expenses',
        target: code,
        detail: `${editingId == null ? 'Logged' : 'Updated'} expense "${form.title.trim()}" (${fmtUsd(amountUsd)}).`,
      }
    )
    onStoreUpdate(nextStore)
    setShowModal(false)
  }

  function handleDelete(exp) {
    if (!window.confirm(`Delete expense ${exp.code} (${exp.title})?`)) return
    const nextStore = updateStoreSection(
      'expenses',
      (prev) => prev.filter((x) => x.id !== exp.id),
      {
        action: 'DELETE',
        module: 'Expenses',
        target: exp.code,
        detail: `Deleted expense "${exp.title}".`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Shop Expenses</h2>
          <p className="muted">Track ingredients, ice, packaging, utilities, and operating costs.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add Expense</button>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-coral">
          <div className="hero-kpi-label">TOTAL SPENT ({period.toUpperCase()})</div>
          <div className="hero-kpi-value">{fmtUsd(totalUsd)}</div>
          <div className="hero-kpi-sub">{fmtKhr(totalUsd)} · {filtered.length} entry(s)</div>
        </div>
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">AVERAGE EXPENSE</div>
          <div className="hero-kpi-value">{fmtUsd(avgUsd)}</div>
          <div className="hero-kpi-sub">{fmtKhr(avgUsd)} per record</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">LARGEST ITEM</div>
          <div className="hero-kpi-value">{fmtUsd(maxExpense?.amountUsd || 0)}</div>
          <div className="hero-kpi-sub">{maxExpense ? maxExpense.title : 'No data yet'}</div>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <span className="filter-label">Period:</span>
          <div className="filter-pills">
            {PERIOD_FILTERS.map((p) => (
              <button
                key={p}
                type="button"
                className={`filter-pill ${period === p ? 'active' : ''}`}
                onClick={() => setPeriod(p)}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="filter-search"
            placeholder="Search title, category, or supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code / Date</th>
                <th>Category &amp; Method</th>
                <th>Item &amp; Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((exp) => (
                <tr key={exp.id}>
                  <td>
                    <code>{exp.code}</code>
                    <div className="muted-sm">{exp.date}</div>
                  </td>
                  <td>
                    <div className="actions">
                      <span className="badge badge-info">{exp.category}</span>
                      <span className="badge badge-muted">{exp.paymentMethod}</span>
                    </div>
                    <div className="muted-sm" style={{ marginTop: 4 }}>{exp.supplier || 'Direct Purchase'}</div>
                  </td>
                  <td>
                    <strong>{exp.title}</strong>
                    <div className="muted-sm">
                      <strong>{fmtUsd(exp.amountUsd)}</strong> ({fmtKhr(exp.amountUsd)}) {exp.note ? `· ${exp.note}` : ''}
                    </div>
                  </td>
                  <td className="actions">
                    <button type="button" className="btn btn-sm" onClick={() => openEdit(exp)}>Edit</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(exp)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No expenses found for this period.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <h3>{editingId == null ? 'Add Expense' : 'Edit Expense'}</h3>
            <div className="form-grid">
              <label>
                Code
                <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
              <label>
                Date
                <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="full-width">
                Title
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Fresh Milk Cartons (12L)" />
              </label>
              <label>
                Category
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label>
                Payment Method
                <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                  <option value="cash">Cash</option>
                  <option value="aba_khqr">ABA KHQR</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="card">Card</option>
                </select>
              </label>
              <label>
                Amount (USD $)
                <input type="number" min="0.01" step="0.01" required value={form.amountUsd} onChange={(e) => setForm({ ...form, amountUsd: e.target.value })} />
                <span className="muted-sm">≈ {fmtKhr(form.amountUsd)}</span>
              </label>
              <label>
                Supplier
                <input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="Optional vendor" />
              </label>
              <label className="full-width">
                Note
                <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Optional detail..." />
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
