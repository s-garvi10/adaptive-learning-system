import { useEffect, useState } from 'react'
import { UserPlus, Trash2, Users, BookOpen, ShieldCheck, Activity } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import { adminStats as fallbackStats } from '../data/mockData'
import './pages.css'

export default function AdminDashboard() {
  const [stats, setStats] = useState(fallbackStats)
  const [users, setUsers] = useState([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('student')
  const [banner, setBanner] = useState('')
  const [error, setError] = useState('')

  const loadAdmin = () => {
    api.getAdminDashboard()
      .then((res) => {
        if (res?.stats) setStats(res.stats)
        if (res?.users) setUsers(res.users)
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadAdmin()
  }, [])

  const handleAddUser = async (e) => {
    e.preventDefault()
    setError('')
    setBanner('')
    if (!name.trim() || !email.trim()) return
    try {
      await api.createAdminUser({ name: name.trim(), email: email.trim(), role })
      setName('')
      setEmail('')
      setBanner(`Added ${role} "${name.trim()}".`)
      loadAdmin()
    } catch (err) {
      setError(err.message || 'Could not add user.')
    }
  }

  const handleDelete = async (u) => {
    try {
      await api.deleteAdminUser(u.id)
      setBanner(`Removed ${u.name}.`)
      loadAdmin()
    } catch {
      setError('Failed to remove user.')
    }
  }

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, sub: `${stats.newThisWeek} new this week`, icon: Users },
    { label: 'Active Today', value: stats.activeToday, sub: `${stats.totalStudents} students enrolled`, icon: Activity },
    { label: 'Courses', value: stats.totalCourses, sub: `${stats.totalTeachers} active teachers`, icon: BookOpen },
    { label: 'Resources', value: stats.totalResources, sub: 'Platform-wide library', icon: ShieldCheck },
  ]

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Admin <span className="red-accent">Console</span></h1>
          <p className="page-subtitle">Platform health, user provisioning, and curriculum inventory</p>
        </div>
      </div>

      {banner && <div className="status-banner">{banner}</div>}
      {error && <div className="status-banner status-banner--error">{error}</div>}

      <div className="bento-grid bento-grid--4" style={{ marginBottom: '20px' }}>
        {statCards.map((c) => {
          const Icon = c.icon
          return (
            <BentoCard key={c.label} className="kpi-card">
              <div className="kpi-card__top">
                <span className="kpi-card__label">{c.label}</span>
                <div className="kpi-card__icon"><Icon size={17} /></div>
              </div>
              <div className="kpi-card__value">{c.value}</div>
              <span className="kpi-card__trend">{c.sub}</span>
            </BentoCard>
          )
        })}
      </div>

      <div className="bento-grid bento-grid--dashboard">
        <BentoCard>
          <div className="card-header">
            <h2 className="card-title">User Directory</h2>
            <Badge variant="elevated">{users.length} accounts</Badge>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td>
                      <Badge variant={u.role === 'admin' ? 'red' : u.role === 'teacher' ? 'warning' : 'success'}>
                        {u.role}
                      </Badge>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.joined_at}</td>
                    <td>
                      <Button variant="ghost" size="sm" icon={Trash2} onClick={() => handleDelete(u)}>
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BentoCard>

        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '14px' }}>Provision New User</h2>
          <form onSubmit={handleAddUser} className="list-stack">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="input-field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="select-field" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <Button type="submit" variant="primary" icon={UserPlus}>Create User</Button>
          </form>
        </BentoCard>
      </div>
    </div>
  )
}
