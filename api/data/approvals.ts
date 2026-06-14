import { mockApprovals } from '../../src/mock/index.js';
import type { ApprovalRecord, UserRole } from '../../src/types/index.js';

export let approvals = [...mockApprovals];

let approvalIdCounter = 100;

export function getAllApprovals() {
  return approvals;
}

export function getApprovalById(id: string) {
  return approvals.find(a => a.id === id);
}

export function getTripApprovals(tripId: string) {
  return approvals
    .filter(a => a.tripId === tripId)
    .sort((a, b) => a.level - b.level);
}

export function getPendingApprovals(approverId: string) {
  return approvals.filter(a => a.approverId === approverId && a.status === 'pending');
}

export function getUserApprovals(approverId: string) {
  return approvals.filter(a => a.approverId === approverId);
}

export function createApproval(approvalData: Omit<ApprovalRecord, 'id'>) {
  const newApproval: ApprovalRecord = {
    ...approvalData,
    id: `appr-${++approvalIdCounter}`,
  };
  approvals.push(newApproval);
  return newApproval;
}

export function approveTrip(tripId: string, approverId: string, level: number, comment?: string) {
  const approval = approvals.find(a => a.tripId === tripId && a.level === level);
  if (approval) {
    approval.status = 'approved';
    approval.approverId = approverId;
    approval.comment = comment;
    approval.approvedAt = new Date().toISOString();
  }
  return approval;
}

export function rejectTrip(tripId: string, approverId: string, level: number, comment: string) {
  const approval = approvals.find(a => a.tripId === tripId && a.level === level);
  if (approval) {
    approval.status = 'rejected';
    approval.approverId = approverId;
    approval.comment = comment;
    approval.approvedAt = new Date().toISOString();
  }
  return approval;
}

export function getApprovalLevels(tripType: string, estimatedCost: number): number {
  if (tripType === 'international') return 3;
  if (estimatedCost > 20000) return 3;
  if (estimatedCost > 5000) return 2;
  return 2;
}

export function getApprovalEfficiency() {
  const approvedApprovals = approvals.filter(a => a.status === 'approved' && a.approvedAt);
  const totalTime = approvedApprovals.reduce((sum, a) => {
    if (a.approvedAt) {
      const diff = new Date(a.approvedAt).getTime() - new Date(a.createdAt).getTime();
      return sum + diff / (1000 * 60 * 60);
    }
    return sum;
  }, 0);
  
  return {
    avgApprovalTime: approvedApprovals.length > 0 ? Math.round((totalTime / approvedApprovals.length) * 10) / 10 : 0,
    totalApprovals: approvedApprovals.length,
    pendingCount: approvals.filter(a => a.status === 'pending').length,
  };
}
