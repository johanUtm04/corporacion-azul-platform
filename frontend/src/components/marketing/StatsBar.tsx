interface StatsBarProps {
  fourthLabel?: string
  className?: string
}

export default function StatsBar({
  fourthLabel = 'Equipo humano',
  className = '',
}: StatsBarProps) {
  const stats = [
    { value: '+120', label: 'Proyectos realizados' },
    { value: '98%', label: 'Satisfacción de clientes' },
    { value: '+25', label: 'Años de experiencia' },
    { value: '+50', label: fourthLabel },
  ]

  return (
    <section
      className={`mkt-section mkt-stats-band${
        className ? ` ${className}` : ''
      }`}
      aria-label="Cifras de Corporación Azul"
    >
      <div className="mkt-container">
        <dl className="mkt-stats-grid">
          {stats.map((stat) => (
            <div key={stat.label} className="mkt-stat-item">
              <dd className="mkt-stat-value">{stat.value}</dd>
              <dt className="mkt-stat-label">{stat.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
