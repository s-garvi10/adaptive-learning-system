import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, TrendingUp, AlertCircle, Activity, RefreshCw } from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, Radar,
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import {
  strongWeakTopics as fallbackTopics,
  efficiencyData as fallbackEfficiency,
  performanceData as fallbackPerf,
} from '../data/mockData'
import './pages.css'

export default function Analytics() {
  const navigate = useNavigate()
  const [strongWeak, setStrongWeak] = useState(fallbackTopics)
  const [efficiencyData, setEfficiencyData] = useState(fallbackEfficiency)
  const [performanceData, setPerformanceData] = useState(fallbackPerf)
  const [adaptiveState, setAdaptiveState] = useState(null)
  const [bktMastery, setBktMastery] = useState({ Mathematics: 0.82, Physics: 0.74, Chemistry: 0.79, Programming: 0.91 })
  const [liveEvents, setLiveEvents] = useState([])
  const [dbEngine, setDbEngine] = useState('SQLite')
  const [recommendations, setRecommendations] = useState([])

  const loadAnalytics = () => {
    api.getAnalytics()
      .then((res) => {
        if (!res) return
        if (res.strongWeakTopics) setStrongWeak(res.strongWeakTopics)
        if (res.efficiencyData) setEfficiencyData(res.efficiencyData)
        if (res.performanceData) setPerformanceData(res.performanceData)
        if (res.recommendations) setRecommendations(res.recommendations)
        if (res.adaptiveState) setAdaptiveState(res.adaptiveState)
        if (res.bktMastery) setBktMastery(res.bktMastery)
        if (res.realtime?.liveEvents) setLiveEvents(res.realtime.liveEvents)
        if (res.databaseEngine) setDbEngine(res.databaseEngine)
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadAnalytics()
    const interval = setInterval(loadAnalytics, 10000)
    return () => clearInterval(interval)
  }, [])

  const modalityChartData = adaptiveState?.modalityWeights
    ? Object.entries(adaptiveState.modalityWeights).map(([k, v]) => ({ modality: k, weight: v }))
    : []

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Real-Time <span className="red-accent">Telemetry & Analytics</span></h1>
          <p className="page-subtitle">
            Live ML diagnostics, BKT mastery probabilities, cognitive radar, and retention forecasting
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Button variant="secondary" icon={RefreshCw} onClick={loadAnalytics}>Refresh Telemetry</Button>
          <Button variant="primary" icon={Sparkles} onClick={() => navigate('/practice')}>Practice Weak Topics</Button>
        </div>
      </div>

      {/* ML Engine KPI Strip */}
      <div className="bento-grid bento-grid--4" style={{ marginBottom: '20px' }}>
        <BentoCard className="kpi-card">
          <span className="kpi-card__label">ML Engine</span>
          <div style={{ fontSize: '15px', fontWeight: 700 }}>{adaptiveState?.mlEngine || 'Neural MLP'}</div>
          <Badge variant="red" size="sm">{dbEngine}</Badge>
        </BentoCard>
        <BentoCard className="kpi-card">
          <span className="kpi-card__label">IRT Ability (θ)</span>
          <div className="kpi-card__value">{adaptiveState?.thetaAbility ?? 0.42}</div>
          <span className="kpi-card__trend">Target: {adaptiveState?.recommendedDifficulty || 'Intermediate'}</span>
        </BentoCard>
        <BentoCard className="kpi-card">
          <span className="kpi-card__label">Cognitive Load Index</span>
          <div className="kpi-card__value">{adaptiveState?.cognitiveLoadIndex ?? 58}%</div>
          <span className="kpi-card__trend">Optimal zone (40–70%)</span>
        </BentoCard>
        <BentoCard className="kpi-card">
          <span className="kpi-card__label">Top Predicted Modality</span>
          <div className="kpi-card__value" style={{ fontSize: '22px' }}>{adaptiveState?.preferredModality || 'Visual'}</div>
          <span className="kpi-card__trend">VARK Neural Output</span>
        </BentoCard>
      </div>

      {/* Radar + Retention Forecast */}
      <div className="bento-grid bento-grid--2" style={{ marginBottom: '20px' }}>
        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">6-Axis Cognitive Radar</h2>
              <p className="card-subtitle">Memory, Progress, Growth, Efficiency, Learning & Mindset</p>
            </div>
            <Badge variant="red">Live Profile</Badge>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={performanceData}>
                <PolarGrid stroke="#25252A" />
                <PolarAngleAxis dataKey="category" stroke="#A1A1AA" fontSize={12} />
                <Radar dataKey="score" stroke="#257CFF" fill="#257CFF" fillOpacity={0.35} />
                <Tooltip contentStyle={{ backgroundColor: '#101012', border: '1px solid #25252A', borderRadius: '8px', color: '#fff' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>

        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Ebbinghaus Retention Forecast</h2>
              <p className="card-subtitle">Predicted memory retention over 14 days without review</p>
            </div>
            <Badge variant="warning">Spaced Repetition</Badge>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={adaptiveState?.retentionForecast || []} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#25252A" vertical={false} />
                <XAxis dataKey="day" stroke="#71717A" fontSize={12} tickLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} domain={[20, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#101012', border: '1px solid #25252A', borderRadius: '8px', color: '#fff' }} />
                <Line type="monotone" dataKey="retention" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4, fill: '#F59E0B' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>
      </div>

      {/* Efficiency + BKT Mastery */}
      <div className="bento-grid bento-grid--2" style={{ marginBottom: '20px' }}>
        <BentoCard>
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Learning Efficiency</h2>
              <p className="card-subtitle">Retention-weighted output from Apr to Oct</p>
            </div>
            <Badge variant="success">+20% since Apr</Badge>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={efficiencyData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="effGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#257CFF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#257CFF" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#25252A" vertical={false} />
                <XAxis dataKey="month" stroke="#71717A" fontSize={12} tickLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} domain={[50, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#101012', border: '1px solid #25252A', borderRadius: '8px', color: '#fff' }} />
                <Area type="monotone" dataKey="efficiency" stroke="#257CFF" strokeWidth={3} fill="url(#effGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>

        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '12px' }}>Bayesian Knowledge Tracing (BKT) Mastery</h2>
          <div className="list-stack" style={{ marginBottom: '16px' }}>
            {Object.entries(bktMastery).map(([subj, prob]) => {
              const pct = Math.round(prob * 100)
              return (
                <div key={subj} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <strong>{subj}</strong>
                    <span>P(Mastery) = {prob} ({pct}%)</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar__fill progress-bar__fill--success" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          {modalityChartData.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {modalityChartData.map((m) => (
                <Badge key={m.modality} variant="elevated" size="sm">
                  {m.modality}: {m.weight}%
                </Badge>
              ))}
            </div>
          )}
        </BentoCard>
      </div>

      {/* Live Telemetry Feed & Strong/Weak */}
      <div className="bento-grid bento-grid--2" style={{ marginBottom: '20px' }}>
        <BentoCard>
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={16} style={{ color: 'var(--red-primary)' }} /> Live Telemetry Stream
            </h2>
            <Badge variant="red" size="sm">Auto-sync 10s</Badge>
          </div>
          <div className="list-stack">
            {liveEvents.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>No telemetry events recorded yet.</p>
            ) : (
              liveEvents.slice(0, 6).map((ev, idx) => (
                <div key={idx} className="list-row">
                  <div className="list-row__main">
                    <div className="list-row__title">{ev.detail}</div>
                    <div className="list-row__meta">
                      <Badge variant="elevated" size="sm">{ev.eventType}</Badge>
                      <span>{ev.subject}</span>
                      <span>· {ev.timestamp}</span>
                    </div>
                  </div>
                  <Badge variant="success" size="sm">{ev.impact}</Badge>
                </div>
              ))
            )}
          </div>
        </BentoCard>

        <BentoCard>
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={16} style={{ color: 'var(--success)' }} /> Strong & Focus Topics
            </h2>
          </div>
          <div className="list-stack">
            {strongWeak.strong.slice(0, 2).map((item) => (
              <div key={item.topic} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title">{item.topic}</div>
                  <div className="list-row__meta">{item.subject}</div>
                </div>
                <Badge variant="success">{item.score}%</Badge>
              </div>
            ))}
            {strongWeak.weak.slice(0, 2).map((item) => (
              <div key={item.topic} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertCircle size={14} style={{ color: 'var(--warning)' }} /> {item.topic}
                  </div>
                  <div className="list-row__meta">{item.subject}</div>
                </div>
                <Badge variant="warning">{item.score}%</Badge>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>

      {recommendations.length > 0 && (
        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '14px' }}>Adaptive AI Recommendations</h2>
          <div className="list-stack">
            {recommendations.map((rec) => (
              <div key={rec.id} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title">{rec.topic} ({rec.subject})</div>
                  <div className="list-row__meta">{rec.action}</div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigate('/practice')}>
                  Drill Now
                </Button>
              </div>
            ))}
          </div>
        </BentoCard>
      )}
    </div>
  )
}
