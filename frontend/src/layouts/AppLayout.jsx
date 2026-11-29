import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Map, BookOpen, BarChart2, ClipboardList,
  LineChart, Zap, User, Settings, GraduationCap, ShieldCheck,
  Search, Bell, MessageSquare, Menu, X, Send
} from 'lucide-react'
import Avatar from '../components/Avatar'
import { api } from '../api/client'
import './AppLayout.css'
import '../components/Navbar.css'

const primaryNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learning-path', label: 'Path', icon: Map },
  { to: '/resources', label: 'My Courses', icon: BookOpen },
  { to: '/progress', label: 'Progress', icon: BarChart2 },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/practice', label: 'Practice', icon: Zap },
]

const bottomNav = [
  { to: '/teacher', label: 'Teacher View', icon: GraduationCap },
  { to: '/admin', label: 'Admin View', icon: ShieldCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function AppLayout() {
  const navigate = useNavigate()
  const searchRef = useRef(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(3)
  const [msgOpen, setMsgOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [draftMsg, setDraftMsg] = useState('')

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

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
    }, 180)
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
      // ignore
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar${sidebarOpen ? ' sidebar--open' : ''}`} aria-label="Primary sidebar">
        <div>
          <Link to="/dashboard" className="sidebar__brand" onClick={() => setSidebarOpen(false)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#257CFF" fillOpacity="0.18" />
              <circle cx="12" cy="12" r="4" fill="#38BDF8" />
              <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span>
              EduAdapt <span className="sidebar__brand-ai">AI</span>
            </span>
          </Link>

          <nav className="sidebar__nav">
            {primaryNav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
              >
                <Icon size={16} strokeWidth={1.75} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar__footer">
          {bottomNav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
            >
              <Icon size={15} strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </aside>

      <div className="app-workspace">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="cmd-search-wrap">
            <div className="cmd-search">
              <Search size={15} style={{ color: 'var(--text-muted)' }} />
              <input
                ref={searchRef}
                type="search"
                className="cmd-search__input"
                placeholder="Search courses, topics, or press Ctrl+K..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <span className="cmd-search__kbd">⌘K</span>
            </div>
            {searchResults && (
              <div className="navbar__popover" style={{ width: '100%', left: 0 }}>
                {searchResults.resources?.map((r) => (
                  <button key={`r-${r.id}`} type="button" className="navbar__popover-item" onClick={() => { setSearchQuery(''); setSearchResults(null); navigate('/resources') }}>
                    <span>{r.title}</span>
                    <small>{r.subject} · {r.type}</small>
                  </button>
                ))}
                {searchResults.modules?.map((m) => (
                  <button key={`m-${m.id}`} type="button" className="navbar__popover-item" onClick={() => { setSearchQuery(''); setSearchResults(null); navigate('/learning-path') }}>
                    <span>{m.title}</span>
                    <small>{m.subject} · Module</small>
                  </button>
                ))}
                {!searchResults.resources?.length && !searchResults.modules?.length && (
                  <div style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-muted)' }}>No matches found</div>
                )}
              </div>
            )}
          </div>

          <div className="topbar__actions">
            <div className="navbar__popover-anchor">
              <button className="navbar__icon-btn" aria-label="Messages" onClick={openMessages}>
                <MessageSquare size={16} />
              </button>
              {msgOpen && (
                <div className="navbar__popover" style={{ width: '310px' }}>
                  <div className="navbar__popover-header">
                    <strong>AI Tutor & Messages</strong>
                    <button type="button" onClick={() => setMsgOpen(false)} style={{ color: 'var(--text-muted)' }}><X size={14} /></button>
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
                    <input className="navbar__popover-input" placeholder="Ask AI Tutor…" value={draftMsg} onChange={(e) => setDraftMsg(e.target.value)} />
                    <button type="submit" className="navbar__popover-send"><Send size={13} /></button>
                  </form>
                </div>
              )}
            </div>

            <div className="navbar__popover-anchor">
              <button className="navbar__icon-btn" aria-label="Notifications" onClick={openNotifications}>
                <Bell size={16} />
                {unreadCount > 0 && <span className="navbar__badge">{unreadCount}</span>}
              </button>
              {notifOpen && (
                <div className="navbar__popover" style={{ width: '300px' }}>
                  <div className="navbar__popover-header">
                    <strong>Notifications</strong>
                    <button
                      type="button"
                      onClick={() => api.markNotificationsRead().then(() => setUnreadCount(0)).catch(() => setUnreadCount(0))}
                      style={{ fontSize: '11px', color: 'var(--red-bright)' }}
                    >
                      Mark read
                    </button>
                  </div>
                  <div className="navbar__popover-body">
                    {notifications.map((n) => (
                      <div key={n.id} className="navbar__popover-msg">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>{n.title}</strong>
                          <span>{n.time_label}</span>
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link to="/profile" aria-label="Profile">
              <Avatar name="Ananya Sharma" size="sm" />
            </Link>
          </div>
        </header>

        <main className="app-main" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
