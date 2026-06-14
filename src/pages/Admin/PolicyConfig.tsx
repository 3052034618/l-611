import { useState } from 'react';
import {
  Settings,
  Plus,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Plane,
  Hotel,
  Utensils,
  Car,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency } from '@/utils';

export default function PolicyConfig() {
  const { policies, budgets, departments } = useAppStore();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    flight: true,
    hotel: true,
    meal: true,
  });

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const policyGroups = [
    { key: 'flight', label: '机票政策', icon: Plane },
    { key: 'hotel', label: '酒店政策', icon: Hotel },
    { key: 'meal', label: '餐饮补助', icon: Utensils },
    { key: 'transport', label: '交通标准', icon: Car },
  ];

  const groupedPolicies = policies.reduce((acc, policy) => {
    if (!acc[policy.type]) acc[policy.type] = [];
    acc[policy.type].push(policy);
    return acc;
  }, {} as Record<string, typeof policies>);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-700">政策配置</h1>
          <p className="text-sm text-neutral-400 mt-1">管理差旅政策与预算标准</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus size={16} />
          新增政策
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 左侧政策列表 */}
        <div className="col-span-2 space-y-4">
          {policyGroups.map(group => {
            const Icon = group.icon;
            const groupPolicies = groupedPolicies[group.key] || [];
            const isExpanded = expandedGroups[group.key];
            
            return (
              <div key={group.key} className="card overflow-hidden">
                <button
                  onClick={() => toggleGroup(group.key)}
                  className="w-full flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                      <Icon size={20} className="text-primary-500" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium text-neutral-700">{group.label}</div>
                      <div className="text-xs text-neutral-400">{groupPolicies.length} 条规则</div>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown size={20} className="text-neutral-400" />
                  ) : (
                    <ChevronRight size={20} className="text-neutral-400" />
                  )}
                </button>
                
                {isExpanded && (
                  <div className="border-t border-neutral-100">
                    {groupPolicies.map(policy => (
                      <div
                        key={policy.id}
                        className="flex items-center justify-between p-4 border-b border-neutral-50 last:border-b-0 hover:bg-neutral-50/50"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-neutral-700">{policy.name}</span>
                            <span className={`text-xs px-1.5 py-0.5 rounded ${
                              policy.tripType === 'domestic' 
                                ? 'bg-neutral-100 text-neutral-500' 
                                : policy.tripType === 'international'
                                ? 'bg-primary-50 text-primary-500'
                                : 'bg-success-50 text-success-500'
                            }`}>
                              {policy.tripType === 'domestic' ? '国内' : policy.tripType === 'international' ? '国际' : '全部'}
                            </span>
                          </div>
                          <p className="text-sm text-neutral-500 mt-1">{policy.description}</p>
                          {policy.maxAmount && (
                            <div className="text-sm text-primary-500 mt-1 num-text">
                              限额：{formatCurrency(policy.maxAmount)}/天
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <button className="p-2 hover:bg-neutral-100 rounded-lg text-neutral-400 hover:text-primary-500 transition-colors">
                            <Edit size={16} />
                          </button>
                          <button className="p-2 hover:bg-neutral-100 rounded-lg text-neutral-400 hover:text-danger-500 transition-colors">
                            <Trash2 size={16} />
                          </button>
                          <button>
                            {policy.enabled ? (
                              <ToggleRight size={24} className="text-primary-500" />
                            ) : (
                              <ToggleLeft size={24} className="text-neutral-300" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 右侧预算配置 */}
        <div className="space-y-6">
          <div className="card">
            <h3 className="font-semibold text-neutral-700 mb-4 flex items-center gap-2">
              <DollarSign size={18} className="text-primary-500" />
              部门预算
            </h3>
            <div className="space-y-4">
              {budgets.map(budget => (
                <div key={budget.id} className="p-3 bg-neutral-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-neutral-700 text-sm">{budget.departmentName}</span>
                    <span className="text-xs text-neutral-500">{budget.year}年度</span>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-neutral-500">年度预算</span>
                    <span className="text-sm font-medium text-neutral-700 num-text">
                      {formatCurrency(budget.annualBudget)}
                    </span>
                  </div>
                  <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        (budget.usedBudget / budget.annualBudget) > 0.8 ? 'bg-warning-400' :
                        (budget.usedBudget / budget.annualBudget) > 0.6 ? 'bg-primary-500' : 'bg-success-500'
                      }`}
                      style={{ width: `${(budget.usedBudget / budget.annualBudget) * 100}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-neutral-400">
                      已使用 {formatCurrency(budget.usedBudget)}
                    </span>
                    <span className="text-xs text-primary-500 font-medium">
                      {Math.round((budget.usedBudget / budget.annualBudget) * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-neutral-700 mb-4">审批规则</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                <div>
                  <div className="text-sm font-medium text-neutral-700">部门经理审批</div>
                  <div className="text-xs text-neutral-400">所有出差申请</div>
                </div>
                <span className="text-xs bg-primary-50 text-primary-500 px-2 py-1 rounded">
                  第1级
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                <div>
                  <div className="text-sm font-medium text-neutral-700">财务审批</div>
                  <div className="text-xs text-neutral-400">5,000元以上</div>
                </div>
                <span className="text-xs bg-primary-50 text-primary-500 px-2 py-1 rounded">
                  第2级
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                <div>
                  <div className="text-sm font-medium text-neutral-700">CEO审批</div>
                  <div className="text-xs text-neutral-400">20,000元以上 / 国际出差</div>
                </div>
                <span className="text-xs bg-primary-50 text-primary-500 px-2 py-1 rounded">
                  第3级
                </span>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-neutral-100">
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-600">超时自动升级</span>
                <button>
                  <ToggleRight size={24} className="text-primary-500" />
                </button>
              </div>
              <p className="text-xs text-neutral-400 mt-1">24小时未审批自动升级上级</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
