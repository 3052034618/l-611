import dayjs from 'dayjs';
import { TripType, User } from '../types';

export const formatCurrency = (amount: number): string => {
  return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDate = (date: string | Date, format = 'YYYY-MM-DD'): string => {
  return dayjs(date).format(format);
};

export const formatDateTime = (date: string | Date): string => {
  return dayjs(date).format('YYYY-MM-DD HH:mm');
};

export const formatTime = (date: string | Date): string => {
  return dayjs(date).format('HH:mm');
};

export const getDaysDiff = (start: string | Date, end: string | Date): number => {
  return dayjs(end).diff(dayjs(start), 'day') + 1;
};

export const getTripTypeLabel = (type: TripType): string => {
  return type === 'domestic' ? '国内出差' : '国际出差';
};

export const getTripStatusLabel = (status: string): string => {
  const map: Record<string, string> = {
    draft: '草稿',
    pending: '审批中',
    approved: '已通过',
    rejected: '已驳回',
    booked: '已预订',
    completed: '已完成',
    cancelled: '已取消',
  };
  return map[status] || status;
};

export const getTripStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    draft: 'badge-neutral',
    pending: 'badge-warning',
    approved: 'badge-success',
    rejected: 'badge-danger',
    booked: 'badge-primary',
    completed: 'badge-success',
    cancelled: 'badge-neutral',
  };
  return map[status] || 'badge-neutral';
};

export const getReimburseStatusLabel = (status: string): string => {
  const map: Record<string, string> = {
    draft: '草稿',
    pending: '审核中',
    auto_approved: '自动通过',
    manual_review: '人工审核',
    approved: '已通过',
    rejected: '已驳回',
    paid: '已付款',
  };
  return map[status] || status;
};

export const getReimburseStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    draft: 'badge-neutral',
    pending: 'badge-warning',
    auto_approved: 'badge-success',
    manual_review: 'badge-primary',
    approved: 'badge-success',
    rejected: 'badge-danger',
    paid: 'badge-success',
  };
  return map[status] || 'badge-neutral';
};

export const getInvoiceTypeLabel = (type: string): string => {
  const map: Record<string, string> = {
    flight: '机票',
    hotel: '酒店',
    train: '火车',
    taxi: '打车',
    meal: '餐饮',
    other: '其他',
  };
  return map[type] || type;
};

export const getRoleLabel = (role: string): string => {
  const map: Record<string, string> = {
    employee: '员工',
    manager: '部门经理',
    finance: '财务',
    ceo: 'CEO',
    admin: '管理员',
  };
  return map[role] || role;
};

export const getHotelStar = (star: number): string => {
  return '⭐'.repeat(star);
};

export const calculateEstimatedCost = (
  tripType: TripType,
  userLevel: number,
  days: number,
  flightPrice: number = 0,
  hotelPrice: number = 0
): number => {
  const mealPerDay = 150;
  const transportPerDay = 100;
  return flightPrice * 2 + hotelPrice * days + mealPerDay * days + transportPerDay * days;
};

export const checkPolicyCompliance = (
  tripType: TripType,
  userLevel: number,
  hotelPrice: number,
  flightCabin: string
): { compliant: boolean; issues: string[] } => {
  const issues: string[] = [];
  
  const maxHotelDomestic = userLevel >= 5 ? 800 : 500;
  const maxHotelInternational = userLevel >= 5 ? 2000 : 1200;
  const maxHotel = tripType === 'domestic' ? maxHotelDomestic : maxHotelInternational;
  
  if (hotelPrice > maxHotel) {
    issues.push(`酒店价格超标，标准为${maxHotel}元/天`);
  }
  
  if (flightCabin === '商务舱' && userLevel < 5) {
    issues.push('商务舱仅限经理级及以上预订');
  }
  
  return {
    compliant: issues.length === 0,
    issues,
  };
};

export const getApprovalLevels = (tripType: TripType, estimatedCost: number): number => {
  if (tripType === 'international') return 3;
  if (estimatedCost > 20000) return 3;
  if (estimatedCost > 5000) return 2;
  return 2;
};

export const generateId = (prefix = 'id'): string => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const getRelativeTime = (date: string | Date): string => {
  const now = dayjs();
  const target = dayjs(date);
  const diffMinutes = now.diff(target, 'minute');
  const diffHours = now.diff(target, 'hour');
  const diffDays = now.diff(target, 'day');
  
  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes}分钟前`;
  if (diffHours < 24) return `${diffHours}小时前`;
  if (diffDays < 7) return `${diffDays}天前`;
  return formatDate(date);
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};
