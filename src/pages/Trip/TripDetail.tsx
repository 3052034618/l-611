import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plane,
  Hotel,
  Calendar,
  MapPin,
  User,
  Clock,
  CheckCircle,
  XCircle,
  Clock3,
  FileText,
  Download,
  Share2,
  ArrowLeft,
  Bell,
  DoorOpen,
  Utensils,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatDate, formatDateTime, formatTime, getTripTypeLabel, getRoleLabel } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';

export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trips, getTripApprovals, flights, hotels, notifications, currentUser } = useAppStore();
  
  const [activeTab, setActiveTab] = useState('overview');

  const trip = trips.find(t => t.id === id);
  const approvals = getTripApprovals(id || '');
  const tripFlights = flights.filter(f => f.tripId === id || (trip?.destination === '上海' && f.arrival === '上海'));
  const tripHotels = hotels.filter(h => h.tripId === id || (trip?.destination === '上海' && h.name.includes('上海')));
  const tripNotifications = notifications.filter(n => n.tripId === id);

  if (!trip) {
    return (
      <div className="text-center py-20">
        <p className="text-neutral-400 mb-4">出差申请不存在</p>
        <button onClick={() => navigate('/trip/list')} className="btn-primary">
          返回列表
        </button>
      </div>
    );
  }

  const currentLevel = trip.currentApprovalLevel;
  const allApproved = trip.status === 'approved' || trip.status === 'booked' || trip.status === 'completed';

  const tabs = [
    { id: 'overview', label: '行程概览' },
    { id: 'approval', label: '审批记录' },
    { id: 'notifications', label: '消息通知' },
  ];

  return (
    <div className="animate-fade-in">
      {/* 顶部导航 */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-neutral-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-neutral-500" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-neutral-700">
            {trip.origin} → {trip.destination}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <StatusBadge status={trip.status} type="trip" />
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              trip.type === 'domestic' 
                ? 'bg-neutral-100 text-neutral-500' 
                : 'bg-primary-50 text-primary-500'
            }`}>
              {getTripTypeLabel(trip.type)}
            </span>
            <span className="text-xs text-neutral-400">
              创建于 {formatDateTime(trip.createdAt)}
            </span>
          </div>
        </div>
        <div className="flex-1"></div>
        <div className="flex items-center gap-2">
          {trip.status === 'approved' && (
            <button
              onClick={() => navigate(`/trip/recommend/${trip.id}`)}
              className="btn-primary"
            >
              预订机酒
            </button>
          )}
          <button className="btn-secondary">
            <Download size={16} className="inline mr-1.5" />
            下载行程单
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 左侧主内容 */}
        <div className="col-span-2 space-y-6">
          {/* Tab 切换 */}
          <div className="card p-1 inline-flex">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary-500 text-white'
                    : 'text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 行程概览 */}
          {activeTab === 'overview' && (
            <>
              {/* 基本信息 */}
              <div className="card">
                <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
                  <FileText size={18} className="text-primary-500" />
                  基本信息
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <MapPin size={18} className="text-neutral-400 mt-0.5" />
                    <div>
                      <div className="text-sm text-neutral-400">目的地</div>
                      <div className="font-medium text-neutral-700">{trip.destination}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <User size={18} className="text-neutral-400 mt-0.5" />
                    <div>
                      <div className="text-sm text-neutral-400">申请人</div>
                      <div className="font-medium text-neutral-700">{trip.userName}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Calendar size={18} className="text-neutral-400 mt-0.5" />
                    <div>
                      <div className="text-sm text-neutral-400">行程日期</div>
                      <div className="font-medium text-neutral-700">
                        {trip.startDate} 至 {trip.endDate}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock size={18} className="text-neutral-400 mt-0.5" />
                    <div>
                      <div className="text-sm text-neutral-400">出差天数</div>
                      <div className="font-medium text-neutral-700">{trip.totalDays} 天</div>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-neutral-100">
                  <div className="text-sm text-neutral-400 mb-2">出差事由</div>
                  <p className="text-neutral-600">{trip.purpose}</p>
                </div>
              </div>

              {/* 航班信息 */}
              {tripFlights.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
                    <Plane size={18} className="text-primary-500" />
                    航班信息
                  </h3>
                  <div className="space-y-4">
                    {tripFlights.slice(0, 2).map(flight => (
                      <div key={flight.id} className="p-4 bg-neutral-50 rounded-xl">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-neutral-700">{flight.airline}</span>
                            <span className="text-sm text-neutral-500">{flight.flightNo}</span>
                          </div>
                          <span className="text-sm text-primary-500 bg-primary-50 px-2 py-0.5 rounded-full">
                            {flight.cabin}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className="text-xl font-bold text-neutral-700 num-text">
                              {formatTime(flight.departTime)}
                            </div>
                            <div className="text-xs text-neutral-400">{flight.departureAirport}</div>
                          </div>
                          <div className="flex-1 flex flex-col items-center">
                            <div className="text-xs text-neutral-400">{flight.duration}</div>
                            <div className="w-full h-px bg-neutral-200 my-2 relative">
                              <Plane size={14} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary-400 -rotate-90" />
                            </div>
                            <div className="text-xs text-neutral-400">{flight.stops === 0 ? '直飞' : `${flight.stops}次中转`}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xl font-bold text-neutral-700 num-text">
                              {formatTime(flight.arriveTime)}
                            </div>
                            <div className="text-xs text-neutral-400">{flight.arrivalAirport}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 酒店信息 */}
              {tripHotels.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
                    <Hotel size={18} className="text-primary-500" />
                    酒店信息
                  </h3>
                  <div className="flex gap-4">
                    {tripHotels.slice(0, 1).map(hotel => (
                      <div key={hotel.id} className="flex gap-4 p-4 bg-neutral-50 rounded-xl flex-1">
                        <img
                          src={hotel.image}
                          alt={hotel.name}
                          className="w-24 h-24 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-neutral-700">{hotel.name}</h4>
                          <div className="text-sm text-neutral-500 mt-1">{hotel.address}</div>
                          <div className="flex items-center gap-3 mt-2 text-sm text-neutral-500">
                            <span>{hotel.roomType}</span>
                            <span>·</span>
                            <span>
                              {formatDate(hotel.checkIn, 'MM/DD')} - {formatDate(hotel.checkOut, 'MM/DD')}
                            </span>
                          </div>
                          <div className="text-xl font-bold text-primary-600 num-text mt-2">
                            {formatCurrency(hotel.price)}<span className="text-sm font-normal text-neutral-400">/晚</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 审批记录 */}
          {activeTab === 'approval' && (
            <div className="card">
              <h3 className="font-semibold text-neutral-700 mb-6">审批流程</h3>
              <div className="relative">
                {approvals.map((approval, index) => {
                  const isApproved = approval.status === 'approved';
                  const isRejected = approval.status === 'rejected';
                  const isPending = approval.status === 'pending';
                  
                  return (
                    <div key={approval.id} className="relative pb-8 last:pb-0">
                      {index < approvals.length - 1 && (
                        <div
                          className={`absolute left-4 top-8 w-0.5 h-full ${
                            isApproved ? 'bg-success-400' : 'bg-neutral-200'
                          }`}
                        ></div>
                      )}
                      
                      <div className="flex items-start gap-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${
                          isApproved ? 'bg-success-500' :
                          isRejected ? 'bg-danger-500' :
                          'bg-warning-500'
                        }`}>
                          {isApproved && <CheckCircle size={16} className="text-white" />}
                          {isRejected && <XCircle size={16} className="text-white" />}
                          {isPending && <Clock3 size={16} className="text-white" />}
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <span className="font-medium text-neutral-700">
                              {approval.approverName}
                            </span>
                            <span className="text-sm text-neutral-400">
                              {getRoleLabel(approval.approverRole)}
                            </span>
                            <StatusBadge status={approval.status} type="approval" size="sm" />
                          </div>
                          {approval.comment && (
                            <p className="text-sm text-neutral-500 mt-2 p-3 bg-neutral-50 rounded-lg">
                              {approval.comment}
                            </p>
                          )}
                          <div className="text-xs text-neutral-400 mt-2">
                            {approval.approvedAt
                              ? `审批于 ${formatDateTime(approval.approvedAt)}`
                              : `提交于 ${formatDateTime(approval.createdAt)}`
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 消息通知 */}
          {activeTab === 'notifications' && (
            <div className="card">
              <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
                <Bell size={18} className="text-primary-500" />
                行程通知
              </h3>
              {tripNotifications.length === 0 ? (
                <div className="text-center py-8 text-neutral-400">
                  暂无行程通知
                </div>
              ) : (
                <div className="space-y-3">
                  {tripNotifications.map(n => (
                    <div
                      key={n.id}
                      className={`p-4 rounded-xl border ${
                        n.isRead ? 'bg-neutral-50 border-neutral-100' : 'bg-primary-50/30 border-primary-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          n.type === 'flight_change' ? 'bg-warning-50 text-warning-500' :
                          n.type === 'hotel_checkin' ? 'bg-success-50 text-success-500' :
                          'bg-primary-50 text-primary-500'
                        }`}>
                          {n.type === 'flight_change' && <Plane size={16} />}
                          {n.type === 'hotel_checkin' && <DoorOpen size={16} />}
                          {n.type === 'approval_update' && <CheckCircle size={16} />}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-neutral-700">{n.title}</div>
                          <div className="text-sm text-neutral-500 mt-1">{n.content}</div>
                          <div className="text-xs text-neutral-400 mt-2">{formatDateTime(n.time)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 右侧信息栏 */}
        <div className="space-y-6">
          {/* 费用卡片 */}
          <div className="card">
            <h3 className="font-semibold text-neutral-700 mb-4">费用信息</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">预估机票</span>
                <span className="text-neutral-700 num-text">{formatCurrency(trip.estimatedCost * 0.4)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">预估酒店</span>
                <span className="text-neutral-700 num-text">{formatCurrency(trip.estimatedCost * 0.4)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">餐饮补助</span>
                <span className="text-neutral-700 num-text">{formatCurrency(150 * trip.totalDays)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">市内交通</span>
                <span className="text-neutral-700 num-text">{formatCurrency(100 * trip.totalDays)}</span>
              </div>
              <div className="border-t border-neutral-100 pt-3 mt-3">
                <div className="flex justify-between">
                  <span className="font-medium text-neutral-700">预估总额</span>
                  <span className="text-xl font-bold text-primary-600 num-text">
                    {formatCurrency(trip.estimatedCost)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 快速操作 */}
          <div className="card">
            <h3 className="font-semibold text-neutral-700 mb-4">快速操作</h3>
            <div className="space-y-2">
              {trip.status === 'approved' && (
                <button className="w-full btn-primary mb-2">
                  立即预订机酒
                </button>
              )}
              {trip.status === 'completed' && (
                <button
                  onClick={() => navigate(`/reimburse/apply?tripId=${trip.id}`)}
                  className="w-full btn-primary mb-2"
                >
                  申请报销
                </button>
              )}
              <button className="w-full btn-secondary flex items-center justify-center gap-2">
                <Download size={16} />
                下载行程单
              </button>
            </div>
          </div>

          {/* 政策提醒 */}
          <div className="card bg-gradient-to-br from-primary-50 to-success-50">
            <h3 className="font-semibold text-neutral-700 mb-3">差旅政策</h3>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-success-500 mt-0.5 flex-shrink-0" />
                机票可预订经济舱
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-success-500 mt-0.5 flex-shrink-0" />
                酒店标准 500元/天
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-success-500 mt-0.5 flex-shrink-0" />
                餐饮补助 150元/天
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
