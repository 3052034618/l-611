import { Router, type Request, type Response } from 'express';
import {
  getAllReimbursements,
  getReimbursementById,
  getUserReimbursements,
  createReimbursement,
  updateReimbursementStatus,
  autoAuditReimbursement,
  getReimbursementStats,
} from '../data/reimbursements.js';
import { findUserById } from '../data/users.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { userId, status, tripId } = req.query;
  let reimbursements = getAllReimbursements();
  
  if (userId) {
    reimbursements = getUserReimbursements(userId as string);
  }
  if (status) {
    reimbursements = reimbursements.filter(r => r.status === status);
  }
  if (tripId) {
    reimbursements = reimbursements.filter(r => r.tripId === tripId);
  }
  
  res.json({
    success: true,
    data: reimbursements,
  });
});

router.get('/stats', (req: Request, res: Response) => {
  const stats = getReimbursementStats();
  res.json({ success: true, data: stats });
});

router.get('/:id', (req: Request, res: Response) => {
  const reimburse = getReimbursementById(req.params.id);
  if (!reimburse) {
    res.status(404).json({ success: false, error: '报销单不存在' });
    return;
  }
  res.json({ success: true, data: reimburse });
});

router.post('/', (req: Request, res: Response) => {
  const data = req.body;
  const user = findUserById(data.userId);
  
  if (!user) {
    res.status(400).json({ success: false, error: '用户不存在' });
    return;
  }
  
  const newReimburse = createReimbursement({
    ...data,
    userName: user.name,
    status: 'pending',
  });
  
  const auditResult = autoAuditReimbursement(newReimburse);
  
  if (auditResult.pass) {
    updateReimbursementStatus(newReimburse.id, 'auto_approved');
    newReimburse.status = 'auto_approved';
  } else {
    updateReimbursementStatus(newReimburse.id, 'manual_review');
    newReimburse.status = 'manual_review';
    newReimburse.reviewReason = auditResult.reason;
  }
  
  res.status(201).json({
    success: true,
    data: {
      reimbursement: newReimburse,
      autoAudit: auditResult,
    },
  });
});

router.patch('/:id/status', (req: Request, res: Response) => {
  const { status } = req.body;
  const reimburse = updateReimbursementStatus(req.params.id, status);
  
  if (!reimburse) {
    res.status(404).json({ success: false, error: '报销单不存在' });
    return;
  }
  
  res.json({ success: true, data: reimburse });
});

router.post('/ocr', (req: Request, res: Response) => {
  const types = ['flight', 'hotel', 'taxi', 'meal', 'train', 'other'];
  const randomType = types[Math.floor(Math.random() * types.length)];
  const amounts: Record<string, number> = {
    flight: 800 + Math.random() * 800,
    hotel: 300 + Math.random() * 500,
    taxi: 30 + Math.random() * 100,
    meal: 50 + Math.random() * 150,
    train: 200 + Math.random() * 400,
    other: 100 + Math.random() * 300,
  };
  
  const typeNames: Record<string, string> = {
    flight: '机票',
    hotel: '酒店',
    taxi: '打车',
    meal: '餐饮',
    train: '火车',
    other: '其他',
  };
  
  const result = {
    type: randomType,
    typeName: typeNames[randomType],
    amount: Math.round(amounts[randomType]),
    invoiceNo: `INV${Date.now()}`,
    date: new Date().toISOString().split('T')[0],
    merchant: '模拟商户',
    recognized: true,
  };
  
  setTimeout(() => {
    res.json({
      success: true,
      data: result,
    });
  }, 1500);
});

export default router;
