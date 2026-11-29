import { useEffect, useState } from 'react'
import { Bookmark, Star, Search, ExternalLink, Plus } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import { resourcesData as fallbackResources } from '../data/mockData'
import './pages.css'

const subjectArt = {
  Mathematics: '/subjects/mathematics.jpg',
  Physics: '/subjects/physics.jpg',
  Chemistry: '/subjects/chemistry.jpg',
  Programming: '/subjects/programming.jpg',
}

const subjects = ['All', 'Mathematics', 'Physics', 'Chemistry', 'Programming']
const modalities = ['All', 'Visual', 'Auditory', 'Kinesthetic', 'Reading/Writing']

export default function Resources() {
  const [resources, setResources] = useState(fallbackResources)
  const [subject, setSubject] = useState('All')
  const [modality, setModality] = useState('All')
  const [search, setSearch] = useState('')
  const [showIngest, setShowIngest] = useState(false)
  const [banner, setBanner] = useState('')
  const [form, setForm] = useState({
    title: '',
    subject: 'Mathematics',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org',
    modality: 'Visual',
  })

  const fetchResources = (subj = subject, mod = modality, q = search) => {
    api.getResources({ subject: subj, modality: mod, q })
      .then((res) => {
        if (res?.resources) setResources(res.resources)
      })
      .catch(() => {
        const filtered = fallbackResources.filter((r) => {
          const okSubj = subj === 'All' || r.subject === subj
          const okQ = !q || r.title.toLowerCase().includes(q.toLowerCase()) || r.subject.toLowerCase().includes(q.toLowerCase())
          return okSubj && okQ
        })
        setResources(filtered)
      })
  }

  useEffect(() => {
    fetchResources(subject, modality, search)
  }, [subject, modality, search])

  const handleBookmark = async (id) => {
    try {
      const res = await api.toggleBookmark(id)
      setResources((prev) => prev.map((r) => (r.id === id ? { ...r, bookmarked: res.bookmarked } : r)))
    } catch {
      setResources((prev) => prev.map((r) => (r.id === id ? { ...r, bookmarked: !r.bookmarked } : r)))
    }
  }

  const handleIngest = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    try {
      await api.ingestResource({ ...form, accessibilityTags: ['Captioned'] })
      setBanner(`Added "${form.title}" from ${form.platform}.`)
      setForm({ ...form, title: '' })
      setShowIngest(false)
      fetchResources(subject, modality, search)
    } catch {
      setBanner('Could not add resource.')
    }
  }

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Library</h1>
          <p className="page-subtitle">Curated courses, videos, and interactive labs ranked for your learning profile</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '240px', maxWidth: '100%' }}>
            <Search size={14} style={{ position: 'absolute', left: '14px', top: '13px', color: 'var(--text-muted)' }} />
            <input
              type="search"
              className="input-field"
              style={{ paddingLeft: '36px', borderRadius: '999px' }}
              placeholder="Search library…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button variant="primary" icon={Plus} onClick={() => setShowIngest(!showIngest)}>
            {showIngest ? 'Close' : 'Add Resource'}
          </Button>
        </div>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      {showIngest && (
        <BentoCard style={{ marginBottom: '28px' }}>
          <h2 className="card-title" style={{ marginBottom: '16px' }}>Add External Resource</h2>
          <form onSubmit={handleIngest} className="form-grid">
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Platform</label>
              <select className="select-field" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                <option value="Khan Academy">Khan Academy</option>
                <option value="MIT OpenCourseWare">MIT OpenCourseWare</option>
                <option value="NPTEL">NPTEL</option>
                <option value="freeCodeCamp">freeCodeCamp</option>
                <option value="PhET Interactive">PhET Interactive</option>
                <option value="YouTube EDU">YouTube EDU</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select-field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                <option value="Mathematics">Mathematics</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Programming">Programming</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Modality</label>
              <select className="select-field" value={form.modality} onChange={(e) => setForm({ ...form, modality: e.target.value })}>
                <option value="Visual">Visual</option>
                <option value="Auditory">Auditory</option>
                <option value="Kinesthetic">Kinesthetic</option>
                <option value="Reading/Writing">Reading/Writing</option>
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">URL</label>
              <input className="input-field" type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <Button type="submit" variant="primary">Save to Library</Button>
            </div>
          </form>
        </BentoCard>
      )}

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
        <div className="pill-group">
          {modalities.map((m) => (
            <button
              key={m}
              type="button"
              className={`pill-btn${modality === m ? ' pill-btn--active' : ''}`}
              onClick={() => setModality(m)}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="bento-grid bento-grid--3">
        {resources.map((res) => (
          <BentoCard key={res.id} noPad style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden' }}>
            <div style={{ height: '125px', overflow: 'hidden', borderBottom: '1px solid var(--border)' }}>
              <img
                src={subjectArt[res.subject] || subjectArt.Mathematics}
                alt={res.subject}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '18px', flex: 1 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <Badge variant="elevated" size="sm">{res.platform || 'EduAdapt'}</Badge>
                <button
                  type="button"
                  aria-label="Toggle bookmark"
                  onClick={() => handleBookmark(res.id)}
                  style={{ color: res.bookmarked ? 'var(--red-primary)' : 'var(--text-muted)' }}
                >
                  <Bookmark size={16} fill={res.bookmarked ? 'currentColor' : 'none'} />
                </button>
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 600, letterSpacing: '-0.015em', marginBottom: '8px' }}>
                {res.title}
              </h3>
              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {res.summary || `${res.subject} · ${res.type}`}
              </p>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                <span>{res.modality || 'Visual'} · {res.duration}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
                  <Star size={12} fill="var(--warning)" stroke="var(--warning)" /> {res.rating}
                  {res.matchScore && ` · ${res.matchScore}% match`}
                </span>
              </div>
              <a
                href={res.url || 'https://www.khanacademy.org'}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'block' }}
              >
                <Button variant="secondary" size="sm" fullWidth icon={ExternalLink} iconRight>
                  Launch
                </Button>
              </a>
            </div>
            </div>
          </BentoCard>
        ))}
      </div>
    </div>
  )
}
