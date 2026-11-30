import { useEffect, useState } from 'react'
import { CheckCircle, Plus } from 'lucide-react'
import BentoCard from '../components/BentoCard'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { api } from '../api/client'
import { assignmentsData as fallbackAssignments } from '../data/mockData'
import './pages.css'

const statusTabs = ['all', 'pending', 'overdue', 'submitted', 'completed']

const statusVariant = {
  pending: 'warning',
  overdue: 'red',
  submitted: 'elevated',
  completed: 'success',
}

export default function Assignments() {
  const [assignments, setAssignments] = useState(fallbackAssignments)
  const [statusFilter, setStatusFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('Mathematics')
  const [dueDate, setDueDate] = useState('Oct 20, 2026')
  const [priority, setPriority] = useState('medium')
  const [banner, setBanner] = useState('')

  const loadAssignments = (st = statusFilter) => {
    api.getAssignments({ status: st })
      .then((res) => {
        if (res?.assignments) setAssignments(res.assignments)
      })
      .catch(() => {
        setAssignments(
          st === 'all'
            ? fallbackAssignments
            : fallbackAssignments.filter((a) => a.status === st)
        )
      })
  }

  useEffect(() => {
    loadAssignments(statusFilter)
  }, [statusFilter])

  const handleSubmitAssignment = async (item) => {
    try {
      await api.updateAssignment(item.id, {
        status: 'submitted',
        submissionNote: 'Submitted via EduAdapt Student Portal',
      })
      setBanner(`Submitted "${item.title}"!`)
      loadAssignments(statusFilter)
    } catch {
      setAssignments((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, status: 'submitted' } : a))
      )
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    try {
      await api.createAssignment({ title: title.trim(), subject, dueDate, priority })
      setTitle('')
      setShowForm(false)
      setBanner('New assignment added.')
      loadAssignments(statusFilter)
    } catch {
      setBanner('Failed to create assignment.')
    }
  }

  return (
    <div className="page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">My <span className="red-accent">Assignments</span></h1>
          <p className="page-subtitle">Track due dates, submit work, and review graded scores</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Assignment'}
        </Button>
      </div>

      {banner && <div className="status-banner">{banner}</div>}

      {showForm && (
        <BentoCard style={{ marginBottom: '20px' }}>
          <h2 className="card-title" style={{ marginBottom: '14px' }}>Create Assignment Task</h2>
          <form onSubmit={handleCreate} className="form-grid">
            <div className="form-group">
              <label className="form-label">Title</label>
              <input
                className="input-field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Calculus Derivatives Worksheet"
                required
              />
            </div>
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
              <label className="form-label">Due Date</label>
              <input className="input-field" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="select-field" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <Button type="submit" variant="primary">Save Assignment</Button>
            </div>
          </form>
        </BentoCard>
      )}

      <div className="filter-bar">
        <div className="pill-group">
          {statusTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`pill-btn${statusFilter === tab ? ' pill-btn--active' : ''}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <BentoCard>
        <div className="list-stack">
          {assignments.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', padding: '12px' }}>No assignments match this filter.</p>
          ) : (
            assignments.map((item) => (
              <div key={item.id} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title">{item.title}</div>
                  <div className="list-row__meta">
                    <Badge variant="elevated" size="sm">{item.subject}</Badge>
                    <span>Due: {item.dueDate}</span>
                    <span>· Priority: {item.priority}</span>
                    {item.score !== null && <span>· Score: <strong>{item.score}%</strong></span>}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Badge variant={statusVariant[item.status] || 'muted'}>
                    {item.status.toUpperCase()}
                  </Badge>
                  {(item.status === 'pending' || item.status === 'overdue') && (
                    <Button variant="primary" size="sm" icon={CheckCircle} onClick={() => handleSubmitAssignment(item)}>
                      Submit
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </BentoCard>
    </div>
  )
}
