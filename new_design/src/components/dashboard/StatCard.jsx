const StatCard = ({ title, value, subtitle, icon, color = 'green', onClick, isActive = false, share = 0 }) => {
  const isAmber = color === 'yellow' || color === 'amber';
  

  return (
    <div
      className={`stat-card${isActive ? ' stat-card--active' : ''}${onClick ? ' stat-card--clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      <div className="stat-info">
        <div className="stat-lbl">{title}</div>
        <div className="stat-val">
          <div className="stat-num">{value}</div>
          <span className="stat-note">{subtitle}</span>
        </div>
        {/* Share of the patents in the list, 0 to 100 */}
        <div className="stat-bar" aria-hidden="true">
          <div className={`stat-fill ${color}`} style={{ width: `${share}%` }} />
        </div>
      </div>
      <div className={`stat-ico${isAmber ? ' amber' : ''}`}>
        {icon}
      </div>

      {/* Active indicator dot */}
      {isActive && <div className="stat-active-dot" />}

    </div>
  );
};

export default StatCard;
