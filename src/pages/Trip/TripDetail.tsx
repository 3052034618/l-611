import { useState, useRef } from 'react';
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
  AlertTriangle,
  Printer,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatDate, formatDateTime, formatTime, getTripTypeLabel, getRoleLabel } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';
import type { ApprovalStatus } from '@/types';

export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trips, getTripApprovals, notifications, reimbursements } = useAppStore();
  
  const [activeTab, setActiveTab] = useState('overview');
  const printRef = useRef<HTMLDivElement>(null);

  const trip = trips.find(t => t.id === id);
  const approvals = getTripApprovals(id || '');
  const tripNotifications = notifications.filter(n => n.tripId === id);

  const bookedFlight = trip?.bookedFlight;
  const bookedHotel = trip?.bookedHotel;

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

  const allApproved = trip.status === 'approved' || trip.status === 'booked' || trip.status === 'completed';

  const tabs = [
    { id: 'overview', label: '行程概览' },
    { id: 'approval', label: '审批记录' },
    { id: 'risk', label: '风险时间线' },
    { id: 'notifications', label: '消息通知' },
  ];

  const handleDownloadItinerary = () => {
    const content = generateItineraryHTML(trip, bookedFlight, bookedHotel, approvals);
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `行程单-${trip.destination}-${trip.userName}-${trip.startDate}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintItinerary = () => {
    const content = generateItineraryHTML(trip, bookedFlight, bookedHotel, approvals);
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (printWindow) {
      printWindow.document.write(content);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
    }
  };

  return (
    <div className="animate-fade-in">
      <div ref={printRef}>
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
            {(trip.status === 'booked' || trip.status === 'completed') && bookedFlight && (
              <button onClick={handlePrintItinerary} className="btn-secondary">
                <Printer size={16} className="inline mr-1.5" />
                打印行程单
              </button>
            )}
            <button onClick={handleDownloadItinerary} className="btn-secondary">
              <Download size={16} className="inline mr-1.5" />
              下载行程单
            </button>
          </div>
        </div>

        {(bookedFlight || bookedHotel) && (
          <div className="gradient-bg rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <FileText size={20} />
                电子行程单
              </h2>
              {trip.bookedAt && (
                <span className="text-sm text-white/70">
                  预订时间: {formatDateTime(trip.bookedAt)}
                </span>
              )}
            </div>
            
            <div className="grid grid-cols-3 gap-6 mb-4">
              <div>
                <div className="text-white/60 text-xs mb-1">申请人</div>
                <div className="font-medium">{trip.userName}</div>
              </div>
              <div>
                <div className="text-white/60 text-xs mb-1">行程日期</div>
                <div className="font-medium">{trip.startDate} 至 {trip.endDate}</div>
              </div>
              <div>
                <div className="text-white/60 text-xs mb-1">行程天数</div>
                <div className="font-medium">{trip.totalDays} 天</div>
              </div>
            </div>

            {bookedFlight && (
              <div className="bg-white/10 backdrop-blur rounded-xl p-4 mb-3">
                <div className="flex items-center gap-2 mb-3">
                  <Plane size={18} />
                  <span className="font-medium">航班信息</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold num-text">{formatTime(bookedFlight.departTime)}</div>
                      <div className="text-xs text-white/70">{bookedFlight.departureAirport}</div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="text-xs text-white/60">{bookedFlight.duration}</div>
                      <div className="w-24 h-px bg-white/30 my-1 relative">
                        <Plane size={12} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90" />
                      </div>
                      <div className="text-xs text-white/60">{bookedFlight.stops === 0 ? '直飞' : `${bookedFlight.stops}次中转`}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold num-text">{formatTime(bookedFlight.arriveTime)}</div>
                      <div className="text-xs text-white/70">{bookedFlight.arrivalAirport}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{bookedFlight.airline} {bookedFlight.flightNo}</div>
                    <div className="text-xs text-white/70">{bookedFlight.cabin} · 往返</div>
                    <div className="text-lg font-bold num-text mt-1">{formatCurrency(bookedFlight.price * 2)}</div>
                  </div>
                </div>
              </div>
            )}

            {bookedHotel && (
              <div className="bg-white/10 backdrop-blur rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Hotel size={18} />
                  <span className="font-medium">酒店信息</span>
                </div>
                <div className="flex items-start justify-between">
                  <div className="flex gap-4">
                    <img
                      src={bookedHotel.image}
                      alt={bookedHotel.name}
                      className="w-20 h-20 rounded-lg object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                    <div>
                      <div className="font-medium text-lg">{bookedHotel.name}</div>
                      <div className="text-sm text-white/70 mt-1">{bookedHotel.address}</div>
                      <div className="flex items-center gap-3 mt-2 text-sm text-white/80">
                        <span>{bookedHotel.roomType}</span>
                        <span>·</span>
                        <span>{trip.totalDays} 晚</span>
                        {bookedHotel.breakfastIncluded && <span>· 含早</span>}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-white/60">每晚 {formatCurrency(bookedHotel.price)}</div>
                    <div className="text-lg font-bold num-text mt-1">{formatCurrency(bookedHotel.price * trip.totalDays)}</div>
                  </div>
                </div>
              </div>
            )}

            {trip.bookedTotalCost !== undefined && (
              <div className="mt-4 pt-4 border-t border-white/20 flex items-center justify-between">
                <div>
                  <span className="text-white/70">行程总费用</span>
                  <span className="ml-2 text-xs text-success-300">
                    比预算节省 {formatCurrency(Math.max(0, trip.estimatedCost - trip.bookedTotalCost))}
                  </span>
                </div>
                <div className="text-2xl font-bold num-text">{formatCurrency(trip.bookedTotalCost)}</div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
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

            {activeTab === 'overview' && (
              <>
                <div className="card">
                  <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
                    <FileText size={18} className="text-primary-500" />
                    基本信息
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <MapPin size={18} className="text-neutral-400 mt-0.5" />
                      <div>
                        <div className="text-sm text-neutral-400">出发地 → 目的地</div>
                        <div className="font-medium text-neutral-700">{trip.origin} → {trip.destination}</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <User size={18} className="text-neutral-400 mt-0.5" />
                      <div>
                        <div className="text-sm text-neutral-400">申请人 / 部门</div>
                        <div className="font-medium text-neutral-700">{trip.userName} / {trip.departmentName}</div>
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
                        <div className="text-sm text-neutral-400">出差天数 / 人数</div>
                        <div className="font-medium text-neutral-700">{trip.totalDays} 天 / {trip.travelers || 1} 人</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-neutral-100">
                    <div className="text-sm text-neutral-400 mb-2">出差事由</div>
                    <p className="text-neutral-600">{trip.purpose}</p>
                  </div>
                </div>

                {!bookedFlight && trip.status !== 'draft' && trip.status !== 'rejected' && (
                  <div className="card border-dashed border-2 border-primary-200 bg-primary-50/30">
                    <div className="text-center py-8">
                      <Plane size={40} className="text-primary-400 mx-auto mb-3" />
                      <h3 className="font-medium text-neutral-700 mb-2">尚未预订机酒</h3>
                      <p className="text-sm text-neutral-500 mb-4">
                        {trip.status === 'approved' || trip.status === 'booked' 
                          ? '您可以前往选择合适的航班和酒店完成预订'
                          : '待审批通过后可进行机酒预订'
                        }
                      </p>
                      {trip.status === 'approved' && (
                        <button
                          onClick={() => navigate(`/trip/recommend/${trip.id}`)}
                          className="btn-primary"
                        >
                          立即预订
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'approval' && (
              <div className="card">
                <h3 className="font-semibold text-neutral-700 mb-6">审批流程</h3>
                <div className="relative">
                  {approvals.map((approval, index) => {
                    const isApproved = approval.status === 'approved';
                    const isRejected = approval.status === 'rejected';
                    const isPending = approval.status === 'pending';
                    const isEscalated = approval.status === 'escalated';
                    
                    return (
                      <div key={approval.id} className="relative pb-8 last:pb-0">
                        {index < approvals.length - 1 && (
                          <div
                            className={`absolute left-4 top-8 w-0.5 h-full ${
                              isApproved ? 'bg-success-400' : isEscalated ? 'bg-warning-300' : 'bg-neutral-200'
                            }`}
                          ></div>
                        )}
                        
                        <div className="flex items-start gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${
                            isApproved ? 'bg-success-500' :
                            isRejected ? 'bg-danger-500' :
                            isEscalated ? 'bg-warning-500' :
                            'bg-warning-500'
                          }`}>
                            {isApproved && <CheckCircle size={16} className="text-white" />}
                            {isRejected && <XCircle size={16} className="text-white" />}
                            {isEscalated && <AlertTriangle size={16} className="text-white" />}
                            {isPending && <Clock3 size={16} className="text-white" />}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-3 flex-wrap">
                              <span className="font-medium text-neutral-700">
                                {approval.approverName}
                              </span>
                              <span className="text-sm text-neutral-400">
                                {getRoleLabel(approval.approverRole)} · L{approval.level}
                              </span>
                              <StatusBadge status={approval.status as ApprovalStatus} type="approval" size="sm" />
                              {isEscalated && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-warning-50 text-warning-500">
                                  超时升级
                                </span>
                              )}
                              {approval.deadline && isPending && (
                                <span className="text-xs text-neutral-400">
                                  截止: {formatDateTime(approval.deadline)}
                                </span>
                              )}
                            </div>
                            {approval.escalateReason && (
                              <p className="text-sm text-warning-600 mt-2 p-3 bg-warning-50 rounded-lg border border-warning-100 flex items-start gap-2">
                                <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                                <span>
                                  {approval.escalateReason}
                                  {approval.escalatedAt && (
                                    <span className="block mt-1 text-warning-500">升级时间：{formatDateTime(approval.escalatedAt)}</span>
                                  )}
                                </span>
                              </p>
                            )}
                            {approval.comment && (
                              <p className="text-sm text-neutral-500 mt-2 p-3 bg-neutral-50 rounded-lg">
                                {approval.comment}
                              </p>
                            )}
                            <div className="text-xs text-neutral-400 mt-2 flex items-center gap-3">
                              <span>
                                {approval.approvedAt
                                  ? `审批于 ${formatDateTime(approval.approvedAt)}`
                                  : `提交于 ${formatDateTime(approval.createdAt)}`
                                }
                              </span>
                              {approval.escalatedFrom && (
                                <span>由上级升级</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'risk' && (
              <div className="card">
                <h3 className="font-semibold text-neutral-700 mb-6 flex items-center gap-2">
                  <AlertTriangle size={18} className="text-warning-500" />
                  风险时间线
                </h3>
                {(() => {
                  const tripReimbursements = reimbursements.filter(r => r.tripId === id);

                  type RiskEvent = {
                    time: string;
                    dotColor: string;
                    icon: string;
                    title: string;
                    detail?: string;
                  };

                  const events: RiskEvent[] = [];

                  approvals.forEach(a => {
                    if (a.status === 'escalated') {
                      events.push({
                        time: a.escalatedAt || a.approvedAt || a.createdAt,
                        dotColor: 'bg-warning-400',
                        icon: '⚠',
                        title: '审批超时升级',
                        detail: a.escalateReason + (a.escalatedAt ? `\n升级时间：${formatDateTime(a.escalatedAt)}` : ''),
                      });
                    } else if (a.status === 'approved') {
                      events.push({
                        time: a.approvedAt || a.createdAt,
                        dotColor: 'bg-success-500',
                        icon: '✅',
                        title: `${a.approverName} 审批通过`,
                        detail: a.comment,
                      });
                    } else if (a.status === 'rejected') {
                      events.push({
                        time: a.approvedAt || a.createdAt,
                        dotColor: 'bg-danger-500',
                        icon: '❌',
                        title: '审批驳回',
                        detail: a.comment,
                      });
                    } else if (a.status === 'pending' && a.escalated) {
                      events.push({
                        time: a.escalatedAt || a.createdAt,
                        dotColor: 'bg-primary-500',
                        icon: '🔄',
                        title: `${a.approverName} 接手审批（升级）`,
                        detail: a.escalateReason,
                      });
                    }
                  });

                  tripReimbursements.forEach(r => {
                    if (r.status === 'auto_approved') {
                      events.push({
                        time: r.approvedAt || r.submittedAt,
                        dotColor: 'bg-success-500',
                        icon: '✅',
                        title: '自动审核通过',
                      });
                    } else if (r.status === 'manual_review') {
                      events.push({
                        time: r.submittedAt,
                        dotColor: 'bg-primary-500',
                        icon: '🔍',
                        title: '进入人工审核',
                        detail: r.reviewReason,
                      });
                    } else if (r.status === 'rejected') {
                      events.push({
                        time: r.approvedAt || r.submittedAt,
                        dotColor: 'bg-danger-500',
                        icon: '❌',
                        title: '报销驳回',
                        detail: r.reviewReason,
                      });
                    } else if (r.status === 'approved') {
                      events.push({
                        time: r.approvedAt || r.submittedAt,
                        dotColor: 'bg-success-500',
                        icon: '✅',
                        title: '报销审核通过',
                      });
                    } else if (r.status === 'paid') {
                      events.push({
                        time: r.paidAt || r.submittedAt,
                        dotColor: 'bg-success-500',
                        icon: '✅',
                        title: '报销已打款',
                      });
                    }
                  });

                  events.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

                  if (events.length === 0) {
                    return (
                      <div className="text-center py-12 text-neutral-400">
                        <AlertTriangle size={40} className="mx-auto mb-3 text-neutral-300" />
                        <p>暂无风险记录</p>
                      </div>
                    );
                  }

                  return (
                    <div className="relative">
                      {events.map((event, index) => (
                        <div key={index} className="relative pb-8 last:pb-0">
                          {index < events.length - 1 && (
                            <div className="absolute left-[11px] top-6 w-0.5 h-full bg-neutral-200" />
                          )}
                          <div className="flex items-start gap-4">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${event.dotColor}`}>
                              <span className="text-white text-xs">{event.icon}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-neutral-700">{event.title}</span>
                                <span className="text-xs text-neutral-400">{formatDateTime(event.time)}</span>
                              </div>
                              {event.detail && (
                                <p className="text-sm text-neutral-500 mt-1.5 p-3 bg-neutral-50 rounded-lg">
                                  {event.detail}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}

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
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            n.type === 'flight_change' ? 'bg-warning-50 text-warning-500' :
                            n.type === 'hotel_checkin' ? 'bg-success-50 text-success-500' :
                            n.title.includes('升级') ? 'bg-warning-50 text-warning-500' :
                            'bg-primary-50 text-primary-500'
                          }`}>
                            {n.type === 'flight_change' && <Plane size={16} />}
                            {n.type === 'hotel_checkin' && <DoorOpen size={16} />}
                            {n.title.includes('升级') && <AlertTriangle size={16} />}
                            {!n.type.includes('flight') && !n.type.includes('hotel') && !n.title.includes('升级') && <CheckCircle size={16} />}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-neutral-700">{n.title}</div>
                            <div className="text-sm text-neutral-500 mt-1">{n.content}</div>
                            <div className="text-xs text-neutral-400 mt-2">{formatDateTime(n.time)}</div>
                          </div>
                          {!n.isRead && (
                            <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1.5"></span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="card">
              <h3 className="font-semibold text-neutral-700 mb-4">费用信息</h3>
              {bookedFlight && bookedHotel ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-500">往返机票</span>
                    <span className="text-neutral-700 num-text">{formatCurrency(bookedFlight.price * 2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-500">酒店住宿 ({trip.totalDays}晚)</span>
                    <span className="text-neutral-700 num-text">{formatCurrency(bookedHotel.price * trip.totalDays)}</span>
                  </div>
                  <div className="border-t border-neutral-100 pt-3 mt-3">
                    <div className="flex justify-between">
                      <span className="font-medium text-neutral-700">实际总额</span>
                      <span className="text-xl font-bold text-primary-600 num-text">
                        {formatCurrency(trip.bookedTotalCost || bookedFlight.price * 2 + bookedHotel.price * trip.totalDays)}
                      </span>
                    </div>
                    <div className="flex justify-between mt-1 text-xs text-success-500">
                      <span>预算金额</span>
                      <span className="num-text">{formatCurrency(trip.estimatedCost)}</span>
                    </div>
                  </div>
                </div>
              ) : (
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
              )}
            </div>

            <div className="card">
              <h3 className="font-semibold text-neutral-700 mb-4">快速操作</h3>
              <div className="space-y-2">
                {trip.status === 'approved' && !bookedFlight && (
                  <button
                    onClick={() => navigate(`/trip/recommend/${trip.id}`)}
                    className="w-full btn-primary mb-2"
                  >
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
                {(bookedFlight || bookedHotel) && (
                  <>
                    <button onClick={handleDownloadItinerary} className="w-full btn-secondary flex items-center justify-center gap-2 mb-2">
                      <Download size={16} />
                      下载行程单文件
                    </button>
                    <button onClick={handlePrintItinerary} className="w-full btn-secondary flex items-center justify-center gap-2">
                      <Printer size={16} />
                      打印行程单
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="card bg-gradient-to-br from-primary-50 to-success-50">
              <h3 className="font-semibold text-neutral-700 mb-3">差旅政策</h3>
              <ul className="space-y-2 text-sm text-neutral-600">
                <li className="flex items-start gap-2">
                  <CheckCircle size={14} className="text-success-500 mt-0.5 flex-shrink-0" />
                  机票可预订{trip.type === 'domestic' ? '经济舱' : (trip.type === 'international' && (trip.type, '经济/商务舱均可'))}
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle size={14} className="text-success-500 mt-0.5 flex-shrink-0" />
                  酒店标准 {trip.type === 'domestic' ? '500' : '1200'}元/天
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
    </div>
  );
}

function generateItineraryHTML(
  trip: any,
  flight?: any,
  hotel?: any,
  approvals: any[] = []
) {
  const approvedApprovals = approvals.filter(a => a.status === 'approved');
  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>电子行程单 - ${trip.destination} - ${trip.userName}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; background: #f5f5f5; padding: 30px; color: #1D2129; }
  .container { max-width: 900px; margin: 0 auto; background: #fff; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
  .header { text-align: center; padding-bottom: 30px; border-bottom: 2px solid #165DFF; margin-bottom: 30px; }
  .header h1 { font-size: 28px; color: #165DFF; margin-bottom: 8px; }
  .header p { color: #86909C; font-size: 14px; }
  .route-info { background: linear-gradient(135deg, #165DFF 0%, #0FC6C2 100%); color: #fff; padding: 25px; border-radius: 12px; margin-bottom: 25px; }
  .route { display: flex; align-items: center; justify-content: center; gap: 30px; font-size: 24px; font-weight: bold; margin-bottom: 15px; }
  .route-details { display: flex; justify-content: center; gap: 40px; font-size: 14px; opacity: 0.9; }
  .section { margin-bottom: 25px; }
  .section h2 { font-size: 18px; color: #165DFF; margin-bottom: 15px; padding-left: 10px; border-left: 4px solid #165DFF; }
  .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; background: #F7F8FA; padding: 20px; border-radius: 10px; }
  .info-item { }
  .info-label { font-size: 12px; color: #86909C; margin-bottom: 4px; }
  .info-value { font-size: 15px; color: #1D2129; font-weight: 500; }
  .flight-card, .hotel-card { background: #F7F8FA; border-radius: 10px; padding: 20px; margin-bottom: 15px; }
  .flight-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px dashed #E5E6EB; }
  .airline-info { font-size: 16px; font-weight: 600; color: #1D2129; }
  .cabin-tag { background: #E8F3FF; color: #165DFF; padding: 3px 10px; border-radius: 4px; font-size: 12px; }
  .flight-route { display: flex; align-items: center; justify-content: space-between; }
  .airport-info { text-align: center; }
  .airport-time { font-size: 24px; font-weight: bold; color: #1D2129; margin-bottom: 4px; }
  .airport-name { font-size: 13px; color: #86909C; }
  .flight-line { flex: 1; position: relative; margin: 0 30px; }
  .flight-line::before { content: ''; position: absolute; top: 50%; left: 0; right: 0; height: 2px; background: #C9CDD4; }
  .duration { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #fff; padding: 0 12px; font-size: 12px; color: #86909C; }
  .hotel-body { display: flex; gap: 15px; }
  .hotel-img { width: 120px; height: 100px; background: #E5E6EB; border-radius: 8px; object-fit: cover; }
  .hotel-info { flex: 1; }
  .hotel-name { font-size: 17px; font-weight: 600; color: #1D2129; margin-bottom: 5px; }
  .hotel-addr { font-size: 13px; color: #86909C; margin-bottom: 8px; }
  .hotel-tags { display: flex; gap: 8px; margin-bottom: 8px; }
  .tag { background: #fff; border: 1px solid #E5E6EB; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: #4E5969; }
  .price-box { background: #FFF7E8; padding: 20px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; margin-top: 15px; }
  .total-label { font-size: 14px; color: #86909C; }
  .total-amount { font-size: 28px; font-weight: bold; color: #FF7D00; }
  .budget-compare { font-size: 13px; color: #0FC6C2; margin-top: 4px; }
  .approval-list { }
  .approval-item { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #F2F3F5; }
  .approval-dot { width: 24px; height: 24px; border-radius: 50%; background: #0FC6C2; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
  .approval-name { font-weight: 500; color: #1D2129; }
  .approval-role { color: #86909C; font-size: 13px; margin-left: 8px; }
  .approval-time { color: #86909C; font-size: 13px; margin-left: auto; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #E5E6EB; text-align: center; color: #86909C; font-size: 12px; }
  @media print {
    body { background: #fff; padding: 0; }
    .container { box-shadow: none; padding: 20px; }
  }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h1>✈ 电子行程单</h1>
    <p>Travel Itinerary Confirmation</p>
  </div>

  <div class="route-info">
    <div class="route">
      <span>${trip.origin}</span>
      <span>→</span>
      <span>${trip.destination}</span>
    </div>
    <div class="route-details">
      <span>📅 ${trip.startDate} 至 ${trip.endDate}</span>
      <span>👤 申请人: ${trip.userName}</span>
      <span>🏢 ${trip.departmentName}</span>
      <span>⏱ ${trip.totalDays} 天</span>
    </div>
  </div>

  <div class="section">
    <h2>基本信息</h2>
    <div class="info-grid">
      <div class="info-item"><div class="info-label">申请人 / 工号</div><div class="info-value">${trip.userName}</div></div>
      <div class="info-item"><div class="info-label">所属部门</div><div class="info-value">${trip.departmentName}</div></div>
      <div class="info-item"><div class="info-label">出差类型</div><div class="info-value">${trip.type === 'domestic' ? '国内出差' : '国际出差'}</div></div>
      <div class="info-item"><div class="info-label">出行人数</div><div class="info-value">${trip.travelers || 1} 人</div></div>
      <div class="info-item"><div class="info-label">行程创建时间</div><div class="info-value">${new Date(trip.createdAt).toLocaleString('zh-CN')}</div></div>
      <div class="info-item"><div class="info-label">申请编号</div><div class="info-value">${trip.id.toUpperCase()}</div></div>
    </div>
    <div style="margin-top:15px;padding:15px;background:#F7F8FA;border-radius:10px;">
      <div class="info-label" style="margin-bottom:6px;">出差事由</div>
      <div style="color:#1D2129;">${trip.purpose}</div>
    </div>
  </div>

  ${flight ? `
  <div class="section">
    <h2>航班信息 (往返)</h2>
    <div class="flight-card">
      <div class="flight-header">
        <div class="airline-info">${flight.airline} ${flight.flightNo}</div>
        <div class="cabin-tag">${flight.cabin}</div>
      </div>
      <div class="flight-route">
        <div class="airport-info">
          <div class="airport-time">${new Date(flight.departTime).toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'})}</div>
          <div class="airport-name">${flight.departureAirport}</div>
        </div>
        <div class="flight-line">
          <div class="duration">${flight.duration} · ${flight.stops === 0 ? '直飞' : `${flight.stops}次中转`}</div>
        </div>
        <div class="airport-info">
          <div class="airport-time">${new Date(flight.arriveTime).toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'})}</div>
          <div class="airport-name">${flight.arrivalAirport}</div>
        </div>
      </div>
    </div>
  </div>
  ` : `<div class="section"><h2>航班信息</h2><div style="padding:30px;text-align:center;color:#86909C;background:#F7F8FA;border-radius:10px;">暂无航班信息</div></div>`}

  ${hotel ? `
  <div class="section">
    <h2>酒店住宿</h2>
    <div class="hotel-card">
      <div class="hotel-body">
        ${hotel.image ? `<img src="${hotel.image}" class="hotel-img" alt="" onerror="this.style.display='none'"/>` : ''}
        <div class="hotel-info">
          <div class="hotel-name">${hotel.name}</div>
          <div class="hotel-addr">📍 ${hotel.address}</div>
          <div class="hotel-tags">
            <span class="tag">${hotel.roomType}</span>
            <span class="tag">入住 ${new Date(hotel.checkIn).toLocaleDateString('zh-CN')}</span>
            <span class="tag">共 ${trip.totalDays} 晚</span>
            ${hotel.breakfastIncluded ? '<span class="tag" style="background:#E8FBF3;color:#0FC6C2;border-color:#CBF0E3;">含早餐</span>' : ''}
            ${hotel.freeCancellation ? '<span class="tag" style="background:#E8F3FF;color:#165DFF;border-color:#BEDAFF;">免费取消</span>' : ''}
          </div>
          <div style="color:#165DFF;font-weight:600;margin-top:8px;">
            每晚 ¥${hotel.price.toLocaleString()} × ${trip.totalDays} 晚 = ¥${(hotel.price * trip.totalDays).toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  </div>
  ` : `<div class="section"><h2>酒店信息</h2><div style="padding:30px;text-align:center;color:#86909C;background:#F7F8FA;border-radius:10px;">暂无酒店信息</div></div>`}

  <div class="section">
    <h2>费用明细</h2>
    <div class="info-grid">
      <div class="info-item"><div class="info-label">机票费用 (往返)</div><div class="info-value">${flight ? '¥' + (flight.price * 2).toLocaleString() : '¥0'}</div></div>
      <div class="info-item"><div class="info-label">酒店费用 (${trip.totalDays}晚)</div><div class="info-value">${hotel ? '¥' + (hotel.price * trip.totalDays).toLocaleString() : '¥0'}</div></div>
      <div class="info-item"><div class="info-label">餐饮补助 (150元/天)</div><div class="info-value">¥${(150 * trip.totalDays).toLocaleString()}</div></div>
      <div class="info-item"><div class="info-label">市内交通 (100元/天)</div><div class="info-value">¥${(100 * trip.totalDays).toLocaleString()}</div></div>
    </div>
    <div class="price-box">
      <div>
        <div class="total-label">行程总费用</div>
        <div class="budget-compare">预算金额: ¥${trip.estimatedCost.toLocaleString()} ${trip.bookedTotalCost ? `· 节省 ¥${Math.max(0, trip.estimatedCost - trip.bookedTotalCost).toLocaleString()}` : ''}</div>
      </div>
      <div class="total-amount">¥${(trip.bookedTotalCost || trip.estimatedCost).toLocaleString()}</div>
    </div>
  </div>

  ${approvedApprovals.length > 0 ? `
  <div class="section">
    <h2>审批记录</h2>
    <div class="approval-list">
      ${approvedApprovals.map((a, i) => `
        <div class="approval-item">
          <div class="approval-dot">${i + 1}</div>
          <div>
            <span class="approval-name">${a.approverName}</span>
            <span class="approval-role">${a.approverRole === 'manager' ? '部门经理' : a.approverRole === 'finance' ? '财务' : 'CEO'}审批</span>
            ${a.comment ? `<div style="font-size:13px;color:#86909C;margin-top:4px;">💬 ${a.comment}</div>` : ''}
          </div>
          <div class="approval-time">${new Date(a.approvedAt || a.createdAt).toLocaleString('zh-CN')}</div>
        </div>
      `).join('')}
    </div>
  </div>
  ` : ''}

  <div class="footer">
    <p>本行程单由差旅管理系统自动生成，如有疑问请联系行政或财务部门</p>
    <p style="margin-top:5px;">生成时间: ${new Date().toLocaleString('zh-CN')}</p>
  </div>
</div>
</body>
</html>`;
}
