import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import Dashboard from './pages/Dashboard'
import LearningPath from './pages/LearningPath'
import Resources from './pages/Resources'
import Progress from './pages/Progress'
import Assignments from './pages/Assignments'
import Analytics from './pages/Analytics'
import Practice from './pages/Practice'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import Login from './pages/Login'
import AdminPortal from './pages/AdminPortal'

function StudentGuard({ children }) {
  const token = localStorage.getItem('eduadapt_student_token')
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login defaultRole="student" />} />
        <Route path="/admin-login" element={<Login defaultRole="admin" />} />
        <Route path="/admin-portal" element={<AdminPortal />} />
        <Route
          path="/"
          element={
            <StudentGuard>
              <AppLayout />
            </StudentGuard>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="learning-path" element={<LearningPath />} />
          <Route path="resources" element={<Resources />} />
          <Route path="progress" element={<Progress />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="practice" element={<Practice />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
