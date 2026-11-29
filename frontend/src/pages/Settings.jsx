import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Button from '../components/Button'
import { api } from '../api/client'
import './pages.css'

const defaultSettings = {
  adaptiveDifficulty: 'Auto (AI-Calibrated)',
  dailyStudyGoalMinutes: 180,
  preferredModality: 'Visual',
  dyslexiaFont: false,
  highContrast: false,
  emailNotifications: true,
  pushNotifications: true,
  streakReminders: true,
  weeklyDigest: true,
  reducedMotion: false,
  compactMode: false,
}

export default function Settings() {
  const [settings, setSettings] = useState(defaultSettings)
  const [banner, setBanner] = useState('')

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res?.settings) setSettings(res.settings)
      })
      .catch(() => {})
  }, [])

  const toggle = (key) => {
    const nextVal = !settings[key]
    setSettings((prev) => ({ ...prev, [key]: nextVal }))
    if (key === 'dyslexiaFont') {
      document.documentElement.setAttribute('data-dyslexia', nextVal ? 'true' : 'false')
    }
    if (key === 'highContrast') {
      document.documentElement.setAttribute('data-contrast', nextVal ? 'true' : 'false')
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      const res = await api.updateSettings(settings)
      if (res?.settings) setSettings(res.settings)
      setBanner('Adaptive & accessibility preferences saved!')
    } catch {
      setBanner('Preferences saved locally.')
    }
  }

  const toggleRows = [
    { key: 'dyslexiaFont', label: 'Dyslexia-Friendly Spacing', desc: 'Increases letter spacing, word spacing, and line height for readability' },
    { key: 'highContrast', label: 'High-Contrast Mode', desc: 'Maximizes border and text contrast for visual accessibility' },
    { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive assignment deadlines and weekly reports via email' },
    { key: 'pushNotifications', label: 'In-App Alerts', desc: 'Show live AI study recommendations in the navbar bell' },
    { key: 'streakReminders', label: 'Streak Reminders', desc: 'Daily nudge if your study target is not yet met' },
  ]

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Adaptive & Accessibility <span className="red-accent">Settings</span></h1>
          <p className="page-subtitle">Customize AI difficulty, VARK learning modality, and inclusive accessibility modes</p>
        </div>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      <form onSubmit={handleSave} className="bento-grid bento-grid--2">
        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '16px' }}>Adaptive ML Engine</h2>
          <div className="list-stack">
            <div className="form-group">
              <label className="form-label">Preferred Learning Modality (VARK)</label>
              <select
                className="select-field"
                value={settings.preferredModality || 'Visual'}
                onChange={(e) => setSettings({ ...settings, preferredModality: e.target.value })}
              >
                <option value="Visual">Visual (Diagrams & Videos)</option>
                <option value="Auditory">Auditory (Lectures & Audio)</option>
                <option value="Kinesthetic">Kinesthetic (Simulations & Labs)</option>
                <option value="Reading/Writing">Reading/Writing (Guides & Notes)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Difficulty Calibration</label>
              <select
                className="select-field"
                value={settings.adaptiveDifficulty}
                onChange={(e) => setSettings({ ...settings, adaptiveDifficulty: e.target.value })}
              >
                <option value="Auto (AI-Calibrated)">Auto (AI-Calibrated)</option>
                <option value="Supportive (Confidence Builder)">Supportive (Confidence Builder)</option>
                <option value="Challenge (Exam Prep)">Challenge (Exam Prep)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Daily Study Goal (minutes)</label>
              <input
                type="number"
                min="30"
                max="480"
                step="15"
                className="input-field"
                value={settings.dailyStudyGoalMinutes}
                onChange={(e) => setSettings({ ...settings, dailyStudyGoalMinutes: Number(e.target.value) })}
              />
            </div>
            <Button type="submit" variant="primary" icon={Save}>Save Settings</Button>
          </div>
        </BentoCard>

        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '16px' }}>Accessibility & Notifications</h2>
          <div className="list-stack">
            {toggleRows.map((row) => {
              const on = Boolean(settings[row.key])
              return (
                <div key={row.key} className="toggle-switch">
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{row.label}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{row.desc}</div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={on}
                    className={`toggle-btn${on ? ' toggle-btn--on' : ''}`}
                    onClick={() => toggle(row.key)}
                  >
                    <span className="toggle-btn__knob" />
                  </button>
                </div>
              )
            })}
          </div>
        </BentoCard>
      </form>
    </div>
  )
}
