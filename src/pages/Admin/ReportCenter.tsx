import { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Filter,
  ChevronDown,
  ArrowUpDown,
  BarChart3,
  DollarSign,
  TrendingUp,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency } from '@/utils';
import { mockMonthlyReport } from '@/mock';

export default function ReportCenter() {
  const { departments, budgets } = useAppStore();
  const [selectedMonth, setSelectedMonth] = useState('2026-05');
  const [reportType, setReportType] = useState('monthly');
  const [exporting, setExporting] = useState(false);

  const report = mockMonthlyReport;

  const handleExport = (format: string) => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      alert(`报表已导出为 ${format.toUpperCase()} 格式`);
    }, 1500);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">报表中心</h1>
          <p className="text-sm text-neutral-400 mt-1">差旅数据报表与导出</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={reportType}
            onChange={e => setReportType(e.target.value)}
            className="input-field w-36"
          >
            <option value="monthly">月度报表</option>
            <option value="quarterly">季度报表</option>
            <option value="annual">年度报表</option>
          </select>
          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="input-field w-36"
          >
            <option value="2026-05">2026年5月</option>
            <option value="2026-04">2026年4月</option>
            <option value="2026-03">2026年3月</option>
            <option value="2026-02">2026年2月</option>
            <option value="2026-01">2026年1月</option>
          </select>
          <button
            onClick={() => handleExport('excel')}
            disabled={exporting}
            className="btn-primary flex items-center gap-2"
          >
            <Download size={16} />
            {exporting ? '导出中...' : '导出报表'}
          </button>
        </div>
      </div>

      {/* 报表概览 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
              <BarChart3 size={20} className="text-primary-500" />
            </div>
            <span className="text-sm text-neutral-500">总出差次数</span>
          </div>
          <div className="text-2xl font-bold text-neutral-700 num-text">{report.totalTrips}</div>
          <div className="text-xs text-success-500 mt-1">↑ 12.3% 环比增长</div>
        </div>
        
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-success-50 rounded-lg flex items-center justify-center">
              <DollarSign size={20} className="text-success-500" />
            </div>
            <span className="text-sm text-neutral-500">总差旅费用</span>
          </div>
          <div className="text-2xl font-bold text-neutral-700 num-text">{formatCurrency(report.totalCost)}</div>
          <div className="text-xs text-success-500 mt-1">↑ 8.7% 环比增长</div>
        </div>
        
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-warning-50 rounded-lg flex items-center justify-center">
              <TrendingUp size={20} className="text-warning-500" />
            </div>
            <span className="text-sm text-neutral-500">成本节约</span>
          </div>
          <div className="text-2xl font-bold text-success-500 num-text">
            {formatCurrency(report.savings.totalSavings)}
          </div>
          <div className="text-xs text-neutral-400 mt-1">智能推荐节省 ¥42,000</div>
        </div>
        
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
              <Clock size={20} className="text-primary-500" />
            </div>
            <span className="text-sm text-neutral-500">平均审批时效</span>
          </div>
          <div className="text-2xl font-bold text-neutral-700 num-text">
            {report.approvalEfficiency.avgApprovalTime}<span className="text-sm font-normal ml-1">小时</span>
          </div>
          <div className="text-xs text-success-500 mt-1">↓ 15.2% 较上月</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 部门支出明细 */}
        <div className="col-span-2 card">
          <h3 className="font-semibold text-neutral-700 mb-4">部门支出明细</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-neutral-500 border-b border-neutral-100">
                  <th className="pb-3 font-medium">部门</th>
                  <th className="pb-3 font-medium">出差次数</th>
                  <th className="pb-3 font-medium">费用总额</th>
                  <th className="pb-3 font-medium">预算使用率</th>
                  <th className="pb-3 font-medium">人均费用</th>
                </tr>
              </thead>
              <tbody>
                {report.departmentBreakdown.map((dept, i) => (
                  <tr key={dept.departmentId} className="border-b border-neutral-50 hover:bg-neutral-50">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-neutral-400">{i + 1}</span>
                        <span className="font-medium text-neutral-700">{dept.departmentName}</span>
                      </div>
                    </td>
                    <td className="py-3 text-sm text-neutral-600 num-text">{dept.tripCount}</td>
                    <td className="py-3 text-sm font-medium text-neutral-700 num-text">
                      {formatCurrency(dept.cost)}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-neutral-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              dept.budgetUsage > 80 ? 'bg-warning-400' :
                              dept.budgetUsage > 60 ? 'bg-primary-500' : 'bg-success-500'
                            }`}
                            style={{ width: `${dept.budgetUsage}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-neutral-500 num-text">{dept.budgetUsage}%</span>
                      </div>
                    </td>
                    <td className="py-3 text-sm text-neutral-600 num-text">
                      {formatCurrency(Math.round(dept.cost / dept.tripCount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 审批时效排名 */}
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">审批时效排名</h3>
          <div className="space-y-4">
            {report.rankings.byApprovalSpeed.map((user, i) => (
              <div key={user.userId} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  i === 0 ? 'bg-warning-500 text-white' :
                  i === 1 ? 'bg-neutral-400 text-white' :
                  'bg-warning-200 text-warning-700'
                }`}>
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-neutral-700">{user.userName}</div>
                  <div className="text-xs text-neutral-400">部门经理</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-neutral-700 num-text">{user.avgTime}h</div>
                  <div className="text-xs text-success-500">平均用时</div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 pt-4 border-t border-neutral-100">
            <div className="text-xs text-neutral-400 mb-2">自动审批率</div>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-success-400 to-success-500 rounded-full"
                  style={{ width: `${report.approvalEfficiency.autoApprovalRate}%` }}
                ></div>
              </div>
              <span className="text-sm font-medium text-success-500">
                {report.approvalEfficiency.autoApprovalRate}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 节约分析 */}
      <div className="card mt-6">
        <h3 className="font-semibold text-neutral-700 mb-6">节约分析</h3>
        <div className="grid grid-cols-3 gap-8">
          <div className="text-center p-4 bg-success-50/50 rounded-xl">
            <div className="text-4xl font-bold text-success-500 num-text">
              {formatCurrency(report.savings.policySavings)}
            </div>
            <div className="text-sm text-neutral-600 mt-2">政策合规节约</div>
            <div className="text-xs text-neutral-400 mt-1">通过差旅政策管控</div>
          </div>
          <div className="text-center p-4 bg-primary-50/50 rounded-xl">
            <div className="text-4xl font-bold text-primary-500 num-text">
              {formatCurrency(report.savings.recommendationSavings)}
            </div>
            <div className="text-sm text-neutral-600 mt-2">智能推荐节约</div>
            <div className="text-xs text-neutral-400 mt-1">通过智能算法推荐</div>
          </div>
          <div className="text-center p-4 bg-warning-50/50 rounded-xl">
            <div className="text-4xl font-bold text-warning-500 num-text">
              {formatCurrency(report.savings.totalSavings)}
            </div>
            <div className="text-sm text-neutral-600 mt-2">总节约金额</div>
            <div className="text-xs text-neutral-400 mt-1">较上月增长 18.5%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
