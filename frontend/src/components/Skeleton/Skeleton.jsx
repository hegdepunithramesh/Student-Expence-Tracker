import './skeleton.css';

export const CardSkeleton = () => (
  <div className="skeleton-card">
    <div className="skeleton skeleton-title"></div>
    <div className="skeleton skeleton-text"></div>
    <div className="skeleton skeleton-text short"></div>
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="skeleton-table">
    {[...Array(rows)].map((_, i) => (
      <div key={i} className="skeleton-table-row">
        <div className="skeleton skeleton-avatar"></div>
        <div className="skeleton skeleton-text"></div>
        <div className="skeleton skeleton-text short"></div>
        <div className="skeleton skeleton-text mini"></div>
      </div>
    ))}
  </div>
);

export const ChartSkeleton = () => (
  <div className="skeleton-chart">
    <div className="skeleton skeleton-chart-bars">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="skeleton-bar" style={{ height: `${Math.random() * 60 + 40}%` }}></div>
      ))}
    </div>
  </div>
);

export const StatCardSkeleton = () => (
  <div className="skeleton-stat-card">
    <div className="skeleton skeleton-icon"></div>
    <div className="skeleton-stat-content">
      <div className="skeleton skeleton-text mini"></div>
      <div className="skeleton skeleton-number"></div>
    </div>
  </div>
);
