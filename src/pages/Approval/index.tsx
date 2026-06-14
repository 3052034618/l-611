import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  Check,
  X,
  Clock,
  Filter,
  Search,
  ChevronDown,
  User,
  MapPin,
  Calendar,
  DollarSign,
  Send,
  AlertTriangle,
  ArrowUpCircle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatDate, getTripTypeLabel, formatDateTime } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';

export default function ApprovalCenter() {
  const navigate = useNavigate();
  const { currentUser, trips, approvals, approveTrip, rejectTrip, checkAndEscalateApprovals } = useAppStore();
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'escalated' | 'all'>('pending');
  const [searchText, setSearchText] = useState('');
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    checkAndEscalateApprovals();
    const timer = setInterval(() => {
      checkAndEscalateApprovals();
    }, 30000);
    return () => clearInterval(timer);
  }, [checkAndEscalateApprovals, approvals]);

  const myApprovals = useMemo(() => {
    if (!currentUser) return [];
    let filtered = approvals.filter(a => a.approverId === currentUser.id);
    
    if (activeTab !== 'all') {
      filtered = filtered.filter(a => a.status === activeTab);
    }
    
    if (searchText) {
      const matchedTripIds = trips
        .filter(t => t.destination.includes(searchText) || t.userName.includes(searchText))
        .map(t => t.id);
      filtered = filtered.filter(a => matchedTripIds.includes(a.tripId));
    }
    
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [approvals, currentUser, activeTab, searchText, trips]);

  const handleApprove = (tripId: string, level: number) => {
    if (!currentUser) return;
    setApprovingId(tripId);
    setTimeout(() => {
      approveTrip(tripId, currentUser.id, level, '同意');
      setApprovingId(null);
    }, 500);
  };

  const handleReject = (tripId: string, level: number) => {
    if (!currentUser || !rejectReason) return;
    rejectTrip(tripId, currentUser.id, level, rejectReason);
    setRejectModal(null);
    setRejectReason('');
  };

  const tabs = [
    { id: 'pending', label: '待我审批', count: approvals.filter(a => a.approverId === currentUser?.id && a.status === 'pending').length },
    { id: 'escalated', label: '已升级', count: approvals.filter(a => a.approverId === currentUser?.id && a.status === 'escalated').length },
    { id: 'approved', label: '我已审批', count: approvals.filter(a => a.approverId === currentUser?.id && a.status === 'approved').length },
    { id: 'all', label: '全部', count: approvals.filter(a => a.approverId === currentUser?.id).length },
  ];

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-neutral-700">审批中心</h1>
        <p className="text-sm text-neutral-400 mt-1">管理您的审批事项</p>
      </div>

      {/* Tab切换 */}
      <div className="card p-1 mb-6 inline-flex">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-primary-500 text-white'
                : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            {tab.label}
            <span className={`px-1.5 py-0.5 rounded text-xs ${
              activeTab === tab.id
                ? 'bg-white/20'
                : 'bg-neutral-100 text-neutral-500'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 筛选栏 */}
      <div className="card mb-6 p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              placeholder="搜索申请人、目的地..."
              className="input-field pl-9"
            />
          </div>
          
          <select className="input-field w-36">
            <option>全部类型</option>
            <option>国内出差</option>
            <option>国际出差</option>
          </select>
          
          <select className="input-field w-36">
            <option>全部金额</option>
            <option>5000以下</option>
            <option>5000-20000</option>
            <option>20000以上</option>
          </select>
        </div>
      </div>

      {/* 审批列表 */}
      {myApprovals.length === 0 ? (
        <div className="card text-center py-16">
          <CheckSquare size={48} className="mx-auto mb-4 text-neutral-300" />
          <p className="text-neutral-400">暂无{activeTab === 'pending' ? '待审批' : activeTab === 'approved' ? '已审批' : activeTab === 'escalated' ? '已升级' : ''}记录</p>
        </div>
      ) : (
        <div className="space-y-4">
          {myApprovals.map(approval => {
            const trip = trips.find(t => t.id === approval.tripId);
            if (!trip) return null;
            
            const isPending = approval.status === 'pending';
            
            return (
              <div key={approval.id} className="card">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-primary-50 rounded-full flex items-center justify-center text-xl">
                      {trip.userName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-medium text-neutral-700">{trip.userName}</span>
                        <span className="text-sm text-neutral-400">提交的出差申请</span>
                        <StatusBadge status={approval.status} type="approval" />
                      </div>
                      
                      <h3 className="font-semibold text-lg text-neutral-700 mt-2">
                        {trip.origin} → {trip.destination}
                      </h3>
                      
                      <div className="flex items-center gap-4 text-sm text-neutral-500 mt-2">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {formatDate(trip.startDate, 'MM/DD')} - {formatDate(trip.endDate, 'MM/DD')}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          trip.type === 'domestic' 
                            ? 'bg-neutral-100 text-neutral-500' 
                            : 'bg-primary-50 text-primary-500'
                        }`}>
                          {getTripTypeLabel(trip.type)}
                        </span>
                        <span>共 {trip.totalDays} 天</span>
                      </div>
                      
                      <p className="text-sm text-neutral-400 mt-2 line-clamp-1">
                        {trip.purpose}
                      </p>

                      {approval.deadline && (
                        <div className={`flex items-center gap-1 text-xs mt-2 ${
                          new Date(approval.deadline) < new Date() 
                            ? 'text-danger-500' 
                            : 'text-neutral-400'
                        }`}>
                          <Clock size={12} />
                          <span>
                            审批截止：{formatDateTime(approval.deadline)}
                            {new Date(approval.deadline) < new Date() && '（已超时）'}
                          </span>
                        </div>
                      )}

                      {approval.escalated && (
                        <div className="mt-2 p-2 bg-warning-50 border border-warning-200 rounded-lg">
                          <div className="flex items-start gap-2">
                            <ArrowUpCircle size={14} className="text-warning-600 mt-0.5 flex-shrink-0" />
                            <div className="text-xs text-warning-700">
                              <div className="font-medium">超时自动升级</div>
                              <div className="mt-0.5">{approval.escalateReason}</div>
                              {approval.escalatedTo && (
                                <div className="mt-0.5 text-warning-600">
                                  已转交上级审批人处理
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {approval.escalatedFrom && !approval.escalated && (
                        <div className="mt-2 p-2 bg-primary-50 border border-primary-200 rounded-lg">
                          <div className="flex items-start gap-2">
                            <ArrowUpCircle size={14} className="text-primary-600 mt-0.5 flex-shrink-0" />
                            <div className="text-xs text-primary-700">
                              <div className="font-medium">来自下级升级</div>
                              <div className="mt-0.5">{approval.escalateReason || '下级审批超时，自动升级至您处理'}</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary-600 num-text">
                      {formatCurrency(trip.estimatedCost)}
                    </div>
                    <div className="text-xs text-neutral-400 mt-1">申请金额</div>
                    <div className="text-xs text-neutral-400 mt-1">
                      第{approval.level}级审批
                    </div>
                  </div>
                </div>
                
                {/* 操作按钮 */}
                {isPending && (
                  <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-neutral-100">
                    <button
                      onClick={() => navigate(`/trip/detail/${trip.id}`)}
                      className="btn-secondary"
                    >
                      查看详情
                    </button>
                    <button
                      onClick={() => setRejectModal(approval.tripId)}
                      className="btn-danger"
                    >
                      <X size={16} className="inline mr-1" />
                      驳回
                    </button>
                    <button
                      onClick={() => handleApprove(approval.tripId, approval.level)}
                      disabled={approvingId === approval.tripId}
                      className="btn-success"
                    >
                      {approvingId === approval.tripId ? (
                        '审批中...'
                      ) : (
                        <>
                          <Check size={16} className="inline mr-1" />
                          通过
                        </>
                      )}
                    </button>
                  </div>
                )}
                
                {/* 已审批状态 */}
                {!isPending && (
                  <div className="mt-4 pt-4 border-t border-neutral-100">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-neutral-500">
                        {approval.comment ? `审批意见：${approval.comment}` : '无审批意见'}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {approval.approvedAt && `审批于 ${formatDateTime(approval.approvedAt)}`}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 驳回弹窗 */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-2xl p-6 w-[420px] animate-slide-up">
            <h3 className="font-semibold text-lg text-neutral-700 mb-4">驳回申请</h3>
            <p className="text-sm text-neutral-500 mb-4">请填写驳回原因</p>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              rows={4}
              className="input-field resize-none"
              placeholder="请输入驳回原因..."
            />
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setRejectModal(null)}
                className="btn-secondary"
              >
                取消
              </button>
              <button
                onClick={() => {
                  const approval = approvals.find(a => a.tripId === rejectModal);
                  if (approval) handleReject(rejectModal, approval.level);
                }}
                disabled={!rejectReason}
                className="btn-danger disabled:opacity-40"
              >
                确认驳回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
