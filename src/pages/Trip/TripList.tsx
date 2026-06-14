import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plane,
  Search,
  Filter,
  Calendar,
  ChevronDown,
  ArrowRight,
  FilePlus,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatDate, getTripTypeLabel } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';

export default function TripList() {
  const navigate = useNavigate();
  const { currentUser, trips } = useAppStore();
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const myTrips = useMemo(() => {
    if (!currentUser) return [];
    let filtered = trips.filter(t => t.userId === currentUser.id);
    
    if (searchText) {
      filtered = filtered.filter(t => 
        t.destination.includes(searchText) ||
        t.purpose.includes(searchText)
      );
    }
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(t => t.status === statusFilter);
    }
    
    if (typeFilter !== 'all') {
      filtered = filtered.filter(t => t.type === typeFilter);
    }
    
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [trips, currentUser, searchText, statusFilter, typeFilter]);

  const statusOptions = [
    { value: 'all', label: '全部状态' },
    { value: 'pending', label: '审批中' },
    { value: 'approved', label: '已通过' },
    { value: 'booked', label: '已预订' },
    { value: 'completed', label: '已完成' },
    { value: 'rejected', label: '已驳回' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">我的出差</h1>
          <p className="text-sm text-neutral-400 mt-1">共 {myTrips.length} 条出差记录</p>
        </div>
        <button onClick={() => navigate('/trip/apply')} className="btn-primary">
          <FilePlus size={16} className="inline mr-1.5" />
          新建申请
        </button>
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
              placeholder="搜索目的地、出差事由..."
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
          
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="input-field w-32"
          >
            <option value="all">全部类型</option>
            <option value="domestic">国内出差</option>
            <option value="international">国际出差</option>
          </select>
        </div>
      </div>

      {/* 列表 */}
      {myTrips.length === 0 ? (
        <div className="card text-center py-16">
          <Plane size={48} className="mx-auto mb-4 text-neutral-300" />
          <p className="text-neutral-400 mb-4">暂无出差记录</p>
          <button onClick={() => navigate('/trip/apply')} className="btn-primary">
            申请第一次出差
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {myTrips.map(trip => (
            <div
              key={trip.id}
              onClick={() => navigate(`/trip/detail/${trip.id}`)}
              className="card cursor-pointer hover:shadow-cardHover transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-primary-50 rounded-xl flex items-center justify-center">
                    <Plane size={28} className="text-primary-500" />
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-neutral-700">
                        {trip.origin} → {trip.destination}
                      </h3>
                      <StatusBadge status={trip.status} type="trip" />
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        trip.type === 'domestic' 
                          ? 'bg-neutral-100 text-neutral-500' 
                          : 'bg-primary-50 text-primary-500'
                      }`}>
                        {getTripTypeLabel(trip.type)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-neutral-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {formatDate(trip.startDate, 'MM/DD')} - {formatDate(trip.endDate, 'MM/DD')}
                      </span>
                      <span>共 {trip.totalDays} 天</span>
                      <span>{trip.travelers}人出行</span>
                    </div>
                    <p className="text-sm text-neutral-400 mt-1 line-clamp-1">
                      {trip.purpose}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary-600 num-text">
                      {formatCurrency(trip.estimatedCost)}
                    </div>
                    <div className="text-xs text-neutral-400 mt-1">预估费用</div>
                  </div>
                  
                  {trip.status === 'approved' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/trip/recommend/${trip.id}`);
                      }}
                      className="btn-primary"
                    >
                      预订机酒
                    </button>
                  )}
                  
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
