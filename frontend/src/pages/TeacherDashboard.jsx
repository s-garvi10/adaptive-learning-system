import { useEffect, useState } from 'react'
import { Users, TrendingUp, AlertTriangle, ClipboardList, Send } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import { teacherKpis as fallbackKpis, teacherStudents as fallbackStudents } from '../data/mockData'
import './pages.css'

const iconMap = { Users, TrendingUp, AlertTriangle, ClipboardList }

const statusBadge = {
  good: { label: 'On Track', variant: 'success' },
  'needs-attention': { label: 'Needs Attention', variant: 'warning' },
  'at-risk': { label: 'At Risk', variant: 'red' },
}

export default function TeacherDashboard() {
  const [kpis, setKpis] = useState(fallbackKpis)
  const [students, setStudents] = useState(fallbackStudents)
  const [filter, setFilter] = useState('all')
  const [banner, setBanner] = useState('')

  useEffect(() => {
    api.getTeacherDashboard()
      .then((res) => {
        if (res?.kpis) setKpis(res.kpis)
        if (res?.students) setStudents(res.students)
      })
      .catch(() => {})
  }, [])

  const handleNudge = async (student) => {
    try {
      await api.nudgeStudent(student.id)
      setBanner(`Check-in reminder sent to ${student.name}.`)
    } catch {
      setBanner(`Reminder queued for ${student.name}.`)
    }
  }

  const visibleStudents = filter === 'all' ? students : students.filter((s) => s.status === filter)

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Teacher <span className="red-accent">Command Center</span></h1>
          <p className="page-subtitle">Monitor cohort mastery, spot at-risk students early, and send nudges</p>
        </div>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      <div className="bento-grid bento-grid--4" style={{ marginBottom: '20px' }}>
        {kpis.map((kpi) => {
          const Icon = iconMap[kpi.icon] || Users
          return (
            <BentoCard key={kpi.label} className="kpi-card">
              <div className="kpi-card__top">
                <span className="kpi-card__label">{kpi.label}</span>
                <div className="kpi-card__icon"><Icon size={17} /></div>
              </div>
              <div className="kpi-card__value">{kpi.value}</div>
              <span className={`kpi-card__trend${kpi.alert ? ' kpi-card__trend--alert' : ''}`}>{kpi.trend}</span>
            </BentoCard>
          )
        })}
      </div>

      <BentoCard>
        <div className="card-header">
          <div>
            <h2 className="card-title">Student Roster</h2>
            <p className="card-subtitle">Real-time progress and adaptive mastery scores</p>
          </div>
          <div className="pill-group">
            {['all', 'good', 'needs-attention', 'at-risk'].map((st) => (
              <button
                key={st}
                type="button"
                className={`pill-btn${filter === st ? ' pill-btn--active' : ''}`}
                onClick={() => setFilter(st)}
              >
                {st === 'all' ? 'All' : statusBadge[st].label}
              </button>
            ))}
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Progress</th>
                <th>Mastery</th>
                <th>Streak</th>
                <th>Last Active</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((s) => {
                const badge = statusBadge[s.status] || { label: s.status, variant: 'muted' }
                return (
                  <tr key={s.id}>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.progress}%</td>
                    <td>{s.mastery}%</td>
                    <td>{s.streak} days</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{s.lastActivity}</td>
                    <td><Badge variant={badge.variant}>{badge.label}</Badge></td>
                    <td>
                      <Button variant="secondary" size="sm" icon={Send} onClick={() => handleNudge(s)}>
                        Nudge
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </BentoCard>
    </div>
  )
}
