import { useState } from 'react'
import { apiRequest } from '../api.js'

const EMPTY_FORM = {
  sku: '',
  name: '',
  category: 'Coffee',
  price: '2.00',
  stock: '10',
  status: 'active',
}

export default function ProductsTab({ products, onRefresh, canWrite }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const filtered = products.filter((p) => {
    const term = search.trim().toLowerCase()
    const matchesSearch =
      !term ||
      p.sku.toLowerCase().includes(term) ||
      p.name.toLowerCase().includes(term) ||
      p.category.toLowerCase().includes(term)
    const matchesStatus = !statusFilter || p.status === statusFilter
    return matchesSearch && matchesStatus
  })

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setShowForm(true)
  }

  function openEdit(product) {
    setEditingId(product.id)
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      status: product.status,
    })
    setError('')
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    const payload = {
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      category: form.category.trim() || 'General',
      price: Number(form.price),
      stock: Number(form.stock),
      status: form.status,
    }
    try {
      if (editingId == null) {
        await apiRequest('/Products', { method: 'POST', body: JSON.stringify(payload) })
      } else {
        await apiRequest(`/Products/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) })
      }
      setShowForm(false)
      await onRefresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(product) {
    setError('')
    try {
      await apiRequest(`/Products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          sku: product.sku,
          name: product.name,
          category: product.category,
          price: product.price,
          stock: product.stock,
          status: product.status === 'active' ? 'inactive' : 'active',
        }),
      })
      await onRefresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete product ${product.sku} (${product.name})?`)) return
    setError('')
    try {
      await apiRequest(`/Products/${product.id}`, { method: 'DELETE' })
      await onRefresh()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Products Catalog</h2>
          <p className="muted">
            SKU, stock, and status directly drive AI filter constraints (<code>status = active</code> &amp; <code>stock &gt; 0</code>).
          </p>
        </div>
        {canWrite('product.create') && (
          <button className="btn btn-primary" onClick={openCreate}>
            + Add Product
          </button>
        )}
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search SKU, name, or category..."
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
              <th>SKU</th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td><code>{p.sku}</code></td>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>${Number(p.price).toFixed(2)}</td>
                <td>
                  <span className={p.stock > 0 ? 'badge badge-ok' : 'badge badge-warn'}>
                    {p.stock > 0 ? p.stock : '0 (Out)'}
                  </span>
                </td>
                <td>
                  <span className={p.status === 'active' ? 'badge badge-ok' : 'badge badge-muted'}>
                    {p.status}
                  </span>
                </td>
                <td className="actions">
                  {canWrite('product.update') && (
                    <>
                      <button className="btn btn-sm" onClick={() => openEdit(p)}>Edit</button>
                      <button className="btn btn-sm" onClick={() => handleToggleStatus(p)}>
                        {p.status === 'active' ? 'Disable' : 'Enable'}
                      </button>
                    </>
                  )}
                  {canWrite('product.delete') && (
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p)}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-cell">No products match your filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
            <h3>{editingId == null ? 'Create Product' : 'Edit Product'}</h3>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-grid">
              <label>
                SKU
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="CF-004"
                />
              </label>
              <label>
                Name
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Cappuccino"
                />
              </label>
              <label>
                Category
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Coffee"
                />
              </label>
              <label>
                Price ($)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label>
                Stock
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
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
