import './statCard.css';

const StatCard = ({ title, value, icon, trend, trendValue, color = 'blue', onClick, subtitle }) => {
  return (
    <div className={`stat-card stat-card-${color}`} onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="stat-card-header">
        <div className="stat-card-icon">
          {icon}
        </div>
        {trend && (
          <div className={`stat-card-trend ${trend === 'up' ? 'trend-up' : 'trend-down'}`}>
            <span className="trend-icon">{trend === 'up' ? '↑' : '↓'}</span>
            <span className="trend-value">{trendValue}</span>
          </div>
        )}
      </div>
      <div className="stat-card-content">
        <h3 className="stat-card-title">{title}</h3>
        <p className="stat-card-value">{value}</p>
        {subtitle && <p className="stat-card-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
};

export default StatCard;
