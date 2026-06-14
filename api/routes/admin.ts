import { Router, type Request, type Response } from 'express';
import { mockPolicies, mockMonthlyReport, generateForecastData } from '../../src/mock/index.js';
import { getTripStats } from '../data/trips.js';
import { getReimbursementStats } from '../data/reimbursements.js';
import { getApprovalEfficiency } from '../data/approvals.js';
import { getAllBudgets, getAllDepartments } from '../data/departments.js';

const router = Router();

router.get('/dashboard', (req: Request, res: Response) => {
  const tripStats = getTripStats();
  const reimburseStats = getReimbursementStats();
  const approvalEfficiency = getApprovalEfficiency();
  const budgets = getAllBudgets();
  const departments = getAllDepartments();
  
  const monthlyTrend = [
    { month: '1月', trips: 42, cost: 285000 },
    { month: '2月', trips: 38, cost: 262000 },
    { month: '3月', trips: 56, cost: 385000 },
    { month: '4月', trips: 48, cost: 328000 },
    { month: '5月', trips: 62, cost: 426000 },
    { month: '6月', trips: 58, cost: 398000 },
  ];
  
  const departmentBreakdown = budgets.map(b => ({
    departmentId: b.departmentId,
    departmentName: b.departmentName,
    budget: b.annualBudget / 2,
    used: b.usedBudget,
    usage: Math.round((b.usedBudget / (b.annualBudget / 2)) * 100),
  }));
  
  const reimburseDistribution = [
    { name: '自动通过', value: 45, color: '#0FC6C2' },
    { name: '人工审核', value: 23, color: '#165DFF' },
    { name: '待提交', value: 12, color: '#FF7D00' },
    { name: '已驳回', value: 5, color: '#F53F3F' },
  ];
  
  res.json({
    success: true,
    data: {
      tripStats,
      reimburseStats,
      approvalEfficiency,
      monthlyTrend,
      departmentBreakdown,
      reimburseDistribution,
    },
  });
});

router.get('/forecast', (req: Request, res: Response) => {
  const forecastData = generateForecastData();
  const next30Days = forecastData.slice(15, 45);
  
  const totalTrips = next30Days.reduce((sum, d) => sum + d.predictedTrips, 0);
  const totalCost = next30Days.reduce((sum, d) => sum + d.predictedCost, 0);
  const peakDay = next30Days.reduce((max, d) => d.predictedTrips > max.predictedTrips ? d : max, next30Days[0]);
  const avgDaily = Math.round(totalTrips / 30);
  
  const suggestions = [
    { title: '销售部预算建议增加', description: '根据预测，销售部下月差旅需求将增长23%，建议增加预算15%', type: 'warning' },
    { title: '技术部预计有差旅高峰', description: '下月初技术部有集中出差需求，建议提前预订获取更优价格', type: 'info' },
    { title: '京沪航线推荐提前预订', description: '京沪线下月价格预计上涨12%，建议提前15天预订', type: 'success' },
  ];
  
  res.json({
    success: true,
    data: {
      forecast: forecastData,
      summary: {
        totalTrips,
        totalCost,
        peakDay,
        avgDaily,
      },
      suggestions,
    },
  });
});

router.get('/reports/monthly', (req: Request, res: Response) => {
  const { month } = req.query;
  res.json({
    success: true,
    data: {
      ...mockMonthlyReport,
      month: month || mockMonthlyReport.month,
    },
  });
});

router.get('/policies', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: mockPolicies,
  });
});

export default router;
