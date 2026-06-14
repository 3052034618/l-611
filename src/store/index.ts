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
  
  addApproval: (approval: Omit<ApprovalRecord, 'id'>) => void;
  approveTrip: (tripId: string, approverId: string, level: number, comment?: string) => void;
  rejectTrip: (tripId: string, approverId: string, level: number, comment: string) => void;
  
  getPendingApprovals: (approverId: string) => ApprovalRecord[];
  getTripApprovals: (tripId: string) => ApprovalRecord[];
  
  getNotifications: (userId: string) => Notification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  getUnreadCount: (userId: string) => number;
  
  addReimbursement: (reimburse: Omit<Reimbursement, 'id' | 'submittedAt'>) => Reimbursement;
  getMyReimbursements: (userId: string) => Reimbursement[];
  updateReimburseStatus: (id: string, status: Reimbursement['status']) => void;
  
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
        
        const firstApproval: ApprovalRecord = {
          id: `appr-${Date.now()}`,
          tripId: newTrip.id,
          approverId: mockDepartments.find(d => d.id === tripData.departmentId)?.managerId || '',
          approverName: mockUsers.find(u => u.id === mockDepartments.find(d => d.id === tripData.departmentId)?.managerId)?.name || '',
          approverRole: 'manager',
          level: 1,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ approvals: [firstApproval, ...state.approvals] }));
        
        return newTrip;
      },
      
      updateTripStatus: (tripId, status) => {
        set((state) => ({
          trips: state.trips.map(t => 
            t.id === tripId ? { ...t, status, updatedAt: new Date().toISOString() } : t
          ),
        }));
      },

      addApproval: (approval) => {
        const newApproval = { ...approval, id: `appr-${Date.now()}` };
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
            const nextApproval: ApprovalRecord = {
              id: `appr-${Date.now()}`,
              tripId,
              approverId: nextApprover.id,
              approverName: nextApprover.name,
              approverRole: nextApprover.role,
              level: nextLevel,
              status: 'pending',
              createdAt: now,
            };
            set((state) => ({
              approvals: [...state.approvals, nextApproval],
              trips: state.trips.map(t => 
                t.id === tripId ? { ...t, currentApprovalLevel: nextLevel, updatedAt: now } : t
              ),
            }));
          }
        } else {
          set((state) => ({
            trips: state.trips.map(t => 
              t.id === tripId ? { ...t, status: 'approved', updatedAt: now } : t
            ),
          }));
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

      addReimbursement: (reimburseData) => {
        const newReimburse: Reimbursement = {
          ...reimburseData,
          id: `reim-${Date.now()}`,
          submittedAt: new Date().toISOString(),
        };
        set((state) => ({ reimbursements: [newReimburse, ...state.reimbursements] }));
        return newReimburse;
      },
      
      getMyReimbursements: (userId) => {
        return get().reimbursements.filter(r => r.userId === userId);
      },
      
      updateReimburseStatus: (id, status) => {
        const now = new Date().toISOString();
        set((state) => ({
          reimbursements: state.reimbursements.map(r => 
            r.id === id 
              ? { ...r, status, approvedAt: status === 'approved' || status === 'auto_approved' ? now : r.approvedAt, paidAt: status === 'paid' ? now : r.paidAt } 
              : r
          ),
        }));
      },

      getRecommendedFlights: (origin, destination, date) => {
        return get().flights.filter(f => 
          f.departure === origin && f.arrival === destination
        ).sort((a, b) => {
          const scoreA = (a.isRecommended ? 100 : 0) + a.rating * 20 - a.price / 100;
          const scoreB = (b.isRecommended ? 100 : 0) + b.rating * 20 - b.price / 100;
          return scoreB - scoreA;
        });
      },
      
      getRecommendedHotels: (destination, checkIn, checkOut) => {
        return get().hotels.filter(h => h.checkIn === checkIn).sort((a, b) => {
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
