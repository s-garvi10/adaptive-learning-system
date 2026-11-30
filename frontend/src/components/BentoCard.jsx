import './BentoCard.css'

export default function BentoCard({ children, className = '', style = {}, noPad = false }) {
  return (
    <div
      className={`bento-card${noPad ? ' bento-card--no-pad' : ''} ${className}`}
      style={style}
    >
      {children}
    </div>
  )
}
