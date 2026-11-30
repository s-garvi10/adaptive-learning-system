import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, ShieldCheck, Lock, Mail } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { api } from '../api/client'
import './pages.css'

export default function Login({ defaultRole = 'student' }) {
  const navigate = useNavigate()
  const [role, setRole] = useState(defaultRole)
  const [email, setEmail] = useState(
    defaultRole === 'admin' ? 'admin@eduadapt.ai' : 'ananya.sharma@student.edu'
  )
  const [password, setPassword] = useState(
    defaultRole === 'admin' ? 'admin123' : 'student123'
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const switchRole = (nextRole) => {
    setRole(nextRole)
    setError('')
    if (nextRole === 'admin') {
      setEmail('admin@eduadapt.ai')
      setPassword('admin123')
    } else {
      setEmail('ananya.sharma@student.edu')
      setPassword('student123')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (role === 'admin') {
        const res = await api.adminLogin(email.trim(), password)
        localStorage.setItem('eduadapt_admin_token', res.token)
        localStorage.setItem('eduadapt_admin_user', JSON.stringify(res.admin))
        navigate('/admin-portal')
      } else {
        const res = await api.studentLogin(email.trim(), password)
        localStorage.setItem('eduadapt_student_token', res.token)
        localStorage.setItem('eduadapt_student_user', JSON.stringify(res.student))
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'var(--bg-primary)' }}>
      <div style={{ width: '100%', maxWidth: '460px' }}>
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.025em' }}>
            EduAdapt <span style={{ color: 'var(--red-bright)' }}>AI</span>
          </h1>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Adaptive Personalized Learning Platform
          </p>
        </div>

        <BentoCard>
          <div className="pill-group" style={{ marginBottom: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              className={`pill-btn${role === 'student' ? ' pill-btn--active' : ''}`}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              onClick={() => switchRole('student')}
            >
              <GraduationCap size={15} /> Student Sign In
            </button>
            <button
              type="button"
              className={`pill-btn${role === 'admin' ? ' pill-btn--active' : ''}`}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              onClick={() => switchRole('admin')}
            >
              <ShieldCheck size={15} /> Admin Sign In
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                {role === 'admin' ? 'Admin Control Portal' : 'Student Study Desk'}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {role === 'admin'
                  ? 'Monitor students, manage question sets & view live alerts'
                  : 'Access live mastery graphs, adaptive practice & progress report'}
              </p>
            </div>
            <Badge variant={role === 'admin' ? 'red' : 'elevated'}>
              {role === 'admin' ? 'Admin' : 'Student'}
            </Badge>
          </div>

          {error && <div className="status-banner status-banner--error">{error}</div>}

          <form onSubmit={handleSubmit} className="list-stack">
            <div className="form-group">
              <label className="form-label">{role === 'admin' ? 'Admin Email ID' : 'Student Email ID'}</label>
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
              {role === 'admin' ? (
                <>
                  <strong>Demo Admin Account:</strong><br />
                  Email: <code>admin@eduadapt.ai</code> · Password: <code>admin123</code>
                </>
              ) : (
                <>
                  <strong>Demo Student Account:</strong><br />
                  Email: <code>ananya.sharma@student.edu</code> · Password: <code>student123</code>
                </>
              )}
            </div>

            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Signing in…' : role === 'admin' ? 'Sign In as Admin' : 'Sign In as Student'}
            </Button>
          </form>
        </BentoCard>
      </div>
    </div>
  )
}
