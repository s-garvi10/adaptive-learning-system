import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, RotateCcw, Zap, Cpu } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import { practiceQuestions as fallbackQuestions } from '../data/mockData'
import './pages.css'

const subjects = ['All', 'Mathematics', 'Physics', 'Chemistry', 'Programming']

export default function Practice() {
  const [subject, setSubject] = useState('All')
  const [questions, setQuestions] = useState(fallbackQuestions)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  const loadQuestions = (subj = subject) => {
    api.getPracticeQuestions({ subject: subj })
      .then((res) => {
        if (res?.questions?.length) {
          setQuestions(res.questions)
          setCurrentIdx(0)
          setAnswers({})
          setResult(null)
        }
      })
      .catch(() => {
        const filtered = subj === 'All'
          ? fallbackQuestions
          : fallbackQuestions.filter((q) => q.subject === subj)
        setQuestions(filtered.length ? filtered : fallbackQuestions)
        setCurrentIdx(0)
        setAnswers({})
        setResult(null)
      })
  }

  useEffect(() => {
    loadQuestions(subject)
  }, [subject])

  const currentQ = questions[currentIdx]
  const answeredCount = Object.keys(answers).length

  const selectOption = (qId, optIdx) => {
    if (result) return
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }))
  }

  const handleSubmit = async () => {
    const payload = questions
      .filter((q) => answers[q.id] !== undefined)
      .map((q) => ({ question_id: q.id, selected: answers[q.id] }))
    if (payload.length === 0) return

    try {
      const res = await api.submitPractice(subject, payload)
      setResult(res)
    } catch {
      let score = 0
      const resList = payload.map((p) => {
        const q = questions.find((item) => item.id === p.question_id)
        const isCorrect = q && p.selected === q.correct
        if (isCorrect) score += 1
        return {
          question_id: p.question_id,
          selected: p.selected,
          correct: q?.correct,
          is_correct: isCorrect,
          explanation: q?.explanation || '',
        }
      })
      setResult({
        score,
        total: payload.length,
        accuracy: Math.round((score / payload.length) * 100),
        results: resList,
      })
    }
  }

  const handleReset = () => {
    setAnswers({})
    setResult(null)
    setCurrentIdx(0)
  }

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">IRT Adaptive <span className="red-accent">Practice</span></h1>
          <p className="page-subtitle">Item Response Theory & Bayesian Knowledge Tracing calibrate difficulty in real time</p>
        </div>
        <Badge variant="red">{answeredCount}/{questions.length} Answered</Badge>
      </div>

      <div className="filter-bar">
        <div className="pill-group">
          {subjects.map((s) => (
            <button
              key={s}
              type="button"
              className={`pill-btn${subject === s ? ' pill-btn--active' : ''}`}
              onClick={() => setSubject(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {result ? (
        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Quiz Results & ML Calibration</h2>
              <p className="card-subtitle">
                Score: {result.score} / {result.total} ({result.accuracy}% accuracy)
                {result.thetaAbility !== undefined && ` · Updated IRT θ = ${result.thetaAbility}`}
              </p>
            </div>
            <Button variant="primary" icon={RotateCcw} onClick={handleReset}>
              Try Again
            </Button>
          </div>

          {result.adaptiveState && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(255,30,45,0.08)',
                border: '1px solid rgba(255,30,45,0.25)',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <Cpu size={16} style={{ color: 'var(--red-primary)' }} />
              <span style={{ fontSize: '13px' }}>
                Next Recommended Difficulty: <strong>{result.adaptiveState.recommendedDifficulty}</strong> · Cognitive Load: <strong>{result.adaptiveState.cognitiveLoadIndex}%</strong>
              </span>
            </div>
          )}

          <div className="list-stack">
            {result.results.map((r, idx) => {
              const q = questions.find((item) => item.id === r.question_id)
              return (
                <div key={r.question_id} className="list-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '14px' }}>Q{idx + 1}. {q?.question}</strong>
                    {r.is_correct ? (
                      <Badge variant="success"><CheckCircle2 size={12} /> Correct</Badge>
                    ) : (
                      <Badge variant="red"><XCircle size={12} /> Incorrect</Badge>
                    )}
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{r.explanation}</p>
                </div>
              )
            })}
          </div>
        </BentoCard>
      ) : currentQ ? (
        <BentoCard>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Badge variant="red">{currentQ.subject}</Badge>
              <Badge variant="elevated">{currentQ.difficulty}</Badge>
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Question {currentIdx + 1} of {questions.length}
            </span>
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '18px' }}>{currentQ.question}</h2>

          <div className="list-stack" style={{ marginBottom: '22px' }}>
            {currentQ.options.map((opt, idx) => {
              const selected = answers[currentQ.id] === idx
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectOption(currentQ.id, idx)}
                  style={{
                    textAlign: 'left',
                    padding: '13px 16px',
                    borderRadius: '12px',
                    border: `1px solid ${selected ? 'var(--red-primary)' : 'var(--border)'}`,
                    background: selected ? 'rgba(255,30,45,0.14)' : 'var(--card-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    fontWeight: selected ? 600 : 400,
                    transition: 'all 150ms ease',
                  }}
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <Button
                variant="secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                disabled={currentIdx >= questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next
              </Button>
            </div>
            <Button
              variant="primary"
              icon={Zap}
              disabled={answeredCount === 0}
              onClick={handleSubmit}
            >
              Submit Quiz ({answeredCount})
            </Button>
          </div>
        </BentoCard>
      ) : null}
    </div>
  )
}
