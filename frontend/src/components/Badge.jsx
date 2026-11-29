import './Badge.css'

const variantMap = {
  red: 'badge--red',
  success: 'badge--success',
  warning: 'badge--warning',
  muted: 'badge--muted',
  elevated: 'badge--elevated',
}

export default function Badge({ children, variant = 'muted', size = 'md' }) {
  return (
    <span className={`badge badge--${size} ${variantMap[variant] || 'badge--muted'}`}>
      {children}
    </span>
  )
}
