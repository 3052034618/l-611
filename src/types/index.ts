export type UserRole = 'employee' | 'manager' | 'finance' | 'ceo' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string;
  avatar: string;
  level: number;
  phone?: string;
}

export interface Department {
  id: string;
  name: string;
  managerId: string;
  budget: number;
  usedBudget: number;
}

export type TripType = 'domestic' | 'international';
export type TripStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'booked' | 'completed' | 'cancelled';

export interface TripApplication {
  id: string;
  userId: string;
  userName: string;
  departmentId: string;
  departmentName: string;
  type: TripType;
  destination: string;
  origin: string;
  startDate: string;
  endDate: string;
  purpose: string;
  estimatedCost: number;
  actualCost?: number;
  status: TripStatus;
  createdAt: string;
  updatedAt: string;
  currentApprovalLevel: number;
  totalDays: number;
  travelers?: number;
  bookedFlight?: Flight;
  bookedHotel?: Hotel;
  bookedTotalCost?: number;
  bookedAt?: string;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'escalated';

export interface ApprovalRecord {
  id: string;
  tripId: string;
  approverId: string;
  approverName: string;
  approverRole: UserRole;
  level: number;
  status: ApprovalStatus;
  comment?: string;
  createdAt: string;
  approvedAt?: string;
  isTimeout?: boolean;
  escalated?: boolean;
  escalateReason?: string;
  escalatedFrom?: string;
  escalatedTo?: string;
  escalatedAt?: string;
  deadline?: string;
}

export interface Flight {
  id: string;
  tripId?: string;
  airline: string;
  airlineLogo?: string;
  flightNo: string;
  date?: string;
  departure: string;
  departureAirport: string;
  arrival: string;
  arrivalAirport: string;
  departTime: string;
  arriveTime: string;
  price: number;
  cabin: string;
  duration: string;
  stops: number;
  rating: number;
  refundable: boolean;
  isRecommended?: boolean;
}

export interface Hotel {
  id: string;
  tripId?: string;
  name: string;
  city?: string;
  star: number;
  address: string;
  checkIn: string;
  checkOut: string;
  price: number;
  roomType: string;
  rating: number;
  reviewCount: number;
  image: string;
  distanceFromCenter: string;
  breakfastIncluded: boolean;
  freeCancellation: boolean;
  isRecommended?: boolean;
}

export interface TripPlan {
  id: string;
  tripId: string;
  flight?: Flight;
  returnFlight?: Flight;
  hotel?: Hotel;
  totalCost: number;
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: string;
}

export type NotificationType = 'flight_change' | 'gate_change' | 'hotel_checkin' | 'approval_update' | 'reimburse_update' | 'system';

export interface Notification {
  id: string;
  tripId?: string;
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  time: string;
  isRead: boolean;
  icon?: string;
}

export type ReimburseStatus = 'draft' | 'pending' | 'auto_approved' | 'manual_review' | 'approved' | 'rejected' | 'paid';

export interface Reimbursement {
  id: string;
  userId: string;
  userName: string;
  tripId?: string;
  tripDestination?: string;
  totalAmount: number;
  status: ReimburseStatus;
  submittedAt: string;
  approvedAt?: string;
  paidAt?: string;
  invoices: Invoice[];
  matchTrip?: boolean;
  overBudget?: boolean;
  reviewReason?: string;
}

export type InvoiceType = 'flight' | 'hotel' | 'train' | 'taxi' | 'meal' | 'other';

export interface Invoice {
  id: string;
  reimburseId: string;
  type: InvoiceType;
  typeName: string;
  amount: number;
  invoiceNo: string;
  date: string;
  merchant?: string;
  imageUrl?: string;
  recognized: boolean;
}

export interface Budget {
  id: string;
  departmentId: string;
  departmentName: string;
  annualBudget: number;
  usedBudget: number;
  year: number;
  quarterlyBudget: number[];
  quarterlyUsed: number[];
}

export interface PolicyRule {
  id: string;
  name: string;
  type: 'flight' | 'hotel' | 'meal' | 'transport';
  tripType: TripType | 'all';
  minLevel?: number;
  maxLevel?: number;
  maxAmount?: number;
  description: string;
  enabled: boolean;
}

export interface ForecastData {
  date: string;
  predictedTrips: number;
  predictedCost: number;
  lowerBound: number;
  upperBound: number;
  actual?: number;
}

export interface MonthlyReport {
  month: string;
  totalTrips: number;
  totalCost: number;
  departmentBreakdown: {
    departmentId: string;
    departmentName: string;
    tripCount: number;
    cost: number;
    budgetUsage: number;
  }[];
  approvalEfficiency: {
    avgApprovalTime: number;
    autoApprovalRate: number;
    timeoutCount: number;
  };
  savings: {
    policySavings: number;
    recommendationSavings: number;
    totalSavings: number;
  };
  rankings: {
    byCost: { departmentId: string; departmentName: string; cost: number }[];
    byApprovalSpeed: { userId: string; userName: string; avgTime: number }[];
  };
}
