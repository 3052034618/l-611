import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Search,
  Filter,
  FilePlus,
  ChevronDown,
  Calendar,
  DollarSign,
  ArrowRight,
  Receipt,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatDate, formatDateTime } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';

export default function ReimburseList() {
  const navigate = useNavigate();
  const { currentUser, reimbursements } = useAppStore();
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const myReimbursements = useMemo(() => {
    if (!currentUser) return [];
    let filtered = reimbursements.filter(r => r.userId === currentUser.id);
    
    if (searchText) {
      filtered = filtered.filter(r => 
        r.tripDestination?.includes(searchText) ||
        r.id.includes(searchText)
      );
    }
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(r => r.status === statusFilter);
    }
    
    return filtered.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [reimbursements, currentUser, searchText, statusFilter]);

  const statusOptions = [
    { value: 'all', label: '全部状态' },
    { value: 'pending', label: '审核中' },
    { value: 'auto_approved', label: '自动通过' },
    { value: 'manual_review', label: '人工审核' },
    { value: 'approved', label: '已通过' },
    { value: 'paid', label: '已付款' },
    { value: 'rejected', label: '已驳回' },
  ];

  const stats = useMemo(() => {
    if (!currentUser) return { total: 0, pending: 0, paid: 0, totalAmount: 0 };
    const mine = reimbursements.filter(r => r.userId === currentUser.id);
    return {
      total: mine.length,
      pending: mine.filter(r => ['pending', 'manual_review', 'auto_approved'].includes(r.status)).length,
      paid: mine.filter(r => r.status === 'paid').length,
      totalAmount: mine.filter(r => r.status === 'paid').reduce((sum, r) => sum + r.totalAmount, 0),
    };
  }, [reimbursements, currentUser]);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">我的报销</h1>
          <p className="text-sm text-neutral-400 mt-1">共 {myReimbursements.length} 条报销记录</p>
        </div>
        <button onClick={() => navigate('/reimburse/apply')} className="btn-primary">
          <FilePlus size={16} className="inline mr-1.5" />
          新建报销
        </button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <div className="text-sm text-neutral-500 mb-1">报销总数</div>
          <div className="text-2xl font-bold text-neutral-700 num-text">{stats.total}</div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-neutral-500 mb-1">审核中</div>
          <div className="text-2xl font-bold text-warning-500 num-text">{stats.pending}</div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-neutral-500 mb-1">已付款</div>
          <div className="text-2xl font-bold text-success-500 num-text">{stats.paid}</div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-neutral-500 mb-1">累计报销</div>
          <div className="text-2xl font-bold text-primary-600 num-text">{formatCurrency(stats.totalAmount)}</div>
        </div>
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
              placeholder="搜索目的地、报销单号..."
              className="input-field pl-9"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="input-field w-36"
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 列表 */}
      {myReimbursements.length === 0 ? (
        <div className="card text-center py-16">
          <Wallet size={48} className="mx-auto mb-4 text-neutral-300" />
          <p className="text-neutral-400 mb-4">暂无报销记录</p>
          <button onClick={() => navigate('/reimburse/apply')} className="btn-primary">
            提交第一笔报销
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {myReimbursements.map(reimburse => (
            <div
              key={reimburse.id}
              className="card hover:shadow-cardHover transition-all cursor-pointer"
              onClick={() => navigate(`/reimburse/detail/${reimburse.id}`)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                    reimburse.status === 'paid' ? 'bg-success-50' :
                    reimburse.status === 'rejected' ? 'bg-danger-50' :
                    'bg-primary-50'
                  }`}>
                    <Receipt size={28} className={`${
                      reimburse.status === 'paid' ? 'text-success-500' :
                      reimburse.status === 'rejected' ? 'text-danger-500' :
                      'text-primary-500'
                    }`} />
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-semibold text-neutral-700">
                        {reimburse.tripDestination ? `${reimburse.tripDestination}出差报销` : '费用报销'}
                      </span>
                      <StatusBadge status={reimburse.status} type="reimburse" />
                    </div>
                    <div className="flex items-center gap-4 text-sm text-neutral-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {formatDate(reimburse.submittedAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Receipt size={14} />
                        {reimburse.invoices.length} 张发票
                      </span>
                      {reimburse.reviewReason && (
                        <span className="text-warning-500 flex items-center gap-1">
                          <AlertCircle size={14} />
                          {reimburse.reviewReason}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary-600 num-text">
                      {formatCurrency(reimburse.totalAmount)}
                    </div>
                    <div className="text-xs text-neutral-400 mt-1">
                      {reimburse.paidAt 
                        ? `付款于 ${formatDate(reimburse.paidAt)}`
                        : reimburse.approvedAt
                        ? `审核于 ${formatDate(reimburse.approvedAt)}`
                        : `提交于 ${formatDate(reimburse.submittedAt)}`
                      }
                    </div>
                  </div>
                  
                  <ArrowRight size={20} className="text-neutral-300" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
