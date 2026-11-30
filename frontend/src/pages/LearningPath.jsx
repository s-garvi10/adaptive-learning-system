import { useEffect, useState } from 'react'
import { CheckCircle2, Lock, PlayCircle, Sparkles } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { api } from '../api/client'
import { learningPathData as fallbackPath } from '../data/mockData'
import './pages.css'

export default function LearningPath() {
  const [subjectsMap, setSubjectsMap] = useState(fallbackPath)
  const [selectedSubject, setSelectedSubject] = useState('Mathematics')
  const [banner, setBanner] = useState('')

  const loadPath = () => {
    api.getLearningPath()
      .then((res) => {
        if (res?.subjects) {
          setSubjectsMap(res.subjects)
          if (!res.subjects[selectedSubject]) {
            const first = Object.keys(res.subjects)[0]
            if (first) setSelectedSubject(first)
          }
        }
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadPath()
  }, [])

  const subjects = Object.keys(subjectsMap)
  const modules = subjectsMap[selectedSubject] || []

  const handleComplete = async (mod) => {
    try {
      await api.completeModule(mod.id, 92)
      setBanner(`Completed "${mod.title}"! Next module unlocked.`)
      loadPath()
    } catch {
      // fallback local update if backend not running
      setSubjectsMap((prev) => {
        const list = [...(prev[selectedSubject] || [])]
        const idx = list.findIndex((m) => m.id === mod.id)
        if (idx >= 0) {
          list[idx] = { ...list[idx], status: 'completed', score: 92 }
          if (idx + 1 < list.length && list[idx + 1].status === 'locked') {
            list[idx + 1] = { ...list[idx + 1], status: 'current' }
          }
        }
        return { ...prev, [selectedSubject]: list }
      })
      setBanner(`Completed "${mod.title}"!`)
    }
  }

  const completedCount = modules.filter((m) => m.status === 'completed').length
  const pct = modules.length ? Math.round((completedCount / modules.length) * 100) : 0

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Adaptive <span className="red-accent">Learning Path</span></h1>
          <p className="page-subtitle">Structured mastery roadmap tailored to your pace and quiz accuracy</p>
        </div>
        <Badge variant="red">{completedCount}/{modules.length} Completed ({pct}%)</Badge>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      <div className="filter-bar">
        <div className="pill-group">
          {subjects.map((subj) => (
            <button
              key={subj}
              type="button"
              className={`pill-btn${selectedSubject === subj ? ' pill-btn--active' : ''}`}
              onClick={() => setSelectedSubject(subj)}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      <BentoCard style={{ marginBottom: '20px' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">{selectedSubject} Roadmap</h2>
            <p className="card-subtitle">Complete your active module to automatically unlock the next topic</p>
          </div>
          <Sparkles size={18} style={{ color: 'var(--red-primary)' }} />
        </div>
        <div className="progress-bar" style={{ marginBottom: '20px' }}>
          <div className="progress-bar__fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="list-stack">
          {modules.map((mod, idx) => {
            const isCompleted = mod.status === 'completed'
            const isCurrent = mod.status === 'current'
            const isLocked = mod.status === 'locked'

            return (
              <div key={mod.id} className="list-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isCompleted
                        ? 'rgba(34,197,94,0.14)'
                        : isCurrent
                          ? 'rgba(255,30,45,0.16)'
                          : 'var(--card-bg)',
                      color: isCompleted
                        ? 'var(--success)'
                        : isCurrent
                          ? 'var(--red-primary)'
                          : 'var(--text-muted)',
                      flexShrink: 0,
                    }}
                  >
                    {isCompleted ? <CheckCircle2 size={18} /> : isCurrent ? <PlayCircle size={18} /> : <Lock size={18} />}
                  </div>
                  <div className="list-row__main">
                    <div className="list-row__title">
                      {idx + 1}. {mod.title}
                    </div>
                    <div className="list-row__meta">
                      <span>{mod.duration || '25 min'}</span>
                      {mod.description && <span>· {mod.description}</span>}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {isCompleted && <Badge variant="success">Score: {mod.score ?? 90}%</Badge>}
                  {isCurrent && (
                    <Button variant="primary" size="sm" onClick={() => handleComplete(mod)}>
                      Mark Complete
                    </Button>
                  )}
                  {isLocked && <Badge variant="muted">Locked</Badge>}
                </div>
              </div>
            )
          })}
        </div>
      </BentoCard>
    </div>
  )
}
