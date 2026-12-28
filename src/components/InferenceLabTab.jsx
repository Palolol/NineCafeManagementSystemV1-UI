import { useState } from 'react'
import { apiRequest } from '../api.js'

const MODES = [
  { id: 'single-level', label: 'Single-Level (POS)' },
  { id: 'forward-chain', label: 'Forward Chaining' },
  { id: 'backward-chain', label: 'Backward Chaining' },
]

export default function InferenceLabTab({ products }) {
  const [cartSkus, setCartSkus] = useState(['CF-001'])
  const [mode, setMode] = useState('single-level')
  const [maxDepth, setMaxDepth] = useState(5)
  const [goalSku, setGoalSku] = useState('AD-001')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function toggleCartSku(sku) {
    setCartSkus((prev) =>
      prev.includes(sku) ? prev.filter((item) => item !== sku) : [...prev, sku]
    )
  }

  async function runInference() {
    setError('')
    setLoading(true)
    try {
      let data
      if (mode === 'single-level') {
        data = await apiRequest('/recommendations/evaluate', {
          method: 'POST',
          body: JSON.stringify({ cartSkus }),
        })
      } else if (mode === 'forward-chain') {
        data = await apiRequest('/recommendations/forward-chain', {
          method: 'POST',
          body: JSON.stringify({ cartSkus, maxDepth: Number(maxDepth) || 5 }),
        })
      } else {
        data = await apiRequest('/recommendations/backward-chain', {
          method: 'POST',
          body: JSON.stringify({ cartSkus, goalSku, maxDepth: Number(maxDepth) || 5 }),
        })
      }
      setResult(data)
    } catch (err) {
      setError(err.message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="lab-grid">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>1. POS Cart (Initial Facts)</h2>
            <p className="muted">Click products to toggle them in the cart working memory.</p>
          </div>
          <button className="btn btn-sm" onClick={() => setCartSkus([])}>Clear Cart</button>
        </div>

        <div className="product-grid">
          {products.map((p) => {
            const inCart = cartSkus.includes(p.sku)
            return (
              <button
                key={p.sku}
                type="button"
                className={`product-card ${inCart ? 'in-cart' : ''}`}
                onClick={() => toggleCartSku(p.sku)}
              >
                <div className="product-card-top">
                  <code>{p.sku}</code>
                  <span className="price">${Number(p.price).toFixed(2)}</span>
                </div>
                <div className="product-name">{p.name}</div>
                <div className="product-meta">
                  <span>{p.category}</span>
                  <span className={p.stock > 0 && p.status === 'active' ? 'meta-ok' : 'meta-warn'}>
                    {p.status !== 'active' ? 'inactive' : p.stock <= 0 ? 'out of stock' : `stock ${p.stock}`}
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        <div className="cart-summary">
          <strong>Facts in Cart ({cartSkus.length}):</strong>{' '}
          {cartSkus.length > 0 ? cartSkus.map((sku) => <code key={sku} className="chip">{sku}</code>) : <span className="muted">Empty</span>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>2. Inference Engine Control</h2>
            <p className="muted">Compare Single-Level POS matching, Forward Chaining, and Backward Chaining.</p>
          </div>
        </div>

        <div className="mode-tabs">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mode-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => {
                setMode(m.id)
                setResult(null)
                setError('')
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="control-row">
          {mode !== 'single-level' && (
            <label>
              Max Depth
              <input
                type="number"
                min="1"
                max="10"
                value={maxDepth}
                onChange={(e) => setMaxDepth(e.target.value)}
              />
            </label>
          )}
          {mode === 'backward-chain' && (
            <label className="grow">
              Goal SKU to Prove
              <select value={goalSku} onChange={(e) => setGoalSku(e.target.value)}>
                {products.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.sku} — {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="btn btn-primary" onClick={runInference} disabled={loading}>
            {loading ? 'Running...' : 'Run Inference'}
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {result && (
          <div className="result-box">
            <div className={`alert ${result.abstained ? 'alert-warn' : 'alert-ok'}`}>
              <strong>{result.abstained ? 'ABSTAINED' : result.mode === 'backward-chaining' ? 'PROVEN' : 'MATCHED'}:</strong>{' '}
              {result.explanation}
            </div>

            {result.mode === 'single-level' && (
              <>
                {result.recommendation && (
                  <div className="winner-card">
                    <div className="winner-header">
                      <span className="badge badge-ok">Top Recommendation</span>
                      <code>{result.recommendation.ruleCode}</code>
                      <span className="badge badge-info">Priority {result.recommendation.priority}</span>
                    </div>
                    <h3>
                      {result.recommendation.targetProductName} (<code>{result.recommendation.targetSku}</code>)
                    </h3>
                    <p>{result.recommendation.reason}</p>
                    <p className="muted-sm">
                      Triggered by <code>{result.recommendation.triggerSku}</code> · Price ${Number(result.recommendation.targetPrice).toFixed(2)} · Stock {result.recommendation.targetStock}
                    </p>
                  </div>
                )}

                {result.trace?.length > 0 && (
                  <TraceTable
                    title="Evaluation & Conflict Resolution Trace"
                    rows={result.trace}
                  />
                )}
              </>
            )}

            {result.mode === 'forward-chaining' && (
              <>
                <div className="memory-row">
                  <strong>Final Working Memory:</strong>{' '}
                  {result.finalWorkingMemory.map((sku) => (
                    <code key={sku} className={`chip ${result.initialFacts.includes(sku) ? '' : 'chip-derived'}`}>
                      {sku}
                    </code>
                  ))}
                </div>

                {result.firingSteps?.length > 0 && (
                  <div className="trace-block">
                    <h4>Rule Firing Steps (Multi-Hop)</h4>
                    <table>
                      <thead>
                        <tr>
                          <th>Step</th>
                          <th>Hop</th>
                          <th>Rule</th>
                          <th>Derivation</th>
                          <th>Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.firingSteps.map((s) => (
                          <tr key={s.step}>
                            <td>{s.step}</td>
                            <td>Depth {s.depth}</td>
                            <td><code>{s.ruleCode}</code> (P{s.priority})</td>
                            <td><code>{s.triggerSku}</code> → <code>{s.targetSku}</code> ({s.targetProductName})</td>
                            <td>{s.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {result.skippedRules?.length > 0 && (
                  <TraceTable title="Filtered / Skipped Rules" rows={result.skippedRules} />
                )}
              </>
            )}

            {result.mode === 'backward-chaining' && (
              <>
                {result.proofChain?.length > 0 && (
                  <div className="trace-block">
                    <h4>Proof Chain (Base Fact → Goal)</h4>
                    <table>
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Rule</th>
                          <th>Step</th>
                          <th>Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.proofChain.map((s) => (
                          <tr key={s.order}>
                            <td>{s.order}</td>
                            <td><code>{s.ruleCode}</code> (P{s.priority})</td>
                            <td>
                              <code>{s.triggerSku}</code> ({s.triggerProductName}) → <code>{s.targetSku}</code> ({s.targetProductName})
                            </td>
                            <td>{s.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {result.trace?.length > 0 && (
                  <div className="trace-block">
                    <h4>Goal Search Trace</h4>
                    <table>
                      <thead>
                        <tr>
                          <th>Depth</th>
                          <th>Goal</th>
                          <th>Rule</th>
                          <th>Status</th>
                          <th>Message</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.trace.map((t, idx) => (
                          <tr key={idx}>
                            <td>{t.depth}</td>
                            <td><code>{t.goalSku}</code></td>
                            <td>{t.ruleCode ? <code>{t.ruleCode}</code> : '—'}</td>
                            <td><span className="badge badge-muted">{t.status}</span></td>
                            <td>{t.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function TraceTable({ title, rows }) {
  return (
    <div className="trace-block">
      <h4>{title}</h4>
      <table>
        <thead>
          <tr>
            <th>Rule</th>
            <th>IF → THEN</th>
            <th>Priority</th>
            <th>Outcome</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.ruleCode}-${i}`}>
              <td><code>{r.ruleCode}</code></td>
              <td><code>{r.triggerSku}</code> → <code>{r.targetSku}</code></td>
              <td>{r.priority}</td>
              <td>
                <span className={r.outcome === 'selected' ? 'badge badge-ok' : r.outcome === 'candidate' ? 'badge badge-info' : 'badge badge-muted'}>
                  {r.outcome}
                </span>
              </td>
              <td>{r.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
