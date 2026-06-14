import { useNavigate } from 'react-router-dom';
import {
  FilePlus,
  ClipboardList,
  Receipt,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Plane,
  Hotel,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '@/store';
import StatCard from '@/components/Card/StatCard';
import StatusBadge from '@/components/Badge/StatusBadge';
import { formatDate, formatCurrency, getRelativeTime } from '@/utils';

export default function Dashboard() {
  const navigate = useNavigate();
  const { currentUser, trips, getMyReimbursements, getPendingApprovals, getNotifications, getUnreadCount } = useAppStore();

  if (!currentUser) return null;

  const myTrips = trips.filter(t => t.userId === currentUser.id);
  const myReimbursements = getMyReimbursements(currentUser.id);
  const pendingApprovals = getPendingApprovals(currentUser.id);
  const notifications = getNotifications(currentUser.id).slice(0, 3);
  const unreadCount = getUnreadCount(currentUser.id);

  const quickActions = [
    { label: '申请出差', icon: FilePlus, path: '/trip/apply', color: 'primary' as const },
    { label: '我的出差', icon: ClipboardList, path: '/trip/list', color: 'success' as const },
    { label: '报销申请', icon: Receipt, path: '/reimburse/apply', color: 'warning' as const },
    { label: '我的报销', icon: Wallet, path: '/reimburse/list', color: 'primary' as const },
  ];

  const recentTrips = myTrips.slice(0, 3);
  const recentReimburses = myReimbursements.slice(0, 3);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 欢迎横幅 */}
      <div className="gradient-bg rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2"></div>
        <div className="relative z-10">
          <h1 className="text-2xl font-bold mb-2">你好，{currentUser.name} 👋</h1>
          <p className="text-white/80">今天是 {formatDate(new Date(), 'YYYY年MM月DD日 dddd')}</p>
          <div className="flex items-center gap-6 mt-4">
            <div>
              <div className="text-2xl font-bold">{myTrips.length}</div>
              <div className="text-white/70 text-sm">本月出差</div>
            </div>
            <div className="w-px h-10 bg-white/20"></div>
            <div>
              <div className="text-2xl font-bold">{myReimbursements.length}</div>
              <div className="text-white/70 text-sm">报销申请</div>
            </div>
            <div className="w-px h-10 bg-white/20"></div>
            <div>
              <div className="text-2xl font-bold">{pendingApprovals.length}</div>
              <div className="text-white/70 text-sm">待审批</div>
            </div>
          </div>
        </div>
      </div>

      {/* 快捷入口 */}
      <div className="grid grid-cols-4 gap-4">
        {quickActions.map(action => {
          const Icon = action.icon;
          const colorClasses = {
            primary: 'bg-primary-50 text-primary-500 group-hover:bg-primary-100',
            success: 'bg-success-50 text-success-500 group-hover:bg-success-100',
            warning: 'bg-warning-50 text-warning-500 group-hover:bg-warning-100',
            danger: 'bg-danger-50 text-danger-500 group-hover:bg-danger-100',
          };
          return (
            <button
              key={action.path}
              onClick={() => navigate(action.path)}
              className="card group flex items-center gap-4"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${colorClasses[action.color]}`}>
                <Icon size={24} />
              </div>
              <div className="flex-1 text-left">
                <div className="font-medium text-neutral-700">{action.label}</div>
                <div className="text-xs text-neutral-400 mt-0.5">点击进入</div>
              </div>
              <ArrowRight size={16} className="text-neutral-300 group-hover:text-primary-500 transition-colors" />
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 我的出差 */}
        <div className="col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-700">我的出差</h3>
            <button
              onClick={() => navigate('/trip/list')}
              className="text-sm text-primary-500 hover:text-primary-600 flex items-center gap-1"
            >
              查看全部
              <ArrowRight size={14} />
            </button>
          </div>
          
          {recentTrips.length === 0 ? (
            <div className="text-center py-12 text-neutral-400">
              <Plane size={48} className="mx-auto mb-3 opacity-30" />
              <p>暂无出差记录</p>
              <button
                onClick={() => navigate('/trip/apply')}
                className="mt-4 text-primary-500 text-sm hover:underline"
              >
                立即申请
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTrips.map(trip => (
                <div
                  key={trip.id}
                  onClick={() => navigate(`/trip/detail/${trip.id}`)}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-neutral-50 cursor-pointer transition-colors"
                >
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                    <Plane size={20} className="text-primary-500" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-700">{trip.destination}</span>
                      <StatusBadge status={trip.status} type="trip" size="sm" />
                    </div>
                    <div className="text-sm text-neutral-400 mt-0.5">
                      {formatDate(trip.startDate, 'MM/DD')} - {formatDate(trip.endDate, 'MM/DD')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-neutral-700 num-text">{formatCurrency(trip.estimatedCost)}</div>
                    <div className="text-xs text-neutral-400 mt-0.5">{trip.totalDays}天</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 通知消息 */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-700">消息通知</h3>
            {unreadCount > 0 && (
              <span className="text-xs bg-danger-50 text-danger-500 px-2 py-0.5 rounded-full">
                {unreadCount}条未读
              </span>
            )}
          </div>
          
          <div className="space-y-3">
            {notifications.map(n => (
              <div
                key={n.id}
                className={`p-3 rounded-lg cursor-pointer transition-colors ${
                  n.isRead ? 'bg-neutral-50' : 'bg-primary-50/50'
                }`}
              >
                <div className="flex items-start gap-2">
                  {!n.isRead && <div className="w-2 h-2 rounded-full bg-primary-500 mt-1.5 flex-shrink-0"></div>}
                  <div className={n.isRead ? '' : 'ml-0'}>
                    <div className="text-sm font-medium text-neutral-700">{n.title}</div>
                    <div className="text-xs text-neutral-400 mt-1 line-clamp-2">{n.content}</div>
                    <div className="text-xs text-neutral-300 mt-1">{getRelativeTime(n.time)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 待审批（如果是审批人） */}
      {pendingApprovals.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-neutral-700">待我审批</h3>
              <span className="badge-warning">{pendingApprovals.length} 项</span>
            </div>
            <button
              onClick={() => navigate('/approval')}
              className="text-sm text-primary-500 hover:text-primary-600 flex items-center gap-1"
            >
              前往审批
              <ArrowRight size={14} />
            </button>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            {pendingApprovals.slice(0, 3).map(approval => {
              const trip = trips.find(t => t.id === approval.tripId);
              if (!trip) return null;
              return (
                <div
                  key={approval.id}
                  onClick={() => navigate('/approval')}
                  className="p-4 border border-neutral-100 rounded-xl hover:border-primary-200 hover:shadow-sm cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-neutral-700">{trip.userName}</span>
                    <span className="text-xs text-warning-500 bg-warning-50 px-2 py-0.5 rounded-full">
                      {trip.type === 'domestic' ? '国内' : '国际'}
                    </span>
                  </div>
                  <div className="text-sm text-neutral-600 mb-2">
                    <Plane size={14} className="inline mr-1 text-primary-400" />
                    {trip.destination} · {trip.totalDays}天
                  </div>
                  <div className="text-lg font-bold text-neutral-700 num-text">{formatCurrency(trip.estimatedCost)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
