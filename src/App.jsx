import { useCallback, useEffect, useState } from 'react'
import { apiRequest, clearSession, getSession, resetDemoData, saveSession } from './api.js'
import AccountingTab from './components/AccountingTab.jsx'
import InferenceLabTab from './components/InferenceLabTab.jsx'
import ProductsTab from './components/ProductsTab.jsx'
import RulesTab from './components/RulesTab.jsx'

export default function App() {
  const [session, setSession] = useState(() => getSession())
  const [tab, setTab] = useState('lab')
  const [products, setProducts] = useState([])
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetVersion, setResetVersion] = useState(0)

  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('Abcd1234%')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const canWrite = useCallback(
    (perm) => {
      if (!session?.user) return false
      if (session.user.role === 'Admin') return true
      return session.user.permissions.includes(perm)
    },
    [session]
  )

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [productsData, rulesData] = await Promise.all([
        apiRequest('/Products'),
        apiRequest('/recommendation-rules'),
      ])
      setProducts(productsData || [])
      setRules(rulesData || [])
    } catch (err) {
      if (err.status === 401) {
        clearSession()
        setSession(null)
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (session) {
      loadData()
    }
  }, [session, loadData])

  async function handleLogin(e) {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      saveSession(data)
      setSession(getSession())
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch {
      // Clear local session even if logout fails
    }
    clearSession()
    setSession(null)
    setProducts([])
    setRules([])
  }

  async function handleResetDemo() {
    if (!window.confirm('Reset all products, rules, and accounting entries back to default demo data?')) {
      return
    }
    resetDemoData()
    setResetVersion((v) => v + 1)
    await loadData()
  }

  if (!session) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>NineCafe AI Recommendation</h1>
          <p className="muted">Sign in to manage Products, Rules, and test Single-Level, Forward &amp; Backward Chaining.</p>
          {loginError && <div className="alert alert-error">{loginError}</div>}
          <label>
            Username
            <input required value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label>
            Password
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={loggingIn}>
            {loggingIn ? 'Signing in...' : 'Sign In'}
          </button>
          <p className="muted-sm">
            Static UI/UX demo (no backend, saved in browser): <code>admin</code> / <code>Abcd1234%</code>
          </p>
        </form>
      </main>
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>NineCafe Knowledge-Based Recommendation System</h1>
          <p className="muted-sm">Single-Level POS · Forward Chaining · Backward Chaining · UI/UX Demo</p>
        </div>
        <div className="topbar-right">
          <span className="user-pill">
            {session.user.fullName} ({session.user.role})
          </span>
          <button className="btn btn-sm" onClick={handleResetDemo}>
            Reset Demo
          </button>
          <button className="btn btn-sm" onClick={loadData} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <button className="btn btn-sm" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <nav className="nav-tabs">
        <button className={tab === 'lab' ? 'tab active' : 'tab'} onClick={() => setTab('lab')}>
          POS &amp; AI Inference Lab
        </button>
        <button className={tab === 'rules' ? 'tab active' : 'tab'} onClick={() => setTab('rules')}>
          Rules ({rules.length})
        </button>
        <button className={tab === 'products' ? 'tab active' : 'tab'} onClick={() => setTab('products')}>
          Products ({products.length})
        </button>
        <button className={tab === 'accounting' ? 'tab active' : 'tab'} onClick={() => setTab('accounting')}>
          Accounting &amp; Report
        </button>
      </nav>

      {error && <div className="alert alert-error">{error}</div>}

      <main className="content">
        {tab === 'lab' && <InferenceLabTab products={products} />}
        {tab === 'rules' && (
          <RulesTab rules={rules} products={products} onRefresh={loadData} canWrite={canWrite} />
        )}
        {tab === 'products' && (
          <ProductsTab products={products} onRefresh={loadData} canWrite={canWrite} />
        )}
        {tab === 'accounting' && <AccountingTab key={resetVersion} canWrite={canWrite} />}
      </main>
    </div>
  )
}
