import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, TrendingUp, AlertTriangle, MessageSquareHeart,
  LogOut, Send, Search, ShieldCheck, Bell, PlusCircle, UserPlus, BookOpen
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

  const [tab, setTab] = useState('students')
  const [kpis, setKpis] = useState({ totalStudents: 0, averageMastery: 0, atRiskCount: 0, guidanceSent: 0 })
  const [students, setStudents] = useState([])
  const [guidanceHistory, setGuidanceHistory] = useState([])
  const [adminNotifs, setAdminNotifs] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [questions, setQuestions] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Guidance form
  const [message, setMessage] = useState('')
  const [recPace, setRecPace] = useState('')
  const [recSubject, setRecSubject] = useState('')

  // Add Student form
  const [newStuName, setNewStuName] = useState('')
  const [newStuEmail, setNewStuEmail] = useState('')

  // Add Question form
  const [qText, setQText] = useState('')
  const [qSubject, setQSubject] = useState('Mathematics')
  const [qDiff, setQDiff] = useState('Intermediate')
  const [optA, setOptA] = useState('')
  const [optB, setOptB] = useState('')
  const [optC, setOptC] = useState('')
  const [optD, setOptD] = useState('')
  const [correctIdx, setCorrectIdx] = useState(0)
  const [explanation, setExplanation] = useState('')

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
          if (!selectedId && res.students.length > 0) setSelectedId(res.students[0].id)
        }
        if (res?.guidanceHistory) setGuidanceHistory(res.guidanceHistory)
      })
      .catch(() => {
        localStorage.removeItem('eduadapt_admin_token')
        navigate('/admin-login')
      })

    api.getAdminNotifications(token)
      .then((res) => {
        if (res?.notifications) setAdminNotifs(res.notifications)
        if (typeof res?.unreadCount === 'number') setUnreadCount(res.unreadCount)
      })
      .catch(() => {})

    api.getAdminQuestions(token)
      .then((res) => {
        if (res?.questions) setQuestions(res.questions)
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadData()
    const timer = setInterval(loadData, 6000)
    return () => clearInterval(timer)
  }, [])

  const handleLogout = async () => {
    try { await api.adminLogout(token) } catch {}
    localStorage.removeItem('eduadapt_admin_token')
    localStorage.removeItem('eduadapt_admin_user')
    navigate('/login')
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

  const handleAddStudent = async (e) => {
    e.preventDefault()
    if (!newStuName.trim() || !newStuEmail.trim()) return
    try {
      await api.addAdminStudent({ name: newStuName.trim(), email: newStuEmail.trim() }, token)
      setBanner(`Added student "${newStuName.trim()}"!`)
      setNewStuName('')
      setNewStuEmail('')
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to add student')
    }
  }

  const handleAddQuestion = async (e) => {
    e.preventDefault()
    if (!qText.trim() || !optA.trim() || !optB.trim()) return
    try {
      await api.createAdminQuestion(
        {
          question: qText.trim(),
          subject: qSubject,
          difficulty: qDiff,
          options: [optA.trim(), optB.trim(), optC.trim() || 'None', optD.trim() || 'All'],
          correct: Number(correctIdx),
          explanation: explanation.trim() || 'Added by Admin.',
        },
        token
      )
      setBanner(`Published new ${qSubject} question to Student Practice!`)
      setQText('')
      setOptA('')
      setOptB('')
      setOptC('')
      setOptD('')
      setExplanation('')
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to publish question')
    }
  }

  const markAdminRead = async () => {
    await api.markAdminNotificationsRead(token).catch(() => {})
    setUnreadCount(0)
    setAdminNotifs((prev) => prev.map((n) => ({ ...n, is_read: 1 })))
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
      <div className="page-container" style={{ maxWidth: '1360px', margin: '0 auto' }}>
        <div className="page-header-row">
          <div>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ShieldCheck size={24} style={{ color: 'var(--red-bright)' }} />
              <span>Admin Control Center</span>
              <span className="live-pulse-dot" title="Auto-syncing live every 6s" />
            </h1>
            <p className="page-subtitle">
              Signed in as {adminUser.name} · Live student telemetry, alerts, and subject question management
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className={`pill-btn${tab === 'students' ? ' pill-btn--active' : ''}`} onClick={() => setTab('students')}>
              Students & Guidance
            </button>
            <button type="button" className={`pill-btn${tab === 'questions' ? ' pill-btn--active' : ''}`} onClick={() => setTab('questions')}>
              Question Sets ({questions.length})
            </button>
            <button type="button" className={`pill-btn${tab === 'alerts' ? ' pill-btn--active' : ''}`} onClick={() => setTab('alerts')}>
              Live Alerts {unreadCount > 0 ? `(${unreadCount})` : ''}
            </button>
            <Button variant="secondary" size="sm" icon={LogOut} onClick={handleLogout}>
              Sign Out
            </Button>
          </div>
        </div>

        {banner && <div className="status-banner">{banner}</div>}
        {error && <div className="status-banner status-banner--error">{error}</div>}

        <div className="bento-grid bento-grid--4" style={{ marginBottom: '20px' }}>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top"><span className="kpi-card__label">Total Students</span><div className="kpi-card__icon"><Users size={16} /></div></div>
            <div className="kpi-card__value">{kpis.totalStudents}</div>
          </BentoCard>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top"><span className="kpi-card__label">Average Mastery</span><div className="kpi-card__icon"><TrendingUp size={16} /></div></div>
            <div className="kpi-card__value">{kpis.averageMastery}%</div>
          </BentoCard>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top"><span className="kpi-card__label">At-Risk Students</span><div className="kpi-card__icon"><AlertTriangle size={16} /></div></div>
            <div className="kpi-card__value">{kpis.atRiskCount}</div>
          </BentoCard>
          <BentoCard className="kpi-card">
            <div className="kpi-card__top"><span className="kpi-card__label">Unread Student Alerts</span><div className="kpi-card__icon"><Bell size={16} /></div></div>
            <div className="kpi-card__value">{unreadCount}</div>
          </BentoCard>
        </div>

        {tab === 'alerts' && (
          <BentoCard>
            <div className="card-header">
              <div>
                <h2 className="card-title">Live Student Notifications</h2>
                <p className="card-subtitle">Automatically triggered whenever a student sends a message, submits an assignment, or completes a quiz</p>
              </div>
              <Button variant="secondary" size="sm" onClick={markAdminRead}>Mark All Read</Button>
            </div>
            <div className="list-stack">
              {adminNotifs.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>No student notifications yet.</p>
              ) : (
                adminNotifs.map((n) => (
                  <div key={n.id} className="list-row">
                    <div className="list-row__main">
                      <div className="list-row__title">{n.student_name} — {n.category}</div>
                      <div className="list-row__meta">{n.message} · {n.time_label}</div>
                    </div>
                    <Badge variant={n.is_read ? 'muted' : 'red'} size="sm">{n.is_read ? 'Read' : 'New'}</Badge>
                  </div>
                ))
              )}
            </div>
          </BentoCard>
        )}

        {tab === 'questions' && (
          <div className="marinex-bottom-grid">
            <BentoCard>
              <div className="card-header">
                <h2 className="card-title">Live Subject Question Bank</h2>
                <Badge variant="elevated">{questions.length} items</Badge>
              </div>
              <div className="list-stack">
                {questions.slice(0, 12).map((q) => (
                  <div key={q.id} className="list-row">
                    <div className="list-row__main">
                      <div className="list-row__title">{q.question}</div>
                      <div className="list-row__meta">
                        <Badge variant="elevated" size="sm">{q.subject}</Badge>
                        <span>{q.difficulty}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </BentoCard>

            <BentoCard>
              <h2 className="card-title" style={{ marginBottom: '14px' }}>Add Question to Subject Set</h2>
              <form onSubmit={handleAddQuestion} className="list-stack">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Subject</label>
                    <select className="select-field" value={qSubject} onChange={(e) => setQSubject(e.target.value)}>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Programming">Programming</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Difficulty</label>
                    <select className="select-field" value={qDiff} onChange={(e) => setQDiff(e.target.value)}>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
                <input className="input-field" placeholder="Question prompt..." value={qText} onChange={(e) => setQText(e.target.value)} required />
                <div className="form-grid">
                  <input className="input-field" placeholder="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} required />
                  <input className="input-field" placeholder="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} required />
                  <input className="input-field" placeholder="Option C" value={optC} onChange={(e) => setOptC(e.target.value)} />
                  <input className="input-field" placeholder="Option D" value={optD} onChange={(e) => setOptD(e.target.value)} />
                </div>
                <select className="select-field" value={correctIdx} onChange={(e) => setCorrectIdx(Number(e.target.value))}>
                  <option value={0}>Correct: Option A</option>
                  <option value={1}>Correct: Option B</option>
                  <option value={2}>Correct: Option C</option>
                  <option value={3}>Correct: Option D</option>
                </select>
                <input className="input-field" placeholder="Explanation..." value={explanation} onChange={(e) => setExplanation(e.target.value)} />
                <Button type="submit" variant="primary" icon={PlusCircle}>Publish Question</Button>
              </form>
            </BentoCard>
          </div>
        )}

        {tab === 'students' && (
          <div className="marinex-bottom-grid">
            <BentoCard>
              <div className="card-header">
                <h2 className="card-title">Students</h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="search"
                    className="input-field"
                    style={{ width: '190px' }}
                    placeholder="Search student..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <select className="select-field" style={{ width: '130px' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="all">All Status</option>
                    <option value="good">On Track</option>
                    <option value="needs-attention">Attention</option>
                    <option value="at-risk">At Risk</option>
                  </select>
                </div>
              </div>
              <div className="list-stack" style={{ marginBottom: '16px' }}>
                {filteredStudents.map((s) => (
                  <div
                    key={s.id}
                    className="list-row"
                    style={{
                      cursor: 'pointer',
                      borderColor: selectedStudent?.id === s.id ? 'var(--red-bright)' : undefined,
                    }}
                    onClick={() => setSelectedId(s.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Avatar name={s.name} size="sm" />
                      <div>
                        <div className="list-row__title">{s.name}</div>
                        <div className="list-row__meta">{s.email} · Mastery {s.mastery}%</div>
                      </div>
                    </div>
                    {statusBadge(s.status)}
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddStudent} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                <input className="input-field" style={{ flex: 1, minWidth: '140px' }} placeholder="New student name" value={newStuName} onChange={(e) => setNewStuName(e.target.value)} />
                <input className="input-field" style={{ flex: 1, minWidth: '160px' }} type="email" placeholder="Student email" value={newStuEmail} onChange={(e) => setNewStuEmail(e.target.value)} />
                <Button type="submit" variant="secondary" icon={UserPlus}>Add</Button>
              </form>
            </BentoCard>

            <BentoCard>
              {selectedStudent ? (
                <div className="list-stack">
                  <div className="card-header" style={{ marginBottom: 0 }}>
                    <div>
                      <h2 className="card-title">{selectedStudent.name}</h2>
                      <p className="card-subtitle">Streak: {selectedStudent.streak}d · Last active: {selectedStudent.lastActivity}</p>
                    </div>
                    {statusBadge(selectedStudent.status)}
                  </div>

                  {selectedStudent.subjectMastery && (
                    <div style={{ height: 180 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={selectedStudent.subjectMastery} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                          <XAxis dataKey="subject" stroke="#64748B" fontSize={11} tickLine={false} />
                          <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={[0, 100]} />
                          <Tooltip contentStyle={{ backgroundColor: '#161D28', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} />
                          <Bar dataKey="mastery" fill="#257CFF" radius={[4, 4, 0, 0]} maxBarSize={28} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  <form onSubmit={handleSendGuidance} className="list-stack">
                    <textarea
                      rows={3}
                      className="textarea-field"
                      placeholder={`Send personalized guidance to ${selectedStudent.name}...`}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                    <div className="form-grid">
                      <input className="input-field" placeholder="Recommended pace (e.g. 45m/day)" value={recPace} onChange={(e) => setRecPace(e.target.value)} />
                      <input className="input-field" placeholder="Focus subject (e.g. Mathematics)" value={recSubject} onChange={(e) => setRecSubject(e.target.value)} />
                    </div>
                    <Button type="submit" variant="primary" icon={Send}>Send Guidance to Student</Button>
                  </form>

                  {studentGuidance.length > 0 && (
                    <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                      <div className="form-label" style={{ marginBottom: '6px' }}>Recent Guidance Sent</div>
                      {studentGuidance.slice(0, 3).map((g) => (
                        <div key={g.id} style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                          • {g.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>Select a student to view live mastery and send guidance.</p>
              )}
            </BentoCard>
          </div>
        )}
      </div>
    </div>
  )
}
