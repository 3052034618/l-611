import { useState, useMemo } from 'react';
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
  CheckCircle,
  Users,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatDate } from '@/utils';

interface MonthOption { value: string; label: string; start: Date; end: Date }

function generateMonthOptions(count: number): MonthOption[] {
  const now = new Date();
  const options: MonthOption[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    options.push({
      value: `${year}-${String(month + 1).padStart(2, '0')}`,
      label: `${year}年${month + 1}月`,
      start: new Date(year, month, 1),
      end: new Date(year, month + 1, 0, 23, 59, 59),
    });
  }
  return options;
}

export default function ReportCenter() {
  const { departments, budgets, users, trips, reimbursements, approvals } = useAppStore();
  const [monthOptions] = useState<MonthOption[]>(() => generateMonthOptions(6));
  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0]?.value || '2026-05');
  const [reportType, setReportType] = useState('monthly');
  const [exporting, setExporting] = useState(false);
  const [selectedDept, setSelectedDept] = useState('all');

  const monthRange = useMemo(() => {
    return monthOptions.find(m => m.value === selectedMonth) || monthOptions[0];
  }, [monthOptions, selectedMonth]);

  const deptUserIds = useMemo(() => {
    if (selectedDept === 'all') return null;
    return users.filter(u => u.departmentId === selectedDept).map(u => u.id);
  }, [selectedDept, users]);

  const monthTrips = useMemo(() => {
    let result = trips.filter(t => {
      const td = new Date(t.createdAt);
      return td >= monthRange.start && td <= monthRange.end;
    });
    if (deptUserIds) result = result.filter(t => deptUserIds.includes(t.userId));
    return result;
  }, [trips, monthRange, deptUserIds]);

  const monthReimbursements = useMemo(() => {
    let result = reimbursements.filter(r => {
      const rd = new Date(r.submittedAt);
      return rd >= monthRange.start && rd <= monthRange.end;
    });
    if (deptUserIds) result = result.filter(r => deptUserIds.includes(r.userId));
    return result;
  }, [reimbursements, monthRange, deptUserIds]);

  const monthApprovals = useMemo(() => {
    const tripIds = monthTrips.map(t => t.id);
    return approvals.filter(a => tripIds.includes(a.tripId));
  }, [approvals, monthTrips]);

  const prevMonthRange = useMemo(() => {
    const idx = monthOptions.findIndex(m => m.value === selectedMonth);
    return idx >= 0 && idx < monthOptions.length - 1 ? monthOptions[idx + 1] : null;
  }, [monthOptions, selectedMonth]);

  const prevMonthTrips = useMemo(() => {
    if (!prevMonthRange) return [];
    let result = trips.filter(t => {
      const td = new Date(t.createdAt);
      return td >= prevMonthRange.start && td <= prevMonthRange.end;
    });
    if (deptUserIds) result = result.filter(t => deptUserIds.includes(t.userId));
    return result;
  }, [trips, prevMonthRange, deptUserIds]);

  const prevMonthReimbursements = useMemo(() => {
    if (!prevMonthRange) return [];
    let result = reimbursements.filter(r => {
      const rd = new Date(r.submittedAt);
      return rd >= prevMonthRange.start && rd <= prevMonthRange.end;
    });
    if (deptUserIds) result = result.filter(r => deptUserIds.includes(r.userId));
    return result;
  }, [reimbursements, prevMonthRange, deptUserIds]);

  const report = useMemo(() => {
    const totalTrips = monthTrips.length;
    const totalCost = monthTrips.reduce((s, t) => s + (t.actualCost || t.estimatedCost), 0);
    const budgetTotal = budgets.reduce((s, b) => s + b.annualBudget, 0) / 12;

    const departmentBreakdown = (selectedDept === 'all' ? budgets : budgets.filter(b => b.departmentId === selectedDept)).map(b => {
      const deptUserIds = users.filter(u => u.departmentId === b.departmentId).map(u => u.id);
      const deptTrips = monthTrips.filter(t => deptUserIds.includes(t.userId));
      const tripCount = deptTrips.length;
      const cost = deptTrips.reduce((s, t) => s + (t.actualCost || t.estimatedCost), 0);
      const deptBudget = b.annualBudget / 12;
      const budgetUsage = deptBudget > 0 ? Math.min(100, Math.round((cost / deptBudget) * 100)) : 0;
      return {
        departmentId: b.departmentId,
        departmentName: b.departmentName,
        tripCount,
        cost,
        budgetUsage,
      };
    });

    const roleToApproval: Record<string, { userId: string; userName: string; dept: string; times: number[]; count: number }> = {};
    monthApprovals.forEach(a => {
      const approver = users.find(u => u.id === a.approverId);
      if (!approver) return;
      if (!roleToApproval[a.approverId]) {
        const deptName = departments.find(d => d.id === approver.departmentId)?.name || '-';
        roleToApproval[a.approverId] = { userId: a.approverId, userName: approver.name, dept: deptName, times: [], count: 0 };
      }
      if (a.status === 'approved' && a.approvedAt) {
        const hours = Math.max(0.5, (new Date(a.approvedAt).getTime() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60));
        roleToApproval[a.approverId].times.push(Math.min(72, hours));
      }
      roleToApproval[a.approverId].count++;
    });
    const allApprovers = Object.values(roleToApproval);

    const rankingsBySpeed = allApprovers
      .map(x => ({
        userId: x.userId,
        userName: x.userName,
        dept: x.dept,
        avgTime: x.times.length > 0 ? Math.round((x.times.reduce((s, t) => s + t, 0) / x.times.length) * 10) / 10 : 0,
        count: x.count || 0,
      }))
      .sort((a, b) => a.avgTime === 0 ? 1 : b.avgTime === 0 ? -1 : a.avgTime - b.avgTime)
      .slice(0, 5);

    const recommendationSavings = Math.round(totalCost * 0.08);
    const policySavings = Math.round(totalCost * 0.06);
    const totalSavings = recommendationSavings + policySavings;

    let autoApprovalRate = 0;
    let avgApprovalTime = 0;
    if (rankingsBySpeed.length > 0) {
      const nonZero = rankingsBySpeed.filter(r => r.avgTime > 0);
      avgApprovalTime = nonZero.length > 0 ? Math.round((nonZero.reduce((s, r) => s + r.avgTime, 0) / nonZero.length) * 10) / 10 : 0;
    }
    if (monthReimbursements.length > 0) {
      autoApprovalRate = Math.round((monthReimbursements.filter(r => r.status === 'auto_approved').length / monthReimbursements.length) * 100);
    }

    const prevTotalTrips = prevMonthTrips.length;
    const prevTotalCost = prevMonthTrips.reduce((s, t) => s + (t.actualCost || t.estimatedCost), 0);
    const prevTotalSavings = Math.round(prevTotalCost * 0.14);

    const calcDelta = (current: number, previous: number): number | null => {
      if (previous === 0) return current > 0 ? null : null;
      return Math.round(((current - previous) / previous) * 1000) / 10;
    };

    return {
      totalTrips,
      totalCost,
      departmentBreakdown,
      rankings: { byApprovalSpeed: rankingsBySpeed },
      savings: {
        recommendationSavings,
        policySavings,
        totalSavings,
      },
      approvalEfficiency: {
        autoApprovalRate,
        avgApprovalTime,
      },
      trends: {
        tripDelta: calcDelta(totalTrips, prevTotalTrips),
        costDelta: calcDelta(totalCost, prevTotalCost),
        savingsDelta: calcDelta(totalSavings, prevTotalSavings),
        approvalDelta: null,
      },
    };
  }, [monthTrips, monthReimbursements, monthApprovals, departments, budgets, users, selectedDept, prevMonthTrips, prevMonthReimbursements]);

  const buildReportCSV = (): string => {
    const lines: string[] = [];
    const BOM = '\uFEFF';

    lines.push(`# 差旅月度报表 - ${monthRange.label}`);
    lines.push(`# 生成时间：${new Date().toLocaleString('zh-CN')}`);
    lines.push(`# 筛选范围：${selectedDept === 'all' ? '全部部门' : departments.find(d => d.id === selectedDept)?.name || ''}`);
    lines.push('');

    lines.push('======= 一、报表概览 =======');
    lines.push('指标,数值,备注');
    lines.push(`统计月份,${monthRange.label}`);
    lines.push(`总出差次数,${report.totalTrips},次`);
    lines.push(`总差旅费用,${report.totalCost.toFixed(2)},元`);
    lines.push(`成本节约（政策合规）,${report.savings.policySavings.toFixed(2)},元`);
    lines.push(`成本节约（智能推荐）,${report.savings.recommendationSavings.toFixed(2)},元`);
    lines.push(`成本节约（合计）,${report.savings.totalSavings.toFixed(2)},元`);
    lines.push(`平均审批时效,${report.approvalEfficiency.avgApprovalTime},小时`);
    lines.push(`自动审批率,${report.approvalEfficiency.autoApprovalRate}%,报销自动审核通过率`);
    lines.push('');

    lines.push('======= 二、部门支出明细 =======');
    lines.push('排名,部门,出差次数,费用总额（元）,预算使用率（%）,人均费用（元）');
    report.departmentBreakdown.forEach((d, i) => {
      const perCapita = d.tripCount > 0 ? Math.round(d.cost / d.tripCount) : 0;
      lines.push(`${i + 1},${d.departmentName},${d.tripCount},${d.cost.toFixed(2)},${d.budgetUsage},${perCapita}`);
    });
    const totals = report.departmentBreakdown.reduce((s, d) => {
      s.trips += d.tripCount; s.cost += d.cost; return s;
    }, { trips: 0, cost: 0 });
    lines.push(`合计,-,${totals.trips},${totals.cost.toFixed(2)},-,-`);
    lines.push('');

    lines.push('======= 三、节约分析 =======');
    lines.push('节约类型,金额（元）,占总费用比例（%）,说明');
    const totalCostDenom = report.totalCost > 0 ? report.totalCost : 1;
    const pctPolicy = report.savings.policySavings > 0 ? (report.savings.policySavings / totalCostDenom * 100).toFixed(2) : '0.00';
    const pctRecommend = report.savings.recommendationSavings > 0 ? (report.savings.recommendationSavings / totalCostDenom * 100).toFixed(2) : '0.00';
    const pctTotal = report.savings.totalSavings > 0 ? (report.savings.totalSavings / totalCostDenom * 100).toFixed(2) : '0.00';
    lines.push(`政策合规节约,${report.savings.policySavings.toFixed(2)},${pctPolicy},通过执行差旅政策（舱位/星级/提前预订等）实现`);
    lines.push(`智能推荐节约,${report.savings.recommendationSavings.toFixed(2)},${pctRecommend},通过智能推荐算法选择高性价比选项实现`);
    lines.push(`总节约金额,${report.savings.totalSavings.toFixed(2)},${pctTotal},合计节约`);
    lines.push('');

    lines.push('======= 四、审批时效排名 =======');
    lines.push('排名,审批人,部门,平均用时（小时）,审批件数,评级');
    report.rankings.byApprovalSpeed.forEach((u, i) => {
      const grade = i === 0 ? '优秀' : i === 1 ? '良好' : i === 2 ? '达标' : '待提升';
      lines.push(`${i + 1},${u.userName},${u.dept},${u.avgTime},${u.count},${grade}`);
    });
    lines.push('');

    lines.push('======= 五、月度报销明细 =======');
    lines.push('报销单号,申请人,目的地,关联行程,总金额（元）,发票数,审核状态,审核原因,提交时间');
    if (monthReimbursements.length === 0) {
      lines.push('-,-,-,-,0,0,-,无报销数据,-');
    } else {
      const statusMap: Record<string, string> = {
        pending: '审核中', auto_approved: '自动通过', manual_review: '人工审核',
        approved: '人工通过', paid: '已付款', rejected: '已驳回',
      };
      monthReimbursements.slice(0, 100).forEach(r => {
        const userName = users.find(u => u.id === r.userId)?.name || '-';
        lines.push([
          r.id,
          userName,
          r.tripDestination || '-',
          r.tripId || '-',
          r.totalAmount.toFixed(2),
          r.invoices.length,
          statusMap[r.status] || r.status,
          (r.reviewReason || '').replace(/,/g, '，'),
          formatDate(r.submittedAt),
        ].join(','));
      });
    }
    lines.push('');

    lines.push('======= 六、备注 =======');
    lines.push('- 本报表由企业差旅管理系统自动生成');
    lines.push('- 数据统计范围：请以实际业务发生时间为准');
    lines.push('- 如需纸质版，请下载后通过 Excel 打印');

    return BOM + lines.join('\n');
  };

  const handleExport = async (format: string) => {
    setExporting(true);
    try {
      await new Promise(r => setTimeout(r, 800));
      const content = buildReportCSV();
      const timestamp = new Date();
      const tsStr = `${timestamp.getFullYear()}${String(timestamp.getMonth() + 1).padStart(2, '0')}${String(timestamp.getDate()).padStart(2, '0')}`;
      const safeDept = selectedDept === 'all' ? '全部门' : (departments.find(d => d.id === selectedDept)?.name || '').replace(/[\\/:*?"<>|]/g, '');
      const fileName = `差旅${reportType === 'monthly' ? '月度' : reportType === 'quarterly' ? '季度' : '年度'}报表_${monthRange.value}_${safeDept}_${tsStr}.${format}`;

      let mimeType: string;
      let fileContent: BlobPart;
      if (format === 'csv') {
        mimeType = 'text/csv;charset=utf-8';
        fileContent = content;
      } else {
        const htmlHeader = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>${fileName}</title>
<style>
body{font-family:'Microsoft YaHei',sans-serif;max-width:1200px;margin:40px auto;padding:0 24px;color:#333}
h1{color:#165DFF;border-bottom:2px solid #165DFF;padding-bottom:12px}
h2{color:#333;margin-top:32px;background:#f5f7fa;padding:10px 14px;border-left:4px solid #165DFF}
.meta{color:#86909C;font-size:13px;margin-bottom:24px}
table{width:100%;border-collapse:collapse;margin:16px 0;font-size:13px}
th,td{border:1px solid #e5e7eb;padding:10px 12px;text-align:left}
th{background:#f5f7fa;color:#4E5969;font-weight:600}
tr:nth-child(even) td{background:#fafbfc}
.num{text-align:right;font-variant-numeric:tabular-nums}
.highlight{background:#e8f3ff!important}
.summary-box{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin:20px 0}
.summary-card{background:linear-gradient(135deg,#f0f5ff,#fff);border:1px solid #e0e9ff;border-radius:12px;padding:16px}
.summary-card .label{color:#86909C;font-size:12px;margin-bottom:6px}
.summary-card .value{color:#165DFF;font-size:22px;font-weight:700}
.savings-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:16px 0}
.saving-card{border-radius:12px;padding:20px;text-align:center}
.saving-policy{background:#ecfdf3;color:#039855;border:1px solid #a7f3d0}
.saving-recommend{background:#eff8ff;color:#165DFF;border:1px solid #bfdbfe}
.saving-total{background:#fff7ed;color:#c2410c;border:1px solid #fed7aa}
.saving-card .val{font-size:28px;font-weight:700;margin:6px 0}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px}
.badge-good{background:#dcfce7;color:#166534}
.badge-ok{background:#dbeafe;color:#1e40af}
.badge-mid{background:#fef9c3;color:#854d0e}
.badge-bad{background:#fee2e2;color:#991b1b}
.footer{margin-top:40px;padding-top:20px;border-top:1px solid #e5e7eb;color:#86909C;font-size:12px;text-align:center}
.rank-gold{background:#fef3c7!important;font-weight:700}
.rank-silver{background:#f3f4f6!important}
.rank-bronze{background:#fff7ed!important}
</style></head><body>`;

        let htmlBody = `<h1>📊 企业差旅${reportType === 'monthly' ? '月度' : reportType === 'quarterly' ? '季度' : '年度'}报表</h1>
<div class="meta">
  <div>📅 统计月份：${monthRange.label} &nbsp;|&nbsp; 📆 ${formatDate(monthRange.start)} ~ ${formatDate(monthRange.end)}</div>
  <div>🏢 部门范围：${selectedDept === 'all' ? '全部部门' : departments.find(d => d.id === selectedDept)?.name || ''}</div>
  <div>🕐 生成时间：${new Date().toLocaleString('zh-CN')} &nbsp;|&nbsp; 报表编号：RPT-${Date.now()}</div>
</div>

<h2>📈 一、报表概览</h2>
<div class="summary-box">
  <div class="summary-card"><div class="label">总出差次数</div><div class="value">${report.totalTrips} 次</div></div>
  <div class="summary-card"><div class="label">总差旅费用</div><div class="value">${formatCurrency(report.totalCost)}</div></div>
  <div class="summary-card"><div class="label">平均审批时效</div><div class="value">${report.approvalEfficiency.avgApprovalTime}h</div></div>
  <div class="summary-card"><div class="label">自动审批率</div><div class="value">${report.approvalEfficiency.autoApprovalRate}%</div></div>
</div>

<h2>💰 二、节约分析</h2>
<div class="savings-grid">
  <div class="saving-card saving-policy"><div>📋 政策合规节约</div><div class="val">${formatCurrency(report.savings.policySavings)}</div><div style="font-size:12px;opacity:0.8">执行差旅标准带来的成本降低</div></div>
  <div class="saving-card saving-recommend"><div>🎯 智能推荐节约</div><div class="val">${formatCurrency(report.savings.recommendationSavings)}</div><div style="font-size:12px;opacity:0.8">AI 推荐高性价比选项带来的节约</div></div>
  <div class="saving-card saving-total"><div>🏆 本期总节约</div><div class="val">${formatCurrency(report.savings.totalSavings)}</div><div style="font-size:12px;opacity:0.8">较预算节省占比 ${(report.totalCost + report.savings.totalSavings) > 0 ? ((report.savings.totalSavings / (report.totalCost + report.savings.totalSavings)) * 100).toFixed(1) : '0.0'}%</div></div>
</div>

<h2>🏢 三、部门支出明细</h2>
<table>
<thead><tr><th>排名</th><th>部门</th><th class="num">出差次数</th><th class="num">费用总额</th><th>预算使用率</th><th class="num">人均费用</th></tr></thead>
<tbody>
${report.departmentBreakdown.map((d, i) => {
  const perCapita = d.tripCount > 0 ? Math.round(d.cost / d.tripCount) : 0;
  const barColor = d.budgetUsage > 80 ? '#f59e0b' : d.budgetUsage > 60 ? '#165DFF' : '#10b981';
  return `<tr class="${i < 3 ? (i === 0 ? 'rank-gold' : i === 1 ? 'rank-silver' : 'rank-bronze') : ''}">
    <td>${i + 1}</td>
    <td><strong>${d.departmentName}</strong></td>
    <td class="num">${d.tripCount}</td>
    <td class="num"><strong>${formatCurrency(d.cost)}</strong></td>
    <td style="min-width:180px">
      <div style="display:flex;align-items:center;gap:8px">
        <div style="flex:1;height:8px;background:#f3f4f6;border-radius:999px;overflow:hidden">
          <div style="width:${d.budgetUsage}%;height:100%;background:${barColor};border-radius:999px"></div>
        </div>
        <span style="font-weight:600;color:${barColor}">${d.budgetUsage}%</span>
      </div>
    </td>
    <td class="num">${formatCurrency(perCapita)}</td>
  </tr>`;
}).join('')}
</tbody></table>

<h2>⚡ 四、审批时效排名</h2>
<table>
<thead><tr><th>排名</th><th>审批人</th><th>所属部门</th><th class="num">平均用时</th><th class="num">审批件数</th><th>评级</th></tr></thead>
<tbody>
${report.rankings.byApprovalSpeed.map((u, i) => {
  const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
  const gradeClass = i === 0 ? 'badge-good' : i === 1 ? 'badge-good' : i === 2 ? 'badge-ok' : 'badge-mid';
  const gradeText = i === 0 ? '优秀' : i === 1 ? '优秀' : i === 2 ? '良好' : '达标';
  return `<tr class="${i === 0 ? 'rank-gold' : i === 1 ? 'rank-silver' : i === 2 ? 'rank-bronze' : ''}">
    <td>${medal}</td>
    <td><strong>${u.userName}</strong></td>
    <td>${u.dept}</td>
    <td class="num">${u.avgTime} 小时</td>
    <td class="num">${u.count}</td>
    <td><span class="badge ${gradeClass}">${gradeText}</span></td>
  </tr>`;
}).join('')}
</tbody></table>`;

        if (monthReimbursements.length > 0) {
          const statusMap: Record<string, { text: string; cls: string }> = {
            pending: { text: '审核中', cls: 'badge-mid' },
            auto_approved: { text: '自动通过', cls: 'badge-good' },
            manual_review: { text: '人工审核', cls: 'badge-ok' },
            approved: { text: '人工通过', cls: 'badge-good' },
            paid: { text: '已付款', cls: 'badge-good' },
            rejected: { text: '已驳回', cls: 'badge-bad' },
          };
          htmlBody += `<h2>🧾 五、报销明细（${monthReimbursements.length} 条）</h2>
<table>
<thead><tr><th>报销单号</th><th>申请人</th><th>目的地</th><th>关联行程</th><th class="num">金额</th><th class="num">发票</th><th>状态</th><th>审核原因</th><th>提交时间</th></tr></thead>
<tbody>
${monthReimbursements.slice(0, 50).map(r => {
    const s = statusMap[r.status] || { text: r.status, cls: 'badge-ok' };
    return `<tr>
      <td style="font-family:monospace;font-size:12px;color:#475569">${r.id}</td>
      <td>${users.find(u => u.id === r.userId)?.name || '-'}</td>
      <td>${r.tripDestination || '-'}</td>
      <td style="font-family:monospace;font-size:12px;color:#475569">${r.tripId || '-'}</td>
      <td class="num"><strong>${formatCurrency(r.totalAmount)}</strong></td>
      <td class="num">${r.invoices.length}</td>
      <td><span class="badge ${s.cls}">${s.text}</span></td>
      <td style="max-width:240px;color:#64748b;font-size:12px">${r.reviewReason || '-'}</td>
      <td>${formatDate(r.submittedAt)}</td>
    </tr>`;
  }).join('')}
</tbody></table>`;
        }

        htmlBody += `<div class="footer">
  <p>本报表由企业差旅管理系统自动生成，仅供内部使用</p>
  <p>© ${new Date().getFullYear()} Travel Management System · 技术支持</p>
</div></body></html>`;

        if (format === 'xls') {
          mimeType = 'application/vnd.ms-excel;charset=utf-8';
          fileContent = htmlHeader + htmlBody;
        } else {
          mimeType = 'text/html;charset=utf-8';
          fileContent = htmlHeader + htmlBody;
        }
      }

      const blob = new Blob([fileContent], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);

    } finally {
      setExporting(false);
    }
  };

  const handlePrintReport = () => {
    handleExport('html').then(() => {});
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">报表中心</h1>
          <p className="text-sm text-neutral-400 mt-1">
            {selectedDept === 'all' ? '全部部门' : departments.find(d => d.id === selectedDept)?.name || ''} · 
            {monthRange.label} 差旅数据报表
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedDept}
            onChange={e => setSelectedDept(e.target.value)}
            className="input-field w-36"
          >
            <option value="all">全部部门</option>
            {departments.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
          </select>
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
            {monthOptions.map(m => (<option key={m.value} value={m.value}>{m.label}</option>))}
          </select>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleExport('csv')}
              disabled={exporting}
              className="btn-secondary flex items-center gap-2"
              title="导出 CSV（通用表格格式，Excel 可打开）"
            >
              <FileSpreadsheet size={16} />
              {exporting ? '导出中...' : '导出 CSV'}
            </button>
            <button
              onClick={() => handleExport('xls')}
              disabled={exporting}
              className="btn-primary flex items-center gap-2"
              title="导出 Excel 报表（带样式）"
            >
              <Download size={16} />
              {exporting ? '导出中...' : '导出 Excel'}
            </button>
            <button
              onClick={handlePrintReport}
              disabled={exporting}
              className="btn-secondary flex items-center gap-2"
              title="下载可打印 HTML 版报表"
            >
              <FileText size={16} />
              打印版
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
              <BarChart3 size={20} className="text-primary-500" />
            </div>
            <span className="text-sm text-neutral-500">总出差次数</span>
          </div>
          <div className="text-2xl font-bold text-neutral-700 num-text">{report.totalTrips}</div>
          {report.trends.tripDelta !== null ? (
            <div className={`text-xs mt-1 ${report.trends.tripDelta > 0 ? 'text-success-500' : report.trends.tripDelta < 0 ? 'text-danger-500' : 'text-neutral-400'}`}>
              {report.trends.tripDelta > 0 ? '↑' : report.trends.tripDelta < 0 ? '↓' : ''} {Math.abs(report.trends.tripDelta)}% 环比{report.trends.tripDelta > 0 ? '增长' : report.trends.tripDelta < 0 ? '下降' : '持平'}
            </div>
          ) : (
            <div className="text-xs text-neutral-400 mt-1">暂无环比数据</div>
          )}
        </div>
        
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-success-50 rounded-lg flex items-center justify-center">
              <DollarSign size={20} className="text-success-500" />
            </div>
            <span className="text-sm text-neutral-500">总差旅费用</span>
          </div>
          <div className="text-2xl font-bold text-neutral-700 num-text">{formatCurrency(report.totalCost)}</div>
          {report.trends.costDelta !== null ? (
            <div className={`text-xs mt-1 ${report.trends.costDelta > 0 ? 'text-success-500' : report.trends.costDelta < 0 ? 'text-danger-500' : 'text-neutral-400'}`}>
              {report.trends.costDelta > 0 ? '↑' : report.trends.costDelta < 0 ? '↓' : ''} {Math.abs(report.trends.costDelta)}% 环比{report.trends.costDelta > 0 ? '增长' : report.trends.costDelta < 0 ? '下降' : '持平'}
            </div>
          ) : (
            <div className="text-xs text-neutral-400 mt-1">暂无环比数据</div>
          )}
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
          <div className="text-xs text-neutral-400 mt-1">智能推荐节省 {formatCurrency(report.savings.recommendationSavings)}</div>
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
          <div className="text-xs text-neutral-400 mt-1">平均审批耗时</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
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
                      {formatCurrency(dept.tripCount > 0 ? Math.round(dept.cost / dept.tripCount) : 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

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
                  <div className="text-xs text-neutral-400">{user.dept}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-neutral-700 num-text">{user.avgTime}h</div>
                  <div className="text-xs text-success-500">{user.count} 件</div>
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
            {report.trends.savingsDelta !== null ? (
              <div className={`text-xs mt-1 ${report.trends.savingsDelta > 0 ? 'text-success-500' : report.trends.savingsDelta < 0 ? 'text-danger-500' : 'text-neutral-400'}`}>
                较上月{report.trends.savingsDelta > 0 ? '增长' : report.trends.savingsDelta < 0 ? '下降' : '持平'} {Math.abs(report.trends.savingsDelta)}%
              </div>
            ) : (
              <div className="text-xs text-neutral-400 mt-1">暂无环比数据</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
