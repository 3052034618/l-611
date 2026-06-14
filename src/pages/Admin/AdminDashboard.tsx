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

export default function AdminDashboard() {
  const { trips, departments, budgets, reimbursements, approvals, users } = useAppStore();
  const [timeRange, setTimeRange] = useState('month');
  const [selectedDept, setSelectedDept] = useState('all');

  const stats = useMemo(() => {
    const totalTrips = trips.length;
    const totalCost = trips.reduce((sum, t) => sum + t.estimatedCost, 0);
    const totalReimburse = reimbursements.reduce((sum, r) => sum + r.totalAmount, 0);
    const pendingApprovals = approvals.filter(a => a.status === 'pending').length;
    const approvalRate = approvals.length > 0 
      ? Math.round((approvals.filter(a => a.status === 'approved').length / approvals.length) * 100) 
      : 0;
    const avgApprovalTime = 12.5;
    
    return {
      totalTrips,
      totalCost,
      totalReimburse,
      pendingApprovals,
      approvalRate,
      avgApprovalTime,
    };
  }, [trips, reimbursements, approvals]);

  const monthlyData = useMemo(() => {
    const months = ['1月', '2月', '3月', '4月', '5月', '6月'];
    const tripCounts = [42, 38, 56, 48, 62, 58];
    const costs = [285000, 262000, 385000, 328000, 426000, 398000];
    
    return { months, tripCounts, costs };
  }, []);

  const departmentData = useMemo(() => {
    return budgets.map(b => ({
      name: b.departmentName,
      budget: b.annualBudget / 2,
      used: b.usedBudget,
      usage: Math.round((b.usedBudget / (b.annualBudget / 2)) * 100),
    }));
  }, [budgets]);

  const approvalEfficiencyData = useMemo(() => {
    return [
      { name: '部门经理', avgTime: 8.2, count: 156 },
      { name: '财务', avgTime: 15.6, count: 142 },
      { name: 'CEO', avgTime: 24.3, count: 28 },
    ];
  }, []);

  const lineChartOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#4E5969' },
    },
    legend: {
      data: ['差旅次数', '差旅费用'],
      right: 0,
      top: 0,
      textStyle: { color: '#4E5969', fontSize: 12 },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: monthlyData.months,
      axisLine: { lineStyle: { color: '#E5E6EB' } },
      axisLabel: { color: '#86909C', fontSize: 12 },
    },
    yAxis: [
      {
        type: 'value',
        name: '次数',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#86909C', fontSize: 12 },
        splitLine: { lineStyle: { color: '#F2F3F5' } },
      },
      {
        type: 'value',
        name: '费用(万元)',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#86909C', fontSize: 12, formatter: (v: number) => (v / 10000).toFixed(0) },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '差旅次数',
        type: 'bar',
        data: monthlyData.tripCounts,
        barWidth: 24,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#165DFF' },
              { offset: 1, color: '#4096FF' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
      {
        name: '差旅费用',
        type: 'line',
        yAxisIndex: 1,
        data: monthlyData.costs,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { color: '#0FC6C2', width: 3 },
        itemStyle: { color: '#0FC6C2', borderWidth: 2, borderColor: '#fff' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(15, 198, 194, 0.3)' },
              { offset: 1, color: 'rgba(15, 198, 194, 0)' },
            ],
          },
        },
      },
    ],
  };

  const barChartOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#4E5969' },
      axisPointer: { type: 'shadow' },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#86909C', fontSize: 12 },
      splitLine: { lineStyle: { color: '#F2F3F5' } },
    },
    yAxis: {
      type: 'category',
      data: departmentData.map(d => d.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#4E5969', fontSize: 12 },
    },
    series: [
      {
        name: '预算',
        type: 'bar',
        data: departmentData.map(d => d.budget),
        barWidth: 14,
        itemStyle: {
          color: '#E5E6EB',
          borderRadius: [0, 7, 7, 0],
        },
      },
      {
        name: '已使用',
        type: 'bar',
        data: departmentData.map(d => d.used),
        barWidth: 14,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 1,
            y2: 0,
            colorStops: [
              { offset: 0, color: '#165DFF' },
              { offset: 1, color: '#4096FF' },
            ],
          },
          borderRadius: [0, 7, 7, 0],
        },
        label: {
          show: true,
          position: 'right',
          color: '#4E5969',
          fontSize: 12,
          formatter: (params: any) => `${departmentData[params.dataIndex].usage}%`,
        },
      },
    ],
  };

  const approvalChartOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#4E5969' },
    },
    legend: {
      orient: 'vertical',
      right: 0,
      top: 'center',
      textStyle: { color: '#4E5969', fontSize: 12 },
    },
    series: [
      {
        name: '报销状态',
        type: 'pie',
        radius: ['55%', '75%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        data: [
          { value: 45, name: '自动通过', itemStyle: { color: '#0FC6C2' } },
          { value: 23, name: '人工审核', itemStyle: { color: '#165DFF' } },
          { value: 12, name: '待提交', itemStyle: { color: '#FF7D00' } },
          { value: 5, name: '已驳回', itemStyle: { color: '#F53F3F' } },
        ],
      },
    ],
  };

  const funnelOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#4E5969' },
    },
    series: [
      {
        name: '审批时效',
        type: 'funnel',
        left: '10%',
        top: 10,
        bottom: 10,
        width: '80%',
        min: 0,
        max: 100,
        minSize: '0%',
        maxSize: '100%',
        sort: 'descending',
        gap: 2,
        label: {
          show: true,
          position: 'inside',
          color: '#fff',
          fontSize: 12,
        },
        labelLine: { show: false },
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 1,
        },
        data: [
          { value: 100, name: '提交申请', itemStyle: { color: '#165DFF' } },
          { value: 85, name: '经理审批', itemStyle: { color: '#4096FF' } },
          { value: 72, name: '财务审批', itemStyle: { color: '#7CB7FF' } },
          { value: 60, name: '完成预订', itemStyle: { color: '#B9DCFF' } },
        ],
      },
    ],
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">管理看板</h1>
          <p className="text-sm text-neutral-400 mt-1">企业差旅数据概览</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedDept}
            onChange={e => setSelectedDept(e.target.value)}
            className="input-field w-36"
          >
            <option value="all">全部部门</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={timeRange}
            onChange={e => setTimeRange(e.target.value)}
            className="input-field w-32"
          >
            <option value="week">本周</option>
            <option value="month">本月</option>
            <option value="quarter">本季度</option>
            <option value="year">本年</option>
          </select>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard
          title="差旅总次数"
          value={stats.totalTrips}
          icon={<BarChart3 size={24} />}
          color="primary"
          trend={{ value: 12.5, isUp: true }}
          description="较上月增长"
        />
        <StatCard
          title="差旅总费用"
          value={formatCurrency(stats.totalCost)}
          icon={<DollarSign size={24} />}
          color="success"
          trend={{ value: 8.3, isUp: true }}
        />
        <StatCard
          title="待审批数"
          value={stats.pendingApprovals}
          icon={<Clock size={24} />}
          color="warning"
          trend={{ value: 5, isUp: false }}
        />
        <StatCard
          title="审批通过率"
          value={`${stats.approvalRate}%`}
          icon={<CheckCircle size={24} />}
          color="primary"
          description={`平均审批 ${stats.avgApprovalTime} 小时`}
        />
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* 月度趋势图 */}
        <div className="col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-700">月度差旅趋势</h3>
            <span className="text-xs text-neutral-400">单位：次 / 元</span>
          </div>
          <ReactECharts option={lineChartOption} style={{ height: 300 }} />
        </div>

        {/* 报销状态分布 */}
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">报销状态分布</h3>
          <ReactECharts option={approvalChartOption} style={{ height: 280 }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* 部门预算使用 */}
        <div className="col-span-2 card">
          <h3 className="font-semibold text-neutral-700 mb-4">各部门预算使用情况</h3>
          <ReactECharts option={barChartOption} style={{ height: 280 }} />
        </div>

        {/* 审批漏斗 */}
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">审批转化漏斗</h3>
          <ReactECharts option={funnelOption} style={{ height: 280 }} />
        </div>
      </div>

      {/* 审批时效排名 */}
      <div className="card">
        <h3 className="font-semibold text-neutral-700 mb-4">审批时效排名</h3>
        <div className="space-y-4">
          {approvalEfficiencyData.map((item, index) => (
            <div key={item.name} className="flex items-center gap-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                index === 0 ? 'bg-warning-500 text-white' :
                index === 1 ? 'bg-neutral-400 text-white' :
                'bg-warning-200 text-warning-700'
              }`}>
                {index + 1}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-neutral-700">{item.name}</span>
                  <span className="text-sm text-neutral-500 num-text">{item.avgTime} 小时</span>
                </div>
                <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary-400 to-primary-500 rounded-full"
                    style={{ width: `${Math.min(100, (item.avgTime / 30) * 100)}%` }}
                  ></div>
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
