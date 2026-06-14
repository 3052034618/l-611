import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  User,
  TripApplication,
  ApprovalRecord,
  Notification,
  Reimbursement,
  Flight,
  Hotel,
} from '../types';
import {
  mockUsers,
  mockTrips,
  mockApprovals,
  mockNotifications,
  mockReimbursements,
  mockFlights,
  mockHotels,
  mockDepartments,
  mockBudgets,
  mockPolicies,
} from '../mock';

interface AppState {
  currentUser: User | null;
  users: User[];
  trips: TripApplication[];
  approvals: ApprovalRecord[];
  notifications: Notification[];
  reimbursements: Reimbursement[];
  flights: Flight[];
  hotels: Hotel[];
  departments: typeof mockDepartments;
  budgets: typeof mockBudgets;
  policies: typeof mockPolicies;

  login: (email: string) => boolean;
  logout: () => void;
  
  addTrip: (trip: Omit<TripApplication, 'id' | 'createdAt' | 'updatedAt'>) => TripApplication;
  updateTripStatus: (tripId: string, status: TripApplication['status']) => void;
  bookTrip: (tripId: string, flight: Flight, hotel: Hotel, totalCost: number) => void;
  
  addApproval: (approval: Omit<ApprovalRecord, 'id'>) => void;
  approveTrip: (tripId: string, approverId: string, level: number, comment?: string) => void;
  rejectTrip: (tripId: string, approverId: string, level: number, comment: string) => void;
  checkAndEscalateApprovals: () => void;
  
  getPendingApprovals: (approverId: string) => ApprovalRecord[];
  getTripApprovals: (tripId: string) => ApprovalRecord[];
  
  getNotifications: (userId: string) => Notification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  getUnreadCount: (userId: string) => number;
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  
  addReimbursement: (reimburse: Omit<Reimbursement, 'id' | 'submittedAt'>) => Reimbursement;
  getMyReimbursements: (userId: string) => Reimbursement[];
  updateReimburseStatus: (id: string, status: Reimbursement['status'], reviewReason?: string) => void;
  smartAuditReimbursement: (reimburseId: string) => { pass: boolean; reason?: string };
  
  getRecommendedFlights: (origin: string, destination: string, date: string) => Flight[];
  getRecommendedHotels: (destination: string, checkIn: string, checkOut: string) => Hotel[];
  
  getDepartmentTrips: (departmentId: string) => TripApplication[];
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: mockUsers,
      trips: mockTrips,
      approvals: mockApprovals,
      notifications: mockNotifications,
      reimbursements: mockReimbursements,
      flights: mockFlights,
      hotels: mockHotels,
      departments: mockDepartments,
      budgets: mockBudgets,
      policies: mockPolicies,

      login: (email: string) => {
        const user = get().users.find(u => u.email === email);
        if (user) {
          set({ currentUser: user });
          return true;
        }
        return false;
      },
      
      logout: () => {
        set({ currentUser: null });
      },

      addTrip: (tripData) => {
        const newTrip: TripApplication = {
          ...tripData,
          id: `trip-${Date.now()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ trips: [newTrip, ...state.trips] }));

        const managerId = mockDepartments.find(d => d.id === tripData.departmentId)?.managerId || '';
        const manager = mockUsers.find(u => u.id === managerId);
        get().addApproval({
          tripId: newTrip.id,
          approverId: managerId,
          approverName: manager?.name || '',
          approverRole: 'manager',
          level: 1,
          status: 'pending',
          createdAt: new Date().toISOString(),
        });

        if (manager) {
          get().addNotification({
            tripId: newTrip.id,
            userId: managerId,
            type: 'approval_update',
            title: '待您审批',
            content: `${tripData.userName}提交的${tripData.destination}出差申请待您审批，请在24小时内处理。`,
            time: new Date().toISOString(),
            isRead: false,
            icon: 'FileCheck',
          });
        }

        return newTrip;
      },
      
      updateTripStatus: (tripId, status) => {
        set((state) => ({
          trips: state.trips.map(t => 
            t.id === tripId ? { ...t, status, updatedAt: new Date().toISOString() } : t
          ),
        }));
      },

      bookTrip: (tripId, flight, hotel, totalCost) => {
        const now = new Date().toISOString();
        set((state) => ({
          trips: state.trips.map(t => 
            t.id === tripId ? { 
              ...t, 
              status: 'booked', 
              bookedFlight: flight, 
              bookedHotel: hotel,
              bookedTotalCost: totalCost,
              bookedAt: now,
              updatedAt: now 
            } : t
          ),
        }));
        const trip = get().trips.find(t => t.id === tripId);
        if (trip) {
          get().addNotification({
            tripId,
            userId: trip.userId,
            type: 'system',
            title: '预订成功',
            content: `您的${trip.destination}行程已预订成功，航班${flight.flightNo}，酒店${hotel.name}`,
            time: now,
            isRead: false,
            icon: 'Ticket',
          });
        }
      },

      addApproval: (approval) => {
        const now = new Date();
        const deadline = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const newApproval = { 
          ...approval, 
          id: `appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          deadline: deadline.toISOString(),
        };
        set((state) => ({ approvals: [...state.approvals, newApproval] }));
      },
      
