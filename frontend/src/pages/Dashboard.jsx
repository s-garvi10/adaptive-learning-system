import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Plus, Maximize2, ChevronRight } from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'
import BentoCard from '../components/BentoCard'
import Button from '../components/Button'
import { api } from '../api/client'
import {
  studentData as fallbackStudent,
  performanceData as fallbackPerf,
  upcomingLessons as fallbackUpcoming,
  currentCourse as fallbackCourse,
  subjectProgress as fallbackSubjects,
  weeklyStudyData as fallbackWeekly,
} from '../data/mockData'
import './pages.css'

const subjectArt = {
  Mathematics: '/subjects/mathematics.jpg',
  Physics: '/subjects/physics.jpg',
  Chemistry: '/subjects/chemistry.jpg',
  Programming: '/subjects/programming.jpg',
}

function ProgressRing({ value, color = '#22C55E' }) {
  const r = 26
  const circ = 2 * Math.PI * r
  const offset = circ - (Math.min(100, Math.max(0, value)) / 100) * circ
  return (
    <div className="ring-wrap">
      <svg width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span className="ring-label">{value}%</span>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState({
    student: fallbackStudent,
    performanceData: fallbackPerf,
    upcomingLessons: fallbackUpcoming,
    currentCourse: fallbackCourse,
    subjectProgress: fallbackSubjects,
    adaptiveState: {
      thetaAbility: 0.42,
      recommendedDifficulty: 'Intermediate',
      preferredModality: 'Visual',
    },
  })
  const [dyslexiaMode, setDyslexiaMode] = useState(
    document.documentElement.getAttribute('data-dyslexia') === 'true'
  )

  useEffect(() => {
    let active = true
    api.getDashboard()
      .then((res) => {
        if (active && res) setData(res)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const toggleDyslexia = () => {
    const next = !dyslexiaMode
    setDyslexiaMode(next)
    document.documentElement.setAttribute('data-dyslexia', next ? 'true' : 'false')
  }

  const { student, performanceData, upcomingLessons, currentCourse, subjectProgress, adaptiveState } = data

  const dualBarData = performanceData.map((p, idx) => ({
    name: p.category.slice(0, 4),
    mastery: p.score,
    efficiency: Math.min(98, p.score + ((idx % 2 === 0) ? 7 : -6)),
  }))

  const sparkData = fallbackWeekly.map((w) => ({ day: w.day, val: w.hours }))

  const alerts = [
    { dot: '#22C55E', title: 'Adaptive path updated', desc: `Calibrated ${currentCourse.title} to ${adaptiveState?.recommendedDifficulty || 'Intermediate'}.` },
    { dot: '#257CFF', title: 'Modality match ready', desc: `${adaptiveState?.preferredModality || 'Visual'} resources ranked for ${currentCourse.subject}.` },
    { dot: '#38BDF8', title: `${student.streak}-day streak active`, desc: `${student.studyTimeToday || '2h 30m'} logged toward daily target.` },
    { dot: '#F59E0B', title: 'Focus recommendation', desc: 'Review Quadratic Equations discriminant drills.' },
  ]

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Welcome Back, {student.name}</h1>
          <p className="page-subtitle">
            {student.grade} · {adaptiveState?.preferredModality || 'Visual'} Profile · IRT θ = {adaptiveState?.thetaAbility ?? 0.42}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button variant="secondary" size="sm" icon={Eye} onClick={toggleDyslexia}>
            {dyslexiaMode ? 'Standard Type' : 'Dyslexia Mode'}
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => navigate('/practice')}>
            Start Practice
          </Button>
        </div>
      </div>

      {/* Row 1: Sparkline/Ring KPIs | Knowledge Graph Map | Alerts & Recommendations */}
      <div className="marinex-top-grid">
        <div className="spark-kpi-grid">
          <div className="spark-kpi">
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Daily Study Time</span>
            <div style={{ fontSize: '22px', fontWeight: 700 }} className="tabular">{student.studyTimeToday || '2h 30m'}</div>
            <div style={{ height: 42 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparkData}>
                  <Area type="monotone" dataKey="val" stroke="#257CFF" fill="rgba(37,124,255,0.18)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="spark-kpi" style={{ alignItems: 'center', textAlign: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Overall Mastery</span>
            <ProgressRing value={student.overallMastery || 78} color="#22C55E" />
          </div>

          <div className="spark-kpi" style={{ alignItems: 'center', textAlign: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Adaptive Score</span>
            <ProgressRing value={student.successRate || 85} color="#38BDF8" />
          </div>

          <div className="spark-kpi">
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Learning Streak</span>
            <div style={{ fontSize: '22px', fontWeight: 700 }} className="tabular">{student.streak} days</div>
            <div style={{ height: 42 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparkData}>
                  <Area type="monotone" dataKey="val" stroke="#22C55E" fill="rgba(34,197,94,0.18)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Center: Knowledge Graph Map */}
        <div className="mx-map">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">Knowledge Graph Map</span>
            <Button variant="secondary" size="sm" icon={Maximize2} onClick={() => navigate('/learning-path')}>
              Expand
            </Button>
          </div>

          <svg viewBox="0 0 520 190" style={{ width: '100%', height: '190px' }} aria-label="Knowledge Graph">
            <line x1="80" y1="100" x2="185" y2="65" stroke="rgba(56,189,248,0.3)" strokeWidth="1.5" />
            <line x1="185" y1="65" x2="290" y2="98" stroke="#257CFF" strokeWidth="2.2" />
            <line x1="290" y1="98" x2="405" y2="58" stroke="rgba(34,197,94,0.45)" strokeWidth="1.8" />
            <line x1="290" y1="98" x2="415" y2="142" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" strokeDasharray="4 4" />

            <circle cx="80" cy="100" r="7" fill="#38BDF8" />
            <text x="80" y="122" textAnchor="middle" fill="#94A3B8" fontSize="11">Foundations</text>

            <circle cx="185" cy="65" r="8" fill="#257CFF" />
            <text x="185" y="48" textAnchor="middle" fill="#94A3B8" fontSize="11">Linear Eq.</text>

            <circle cx="290" cy="98" r="11" fill="#257CFF" stroke="rgba(56,189,248,0.35)" strokeWidth="8" />
            <text x="290" y="128" textAnchor="middle" fill="#F1F5F9" fontSize="11.5" fontWeight="600">{currentCourse.title}</text>

            <circle cx="405" cy="58" r="8" fill="#22C55E" />
            <text x="405" y="42" textAnchor="middle" fill="#94A3B8" fontSize="11">Python DS</text>

            <circle cx="415" cy="142" r="6" fill="#64748B" />
            <text x="415" y="162" textAnchor="middle" fill="#64748B" fontSize="11">Calculus</text>
          </svg>

          <div className="mx-map__legend">
            <span><span className="mx-dot" style={{ background: '#22C55E' }} />Mastered</span>
            <span><span className="mx-dot" style={{ background: '#257CFF' }} />Active</span>
            <span><span className="mx-dot" style={{ background: '#38BDF8' }} />Recommended</span>
            <span><span className="mx-dot" style={{ background: '#64748B' }} />Locked</span>
          </div>
        </div>

        {/* Right: Alerts & Recommendations */}
        <BentoCard style={{ padding: '16px' }}>
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <span className="card-title">Alerts & Recommendations</span>
          </div>
          <div className="list-stack">
            {alerts.map((a, idx) => (
              <div key={idx} className="list-row" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span className="mx-dot" style={{ background: a.dot, marginTop: '6px', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{a.title}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{a.desc}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>

      {/* Row 2: Nordic Aurora Horizontal "Continue Learning" Rail */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 className="card-title">Continue Learning</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/resources')}>Browse Library</Button>
        </div>
        <div className="aurora-rail">
          {upcomingLessons.map((lesson, idx) => (
            <div key={lesson.id} className="course-tile" onClick={() => navigate('/practice')}>
              <div className="course-tile__art" style={{ height: '120px', overflow: 'hidden', position: 'relative' }}>
                <img
                  src={subjectArt[lesson.subject] || subjectArt.Mathematics}
                  alt={lesson.subject}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <div className="course-tile__body">
                <div style={{ fontSize: '14.5px', fontWeight: 600 }}>{lesson.title}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <span>{lesson.subject} · {lesson.duration}</span>
                  <span className="tabular">{lesson.progress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar__fill" style={{ width: `${Math.max(12, lesson.progress)}%`, background: idx === 1 ? '#818CF8' : '#38BDF8' }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Row 3: Dual-Color Learning Progress + Curriculum Table */}
      <div className="marinex-bottom-grid">
        <BentoCard>
          <div className="card-header">
            <h2 className="card-title">Learning Progress</h2>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Mastery vs Efficiency</span>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dualBarData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11.5} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11.5} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#161D28', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#F1F5F9' }} />
                <Bar dataKey="mastery" fill="#257CFF" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="efficiency" fill="#22C55E" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>

        <BentoCard>
          <div className="card-header">
            <h2 className="card-title">Curriculum Table</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/learning-path')}>View Path</Button>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Progress</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {subjectProgress.map((sp) => (
                  <tr key={sp.subject}>
                    <td><strong>{sp.subject}</strong></td>
                    <td style={{ minWidth: '170px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="progress-bar" style={{ flex: 1 }}>
                          <div
                            className={`progress-bar__fill${sp.mastery >= 85 ? ' progress-bar__fill--success' : ''}`}
                            style={{ width: `${sp.mastery}%` }}
                          />
                        </div>
                        <span className="tabular" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{sp.mastery}%</span>
                      </div>
                    </td>
                    <td>
                      <Button variant="secondary" size="sm" icon={ChevronRight} iconRight onClick={() => navigate('/learning-path')}>
                        Start
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BentoCard>
      </div>
    </div>
  )
}
