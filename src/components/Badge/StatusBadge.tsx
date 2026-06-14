interface StatusBadgeProps {
  status: string;
  type: 'trip' | 'reimburse' | 'approval' | 'custom';
  customLabels?: Record<string, string>;
  customColors?: Record<string, string>;
  size?: 'sm' | 'md';
}

const tripLabels: Record<string, string> = {
  draft: '草稿',
  pending: '审批中',
  approved: '已通过',
  rejected: '已驳回',
  booked: '已预订',
  completed: '已完成',
  cancelled: '已取消',
};

const tripColors: Record<string, string> = {
  draft: 'badge-neutral',
  pending: 'badge-warning',
  approved: 'badge-success',
  rejected: 'badge-danger',
  booked: 'badge-primary',
  completed: 'badge-success',
  cancelled: 'badge-neutral',
};

const reimburseLabels: Record<string, string> = {
  draft: '草稿',
  pending: '审核中',
  auto_approved: '自动通过',
  manual_review: '人工审核',
  approved: '已通过',
  rejected: '已驳回',
  paid: '已付款',
};

const reimburseColors: Record<string, string> = {
  draft: 'badge-neutral',
  pending: 'badge-warning',
  auto_approved: 'badge-success',
  manual_review: 'badge-primary',
  approved: 'badge-success',
  rejected: 'badge-danger',
  paid: 'badge-success',
};

const approvalLabels: Record<string, string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  escalated: '已升级',
};

const approvalColors: Record<string, string> = {
  pending: 'badge-warning',
  approved: 'badge-success',
  rejected: 'badge-danger',
  escalated: 'badge-primary',
};

export default function StatusBadge({ status, type, customLabels, customColors, size = 'md' }: StatusBadgeProps) {
  let labels: Record<string, string>;
  let colors: Record<string, string>;

  switch (type) {
    case 'trip':
      labels = tripLabels;
      colors = tripColors;
      break;
    case 'reimburse':
      labels = reimburseLabels;
      colors = reimburseColors;
      break;
    case 'approval':
      labels = approvalLabels;
      colors = approvalColors;
      break;
    case 'custom':
      labels = customLabels || {};
      colors = customColors || {};
      break;
  }

  const colorClass = colors[status] || 'badge-neutral';
  const label = labels[status] || status;
  const sizeClass = size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-0.5 text-xs';

  return <span className={`${colorClass} ${sizeClass}`}>{label}</span>;
}
