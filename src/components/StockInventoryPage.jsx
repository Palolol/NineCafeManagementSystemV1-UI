import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'
import { EXCHANGE_RATE, todayIso } from '../mockData.js'

const STATUS_FILTERS = ['all', 'in-stock', 'low-stock', 'out-of-stock']
const INV_CATEGORIES = ['Coffee Beans', 'Dairy & Milk', 'Tea & Powder', 'Syrups', 'Packaging', 'Ice Supply', 'Bakery Stock', 'Kitchen Fresh', 'Other']

function getStockStatus(item) {
  const qty = Number(item.quantity || 0)
  const reorder = Number(item.reorderLevel || 0)
  if (qty <= 0) return 'out-of-stock'
  if (qty <= reorder) return 'low-stock'
  return 'in-stock'
}

function fmtUsd(val) {
  return `$${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtKhr(usd) {
  return `${Math.round((Number(usd) || 0) * EXCHANGE_RATE).toLocaleString('en-US')} ៛`
}

export default function StockInventoryPage({ inventory = [], suppliers = [], onStoreUpdate }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [showItemModal, setShowItemModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [adjustItem, setAdjustItem] = useState(null)
  const [adjustDelta, setAdjustDelta] = useState('10')
  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: 'Coffee Beans',
    unit: 'kg',
    quantity: '10',
    reorderLevel: '5',
    unitCostUsd: '5.00',
    supplier: '',
  })

  const lowCount = inventory.filter((i) => getStockStatus(i) === 'low-stock').length
  const outCount = inventory.filter((i) => getStockStatus(i) === 'out-of-stock').length
  const totalValueUsd = inventory.reduce(
    (sum, i) => sum + Number(i.quantity || 0) * Number(i.unitCostUsd || 0),
    0
  )

  const filtered = inventory.filter((i) => {
    const status = getStockStatus(i)
    const matchesStatus = statusFilter === 'all' || status === statusFilter
    const matchesCat = categoryFilter === 'All' || i.category === categoryFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      i.sku.toLowerCase().includes(q) ||
      i.name.toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q) ||
      (i.supplier || '').toLowerCase().includes(q)
    return matchesStatus && matchesCat && matchesSearch
  })

  function openCreate() {
    setEditingId(null)
    setForm({
      sku: `INV-${String(nextId(inventory)).padStart(3, '0')}`,
      name: '',
      category: 'Coffee Beans',
      unit: 'kg',
      quantity: '10',
      reorderLevel: '5',
      unitCostUsd: '5.00',
      supplier: suppliers[0]?.name || '',
    })
    setShowItemModal(true)
  }

  function openEdit(item) {
    setEditingId(item.id)
    setForm({
      sku: item.sku,
      name: item.name,
      category: item.category,
      unit: item.unit,
      quantity: String(item.quantity),
      reorderLevel: String(item.reorderLevel),
      unitCostUsd: String(item.unitCostUsd),
      supplier: item.supplier || '',
    })
    setShowItemModal(true)
  }

  function handleSaveItem(e) {
    e.preventDefault()
    const sku = form.sku.trim().toUpperCase()
    const quantity = Math.max(0, Number(form.quantity) || 0)
    const reorderLevel = Math.max(0, Number(form.reorderLevel) || 0)
    const unitCostUsd = Math.max(0, Math.round((Number(form.unitCostUsd) || 0) * 100) / 100)

    const nextStore = updateStoreSection(
      'inventory',
      (prev) => {
        if (editingId == null) {
          return [
            {
              id: nextId(prev),
              sku,
              name: form.name.trim(),
              category: form.category,
              unit: form.unit.trim() || 'pcs',
              quantity,
              reorderLevel,
              unitCostUsd,
              supplier: form.supplier.trim(),
              lastRestocked: todayIso(),
            },
            ...prev,
          ]
        }
        return prev.map((x) =>
          x.id === editingId
            ? { ...x, sku, name: form.name.trim(), category: form.category, unit: form.unit.trim(), quantity, reorderLevel, unitCostUsd, supplier: form.supplier.trim() }
            : x
        )
      },
      {
        action: editingId == null ? 'CREATE' : 'UPDATE',
        module: 'Inventory',
        target: sku,
        detail: `${editingId == null ? 'Added' : 'Updated'} stock item ${form.name.trim()} (${quantity} ${form.unit}).`,
      }
    )
    onStoreUpdate(nextStore)
    setShowItemModal(false)
  }

  function handleAdjustStock(item, delta, reason) {
    const nextQty = Math.max(0, Number(item.quantity || 0) + Number(delta || 0))
    const nextStore = updateStoreSection(
      'inventory',
      (prev) =>
        prev.map((x) =>
          x.id === item.id
            ? {
                ...x,
                quantity: nextQty,
                lastRestocked: delta > 0 ? todayIso() : x.lastRestocked,
              }
            : x
        ),
      {
        action: 'UPDATE',
        module: 'Inventory',
        target: item.sku,
        detail: `${reason || (delta >= 0 ? 'Restocked' : 'Used')} ${Math.abs(delta)} ${item.unit} of ${item.name} → ${nextQty} ${item.unit}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  function handleRestockSubmit(e) {
    e.preventDefault()
    if (!adjustItem) return
    const delta = Number(adjustDelta) || 0
    if (delta === 0) return
    handleAdjustStock(adjustItem, delta, delta > 0 ? 'Restocked' : 'Deducted')
    setAdjustItem(null)
  }

  function handleDelete(item) {
    if (!window.confirm(`Delete inventory item ${item.name} (${item.sku})?`)) return
    const nextStore = updateStoreSection(
      'inventory',
      (prev) => prev.filter((x) => x.id !== item.id),
      {
        action: 'DELETE',
        module: 'Inventory',
        target: item.sku,
        detail: `Deleted stock item ${item.name}.`,
      }
    )
    onStoreUpdate(nextStore)
  }

  return (
    <section className="page-stack">
      <div className="section-heading-row">
        <div>
          <h2>Stock &amp; Inventory</h2>
          <p className="muted">Track coffee beans, dairy, syrups, packaging, bakery stock, and reorder alerts.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add Stock Item</button>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">INVENTORY VALUE</div>
          <div className="hero-kpi-value">{fmtUsd(totalValueUsd)}</div>
          <div className="hero-kpi-sub">{fmtKhr(totalValueUsd)} · {inventory.length} SKU(s)</div>
        </div>
        <div className="hero-kpi hero-kpi-coral">
          <div className="hero-kpi-label">LOW / OUT OF STOCK</div>
          <div className="hero-kpi-value">{lowCount + outCount}</div>
          <div className="hero-kpi-sub">{outCount} out of stock · {lowCount} low stock</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">HEALTHY STOCK</div>
          <div className="hero-kpi-value">{inventory.length - lowCount - outCount}</div>
          <div className="hero-kpi-sub">Above reorder level</div>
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
                {s === 'all' ? 'All' : s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </button>
            ))}
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All Categories</option>
            {INV_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            type="search"
            className="filter-search"
            placeholder="Search SKU, item, or supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU / Last Restock</th>
                <th>Item &amp; Status</th>
                <th>Stock Level &amp; Value</th>
                <th>Quick Adjust / Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const status = getStockStatus(item)
                const value = Number(item.quantity || 0) * Number(item.unitCostUsd || 0)
                const ratio = Math.min(100, Math.round((Number(item.quantity || 0) / Math.max(1, Number(item.reorderLevel || 1) * 2)) * 100))
                return (
                  <tr key={item.id}>
                    <td>
                      <code>{item.sku}</code>
                      <div className="muted-sm">Restocked {item.lastRestocked}</div>
                    </td>
                    <td>
                      <div><strong>{item.name}</strong></div>
                      <div className="actions" style={{ marginTop: 4 }}>
                        <span className="badge badge-info">{item.category}</span>
                        <span
                          className={
                            status === 'out-of-stock'
                              ? 'badge badge-danger'
                              : status === 'low-stock'
                              ? 'badge badge-warn'
                              : 'badge badge-ok'
                          }
                        >
                          {status}
                        </span>
                      </div>
                    </td>
                    <td style={{ minWidth: 210 }}>
                      <div>
                        <strong>{item.quantity} {item.unit}</strong>{' '}
                        <span className="muted-sm">/ reorder at {item.reorderLevel} {item.unit}</span>
                      </div>
                      <div className="stock-bar-track">
                        <div
                          className={`stock-bar-fill ${status}`}
                          style={{ width: `${Math.max(4, ratio)}%` }}
                        />
                      </div>
                      <div className="muted-sm">
                        Cost {fmtUsd(item.unitCostUsd)}/{item.unit} · Value <strong>{fmtUsd(value)}</strong> · {item.supplier || '—'}
                      </div>
                    </td>
                    <td className="actions">
                      <button type="button" className="btn btn-sm" onClick={() => handleAdjustStock(item, -1, 'Used')}>−1</button>
                      <button type="button" className="btn btn-sm btn-soft-primary" onClick={() => handleAdjustStock(item, 5, 'Restocked')}>+5</button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setAdjustItem(item)
                          setAdjustDelta('10')
                        }}
                      >
                        Restock
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => openEdit(item)}>Edit</button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(item)}>Delete</button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No inventory items match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {adjustItem && (
        <div className="modal-backdrop" onClick={() => setAdjustItem(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleRestockSubmit}>
            <h3>Adjust Stock — {adjustItem.name}</h3>
            <p className="muted">
              Current quantity: <strong>{adjustItem.quantity} {adjustItem.unit}</strong> (use negative number to deduct).
            </p>
            <div className="form-grid" style={{ marginTop: 12 }}>
              <label className="full-width">
                Adjustment Amount ({adjustItem.unit})
                <input
                  type="number"
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                />
                <span className="muted-sm">
                  New stock will be: <strong>{Math.max(0, Number(adjustItem.quantity) + (Number(adjustDelta) || 0))} {adjustItem.unit}</strong>
                </span>
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setAdjustItem(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Apply Adjustment</button>
            </div>
          </form>
        </div>
      )}

      {showItemModal && (
        <div className="modal-backdrop" onClick={() => setShowItemModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveItem}>
            <h3>{editingId == null ? 'Add Stock Item' : 'Edit Stock Item'}</h3>
            <div className="form-grid">
              <label>
                SKU
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              </label>
              <label>
                Category
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {INV_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="full-width">
                Item Name
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Barista Oat Milk" />
              </label>
              <label>
                Current Quantity
                <input type="number" min="0" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </label>
              <label>
                Unit (kg, L, pack, pcs)
                <input required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </label>
              <label>
                Reorder Level
                <input type="number" min="0" required value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} />
              </label>
              <label>
                Unit Cost (USD $)
                <input type="number" min="0" step="0.01" required value={form.unitCostUsd} onChange={(e) => setForm({ ...form, unitCostUsd: e.target.value })} />
              </label>
              <label className="full-width">
                Supplier
                <input list="inv-suppliers" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="Supplier name..." />
                <datalist id="inv-suppliers">
                  {suppliers.map((s) => <option key={s.id} value={s.name} />)}
                </datalist>
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowItemModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
