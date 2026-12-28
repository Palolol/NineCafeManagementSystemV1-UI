import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'
import { todayIso } from '../mockData.js'

const STATUS_FILTERS = ['all', 'active', 'inactive']

function fmtUsd(val) {
  return `$${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function SuppliersPage({ suppliers = [], onStoreUpdate }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'Coffee Beans',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    balanceUsd: '0',
    status: 'active',
  })

  const activeCount = suppliers.filter((s) => s.status === 'active').length
  const totalBalance = suppliers.reduce((sum, s) => sum + Number(s.balanceUsd || 0), 0)

  const filtered = suppliers.filter((s) => {
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      s.code.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      (s.contactPerson || '').toLowerCase().includes(q)
    return matchesStatus && matchesSearch
  })

  function openCreate() {
    setEditingId(null)
    setForm({
      code: `SUP-${String(nextId(suppliers)).padStart(3, '0')}`,
      name: '',
      category: 'Coffee Beans',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      balanceUsd: '0',
      status: 'active',
    })
    setShowModal(true)
  }

  function openEdit(sup) {
    setEditingId(sup.id)
    setForm({
      code: sup.code,
      name: sup.name,
      category: sup.category,
      contactPerson: sup.contactPerson,
      phone: sup.phone,
      email: sup.email,
      address: sup.address,
      balanceUsd: String(sup.balanceUsd),
      status: sup.status,
    })
    setShowModal(true)
  }

  function handleSave(e) {
    e.preventDefault()
    const code = form.code.trim().toUpperCase()
    const balanceUsd = Math.max(0, Math.round((Number(form.balanceUsd) || 0) * 100) / 100)
    const nextStore = updateStoreSection(
      'suppliers',
      (prev) => {
        if (editingId == null) {
          return [{ id: nextId(prev), ...form, code, balanceUsd, lastOrder: todayIso() }, ...prev]
        }
        return prev.map((x) => (x.id === editingId ? { ...x, ...form, code, balanceUsd } : x))
      },
      {
        action: editingId == null ? 'CREATE' : 'UPDATE',
        module: 'Suppliers',
        target: code,
        detail: `${editingId == null ? 'Added' : 'Updated'} supplier ${form.name.trim()}.`,
      }
    )
    onStoreUpdate(nextStore)
    setShowModal(false)
  }

  function handleDelete(sup) {
    if (!window.confirm(`Delete supplier ${sup.name}?`)) return
    const nextStore = updateStoreSection(
      'suppliers',
      (prev) => prev.filter((x) => x.id !== sup.id),
      {
        action: 'DELETE',
        module: 'Suppliers',
        target: sup.code,
        detail: `Removed supplier ${sup.name}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Suppliers Directory</h2>
          <p className="muted">Manage coffee roasters, dairy vendors, packaging, and unpaid vendor balances.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add Supplier</button>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">TOTAL SUPPLIERS</div>
          <div className="hero-kpi-value">{suppliers.length}</div>
          <div className="hero-kpi-sub">{activeCount} active partner(s)</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">ACTIVE VENDORS</div>
          <div className="hero-kpi-value">{activeCount}</div>
          <div className="hero-kpi-sub">Ready for restock orders</div>
        </div>
        <div className="hero-kpi hero-kpi-coral">
          <div className="hero-kpi-label">OPEN BALANCE DUE</div>
          <div className="hero-kpi-value">{fmtUsd(totalBalance)}</div>
          <div className="hero-kpi-sub">Payable to suppliers</div>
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
            placeholder="Search supplier name, category, or contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code / Last Order</th>
                <th>Supplier &amp; Status</th>
                <th>Contact &amp; Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>
                    <code>{s.code}</code>
                    <div className="muted-sm">Last order {s.lastOrder}</div>
                  </td>
                  <td>
                    <div className="person-cell">
                      <span className="avatar avatar-blue">{s.name.slice(0, 2).toUpperCase()}</span>
                      <div>
                        <strong>{s.name}</strong>
                        <div className="muted-sm">{s.category}</div>
                      </div>
                      <span className={s.status === 'active' ? 'badge badge-ok' : 'badge badge-muted'}>
                        {s.status}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div>{s.contactPerson} · {s.phone}</div>
                    <div className="muted-sm">
                      {s.address} · Balance: <strong>{fmtUsd(s.balanceUsd)}</strong>
                    </div>
                  </td>
                  <td className="actions">
                    <button type="button" className="btn btn-sm" onClick={() => openEdit(s)}>Edit</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(s)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No suppliers match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <h3>{editingId == null ? 'Add Supplier' : 'Edit Supplier'}</h3>
            <div className="form-grid">
              <label>
                Code
                <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
              <label>
                Status
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </label>
              <label>
                Supplier Name
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label>
                Category
                <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </label>
              <label>
                Contact Person
                <input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
              </label>
              <label>
                Phone
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </label>
              <label>
                Email
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </label>
              <label>
                Open Balance ($)
                <input type="number" min="0" step="0.01" value={form.balanceUsd} onChange={(e) => setForm({ ...form, balanceUsd: e.target.value })} />
              </label>
              <label className="full-width">
                Address
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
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
