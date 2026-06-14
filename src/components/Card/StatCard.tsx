interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: { value: number; isUp: boolean };
  description?: string;
  color?: 'primary' | 'success' | 'warning' | 'danger';
}

export default function StatCard({ title, value, icon, trend, description, color = 'primary' }: StatCardProps) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-500',
    success: 'bg-success-50 text-success-500',
    warning: 'bg-warning-50 text-warning-500',
    danger: 'bg-danger-50 text-danger-500',
  };

  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-neutral-500 mb-1">{title}</p>
          <p className="text-2xl font-bold text-neutral-700 num-text">{value}</p>
          {trend && trend.value !== 0 && (
            <div className={`flex items-center gap-1 mt-2 text-xs ${trend.isUp ? 'text-success-500' : 'text-danger-500'}`}>
              <span>{trend.isUp ? '↑' : '↓'}</span>
              <span>{Math.abs(trend.value)}%</span>
              <span className="text-neutral-400 ml-1">较上月</span>
            </div>
          )}
          {description && (
            <p className="text-xs text-neutral-400 mt-2">{description}</p>
          )}
        </div>
        {icon && (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
