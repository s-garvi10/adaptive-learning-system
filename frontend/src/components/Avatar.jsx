import './Avatar.css'

export default function Avatar({ name = 'User', size = 'md', src = null }) {
  const initials = name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className={`avatar avatar--${size}`} aria-label={name} title={name}>
      {src ? (
        <img src={src} alt={name} className="avatar__img" />
      ) : (
        <span className="avatar__initials" aria-hidden="true">{initials}</span>
      )}
    </div>
  )
}
