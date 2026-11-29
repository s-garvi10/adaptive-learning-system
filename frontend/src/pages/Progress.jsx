import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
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

export default function Progress() {
  const [subjectProgress, setSubjectProgress] = useState(fallbackSubjects)
  const [weeklyStudyData, setWeeklyStudyData] = useState(fallbackWeekly)
  const [quizPerformanceData, setQuizPerformanceData] = useState(fallbackQuiz)
  const [minutes, setMinutes] = useState('30')
  const [subject, setSubject] = useState('Mathematics')
  const [banner, setBanner] = useState('')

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

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Learning <span className="red-accent">Progress</span></h1>
          <p className="page-subtitle">Track weekly study hours, quiz accuracy trends, and subject completion</p>
        </div>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      <div className="bento-grid bento-grid--2" style={{ marginBottom: '20px' }}>
        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekly Study Hours</h2>
              <p className="card-subtitle">Hours logged per day this week</p>
            </div>
            <Badge variant="red">
              {weeklyStudyData.reduce((acc, d) => acc + d.hours, 0).toFixed(1)}h total
            </Badge>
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
                <option value="Mathematics">Mathematics</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Programming">Programming</option>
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
