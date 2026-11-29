import './Button.css'

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon = null,
  iconRight = false,
  disabled = false,
  onClick,
  type = 'button',
  fullWidth = false,
  ariaLabel,
}) {
  return (
    <button
      type={type}
      className={`btn btn--${variant} btn--${size}${fullWidth ? ' btn--full' : ''}`}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {Icon && !iconRight && <Icon size={14} aria-hidden="true" className="btn__icon" />}
      <span>{children}</span>
      {Icon && iconRight && <Icon size={14} aria-hidden="true" className="btn__icon" />}
    </button>
  )
}
