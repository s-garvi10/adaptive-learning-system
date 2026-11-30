import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, Lock, Mail, ArrowLeft } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { api } from '../api/client'
import './pages.css'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@eduadapt.ai')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.adminLogin(email.trim(), password)
      localStorage.setItem('eduadapt_admin_token', res.token)
      localStorage.setItem('eduadapt_admin_user', JSON.stringify(res.admin))
      navigate('/admin-portal')
    } catch (err) {
      setError(err.message || 'Invalid admin credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'var(--bg-primary)' }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        <div style={{ marginBottom: '16px' }}>
          <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <ArrowLeft size={14} /> Back to Student App
          </Link>
        </div>

        <BentoCard>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div className="kpi-card__icon" style={{ width: 40, height: 40 }}>
                <ShieldCheck size={20} />
              </div>
              <div>
                <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Admin Login</h1>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Access all student progress & send guidance</p>
              </div>
            </div>
            <Badge variant="red">Mentor Portal</Badge>
          </div>

          {error && <div className="status-banner status-banner--error">{error}</div>}

          <form onSubmit={handleSubmit} className="list-stack">
            <div className="form-group">
              <label className="form-label">Admin Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  className="input-field"
                  style={{ paddingLeft: '36px' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="password"
                  className="input-field"
                  style={{ paddingLeft: '36px' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'rgba(37, 124, 255, 0.08)', border: '1px solid rgba(37, 124, 255, 0.2)', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <strong>Demo Admin Credentials:</strong><br />
              Email: <code>admin@eduadapt.ai</code> · Password: <code>admin123</code>
            </div>

            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In to Admin Portal'}
            </Button>
          </form>
        </BentoCard>
      </div>
    </div>
  )
}
