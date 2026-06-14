import { Router, type Request, type Response } from 'express';
import { getAllDepartments, getDepartmentById, getAllBudgets, getDepartmentBudget } from '../data/departments.js';
import { getDepartmentTrips, getTripStats } from '../data/trips.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const departments = getAllDepartments();
  res.json({ success: true, data: departments });
});

router.get('/:id', (req: Request, res: Response) => {
  const dept = getDepartmentById(req.params.id);
  if (!dept) {
    res.status(404).json({ success: false, error: '部门不存在' });
    return;
  }
  res.json({ success: true, data: dept });
});

router.get('/:id/trips', (req: Request, res: Response) => {
  const trips = getDepartmentTrips(req.params.id);
  res.json({ success: true, data: trips });
});

router.get('/budgets', (req: Request, res: Response) => {
  const budgets = getAllBudgets();
  res.json({ success: true, data: budgets });
});

router.get('/:id/budget', (req: Request, res: Response) => {
  const budget = getDepartmentBudget(req.params.id);
  if (!budget) {
    res.status(404).json({ success: false, error: '部门预算不存在' });
    return;
  }
  res.json({ success: true, data: budget });
});

router.get('/stats/overview', (req: Request, res: Response) => {
  const departments = getAllDepartments();
  const budgets = getAllBudgets();
  
  const departmentStats = departments.map(dept => {
    const trips = getDepartmentTrips(dept.id);
    const budget = budgets.find(b => b.departmentId === dept.id);
    const totalCost = trips.reduce((sum, t) => sum + t.estimatedCost, 0);
    
    return {
      departmentId: dept.id,
      departmentName: dept.name,
      tripCount: trips.length,
      totalCost,
      budget: budget?.annualBudget || 0,
      usedBudget: budget?.usedBudget || totalCost,
      budgetUsage: budget ? Math.round((budget.usedBudget / budget.annualBudget) * 100) : 0,
    };
  });
  
  res.json({
    success: true,
    data: departmentStats,
  });
});

export default router;
