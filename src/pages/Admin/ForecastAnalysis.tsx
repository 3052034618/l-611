import { useMemo, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  TrendingUp,
  CalendarDays,
  Lightbulb,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Users,
  Target,
  Zap,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency } from '@/utils';
import { generateForecastData } from '@/mock';
import StatCard from '@/components/Card/StatCard';

export default function ForecastAnalysis() {
  const { budgets, departments, trips } = useAppStore();
  const [forecastRange, setForecastRange] = useState('30');
  
  const forecastData = useMemo(() => generateForecastData(), []);

  const forecastStats = useMemo(() => {
    const next30Days = forecastData.slice(15, 45);
    const totalTrips = next30Days.reduce((sum, d) => sum + d.predictedTrips, 0);
    const totalCost = next30Days.reduce((sum, d) => sum + d.predictedCost, 0);
    const peakDay = next30Days.reduce((max, d) => d.predictedTrips > max.predictedTrips ? d : max, next30Days[0]);
    const avgDaily = Math.round(totalTrips / 30);
    
    return {
      totalTrips,
      totalCost,
      peakDay,
      avgDaily,
    };
  }, [forecastData]);

  const forecastChartOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#4E5969' },
    },
    legend: {
      data: ['实际', '预测', '置信区间'],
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
      data: forecastData.map(d => d.date.slice(5)),
      axisLine: { lineStyle: { color: '#E5E6EB' } },
      axisLabel: { color: '#86909C', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      name: '差旅人次',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#86909C', fontSize: 12 },
      splitLine: { lineStyle: { color: '#F2F3F5' } },
    },
    series: [
      {
        name: '实际',
        type: 'line',
        data: forecastData.map(d => d.actual || null),
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: '#165DFF', width: 3 },
        itemStyle: { color: '#165DFF' },
      },
      {
        name: '预测',
        type: 'line',
        data: forecastData.map(d => d.predictedTrips),
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: { color: '#0FC6C2', width: 2, type: 'dashed' },
        itemStyle: { color: '#0FC6C2' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(15, 198, 194, 0.2)' },
              { offset: 1, color: 'rgba(15, 198, 194, 0)' },
            ],
          },
        },
      },
      {
        name: '置信区间',
        type: 'line',
        data: forecastData.map(d => d.upperBound),
        lineStyle: { opacity: 0 },
        stack: 'confidence',
        symbol: 'none',
      },
      {
        name: '置信区间',
        type: 'line',
        data: forecastData.map(d => d.lowerBound - d.upperBound),
        lineStyle: { opacity: 0 },
        stack: 'confidence',
        symbol: 'none',
        areaStyle: {
          color: 'rgba(15, 198, 194, 0.1)',
        },
      },
    ],
  };

  const heatmapData = useMemo(() => {
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const hours = Array.from({ length: 12 }, (_, i) => `${i + 8}:00`);
    const data: any[] = [];
    
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 12; h++) {
        const isWeekday = d < 5;
        const isPeak = (h === 1 || h === 4) && isWeekday;
        const base = isWeekday ? 15 : 5;
        const value = Math.round(base + Math.random() * 10 + (isPeak ? 20 : 0));
        data.push([h, d, value]);
      }
    }
    
    return { days, hours, data };
  }, []);

  const heatmapOption = {
    tooltip: {
      position: 'top',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#4E5969' },
    },
    grid: {
      left: '15%',
      right: '10%',
      top: '5%',
      bottom: '15%',
    },
    xAxis: {
      type: 'category',
      data: heatmapData.hours,
      splitArea: { show: true },
      axisLabel: { color: '#86909C', fontSize: 10 },
    },
    yAxis: {
      type: 'category',
      data: heatmapData.days,
      splitArea: { show: true },
      axisLabel: { color: '#86909C', fontSize: 12 },
    },
    visualMap: {
      min: 0,
      max: 40,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      textStyle: { color: '#86909C', fontSize: 10 },
      inRange: {
        color: ['#E8F3FF', '#4096FF', '#165DFF', '#0A2EA6'],
      },
    },
    series: [
      {
        name: '差旅申请量',
        type: 'heatmap',
        data: heatmapData.data,
        label: {
          show: false,
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.3)',
          },
        },
      },
    ],
  };

  const suggestions = [
    {
      icon: Zap,
      title: '销售部预算建议增加',
      description: '根据预测，销售部下月差旅需求将增长23%，建议增加预算15%',
      type: 'warning',
    },
    {
      icon: Target,
      title: '技术部预计有差旅高峰',
      description: '下月初技术部有集中出差需求，建议提前预订获取更优价格',
      type: 'info',
    },
    {
      icon: Lightbulb,
      title: '京沪航线推荐提前预订',
      description: '京沪线下月价格预计上涨12%，建议提前15天预订',
      type: 'success',
    },
    {
      icon: DollarSign,
      title: '酒店协议价优化空间',
      description: '上海地区酒店使用率高，建议洽谈协议价，预计可节省8%',
      type: 'success',
    },
  ];

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">预测分析</h1>
          <p className="text-sm text-neutral-400 mt-1">基于历史数据的智能差旅预测</p>
        </div>
        <select
          value={forecastRange}
          onChange={e => setForecastRange(e.target.value)}
          className="input-field w-36"
        >
          <option value="15">未来15天</option>
          <option value="30">未来30天</option>
          <option value="90">未来90天</option>
        </select>
      </div>

      {/* 预测概览卡片 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard
          title="预测差旅人次"
          value={forecastStats.totalTrips}
          icon={<Users size={24} />}
          color="primary"
          description={`日均约 ${forecastStats.avgDaily} 人次`}
        />
        <StatCard
          title="预测差旅费用"
          value={formatCurrency(forecastStats.totalCost)}
          icon={<DollarSign size={24} />}
          color="success"
          trend={{ value: 15.3, isUp: true }}
        />
        <StatCard
          title="预计高峰日"
          value={forecastStats.peakDay.date}
          icon={<CalendarDays size={24} />}
          color="warning"
          description={`预计 ${forecastStats.peakDay.predictedTrips} 人次`}
        />
        <StatCard
          title="预算充足度"
          value="78%"
          icon={<Target size={24} />}
          color="primary"
          description="整体预算基本充足"
        />
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* 趋势预测图 */}
        <div className="col-span-2 card">
          <h3 className="font-semibold text-neutral-700 mb-4">差旅人次趋势预测</h3>
          <ReactECharts option={forecastChartOption} style={{ height: 320 }} />
        </div>

        {/* 智能建议 */}
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
            <Lightbulb size={18} className="text-warning-500" />
            智能建议
          </h3>
          <div className="space-y-3">
            {suggestions.map((s, i) => {
              const Icon = s.icon;
              const colorClasses = {
                warning: 'bg-warning-50 text-warning-500 border-warning-200',
                success: 'bg-success-50 text-success-500 border-success-200',
                info: 'bg-primary-50 text-primary-500 border-primary-200',
              };
              return (
                <div
                  key={i}
                  className={`p-3 rounded-xl border ${colorClasses[s.type as keyof typeof colorClasses]} bg-opacity-30`}
                >
                  <div className="flex items-start gap-3">
                    <Icon size={20} className="flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-neutral-700 text-sm">{s.title}</div>
                      <p className="text-xs text-neutral-500 mt-1">{s.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* 热力图 */}
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">申请时间热力分布</h3>
          <ReactECharts option={heatmapOption} style={{ height: 300 }} />
        </div>

        {/* 部门预测 */}
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">各部门预测增长</h3>
          <div className="space-y-5">
            {departments.slice(0, 5).map((dept, i) => {
              const budget = budgets.find(b => b.departmentId === dept.id);
              const growth = 5 + Math.random() * 20;
              const predictedUsage = Math.min(95, 60 + Math.random() * 30);
              
              return (
                <div key={dept.id}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-neutral-700">{dept.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-neutral-500">
                        预算使用率 {predictedUsage.toFixed(0)}%
                      </span>
                      <span className={`text-xs flex items-center gap-0.5 ${
                        growth > 15 ? 'text-danger-500' : 'text-success-500'
                      }`}>
                        {growth > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                        {growth.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        predictedUsage > 85 ? 'bg-gradient-to-r from-warning-400 to-danger-400' :
                        predictedUsage > 70 ? 'bg-gradient-to-r from-primary-400 to-primary-500' :
                        'bg-gradient-to-r from-success-400 to-success-500'
                      }`}
                      style={{ width: `${predictedUsage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