      approveTrip: (tripId, approverId, level, comment) => {
        const now = new Date().toISOString();
        set((state) => ({
          approvals: state.approvals.map(a => 
            a.tripId === tripId && a.level === level
              ? { ...a, status: 'approved' as const, approverId, comment, approvedAt: now }
              : a
          ),
        }));
        
        const trip = get().trips.find(t => t.id === tripId);
        if (!trip) return;
        
        const needsNextLevel = level < 3 && (
          (trip.type === 'international') ||
          (trip.estimatedCost > 20000 && level === 2) ||
          (trip.estimatedCost > 5000 && level === 1)
        );
        
        if (needsNextLevel) {
          const nextLevel = level + 1;
          const nextApprover = mockUsers.find(u => 
            nextLevel === 2 ? u.role === 'finance' : u.role === 'ceo'
          );
          if (nextApprover) {
            const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000);
            const nextApproval: ApprovalRecord = {
              id: `appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              tripId,
              approverId: nextApprover.id,
              approverName: nextApprover.name,
              approverRole: nextApprover.role,
              level: nextLevel,
              status: 'pending',
              createdAt: now,
              deadline: deadline.toISOString(),
            };
            set((state) => ({
              approvals: [...state.approvals, nextApproval],
              trips: state.trips.map(t => 
                t.id === tripId ? { ...t, currentApprovalLevel: nextLevel, updatedAt: now } : t
              ),
            }));
            get().addNotification({
              tripId,
              userId: nextApprover.id,
              type: 'approval_update',
              title: '待您审批',
              content: `${trip.userName}提交的${trip.destination}出差申请待您审批，请及时处理。`,
              time: now,
              isRead: false,
              icon: 'FileCheck',
            });
          }
        } else {
          set((state) => ({
            trips: state.trips.map(t => 
              t.id === tripId ? { ...t, status: 'approved', updatedAt: now } : t
            ),
          }));
          get().addNotification({
            tripId,
            userId: trip.userId,
            type: 'approval_update',
            title: '出差申请已通过',
            content: `您的${trip.destination}出差申请已审批通过，请前往预订机票酒店。`,
            time: now,
            isRead: false,
            icon: 'CheckCircle',
          });
        }
      },
      
      rejectTrip: (tripId, approverId, level, comment) => {
        const now = new Date().toISOString();
        set((state) => ({
          approvals: state.approvals.map(a => 
            a.tripId === tripId && a.level === level
              ? { ...a, status: 'rejected' as const, approverId, comment, approvedAt: now }
              : a
          ),
          trips: state.trips.map(t => 
            t.id === tripId ? { ...t, status: 'rejected', updatedAt: now } : t
          ),
        }));
        const trip = get().trips.find(t => t.id === tripId);
        if (trip) {
          get().addNotification({
            tripId,
            userId: trip.userId,
            type: 'approval_update',
            title: '出差申请已驳回',
            content: `您的${trip.destination}出差申请被驳回，原因：${comment}`,
            time: now,
            isRead: false,
            icon: 'XCircle',
          });
        }
      },

      checkAndEscalateApprovals: () => {
        const now = new Date();
        const escalateTime = now.toISOString();
        const pendingApprovals = get().approvals.filter(
          a => a.status === 'pending' && a.deadline && new Date(a.deadline) < now
        );
        
        pendingApprovals.forEach(approval => {
          const trip = get().trips.find(t => t.id === approval.tripId);
          if (!trip || trip.status !== 'pending') return;
          
          const currentLevel = approval.level;
          if (currentLevel >= 3) return;
          
          const nextLevel = currentLevel + 1;
          const nextApprover = mockUsers.find(u => 
            nextLevel === 2 ? u.role === 'finance' : u.role === 'ceo'
          );
          if (!nextApprover) return;
          
          const escalateReason = `审批超时升级：${trip.userName}的${trip.destination}出差申请，原审批人${approval.approverName}超过24小时未处理，已于${escalateTime.replace('T', ' ').slice(0, 19)}自动升级至${nextApprover.name}（${nextApprover.role === 'finance' ? '财务' : 'CEO'}）审批`;
          
          set((state) => ({
            approvals: state.approvals.map(a =>
              a.id === approval.id
                ? { ...a, status: 'escalated' as const, isTimeout: true, escalated: true, escalateReason, escalatedTo: nextApprover.id, escalatedFrom: approval.approverId, escalatedAt: escalateTime }
                : a
            ),
          }));
          
          const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000);
          const newApproval: ApprovalRecord = {
            id: `appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            tripId: approval.tripId,
            approverId: nextApprover.id,
            approverName: nextApprover.name,
            approverRole: nextApprover.role,
            level: nextLevel,
            status: 'pending',
            createdAt: now.toISOString(),
            deadline: deadline.toISOString(),
            escalated: true,
            escalatedFrom: approval.approverId,
            escalateReason,
            escalatedAt: escalateTime,
          };
          set((state) => ({
            approvals: [...state.approvals, newApproval],
            trips: state.trips.map(t =>
              t.id === approval.tripId ? { ...t, currentApprovalLevel: nextLevel, updatedAt: now.toISOString() } : t
            ),
          }));
          
          get().addNotification({
            tripId: approval.tripId,
            userId: nextApprover.id,
            type: 'approval_update',
            title: '【升级】待您审批',
            content: escalateReason,
            time: escalateTime,
            isRead: false,
            icon: 'AlertTriangle',
          });

          get().addNotification({
            tripId: approval.tripId,
            userId: approval.approverId,
            type: 'approval_update',
            title: '审批超时已升级',
            content: escalateReason,
            time: escalateTime,
            isRead: false,
            icon: 'AlertTriangle',
          });

          get().addNotification({
            tripId: approval.tripId,
            userId: trip.userId,
            type: 'approval_update',
            title: '审批超时已升级',
            content: escalateReason,
            time: escalateTime,
            isRead: false,
            icon: 'Clock',
          });
        });
      },

      getPendingApprovals: (approverId) => {
        return get().approvals.filter(a => a.approverId === approverId && a.status === 'pending');
      },
      
      getTripApprovals: (tripId) => {
        return get().approvals.filter(a => a.tripId === tripId).sort((a, b) => a.level - b.level);
      },

      getNotifications: (userId) => {
        return get().notifications
          .filter(n => n.userId === userId)
          .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
      },
      
      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map(n => 
            n.id === id ? { ...n, isRead: true } : n
          ),
        }));
      },
      
      markAllNotificationsRead: (userId) => {
        set((state) => ({
          notifications: state.notifications.map(n => 
            n.userId === userId ? { ...n, isRead: true } : n
          ),
        }));
      },
      
      getUnreadCount: (userId) => {
        return get().notifications.filter(n => n.userId === userId && !n.isRead).length;
      },

      addNotification: (notification) => {
        const newNotification: Notification = {
          ...notification,
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        set((state) => ({ notifications: [newNotification, ...state.notifications] }));
      },

      addReimbursement: (reimburseData) => {
        const newReimburse: Reimbursement = {
          ...reimburseData,
          id: `reim-${Date.now()}`,
          submittedAt: new Date().toISOString(),
        };
        set((state) => ({ reimbursements: [newReimburse, ...state.reimbursements] }));

        const result = get().smartAuditReimbursement(newReimburse.id);
        if (result.pass) {
          get().updateReimburseStatus(newReimburse.id, 'auto_approved');
        } else {
          get().updateReimburseStatus(newReimburse.id, 'manual_review', result.reason);
        }

        return get().reimbursements.find(r => r.id === newReimburse.id) || newReimburse;
      },
      
      getMyReimbursements: (userId) => {
        return get().reimbursements.filter(r => r.userId === userId);
      },
      
      updateReimburseStatus: (id, status, reviewReason) => {
        const now = new Date().toISOString();
        set((state) => ({
          reimbursements: state.reimbursements.map(r => 
            r.id === id 
              ? { 
                  ...r, 
                  status, 
                  approvedAt: (status === 'approved' || status === 'auto_approved') ? now : r.approvedAt, 
                  paidAt: status === 'paid' ? now : r.paidAt,
                  reviewReason: reviewReason || r.reviewReason,
                } 
              : r
          ),
        }));
        const reimburse = get().reimbursements.find(r => r.id === id);
        if (reimburse) {
          const statusNames: Record<string, string> = {
            auto_approved: '自动审核通过',
            manual_review: '进入人工审核',
            approved: '审核通过',
            rejected: '已驳回',
            paid: '已付款',
          };
          if (status !== 'pending') {
            get().addNotification({
              userId: reimburse.userId,
              tripId: reimburse.tripId,
              type: 'reimburse_update',
              title: `报销${statusNames[status] || '状态更新'}`,
              content: `您的${reimburse.tripDestination || '未关联行程'}报销单${reviewReason ? '，原因：' + reviewReason : ''}。金额：${reimburse.totalAmount}元`,
              time: now,
              isRead: false,
              icon: 'Wallet',
            });
          }
        }
      },

      smartAuditReimbursement: (reimburseId) => {
        const reimburse = get().reimbursements.find(r => r.id === reimburseId);
        if (!reimburse) return { pass: false, reason: '报销单不存在' };
        
        const reasons: string[] = [];
        let trip: TripApplication | undefined;
        
        if (reimburse.tripId) {
          trip = get().trips.find(t => t.id === reimburse.tripId);
          if (trip) {
            if (reimburse.totalAmount > trip.estimatedCost * 1.1) {
              reasons.push(`超出行程预算${Math.round((reimburse.totalAmount / trip.estimatedCost - 1) * 100)}%`);
            }
          } else {
            reasons.push('关联行程不存在');
          }
        } else {
          reasons.push('未关联出差行程');
        }
        
        if (!reimburse.invoices || reimburse.invoices.length === 0) {
          reasons.push('缺少发票票据');
        } else {
          const unrecognized = reimburse.invoices.filter(i => !i.recognized);
          if (unrecognized.length > 0) {
            reasons.push(`${unrecognized.length}张发票无法识别`);
          }
          
          const hasFlightInvoice = reimburse.invoices.some(i => i.type === 'flight');
          const hasHotelInvoice = reimburse.invoices.some(i => i.type === 'hotel');
          if (trip && !hasFlightInvoice) {
            reasons.push('缺少机票发票');
          }
          if (trip && !hasHotelInvoice) {
            reasons.push('缺少酒店发票');
          }
          
          if (trip) {
            const tripStart = new Date(trip.startDate);
            const tripEnd = new Date(trip.endDate);
            const outOfRangeInvoices = reimburse.invoices.filter(i => {
              const invDate = new Date(i.date);
              return invDate < new Date(tripStart.getTime() - 3 * 24 * 60 * 60 * 1000) || invDate > new Date(tripEnd.getTime() + 3 * 24 * 60 * 60 * 1000);
            });
            if (outOfRangeInvoices.length > 0) {
              reasons.push(`${outOfRangeInvoices.length}张发票日期与行程日期（${trip.startDate.slice(0,10)}~${trip.endDate.slice(0,10)}）不符`);
            }
          }
          
          const totalInvoiceAmount = reimburse.invoices.reduce((sum, i) => sum + i.amount, 0);
          if (totalInvoiceAmount < reimburse.totalAmount * 0.9) {
            reasons.push('发票总金额与报销金额差异超过10%');
          }
        }
        
        const suspicious = reimburse.invoices?.some(i => i.amount > 5000);
        if (suspicious) {
          reasons.push('存在单笔大额支出');
        }
        
        if (reasons.length === 0) {
          return { pass: true };
        }
        return { pass: false, reason: reasons.join('；') };
      },

      getRecommendedFlights: (origin, destination, date) => {
        return get().flights.filter(f => {
          if (f.departure !== origin || f.arrival !== destination) return false;
          if (date && f.date && f.date !== date) return false;
          return true;
        }).sort((a, b) => {
          const scoreA = (a.isRecommended ? 100 : 0) + a.rating * 20 - a.price / 100;
          const scoreB = (b.isRecommended ? 100 : 0) + b.rating * 20 - b.price / 100;
          return scoreB - scoreA;
        });
      },
      
      getRecommendedHotels: (destination, checkIn, checkOut) => {
        return get().hotels.filter(h => {
          const dest = destination || '';
          const cityMatch = !dest || (h.city || '') === dest || (h.address || '').includes(dest) || h.name.includes(dest);
          if (!cityMatch) return false;
          if (checkIn && h.checkIn && h.checkIn !== checkIn) return false;
          return true;
        }).sort((a, b) => {
          const scoreA = (a.isRecommended ? 100 : 0) + a.rating * 15 - a.price / 50 + (a.freeCancellation ? 20 : 0);
          const scoreB = (b.isRecommended ? 100 : 0) + b.rating * 15 - b.price / 50 + (b.freeCancellation ? 20 : 0);
          return scoreB - scoreA;
        });
      },
      
      getDepartmentTrips: (departmentId) => {
        return get().trips.filter(t => t.departmentId === departmentId);
      },
    }),
    {
      name: 'travel-app-storage',
      partialize: (state) => ({
        currentUser: state.currentUser,
        trips: state.trips,
        approvals: state.approvals,
        reimbursements: state.reimbursements,
        notifications: state.notifications,
      }),
    }
  )
);
