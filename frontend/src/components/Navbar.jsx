import { useEffect, useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import {
  Search, Bell, MessageSquare, Menu, X,
  LayoutDashboard, Map, BookOpen, BarChart2,
  ClipboardList, LineChart, Zap, User, Settings,
  GraduationCap, ShieldCheck, Send
} from 'lucide-react'
import Avatar from './Avatar'
import { api } from '../api/client'
import './Navbar.css'

const navLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learning-path', label: 'Learning Path', icon: Map },
  { to: '/resources', label: 'Resources', icon: BookOpen },
  { to: '/progress', label: 'Progress', icon: BarChart2 },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/practice', label: 'Practice', icon: Zap },
]

export default function Navbar() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)

  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(3)

  const [msgOpen, setMsgOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [draftMsg, setDraftMsg] = useState('')

  useEffect(() => {
    api.getNotifications()
      .then((res) => {
        if (res?.notifications) setNotifications(res.notifications)
        if (typeof res?.unreadCount === 'number') setUnreadCount(res.unreadCount)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null)
      return
    }
    const timer = setTimeout(() => {
      api.search(searchQuery.trim())
        .then((res) => setSearchResults(res))
        .catch(() => setSearchResults(null))
    }, 200)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const openNotifications = () => {
    setMsgOpen(false)
    const next = !notifOpen
    setNotifOpen(next)
    if (next) {
      api.getNotifications()
        .then((res) => {
          if (res?.notifications) setNotifications(res.notifications)
          if (typeof res?.unreadCount === 'number') setUnreadCount(res.unreadCount)
        })
        .catch(() => {})
    }
  }

  const markAllRead = () => {
    api.markNotificationsRead()
      .then(() => {
        setUnreadCount(0)
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })))
      })
      .catch(() => setUnreadCount(0))
  }

  const openMessages = () => {
    setNotifOpen(false)
    const next = !msgOpen
    setMsgOpen(next)
    if (next) {
      api.getMessages()
        .then((res) => {
          if (res?.messages) setMessages(res.messages)
        })
        .catch(() => {})
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!draftMsg.trim()) return
    const text = draftMsg.trim()
    setDraftMsg('')
    try {
      await api.sendMessage(text)
      const res = await api.getMessages()
      if (res?.messages) setMessages(res.messages)
    } catch {
      setMessages((prev) => [
        { id: Date.now(), sender: 'Ananya Sharma', role: 'Student', content: text, time_label: 'Just now' },
        ...prev,
      ])
    }
  }

  return (
    <header className="navbar" role="banner">
      <div className="navbar__inner">
        <Link to="/dashboard" className="navbar__logo" aria-label="EduAdapt AI home">
          <div className="navbar__logo-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
              <polygon points="13,3 24,9 13,15 2,9" fill="#257CFF" opacity="0.95" />
              <line x1="20" y1="9" x2="20" y2="17" stroke="#257CFF" strokeWidth="2" strokeLinecap="round" />
              <rect x="17.5" y="17" width="5" height="3.5" rx="1" fill="#257CFF" opacity="0.75" />
              <circle cx="5" cy="21" r="1.4" fill="#257CFF" />
              <circle cx="9" cy="19.5" r="1.4" fill="#257CFF" opacity="0.6" />
              <circle cx="13" cy="21" r="1.4" fill="#257CFF" />
              <line x1="5" y1="21" x2="9" y2="19.5" stroke="#257CFF" strokeWidth="0.9" opacity="0.5" />
              <line x1="9" y1="19.5" x2="13" y2="21" stroke="#257CFF" strokeWidth="0.9" opacity="0.5" />
            </svg>
          </div>
          <span className="navbar__brand">
            EduAdapt<span className="navbar__brand-ai"> AI</span>
          </span>
        </Link>

        <nav className="navbar__nav" aria-label="Main navigation">
          {navLinks.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `navbar__link${isActive ? ' navbar__link--active' : ''}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__actions">
          {searchOpen ? (
            <div className="navbar__search-wrap">
              <div className="navbar__search-inline">
                <Search size={14} className="navbar__search-icon" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search topics, resources…"
                  className="navbar__search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  aria-label="Search"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => {
                    setSearchOpen(false)
                    setSearchQuery('')
                    setSearchResults(null)
                  }}
                  style={{ color: 'var(--text-muted)', display: 'flex' }}
                >
                  <X size={14} />
                </button>
              </div>
              {searchResults && (
                <div className="navbar__popover" style={{ width: '280px' }}>
                  {searchResults.resources?.map((r) => (
                    <button
                      key={`r-${r.id}`}
                      type="button"
                      className="navbar__popover-item"
                      onClick={() => { setSearchOpen(false); navigate('/resources') }}
                    >
                      <span>{r.title}</span>
                      <small>{r.subject} · {r.type}</small>
                    </button>
                  ))}
                  {searchResults.modules?.map((m) => (
                    <button
                      key={`m-${m.id}`}
                      type="button"
                      className="navbar__popover-item"
                      onClick={() => { setSearchOpen(false); navigate('/learning-path') }}
                    >
                      <span>{m.title}</span>
                      <small>{m.subject} · Module</small>
                    </button>
                  ))}
                  {searchResults.assignments?.map((a) => (
                    <button
                      key={`a-${a.id}`}
                      type="button"
                      className="navbar__popover-item"
                      onClick={() => { setSearchOpen(false); navigate('/assignments') }}
                    >
                      <span>{a.title}</span>
                      <small>{a.subject} · Assignment</small>
                    </button>
                  ))}
                  {!searchResults.resources?.length && !searchResults.modules?.length && !searchResults.assignments?.length && (
                    <div style={{ padding: '10px', fontSize: '12px', color: 'var(--text-muted)' }}>No matches found</div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button
              className="navbar__icon-btn"
              aria-label="Open search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={18} />
            </button>
          )}

          <div className="navbar__popover-anchor">
            <button className="navbar__icon-btn" aria-label="Messages" onClick={openMessages}>
              <MessageSquare size={18} />
            </button>
            {msgOpen && (
              <div className="navbar__popover" style={{ width: '320px' }}>
                <div className="navbar__popover-header">
                  <strong>Messages & AI Tutor</strong>
                  <button type="button" onClick={() => setMsgOpen(false)} style={{ color: 'var(--text-muted)' }}>
                    <X size={14} />
                  </button>
                </div>
                <div className="navbar__popover-body">
                  {messages.map((m) => (
                    <div key={m.id} className="navbar__popover-msg">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{m.sender}</strong>
                        <span>{m.time_label}</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>{m.content}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="navbar__popover-form">
                  <input
                    className="navbar__popover-input"
                    placeholder="Ask AI Tutor…"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                  />
                  <button type="submit" className="navbar__popover-send" aria-label="Send message">
                    <Send size={14} />
                  </button>
                </form>
              </div>
            )}
          </div>

          <div className="navbar__popover-anchor">
            <button
              className="navbar__icon-btn navbar__icon-btn--badge"
              aria-label={`Notifications (${unreadCount} unread)`}
              onClick={openNotifications}
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="navbar__badge" aria-hidden="true">{unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className="navbar__popover" style={{ width: '300px' }}>
                <div className="navbar__popover-header">
                  <strong>Notifications</strong>
                  <button type="button" onClick={markAllRead} style={{ fontSize: '11px', color: 'var(--red-primary)' }}>
                    Mark all read
                  </button>
                </div>
                <div className="navbar__popover-body">
                  {notifications.map((n) => (
                    <div key={n.id} className="navbar__popover-msg">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                        <strong style={{ color: n.is_read ? 'var(--text-secondary)' : 'var(--text-primary)' }}>{n.title}</strong>
                        <span>{n.time_label}</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="navbar__more-menu">
            <button className="navbar__icon-btn" aria-label="More options">
              <User size={18} />
            </button>
            <div className="navbar__dropdown">
              <Link to="/profile" className="navbar__dropdown-item">
                <User size={14} /> Profile
              </Link>
              <Link to="/teacher" className="navbar__dropdown-item">
                <GraduationCap size={14} /> Teacher View
              </Link>
              <Link to="/admin" className="navbar__dropdown-item">
                <ShieldCheck size={14} /> Admin View
              </Link>
              <Link to="/settings" className="navbar__dropdown-item">
                <Settings size={14} /> Settings
              </Link>
            </div>
          </div>

          <Link to="/profile" aria-label="My profile">
            <Avatar name="Ananya Sharma" size="sm" />
          </Link>

          <button
            className="navbar__mobile-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="navbar__mobile-menu" role="navigation" aria-label="Mobile navigation">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `navbar__mobile-link${isActive ? ' navbar__mobile-link--active' : ''}`
              }
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          <div className="navbar__mobile-divider" />
          <NavLink to="/profile" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
            <User size={16} /> Profile
          </NavLink>
          <NavLink to="/teacher" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
            <GraduationCap size={16} /> Teacher View
          </NavLink>
          <NavLink to="/admin" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
            <ShieldCheck size={16} /> Admin View
          </NavLink>
          <NavLink to="/settings" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
            <Settings size={16} /> Settings
          </NavLink>
        </div>
      )}
    </header>
  )
}
