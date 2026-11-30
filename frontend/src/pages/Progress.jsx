import { useEffect, useState } from 'react'
import { Plus, Save, Sliders, Sparkles, MessageSquareHeart, Trash2, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'
import BentoCard from '../components/BentoCard'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { api } from '../api/client'
import {
  subjectProgress as fallbackSubjects,
  weeklyStudyData as fallbackWeekly,
  quizPerformanceData as fallbackQuiz,
} from '../data/mockData'
import './pages.css'

const ALL_SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Programming']
const PACE_OPTIONS = ['Relaxed', 'Balanced', 'Intensive', 'Auto (AI-Calibrated)']
const MODALITY_OPTIONS = ['Visual', 'Auditory', 'Kinesthetic', 'Reading/Writing']

export default function Progress() {
  const [subjectProgress, setSubjectProgress] = useState(fallbackSubjects)
  const [weeklyStudyData, setWeeklyStudyData] = useState(fallbackWeekly)
  const [quizPerformanceData, setQuizPerformanceData] = useState(fallbackQuiz)
  const [minutes, setMinutes] = useState('30')
  const [subject, setSubject] = useState('Mathematics')
  const [banner, setBanner] = useState('')

  // Student customizable plan state
  const [plan, setPlan] = useState({
    dailyTargetMinutes: 180,
    pace: 'Balanced',
    preferredSchedule: 'Evenings, 6–9 PM',
    preferredModality: 'Visual',
    focusSubjects: ['Mathematics', 'Programming'],
    weeklyGoalHours: 21,
    customNotes: '',
    goals: ['Score 95%+ in Mathematics', 'Complete Python course'],
  })
  const [newGoal, setNewGoal] = useState('')
  const [guidanceList, setGuidanceList] = useState([])
  const [savingPlan, setSavingPlan] = useState(false)

  const loadProgress = () => {
    api.getProgress()
      .then((res) => {
        if (res) {
          if (res.subjectProgress) setSubjectProgress(res.subjectProgress)
          if (res.weeklyStudyData) setWeeklyStudyData(res.weeklyStudyData)
          if (res.quizPerformanceData) setQuizPerformanceData(res.quizPerformanceData)
        }
      })
      .catch(() => {})

    api.getStudentPlan()
      .then((res) => {
        if (res?.plan) setPlan((prev) => ({ ...prev, ...res.plan }))
        if (res?.guidance) setGuidanceList(res.guidance)
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadProgress()
  }, [])

  const handleLogStudy = async (e) => {
    e.preventDefault()
    const mins = parseInt(minutes, 10)
    if (!mins || mins <= 0) return
    try {
      await api.logStudy(subject, mins)
      setBanner(`Logged ${mins} minutes of ${subject} study!`)
      loadProgress()
    } catch {
      setBanner(`Logged ${mins} minutes locally.`)
    }
  }

  const toggleFocusSubject = (subj) => {
    setPlan((prev) => {
      const current = prev.focusSubjects || []
      const exists = current.includes(subj)
      const next = exists ? current.filter((s) => s !== subj) : [...current, subj]
      return { ...prev, focusSubjects: next.length ? next : [subj] }
    })
  }

  const handleAddGoal = (e) => {
    e.preventDefault()
    if (!newGoal.trim()) return
    setPlan((prev) => ({
      ...prev,
      goals: [...(prev.goals || []), newGoal.trim()],
    }))
    setNewGoal('')
  }

  const handleRemoveGoal = (idx) => {
    setPlan((prev) => ({
      ...prev,
      goals: (prev.goals || []).filter((_, i) => i !== idx),
    }))
  }

  const handleSavePlan = async (e) => {
    e.preventDefault()
    setSavingPlan(true)
    try {
      await api.updateStudentPlan({
        ...plan,
        weeklyGoalHours: Math.round(((plan.dailyTargetMinutes || 180) * 7) / 60),
      })
      setBanner('Your personalized study plan has been saved!')
      loadProgress()
    } catch {
      setBanner('Plan updated locally.')
    } finally {
      setSavingPlan(false)
    }
  }

  const applyRecommendedGuidance = async (g) => {
    const updated = {
      ...plan,
      pace: g.recommended_pace || plan.pace,
      focusSubjects: g.recommended_subject && !(plan.focusSubjects || []).includes(g.recommended_subject)
        ? [...(plan.focusSubjects || []), g.recommended_subject]
        : plan.focusSubjects,
    }
    setPlan(updated)
    try {
      await api.updateStudentPlan(updated)
      setBanner(`Applied admin recommendation (${g.recommended_pace || ''} ${g.recommended_subject || ''}).`)
    } catch {
      setBanner('Applied recommendation locally.')
    }
  }

  // Self-analysis metrics
  const totalWeeklyHours = weeklyStudyData.reduce((acc, d) => acc + d.hours, 0)
  const weeklyTarget = Math.round(((plan.dailyTargetMinutes || 180) * 7) / 60)
  const sortedSubjects = [...subjectProgress].sort((a, b) => b.mastery - a.mastery)
  const strongest = sortedSubjects[0]
  const weakest = sortedSubjects[sortedSubjects.length - 1]
  const avgQuiz = quizPerformanceData.length
    ? Math.round(quizPerformanceData.reduce((acc, q) => acc + q.score, 0) / quizPerformanceData.length)
    : 0

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Progress & <span className="red-accent">My Study Plan</span></h1>
          <p className="page-subtitle">Analyze your performance, review mentor guidance, and customize your learning plan</p>
        </div>
        <Badge variant="red">{plan.pace} Pace · {plan.dailyTargetMinutes}m/day</Badge>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      {/* Self-Analysis Summary Strip */}
      <div className="bento-grid bento-grid--4" style={{ marginBottom: '20px' }}>
        <BentoCard className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Strongest Subject</span>
            <div className="kpi-card__icon"><TrendingUp size={16} /></div>
          </div>
          <div className="kpi-card__value" style={{ fontSize: '20px' }}>{strongest?.subject || 'Programming'}</div>
          <span className="kpi-card__trend">{strongest?.mastery ?? 91}% mastery</span>
        </BentoCard>
        <BentoCard className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Needs Focus</span>
            <div className="kpi-card__icon"><AlertCircle size={16} /></div>
          </div>
          <div className="kpi-card__value" style={{ fontSize: '20px' }}>{weakest?.subject || 'Physics'}</div>
          <span className="kpi-card__trend">{weakest?.mastery ?? 74}% mastery — add to focus</span>
        </BentoCard>
        <BentoCard className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Weekly Study</span>
            <div className="kpi-card__icon"><Sparkles size={16} /></div>
          </div>
          <div className="kpi-card__value">{totalWeeklyHours.toFixed(1)}h</div>
          <span className="kpi-card__trend">Target: {weeklyTarget}h / week</span>
        </BentoCard>
        <BentoCard className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Avg Quiz Score</span>
            <div className="kpi-card__icon"><CheckCircle2 size={16} /></div>
          </div>
          <div className="kpi-card__value">{avgQuiz}%</div>
          <span className="kpi-card__trend">Across {quizPerformanceData.length} weeks</span>
        </BentoCard>
      </div>

      {/* Charts */}
      <div className="bento-grid bento-grid--2" style={{ marginBottom: '20px' }}>
        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekly Study Hours</h2>
              <p className="card-subtitle">Hours logged per day this week</p>
            </div>
            <Badge variant="red">{totalWeeklyHours.toFixed(1)}h total</Badge>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyStudyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#25252A" vertical={false} />
                <XAxis dataKey="day" stroke="#71717A" fontSize={12} tickLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#101012', border: '1px solid #25252A', borderRadius: '8px', color: '#fff' }} />
                <Bar dataKey="hours" fill="#257CFF" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>

        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Quiz Accuracy Trend</h2>
              <p className="card-subtitle">Weekly assessment score progression</p>
            </div>
            <Badge variant="success">+16% over 6 wks</Badge>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={quizPerformanceData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#25252A" vertical={false} />
                <XAxis dataKey="week" stroke="#71717A" fontSize={12} tickLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} domain={[50, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#101012', border: '1px solid #25252A', borderRadius: '8px', color: '#fff' }} />
                <Line type="monotone" dataKey="score" stroke="#22C55E" strokeWidth={3} dot={{ r: 4, fill: '#22C55E' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>
      </div>

      {/* Customize Study Plan + Admin Guidance */}
      <div className="bento-grid bento-grid--dashboard" style={{ marginBottom: '20px' }}>
        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Customize My Study Plan</h2>
              <p className="card-subtitle">Adjust your pace, daily target, focus subjects, and personal goals anytime</p>
            </div>
            <Sliders size={18} style={{ color: 'var(--red-primary)' }} />
          </div>

          <form onSubmit={handleSavePlan} className="list-stack">
            <div className="bento-grid bento-grid--2">
              <div className="form-group">
                <label className="form-label">Daily Study Target (minutes)</label>
                <input
                  type="number"
                  min="30"
                  max="480"
                  step="15"
                  className="input-field"
                  value={plan.dailyTargetMinutes}
                  onChange={(e) => setPlan({ ...plan, dailyTargetMinutes: parseInt(e.target.value || '60', 10) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Learning Pace</label>
                <select
                  className="select-field"
                  value={plan.pace}
                  onChange={(e) => setPlan({ ...plan, pace: e.target.value })}
                >
                  {PACE_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bento-grid bento-grid--2">
              <div className="form-group">
                <label className="form-label">Preferred Schedule</label>
                <input
                  className="input-field"
                  value={plan.preferredSchedule}
                  onChange={(e) => setPlan({ ...plan, preferredSchedule: e.target.value })}
                  placeholder="e.g., Evenings, 6–9 PM"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Learning Modality</label>
                <select
                  className="select-field"
                  value={plan.preferredModality}
                  onChange={(e) => setPlan({ ...plan, preferredModality: e.target.value })}
                >
                  {MODALITY_OPTIONS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Priority Focus Subjects</label>
              <div className="pill-group">
                {ALL_SUBJECTS.map((subj) => {
                  const active = (plan.focusSubjects || []).includes(subj)
                  return (
                    <button
                      key={subj}
                      type="button"
                      className={`pill-btn${active ? ' pill-btn--active' : ''}`}
                      onClick={() => toggleFocusSubject(subj)}
                    >
                      {subj}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Plan Notes</label>
              <textarea
                rows={2}
                className="input-field"
                value={plan.customNotes || ''}
                onChange={(e) => setPlan({ ...plan, customNotes: e.target.value })}
                placeholder="Write your weekly focus or exam prep notes..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">Personal Goals</label>
              <div className="list-stack" style={{ marginBottom: '8px' }}>
                {(plan.goals || []).map((g, idx) => (
                  <div key={idx} className="list-row" style={{ padding: '8px 12px' }}>
                    <span style={{ fontSize: '13px' }}>{g}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveGoal(idx)}
                      style={{ color: 'var(--text-muted)', display: 'flex' }}
                      aria-label="Remove goal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  className="input-field"
                  placeholder="Add a new learning goal..."
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                />
                <Button type="button" variant="secondary" icon={Plus} onClick={handleAddGoal}>
                  Add
                </Button>
              </div>
            </div>

            <Button type="submit" variant="primary" icon={Save} disabled={savingPlan}>
              {savingPlan ? 'Saving Plan…' : 'Save My Study Plan'}
            </Button>
          </form>
        </BentoCard>

        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Admin Mentor Guidance</h2>
              <p className="card-subtitle">Personalized feedback and plan recommendations from your admin</p>
            </div>
            <MessageSquareHeart size={18} style={{ color: 'var(--red-primary)' }} />
          </div>
          {guidanceList.length === 0 ? (
            <p className="card-subtitle">No mentor guidance notes yet.</p>
          ) : (
            <div className="list-stack">
              {guidanceList.map((g) => (
                <div key={g.id} className="list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                    <strong>{g.admin_name}</strong>
                    <span style={{ color: 'var(--text-muted)' }}>{g.created_at}</span>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{g.message}</p>
                  {(g.recommended_pace || g.recommended_subject) && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {g.recommended_pace && <Badge variant="red" size="sm">Pace: {g.recommended_pace}</Badge>}
                        {g.recommended_subject && <Badge variant="success" size="sm">Focus: {g.recommended_subject}</Badge>}
                      </div>
                      <Button type="button" variant="secondary" size="sm" onClick={() => applyRecommendedGuidance(g)}>
                        Apply to My Plan
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </BentoCard>
      </div>

      {/* Subject Breakdown + Log Study Session */}
      <div className="bento-grid bento-grid--2">
        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '16px' }}>Subject Breakdown</h2>
          <div className="list-stack">
            {subjectProgress.map((sp) => (
              <div key={sp.subject} className="list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <strong>{sp.subject}</strong>
                  <span>{sp.mastery}% mastery ({sp.completed}/{sp.lessons} lessons)</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar__fill" style={{ width: `${sp.mastery}%` }} />
                </div>
              </div>
            ))}
          </div>
        </BentoCard>

        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '6px' }}>Log Study Session</h2>
          <p className="card-subtitle" style={{ marginBottom: '16px' }}>
            Record offline or self-study time to update your daily target
          </p>
          <form onSubmit={handleLogStudy} className="list-stack">
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select-field" value={subject} onChange={(e) => setSubject(e.target.value)}>
                {ALL_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <input
                type="number"
                min="5"
                max="360"
                className="input-field"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" icon={Plus}>
              Log Study Time
            </Button>
          </form>
        </BentoCard>
      </div>
    </div>
  )
}
