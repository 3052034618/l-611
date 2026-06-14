import { mockReimbursements } from '../../src/mock/index.js';
import type { Reimbursement } from '../../src/types/index.js';

export let reimbursements = [...mockReimbursements];

let reimburseIdCounter = 100;

export function getAllReimbursements() {
  return reimbursements;
}

export function getReimbursementById(id: string) {
  return reimbursements.find(r => r.id === id);
}

export function getUserReimbursements(userId: string) {
  return reimbursements
    .filter(r => r.userId === userId)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
}

export function createReimbursement(data: Omit<Reimbursement, 'id' | 'submittedAt'>) {
  const newReimburse: Reimbursement = {
    ...data,
    id: `reim-${++reimburseIdCounter}`,
    submittedAt: new Date().toISOString(),
  };
  reimbursements.unshift(newReimburse);
  return newReimburse;
}

export function updateReimbursementStatus(id: string, status: Reimbursement['status']) {
  const reimburse = reimbursements.find(r => r.id === id);
  if (reimburse) {
    reimburse.status = status;
    if (status === 'approved' || status === 'auto_approved') {
      reimburse.approvedAt = new Date().toISOString();
    }
    if (status === 'paid') {
      reimburse.paidAt = new Date().toISOString();
    }
  }
  return reimburse;
}

export function autoAuditReimbursement(reimburse: Reimbursement): { pass: boolean; reason?: string } {
  const allRecognized = reimburse.invoices.every(i => i.recognized);
  const hasTripMatch = !!reimburse.tripId;
  const avgAmount = reimburse.totalAmount / reimburse.invoices.length;
  const hasAbnormal = reimburse.invoices.some(i => i.amount > avgAmount * 2);

  if (!allRecognized) {
    return { pass: false, reason: '存在未识别发票' };
  }
  if (hasAbnormal) {
    return { pass: false, reason: '存在异常金额' };
  }
  if (!hasTripMatch) {
    return { pass: false, reason: '未关联出差行程' };
  }
  
  return { pass: true };
}

export function getReimbursementStats() {
  const total = reimbursements.length;
  const totalAmount = reimbursements.reduce((sum, r) => sum + r.totalAmount, 0);
  const pending = reimbursements.filter(r => ['pending', 'manual_review'].includes(r.status)).length;
  const paid = reimbursements.filter(r => r.status === 'paid').length;
  const autoApproved = reimbursements.filter(r => r.status === 'auto_approved').length;
  
  return {
    total,
    totalAmount,
    pending,
    paid,
    autoApprovalRate: total > 0 ? Math.round((autoApproved / total) * 100) : 0,
  };
}
