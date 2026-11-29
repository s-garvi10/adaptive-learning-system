import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Users, TrendingUp, AlertTriangle, MessageSquareHeart,
  LogOut, Send, ArrowLeft, Search, ShieldCheck
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Avatar from '../components/Avatar'
import { api } from '../api/client'
import './pages.css'

export default function AdminPortal() {
  const navigate = useNavigate()
  const token = localStorage.getItem('eduadapt_admin_token')
  const adminUser = JSON.parse(localStorage.getItem('eduadapt_admin_user') || '{"name":"Aarav Joshi"}')

  const [kpis, setKpis] = useState({ totalStudents: 0, averageMastery: 0, atRiskCount: 0, guidanceSent: 0 })
  const [students, setStudents] = useState([])
  const [guidanceHistory, setGuidanceHistory] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Guidance form state
  const [message, setMessage] = useState('')
  const [recPace, setRecPace] = useState('')
  const [recSubject, setRecSubject] = useState('')
  const [banner, setBanner] = useState('')
  const [error, setError] = useState('')

  const loadData = () => {
    if (!token) {
      navigate('/admin-login')
      return
    }
    api.getAdminStudents(token)
      .then((res) => {
        if (res?.kpis) setKpis(res.kpis)
        if (res?.students) {
          setStudents(res.students)
          if (!selectedId && res.students.length > 0) {
            setSelectedId(res.students[0].id)
          }
        }
        if (res?.guidanceHistory) setGuidanceHistory(res.guidanceHistory)
      })
      .catch(() => {
        localStorage.removeItem('eduadapt_admin_token')
        navigate('/admin-login')
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleLogout = async () => {
    try {
      await api.adminLogout(token)
    } catch {
      // ignore
    }
    localStorage.removeItem('eduadapt_admin_token')
    localStorage.removeItem('eduadapt_admin_user')
    navigate('/admin-login')
  }

  const handleSendGuidance = async (e) => {
    e.preventDefault()
    if (!selectedStudent || !message.trim()) return
    setError('')
    setBanner('')
    try {
      await api.guideStudent(
        selectedStudent.id,
        {
          message: message.trim(),
          recommended_pace: recPace,
          recommended_subject: recSubject,
          admin_name: `${adminUser.name} (Admin)`,
        },
        token
      )
      setBanner(`Guidance sent to ${selectedStudent.name}!`)
      setMessage('')
      setRecPace('')
      setRecSubject('')
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to send guidance')
    }
  }

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const selectedStudent = students.find((s) => s.id === selectedId) || filteredStudents[0] || null
  const studentGuidance = selectedStudent
    ? guidanceHistory.filter((g) => g.student_id === selectedStudent.id)
    : []

  const statusBadge = (status) => {
    if (status === 'good') return <Badge variant="success" size="sm">On Track</Badge>
    if (status === 'needs-attention') return <Badge variant="warning" size="sm">Needs Attention</Badge>
    return <Badge variant="red" size="sm">At Risk</Badge>
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', padding: '24px' }}>
      <div className="page-container" style={{ maxWidth: '1320px', margin: '0 auto' }}>
        <div className="page-header-row" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="kpi-card__icon" style={{ width: 42, height: 42 }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="page-title">Admin <span className="red-accent">Student Guidance Portal</span></h1>
              <p className="page-subtitle">Signed in as {adminUser.name} · Monitor all student progress and send personalized guidance</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/dashboard">
              <Button variant="secondary" icon={ArrowLeft}>Student App</Button>
            </Link>
            <Button variant="ghost" icon={LogOut} onClick={handleLogout}>Sign Out</Button>
          </div>
        </div>

        {banner && <div className="status-banner">{banner}</div>}
        {error && <div className="status-banner status-banner--error">{error}</div>}

        {/* KPI Strip */}
        <div className="bento-grid bento-grid--4" style={{ marginBottom: '20px' }}>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top">
              <span className="kpi-card__label">Total Students</span>
              <div className="kpi-card__icon"><Users size={17} /></div>
            </div>
            <div className="kpi-card__value">{kpis.totalStudents}</div>
            <span className="kpi-card__trend">Full roster access</span>
          </BentoCard>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top">
              <span className="kpi-card__label">Average Mastery</span>
              <div className="kpi-card__icon"><TrendingUp size={17} /></div>
            </div>
            <div className="kpi-card__value">{kpis.averageMastery}%</div>
            <span className="kpi-card__trend">Across all subjects</span>
          </BentoCard>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top">
              <span className="kpi-card__label">Students At Risk</span>
              <div className="kpi-card__icon"><AlertTriangle size={17} /></div>
            </div>
            <div className="kpi-card__value">{kpis.atRiskCount}</div>
            <span className="kpi-card__trend">Need immediate guidance</span>
          </BentoCard>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top">
              <span className="kpi-card__label">Guidance Notes Sent</span>
              <div className="kpi-card__icon"><MessageSquareHeart size={17} /></div>
            </div>
            <div className="kpi-card__value">{kpis.guidanceSent}</div>
            <span className="kpi-card__trend">Delivered to student plans</span>
          </BentoCard>
        </div>

        {/* Main Split: All Students List + Selected Student Detail & Guidance */}
        <div className="bento-grid bento-grid--dashboard">
          <BentoCard>
            <div className="card-header">
              <h2 className="card-title">All Students ({filteredStudents.length})</h2>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '180px' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="input-field"
                  style={{ paddingLeft: '32px' }}
                  placeholder="Search student..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select className="select-field" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Status</option>
                <option value="good">On Track</option>
                <option value="needs-attention">Needs Attention</option>
                <option value="at-risk">At Risk</option>
              </select>
            </div>

            <div className="list-stack">
              {filteredStudents.map((s) => {
                const isSelected = selectedStudent?.id === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className="list-row"
                    style={{
                      textAlign: 'left',
                      width: '100%',
                      cursor: 'pointer',
                      borderColor: isSelected ? 'var(--red-primary)' : undefined,
                      background: isSelected ? 'rgba(37, 124, 255, 0.08)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                      <Avatar name={s.name} size="sm" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{s.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          Mastery: {s.mastery}% · Progress: {s.progress}% · {s.streak}d streak
                        </div>
                      </div>
                    </div>
                    {statusBadge(s.status)}
                  </button>
                )
              })}
            </div>
          </BentoCard>

          {selectedStudent && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <BentoCard>
                <div className="card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Avatar name={selectedStudent.name} size="md" />
                    <div>
                      <h2 className="card-title">{selectedStudent.name}</h2>
                      <p className="card-subtitle">{selectedStudent.email} · Last active {selectedStudent.lastActivity}</p>
                    </div>
                  </div>
                  {statusBadge(selectedStudent.status)}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <Badge variant="elevated">Pace: {selectedStudent.pace}</Badge>
                  <Badge variant="elevated">Target: {selectedStudent.dailyTargetMinutes}m/day</Badge>
                  <Badge variant="elevated">Focus: {(selectedStudent.focusSubjects || []).join(', ')}</Badge>
                </div>

                <div className="bento-grid bento-grid--2" style={{ marginBottom: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px', color: 'var(--text-secondary)' }}>Subject Mastery</h3>
                    <div className="list-stack">
                      {(selectedStudent.subjectProgress || []).map((sp) => (
                        <div key={sp.subject} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                            <span>{sp.subject}</span>
                            <strong>{sp.mastery}%</strong>
                          </div>
                          <div className="progress-bar">
                            <div className="progress-bar__fill" style={{ width: `${sp.mastery}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px', color: 'var(--text-secondary)' }}>Weekly Study Hours</h3>
                    <div style={{ width: '100%', height: 150 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={selectedStudent.weeklyStudyData || []} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#25252A" vertical={false} />
                          <XAxis dataKey="day" stroke="#71717A" fontSize={11} tickLine={false} />
                          <YAxis stroke="#71717A" fontSize={11} tickLine={false} />
                          <Tooltip contentStyle={{ backgroundColor: '#101012', border: '1px solid #25252A', borderRadius: '8px', color: '#fff' }} />
                          <Bar dataKey="hours" fill="#257CFF" radius={[4, 4, 0, 0]} maxBarSize={24} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <strong>Weak Topics Detected:</strong> {(selectedStudent.weakTopics || []).join(', ')}
                </div>
              </BentoCard>

              <BentoCard>
                <h2 className="card-title" style={{ marginBottom: '6px' }}>Guide {selectedStudent.name}</h2>
                <p className="card-subtitle" style={{ marginBottom: '14px' }}>
                  Send personalized advice and optional study plan recommendations directly to the student
                </p>

                <form onSubmit={handleSendGuidance} className="list-stack">
                  <div className="form-group">
                    <label className="form-label">Guidance Message</label>
                    <textarea
                      rows={3}
                      className="input-field"
                      placeholder={`Write actionable guidance for ${selectedStudent.name}...`}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </div>

                  <div className="bento-grid bento-grid--2">
                    <div className="form-group">
                      <label className="form-label">Recommend Pace (optional)</label>
                      <select className="select-field" value={recPace} onChange={(e) => setRecPace(e.target.value)}>
                        <option value="">No change</option>
                        <option value="Relaxed">Relaxed</option>
                        <option value="Balanced">Balanced</option>
                        <option value="Intensive">Intensive</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Recommend Focus Subject (optional)</label>
                      <select className="select-field" value={recSubject} onChange={(e) => setRecSubject(e.target.value)}>
                        <option value="">No change</option>
                        <option value="Mathematics">Mathematics</option>
                        <option value="Physics">Physics</option>
                        <option value="Chemistry">Chemistry</option>
                        <option value="Programming">Programming</option>
                      </select>
                    </div>
                  </div>

                  <Button type="submit" variant="primary" icon={Send}>
                    Send Guidance to {selectedStudent.name}
                  </Button>
                </form>

                {studentGuidance.length > 0 && (
                  <div style={{ marginTop: '18px' }}>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-secondary)' }}>
                      Previous Guidance Sent
                    </h3>
                    <div className="list-stack">
                      {studentGuidance.map((g) => (
                        <div key={g.id} className="list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                            <span>{g.admin_name}</span>
                            <span>{g.created_at}</span>
                          </div>
                          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{g.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </BentoCard>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
