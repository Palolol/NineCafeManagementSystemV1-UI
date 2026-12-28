import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'
import { EXCHANGE_RATE, todayIso } from '../mockData.js'

const STATUS_FILTERS = ['all', 'unpaid', 'partial', 'paid']

const STATUS_BADGE = {
  unpaid: 'badge-danger',
  partial: 'badge-warn',
  paid: 'badge-ok',
}

function fmtKhr(val) {
  return `${Math.round(Number(val) || 0).toLocaleString('en-US')} ៛`
}

function fmtUsd(khr) {
  return `$${((Number(khr) || 0) / EXCHANGE_RATE).toFixed(2)}`
}

export default function DebtsPage({ debts = [], onStoreUpdate }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    code: '',
    customerName: '',
    phone: '',
    description: '',
    totalKhr: '',
    paidKhr: '0',
    dueDate: todayIso(),
  })

  const totalDebtKhr = debts.reduce((s, d) => s + Number(d.totalKhr || 0), 0)
  const totalPaidKhr = debts.reduce((s, d) => s + Number(d.paidKhr || 0), 0)
  const remainingKhr = Math.max(0, totalDebtKhr - totalPaidKhr)
  const unpaidCount = debts.filter((d) => d.status !== 'paid').length

  const filtered = debts.filter((d) => {
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      d.code.toLowerCase().includes(q) ||
      d.customerName.toLowerCase().includes(q) ||
      (d.description || '').toLowerCase().includes(q) ||
      (d.phone || '').includes(q)
    return matchesStatus && matchesSearch
  })

  function openCreate() {
    setEditingId(null)
    setForm({
      code: `DBT-${String(nextId(debts)).padStart(3, '0')}`,
      customerName: '',
      phone: '',
      description: '',
      totalKhr: '',
      paidKhr: '0',
      dueDate: todayIso(),
    })
    setShowModal(true)
  }

  function openEdit(debt) {
    setEditingId(debt.id)
    setForm({
      code: debt.code,
      customerName: debt.customerName,
      phone: debt.phone,
      description: debt.description,
      totalKhr: String(debt.totalKhr),
      paidKhr: String(debt.paidKhr),
      dueDate: debt.dueDate,
    })
    setShowModal(true)
  }

  function deriveStatus(total, paid) {
    if (paid >= total && total > 0) return 'paid'
    if (paid > 0) return 'partial'
    return 'unpaid'
  }

  function handleSave(e) {
    e.preventDefault()
    const totalKhr = Math.max(0, Math.round(Number(form.totalKhr) || 0))
    const paidKhr = Math.min(totalKhr, Math.max(0, Math.round(Number(form.paidKhr) || 0)))
    const status = deriveStatus(totalKhr, paidKhr)
    const code = form.code.trim().toUpperCase()

    const nextStore = updateStoreSection(
      'debts',
      (prev) => {
        if (editingId == null) {
          return [
            {
              id: nextId(prev),
              code,
              customerName: form.customerName.trim(),
              phone: form.phone.trim(),
              description: form.description.trim(),
              totalKhr,
              paidKhr,
              dueDate: form.dueDate,
              status,
              createdAt: todayIso(),
            },
            ...prev,
          ]
        }
        return prev.map((d) =>
          d.id === editingId
            ? {
                ...d,
                code,
                customerName: form.customerName.trim(),
                phone: form.phone.trim(),
                description: form.description.trim(),
                totalKhr,
                paidKhr,
                dueDate: form.dueDate,
                status,
              }
            : d
        )
      },
      {
        action: editingId == null ? 'CREATE' : 'UPDATE',
        module: 'Debts',
        target: code,
        detail: `${editingId == null ? 'Created' : 'Updated'} debt for ${form.customerName.trim()} (${fmtKhr(totalKhr)}).`,
      }
    )
    onStoreUpdate(nextStore)
    setShowModal(false)
  }

  function handleMarkPaid(debt) {
    const nextStore = updateStoreSection(
      'debts',
      (prev) =>
        prev.map((d) =>
          d.id === debt.id ? { ...d, paidKhr: d.totalKhr, status: 'paid' } : d
        ),
      {
        action: 'UPDATE',
        module: 'Debts',
        target: debt.code,
        detail: `Marked ${debt.customerName}'s balance (${fmtKhr(debt.totalKhr)}) as paid.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  function handleDelete(debt) {
    if (!window.confirm(`Delete debt ${debt.code} (${debt.customerName})?`)) return
    const nextStore = updateStoreSection(
      'debts',
      (prev) => prev.filter((d) => d.id !== debt.id),
      {
        action: 'DELETE',
        module: 'Debts',
        target: debt.code,
        detail: `Deleted debt record for ${debt.customerName}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Customer &amp; Staff Debts</h2>
          <p className="muted">Track credit tabs, partial payments, and due dates across Nine Café.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add Debt</button>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-coral">
          <div className="hero-kpi-label">OUTSTANDING BALANCE</div>
          <div className="hero-kpi-value">{fmtKhr(remainingKhr)}</div>
          <div className="hero-kpi-sub">{fmtUsd(remainingKhr)} · {unpaidCount} open tab(s)</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">COLLECTED / PAID</div>
          <div className="hero-kpi-value">{fmtKhr(totalPaidKhr)}</div>
          <div className="hero-kpi-sub">{fmtUsd(totalPaidKhr)} received</div>
        </div>
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">TOTAL ISSUED</div>
          <div className="hero-kpi-value">{fmtKhr(totalDebtKhr)}</div>
          <div className="hero-kpi-sub">{debts.length} total record(s)</div>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <span className="filter-label">Status:</span>
          <div className="filter-pills">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                type="button"
                className={`filter-pill ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="filter-search"
            placeholder="Search customer, code, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code / Due Date</th>
                <th>Customer &amp; Status</th>
                <th>Description &amp; Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const remain = Math.max(0, Number(d.totalKhr) - Number(d.paidKhr))
                return (
                  <tr key={d.id}>
                    <td>
                      <code>{d.code}</code>
                      <div className="muted-sm">Due {d.dueDate}</div>
                    </td>
                    <td>
                      <div className="person-cell">
                        <span className="avatar avatar-coral">{d.customerName.slice(0, 2).toUpperCase()}</span>
                        <div>
                          <strong>{d.customerName}</strong>
                          <div className="muted-sm">{d.phone || '—'}</div>
                        </div>
                        <span className={`badge ${STATUS_BADGE[d.status] || 'badge-muted'}`}>{d.status}</span>
                      </div>
                    </td>
                    <td>
                      <div>{d.description}</div>
                      <div className="muted-sm">
                        Total {fmtKhr(d.totalKhr)} · Paid {fmtKhr(d.paidKhr)} · Remaining <strong>{fmtKhr(remain)}</strong>
                      </div>
                    </td>
                    <td className="actions">
                      {d.status !== 'paid' && (
                        <button type="button" className="btn btn-sm btn-soft-primary" onClick={() => handleMarkPaid(d)}>
                          Mark Paid
                        </button>
                      )}
                      <button type="button" className="btn btn-sm" onClick={() => openEdit(d)}>Edit</button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(d)}>Delete</button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No debt records match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <h3>{editingId == null ? 'Add Debt Record' : 'Edit Debt Record'}</h3>
            <div className="form-grid">
              <label>
                Code
                <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
              <label>
                Due Date
                <input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </label>
              <label>
                Customer Name
                <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Sok Dara" />
              </label>
              <label>
                Phone
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="012 345 678" />
              </label>
              <label>
                Total Amount (៛)
                <input type="number" min="0" step="500" required value={form.totalKhr} onChange={(e) => setForm({ ...form, totalKhr: e.target.value })} />
              </label>
              <label>
                Paid Amount (៛)
                <input type="number" min="0" step="500" required value={form.paidKhr} onChange={(e) => setForm({ ...form, paidKhr: e.target.value })} />
              </label>
              <label className="full-width">
                Description
                <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Morning iced latte tab..." />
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
