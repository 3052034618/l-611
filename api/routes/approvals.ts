import { Router, type Request, type Response } from 'express';
import {
  getAllApprovals,
  getApprovalById,
  getTripApprovals,
  getPendingApprovals,
  getUserApprovals,
  approveTrip,
  rejectTrip,
  createApproval,
  getApprovalEfficiency,
} from '../data/approvals.js';
import { getTripById, updateTripStatus } from '../data/trips.js';
import { findUserById } from '../data/users.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { approverId, tripId, status } = req.query;
  let approvals = getAllApprovals();
  
  if (approverId) {
    approvals = getUserApprovals(approverId as string);
  }
  if (tripId) {
    approvals = getTripApprovals(tripId as string);
  }
  if (status) {
    approvals = approvals.filter(a => a.status === status);
  }
  
  approvals.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  res.json({
    success: true,
    data: approvals,
  });
});

router.get('/pending/:approverId', (req: Request, res: Response) => {
  const pending = getPendingApprovals(req.params.approverId);
  res.json({ success: true, data: pending });
});

router.get('/efficiency', (req: Request, res: Response) => {
  const efficiency = getApprovalEfficiency();
  res.json({ success: true, data: efficiency });
});

router.get('/:id', (req: Request, res: Response) => {
  const approval = getApprovalById(req.params.id);
  if (!approval) {
    res.status(404).json({ success: false, error: '审批记录不存在' });
    return;
  }
  res.json({ success: true, data: approval });
});

router.post('/:tripId/approve', (req: Request, res: Response) => {
  const { approverId, level, comment } = req.body;
  const trip = getTripById(req.params.tripId);
  
  if (!trip) {
    res.status(404).json({ success: false, error: '出差申请不存在' });
    return;
  }
  
  const approval = approveTrip(req.params.tripId, approverId, level, comment);
  
  const maxLevel = trip.type === 'international' || trip.estimatedCost > 20000 ? 3 : 2;
  
  if (level < maxLevel) {
    const nextLevel = level + 1;
    const nextApprover = nextLevel === 2 
      ? findUserById('user-6')
      : findUserById('user-7');
    
    if (nextApprover) {
      createApproval({
        tripId: req.params.tripId,
        approverId: nextApprover.id,
        approverName: nextApprover.name,
        approverRole: nextApprover.role,
        level: nextLevel,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      updateTripStatus(req.params.tripId, 'pending');
    }
  } else {
    updateTripStatus(req.params.tripId, 'approved');
  }
  
  res.json({ success: true, data: approval });
});

router.post('/:tripId/reject', (req: Request, res: Response) => {
  const { approverId, level, comment } = req.body;
  const approval = rejectTrip(req.params.tripId, approverId, level, comment);
  updateTripStatus(req.params.tripId, 'rejected');
  
  res.json({ success: true, data: approval });
});

export default router;
