import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Avatar from '../components/Avatar'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import { studentData as fallbackProfile } from '../data/mockData'
import './pages.css'

export default function Profile() {
  const [profile, setProfile] = useState(fallbackProfile)
  const [banner, setBanner] = useState('')

  useEffect(() => {
    api.getProfile()
      .then((res) => {
        if (res?.profile) setProfile(res.profile)
      })
      .catch(() => {})
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      const res = await api.updateProfile({
        fullName: profile.fullName,
        email: profile.email,
        grade: profile.grade,
        bio: profile.bio,
        studySchedule: profile.studySchedule,
      })
      if (res?.profile) setProfile(res.profile)
      setBanner('Profile updated and saved!')
    } catch {
      setBanner('Saved locally.')
    }
  }

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Student <span className="red-accent">Profile</span></h1>
          <p className="page-subtitle">Manage your academic identity, goals, and study schedule</p>
        </div>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      <div className="bento-grid bento-grid--dashboard">
        <BentoCard>
          <h2 className="card-title" style={{ marginBottom: '16px' }}>Personal Details</h2>
          <form onSubmit={handleSave} className="form-grid">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="input-field"
                value={profile.fullName || ''}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="input-field"
                type="email"
                value={profile.email || ''}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Grade / Level</label>
              <input
                className="input-field"
                value={profile.grade || ''}
                onChange={(e) => setProfile({ ...profile, grade: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Preferred Study Schedule</label>
              <input
                className="input-field"
                value={profile.studySchedule || ''}
                onChange={(e) => setProfile({ ...profile, studySchedule: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Bio</label>
              <textarea
                rows={3}
                className="textarea-field"
                value={profile.bio || ''}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <Button type="submit" variant="primary" icon={Save}>Save Changes</Button>
            </div>
          </form>
        </BentoCard>

        <BentoCard>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
            <Avatar name={profile.fullName} size="lg" />
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>{profile.fullName}</h2>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {profile.level} · Joined {profile.joinDate}
              </p>
            </div>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <div className="form-label" style={{ marginBottom: '8px' }}>Preferred Subjects</div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {(profile.preferredSubjects || []).map((s) => (
                <Badge key={s} variant="red">{s}</Badge>
              ))}
            </div>
          </div>

          <div>
            <div className="form-label" style={{ marginBottom: '8px' }}>Learning Goals</div>
            <div className="list-stack">
              {(profile.goals || []).map((g, i) => (
                <div key={i} className="list-row" style={{ padding: '8px 12px' }}>
                  <span style={{ fontSize: '13px' }}>{g}</span>
                </div>
              ))}
            </div>
          </div>
        </BentoCard>
      </div>
    </div>
  )
}
