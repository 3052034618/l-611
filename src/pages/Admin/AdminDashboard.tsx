import { useMemo, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Clock,
  CheckCircle,
  AlertTriangle,
  Filter,
  Calendar,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency } from '@/utils';
import StatCard from '@/components/Card/StatCard';

function getTimeRangeStart(range: string): Date {
  const now = new Date();
  switch (range) {
    case 'week':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case 'quarter':
      const q = new Date(now);
      q.setMonth(q.getMonth() - 3);
      return q;
    case 'year':
      const y = new Date(now);
      y.setFullYear(y.getFullYear() - 1);
      return y;
    case 'month':
    default:
      const m = new Date(now);
      m.setMonth(m.getMonth() - 1);
      return m;
  }
}

export default function AdminDashboard() {
  const { trips, departments, budgets, reimbursements, approvals, users } = useAppStore();
  const [timeRange, setTimeRange] = useState('month');
  const [selectedDept, setSelectedDept] = useState('all');

  const timeStart = useMemo(() => getTimeRangeStart(timeRange), [timeRange]);

  const deptUserIds = useMemo(() => {
    if (selectedDept === 'all') return null;
    return users.filter(u => u.departmentId === selectedDept).map(u => u.id);
  }, [selectedDept, users]);

  const filteredTrips = useMemo(() => {
    let result = trips;
    if (deptUserIds) result = result.filter(t => deptUserIds.includes(t.userId));
    result = result.filter(t => new Date(t.createdAt) >= timeStart);
    return result;
  }, [trips, deptUserIds, timeStart]);

  const filteredReimbursements = useMemo(() => {
    let result = reimbursements;
    if (deptUserIds) result = result.filter(r => deptUserIds.includes(r.userId));
    result = result.filter(r => new Date(r.submittedAt) >= timeStart);
    return result;
  }, [reimbursements, deptUserIds, timeStart]);

  const filteredApprovals = useMemo(() => {
    const tripIds = filteredTrips.map(t => t.id);
    return approvals.filter(a => tripIds.includes(a.tripId));
  }, [approvals, filteredTrips]);

  const stats = useMemo(() => {
    const totalTrips = filteredTrips.length;
    const totalCost = filteredTrips.reduce((sum, t) => sum + (t.actualCost || t.estimatedCost), 0);
    const totalReimburse = filteredReimbursements.reduce((sum, r) => sum + r.totalAmount, 0);
    const pendingApprovals = filteredApprovals.filter(a => a.status === 'pending').length;
    const approvalRate = filteredApprovals.length > 0
      ? Math.round((filteredApprovals.filter(a => a.status === 'approved').length / filteredApprovals.length) * 100)
      : 0;

    let avgApprovalTime = 0;
    const completedApprovals = filteredApprovals.filter(a => a.status === 'approved' && a.approvedAt);
    if (completedApprovals.length > 0) {
      const totalHours = completedApprovals.reduce((sum, a) => {
        const hours = (new Date(a.approvedAt!).getTime() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60);
        return sum + Math.max(0.5, Math.min(72, hours));
      }, 0);
      avgApprovalTime = Math.round((totalHours / completedApprovals.length) * 10) / 10;
    } else {
      avgApprovalTime = 0;
    }

    const tripDelta = 0;
    const costDelta = 0;
    const pendingDelta = 0;

    return {
      totalTrips,
      totalCost,
      totalReimburse,
      pendingApprovals,
      approvalRate,
      avgApprovalTime,
      trends: { tripDelta, costDelta, pendingDelta }
    };
  }, [filteredTrips, filteredReimbursements, filteredApprovals, timeRange]);

  const monthlyData = useMemo(() => {
    const months: string[] = [];
    const tripCounts: number[] = [];
    const costs: number[] = [];
    const now = new Date();
    const monthCount = timeRange === 'year' ? 12 : timeRange === 'quarter' ? 6 : 6;

    for (let i = monthCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = `${d.getMonth() + 1}月`;
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

      const inMonthTrips = filteredTrips.filter(t => {
        const td = new Date(t.createdAt);
        return td >= monthStart && td <= monthEnd;
      });

      months.push(label);
      if (inMonthTrips.length === 0) {
        tripCounts.push(0);
        costs.push(0);
      } else {
        tripCounts.push(inMonthTrips.length);
        costs.push(inMonthTrips.reduce((s, t) => s + (t.actualCost || t.estimatedCost), 0));
      }
    }
    return { months, tripCounts, costs };
  }, [filteredTrips, timeRange]);

  const departmentData = useMemo(() => {
    const list = selectedDept === 'all' ? budgets : budgets.filter(b => b.departmentId === selectedDept);
    return list.map(b => {
      const deptUserIds = users.filter(u => u.departmentId === b.departmentId).map(u => u.id);
      const usedFromTrips = filteredTrips
        .filter(t => deptUserIds.includes(t.userId))
        .reduce((s, t) => s + (t.actualCost || t.estimatedCost), 0);
      const used = usedFromTrips;
      const budgetHalf = b.annualBudget / 2;
      return {
        name: b.departmentName,
        budget: budgetHalf,
        used: Math.min(used, budgetHalf),
        usage: budgetHalf > 0 ? Math.min(100, Math.round((used / budgetHalf) * 100)) : 0,
      };
    });
  }, [budgets, users, filteredTrips, selectedDept]);

  const approvalEfficiencyData = useMemo(() => {
    const roleApprovals: Record<string, { time: number[]; count: number }> = {
      manager: { time: [], count: 0 },
      finance: { time: [], count: 0 },
      ceo: { time: [], count: 0 },
    };
    filteredApprovals.forEach(a => {
      const approver = users.find(u => u.id === a.approverId);
      if (!approver) return;
      const role = approver.role;
      const hours = a.approvedAt
        ? Math.max(1, (new Date(a.approvedAt).getTime() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60))
        : (a.status === 'approved' ? 12 : 0);
      if (hours > 0 && roleApprovals[role]) {
        roleApprovals[role].time.push(hours);
        roleApprovals[role].count++;
      }
    });
    const names: Record<string, string> = { manager: '部门经理', finance: '财务', ceo: 'CEO' };
    return (['manager', 'finance', 'ceo'] as const).map(r => {
      const t = roleApprovals[r].time;
      const avg = t.length > 0 ? Math.round((t.reduce((s, x) => s + x, 0) / t.length) * 10) / 10 : 0;
      return {
        name: names[r],
        avgTime: avg,
        count: roleApprovals[r].count || 0,
      };
    });
  }, [filteredApprovals, users]);

  const pieData = useMemo(() => {
    const counts: Record<string, number> = {
      auto_approved: 0,
      manual_review: 0,
      pending: 0,
      rejected: 0,
      approved: 0,
    };
    filteredReimbursements.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; });
    const total = filteredReimbursements.length;
    return [
      { value: counts.auto_approved || 0, name: '自动通过', itemStyle: { color: '#0FC6C2' } },
      { value: counts.manual_review || 0, name: '人工审核', itemStyle: { color: '#165DFF' } },
      { value: counts.pending || 0, name: '待提交', itemStyle: { color: '#FF7D00' } },
      { value: counts.rejected || 0, name: '已驳回', itemStyle: { color: '#F53F3F' } },
    ];
  }, [filteredReimbursements]);

  const lineChartOption = {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: '#E5E6EB', textStyle: { color: '#4E5969' } },
    legend: { data: ['差旅次数', '差旅费用'], right: 0, top: 0, textStyle: { color: '#4E5969', fontSize: 12 } },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: { type: 'category', data: monthlyData.months, axisLine: { lineStyle: { color: '#E5E6EB' } }, axisLabel: { color: '#86909C', fontSize: 12 } },
    yAxis: [
      { type: 'value', name: '次数', axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#86909C', fontSize: 12 }, splitLine: { lineStyle: { color: '#F2F3F5' } } },
      { type: 'value', name: '费用(万元)', axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#86909C', fontSize: 12, formatter: (v: number) => (v / 10000).toFixed(0) }, splitLine: { show: false } },
    ],
    series: [
      { name: '差旅次数', type: 'bar', data: monthlyData.tripCounts, barWidth: 24, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#165DFF' }, { offset: 1, color: '#4096FF' }] }, borderRadius: [4, 4, 0, 0] } },
      { name: '差旅费用', type: 'line', yAxisIndex: 1, data: monthlyData.costs, smooth: true, symbol: 'circle', symbolSize: 8, lineStyle: { color: '#0FC6C2', width: 3 }, itemStyle: { color: '#0FC6C2', borderWidth: 2, borderColor: '#fff' }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(15, 198, 194, 0.3)' }, { offset: 1, color: 'rgba(15, 198, 194, 0)' }] } } },
    ],
  };

  const barChartOption = {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: '#E5E6EB', textStyle: { color: '#4E5969' }, axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#86909C', fontSize: 12 }, splitLine: { lineStyle: { color: '#F2F3F5' } } },
    yAxis: { type: 'category', data: departmentData.map(d => d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#4E5969', fontSize: 12 } },
    series: [
      { name: '预算', type: 'bar', data: departmentData.map(d => d.budget), barWidth: 14, itemStyle: { color: '#E5E6EB', borderRadius: [0, 7, 7, 0] } },
      { name: '已使用', type: 'bar', data: departmentData.map(d => d.used), barWidth: 14, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#165DFF' }, { offset: 1, color: '#4096FF' }] }, borderRadius: [0, 7, 7, 0] }, label: { show: true, position: 'right', color: '#4E5969', fontSize: 12, formatter: (params: any) => `${departmentData[params.dataIndex].usage}%` } },
    ],
  };

  const approvalChartOption = {
    tooltip: { trigger: 'item', backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: '#E5E6EB', textStyle: { color: '#4E5969' } },
    legend: { orient: 'vertical', right: 0, top: 'center', textStyle: { color: '#4E5969', fontSize: 12 } },
    series: [{ name: '报销状态', type: 'pie', radius: ['55%', '75%'], center: ['35%', '50%'], avoidLabelOverlap: false, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, label: { show: false }, data: pieData }],
  };

  const funnelOption = {
    tooltip: { trigger: 'item', backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: '#E5E6EB', textStyle: { color: '#4E5969' } },
    series: [{ name: '审批时效', type: 'funnel', left: '10%', top: 10, bottom: 10, width: '80%', min: 0, max: 100, minSize: '0%', maxSize: '100%', sort: 'descending', gap: 2, label: { show: true, position: 'inside', color: '#fff', fontSize: 12 }, labelLine: { show: false }, itemStyle: { borderColor: '#fff', borderWidth: 1 }, data: [
      { value: filteredApprovals.length > 0 ? 100 : 0, name: `提交申请（${filteredTrips.length}）`, itemStyle: { color: '#165DFF' } },
      { value: filteredApprovals.length > 0 ? Math.round((filteredApprovals.filter(a => a.status === 'approved' || a.status === 'escalated' || a.status === 'pending').length / filteredApprovals.length) * 100) : 0, name: `经理审批（${filteredApprovals.filter(a => a.level === 1).length}）`, itemStyle: { color: '#4096FF' } },
      { value: filteredApprovals.filter(a => a.level >= 2).length > 0 ? Math.round((filteredApprovals.filter(a => a.level >= 2 && (a.status === 'approved' || a.status === 'pending')).length / filteredApprovals.filter(a => a.level >= 2).length) * 100) : 0, name: `财务审批（${filteredApprovals.filter(a => a.level === 2).length}）`, itemStyle: { color: '#7CB7FF' } },
      { value: stats.approvalRate, name: `完成预订（${filteredApprovals.filter(a => a.status === 'approved').length}）`, itemStyle: { color: '#B9DCFF' } },
    ] }],
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">管理看板</h1>
          <p className="text-sm text-neutral-400 mt-1">
            {selectedDept === 'all' ? '全部部门' : departments.find(d => d.id === selectedDept)?.name || ''} · 
            {timeRange === 'week' ? '本周' : timeRange === 'month' ? '本月' : timeRange === 'quarter' ? '本季度' : '本年'} 企业差旅数据概览
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedDept} onChange={e => setSelectedDept(e.target.value)} className="input-field w-36">
            <option value="all">全部部门</option>
            {departments.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
          </select>
          <select value={timeRange} onChange={e => setTimeRange(e.target.value)} className="input-field w-32">
            <option value="week">本周</option>
            <option value="month">本月</option>
            <option value="quarter">本季度</option>
            <option value="year">本年</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard title="差旅总次数" value={stats.totalTrips} icon={<BarChart3 size={24} />} color="primary" trend={stats.trends.tripDelta !== 0 ? { value: stats.trends.tripDelta, isUp: stats.trends.tripDelta > 0 } : undefined} />
        <StatCard title="差旅总费用" value={formatCurrency(stats.totalCost)} icon={<DollarSign size={24} />} color="success" trend={stats.trends.costDelta !== 0 ? { value: stats.trends.costDelta, isUp: stats.trends.costDelta > 0 } : undefined} />
        <StatCard title="待审批数" value={stats.pendingApprovals} icon={<Clock size={24} />} color="warning" trend={stats.trends.pendingDelta !== 0 ? { value: stats.trends.pendingDelta, isUp: stats.trends.pendingDelta > 0 } : undefined} />
        <StatCard title="审批通过率" value={`${stats.approvalRate}%`} icon={<CheckCircle size={24} />} color="primary" description={`平均审批 ${stats.avgApprovalTime} 小时`} />
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-700">月度差旅趋势</h3>
            <span className="text-xs text-neutral-400">单位：次 / 元</span>
          </div>
          <ReactECharts option={lineChartOption} style={{ height: 300 }} />
        </div>
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">报销状态分布</h3>
          <ReactECharts option={approvalChartOption} style={{ height: 280 }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="col-span-2 card">
          <h3 className="font-semibold text-neutral-700 mb-4">各部门预算使用情况</h3>
          <ReactECharts option={barChartOption} style={{ height: 280 }} />
        </div>
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">审批转化漏斗</h3>
          <ReactECharts option={funnelOption} style={{ height: 280 }} />
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-neutral-700 mb-4">审批时效排名</h3>
        <div className="space-y-4">
          {approvalEfficiencyData.map((item, index) => (
            <div key={item.name} className="flex items-center gap-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                index === 0 ? 'bg-warning-500 text-white' :
                index === 1 ? 'bg-neutral-400 text-white' :
                'bg-warning-200 text-warning-700'
              }`}>{index + 1}</div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-neutral-700">{item.name}</span>
                  <span className="text-sm text-neutral-500 num-text">{item.avgTime} 小时</span>
                </div>
                <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-primary-400 to-primary-500 rounded-full" style={{ width: `${Math.min(100, (item.avgTime / 30) * 100)}%` }}></div>
                </div>
              </div>
              <div className="text-xs text-neutral-400">{item.count} 件</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
