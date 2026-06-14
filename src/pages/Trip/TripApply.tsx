import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Users,
  FileText,
  ChevronRight,
  Check,
  AlertTriangle,
  DollarSign,
  Plane,
  Hotel,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, checkPolicyCompliance, getApprovalLevels, getDaysDiff } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';

const steps = [
  { id: 1, title: '基本信息', icon: MapPin },
  { id: 2, title: '行程详情', icon: Calendar },
  { id: 3, title: '费用预估', icon: DollarSign },
];

const domesticCities = ['北京', '上海', '广州', '深圳', '杭州', '成都', '西安', '武汉', '南京', '重庆'];
const internationalCities = ['新加坡', '东京', '首尔', '曼谷', '纽约', '伦敦', '巴黎', '悉尼'];

export default function TripApply() {
  const navigate = useNavigate();
  const { currentUser, departments, addTrip } = useAppStore();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    type: 'domestic' as 'domestic' | 'international',
    destination: '',
    origin: '北京',
    startDate: '',
    endDate: '',
    purpose: '',
    estimatedFlightCost: 0,
    estimatedHotelCost: 0,
    travelers: 1,
  });
  const [submitting, setSubmitting] = useState(false);

  const days = useMemo(() => {
    if (formData.startDate && formData.endDate) {
      return getDaysDiff(formData.startDate, formData.endDate);
    }
    return 0;
  }, [formData.startDate, formData.endDate]);

  const totalEstimatedCost = useMemo(() => {
    const flight = formData.estimatedFlightCost * 2;
    const hotel = formData.estimatedHotelCost * days;
    const meal = 150 * days;
    const transport = 100 * days;
    return flight + hotel + meal + transport;
  }, [formData.estimatedFlightCost, formData.estimatedHotelCost, days]);

  const policyCheck = useMemo(() => {
    if (!currentUser || !formData.estimatedHotelCost) {
      return { compliant: true, issues: [] };
    }
    return checkPolicyCompliance(
      formData.type,
      currentUser.level,
      formData.estimatedHotelCost,
      '经济舱'
    );
  }, [currentUser, formData.type, formData.estimatedHotelCost]);

  const approvalLevels = useMemo(() => {
    return getApprovalLevels(formData.type, totalEstimatedCost);
  }, [formData.type, totalEstimatedCost]);

  const handleInputChange = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handlePrev = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = () => {
    if (!currentUser) return;
    setSubmitting(true);

    const dept = departments.find(d => d.id === currentUser.departmentId);
    
    setTimeout(() => {
      const newTrip = addTrip({
        userId: currentUser.id,
        userName: currentUser.name,
        departmentId: currentUser.departmentId,
        departmentName: dept?.name || '',
        type: formData.type,
        destination: formData.destination,
        origin: formData.origin,
        startDate: formData.startDate,
        endDate: formData.endDate,
        purpose: formData.purpose,
        estimatedCost: totalEstimatedCost,
        status: 'pending',
        currentApprovalLevel: 1,
        totalDays: days,
        travelers: formData.travelers,
      });
      
      setSubmitting(false);
      navigate(`/trip/detail/${newTrip.id}`);
    }, 1000);
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.destination && formData.origin;
      case 2:
        return formData.startDate && formData.endDate && formData.purpose;
      case 3:
        return formData.estimatedFlightCost > 0 && formData.estimatedHotelCost > 0;
      default:
        return false;
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-neutral-700">出差申请</h1>
        <p className="text-sm text-neutral-400 mt-1">填写出差信息，系统将自动匹配差旅政策</p>
      </div>

      {/* 步骤条 */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          {steps.map((s, index) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isCompleted = step > s.id;
            return (
              <div key={s.id} className="flex items-center flex-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      isCompleted
                        ? 'bg-success-500 text-white'
                        : isActive
                        ? 'bg-primary-500 text-white'
                        : 'bg-neutral-100 text-neutral-400'
                    }`}
                  >
                    {isCompleted ? <Check size={16} /> : <Icon size={16} />}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isActive || isCompleted ? 'text-neutral-700' : 'text-neutral-400'
                    }`}
                  >
                    {s.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-4 ${
                      isCompleted ? 'bg-success-400' : 'bg-neutral-100'
                    }`}
                  ></div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 政策提示 */}
      {!policyCheck.compliant && (
        <div className="mb-6 p-4 bg-warning-50 border border-warning-200 rounded-xl flex items-start gap-3">
          <AlertTriangle size={20} className="text-warning-500 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-medium text-warning-700">存在政策不符项</div>
            <ul className="text-sm text-warning-600 mt-1 space-y-1">
              {policyCheck.issues.map((issue, i) => (
                <li key={i}>• {issue}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 表单内容 */}
      <div className="card">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="label-text">出差类型</label>
              <div className="flex gap-3">
                <button
                  onClick={() => handleInputChange('type', 'domestic')}
                  className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                    formData.type === 'domestic'
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <Plane size={24} className={`mx-auto mb-2 ${formData.type === 'domestic' ? 'text-primary-500' : 'text-neutral-400'}`} />
                  <div className={`font-medium ${formData.type === 'domestic' ? 'text-primary-600' : 'text-neutral-600'}`}>
                    国内出差
                  </div>
                </button>
                <button
                  onClick={() => handleInputChange('type', 'international')}
                  className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                    formData.type === 'international'
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <Plane size={24} className={`mx-auto mb-2 ${formData.type === 'international' ? 'text-primary-500' : 'text-neutral-400'}`} />
                  <div className={`font-medium ${formData.type === 'international' ? 'text-primary-600' : 'text-neutral-600'}`}>
                    国际出差
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label-text">出发地</label>
                <select
                  value={formData.origin}
                  onChange={e => handleInputChange('origin', e.target.value)}
                  className="input-field"
                >
                  {domesticCities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text">目的地</label>
                <select
                  value={formData.destination}
                  onChange={e => handleInputChange('destination', e.target.value)}
                  className="input-field"
                >
                  <option value="">请选择</option>
                  {(formData.type === 'domestic' ? domesticCities : internationalCities).map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label-text">出行人数</label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleInputChange('travelers', Math.max(1, formData.travelers - 1))}
                  className="w-10 h-10 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-500 hover:bg-neutral-50"
                >
                  -
                </button>
                <span className="w-12 text-center font-medium text-lg">{formData.travelers}</span>
                <button
                  onClick={() => handleInputChange('travelers', formData.travelers + 1)}
                  className="w-10 h-10 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-500 hover:bg-neutral-50"
                >
                  +
                </button>
                <span className="text-sm text-neutral-400">人</span>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label-text">开始日期</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={e => handleInputChange('startDate', e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">结束日期</label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={e => handleInputChange('endDate', e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {days > 0 && (
              <div className="p-3 bg-neutral-50 rounded-lg text-sm text-neutral-600">
                出差共 <span className="font-medium text-primary-500">{days}</span> 天
              </div>
            )}

            <div>
              <label className="label-text">出差事由</label>
              <textarea
                value={formData.purpose}
                onChange={e => handleInputChange('purpose', e.target.value)}
                rows={4}
                className="input-field resize-none"
                placeholder="请详细描述出差目的、主要行程安排等"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <label className="label-text flex items-center gap-2">
                <Plane size={16} className="text-primary-400" />
                单程机票预估费用
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">¥</span>
                <input
                  type="number"
                  value={formData.estimatedFlightCost || ''}
                  onChange={e => handleInputChange('estimatedFlightCost', Number(e.target.value))}
                  className="input-field pl-7"
                  placeholder="请输入单程机票预估费用"
                />
              </div>
              <p className="text-xs text-neutral-400 mt-1">往返机票合计：{formatCurrency(formData.estimatedFlightCost * 2)}</p>
            </div>

            <div>
              <label className="label-text flex items-center gap-2">
                <Hotel size={16} className="text-primary-400" />
                酒店每晚预估费用
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">¥</span>
                <input
                  type="number"
                  value={formData.estimatedHotelCost || ''}
                  onChange={e => handleInputChange('estimatedHotelCost', Number(e.target.value))}
                  className="input-field pl-7"
                  placeholder="请输入酒店每晚预估费用"
                />
              </div>
              <p className="text-xs text-neutral-400 mt-1">{days}晚合计：{formatCurrency(formData.estimatedHotelCost * days)}</p>
            </div>

            <div className="p-4 bg-primary-50 rounded-xl">
              <div className="font-medium text-primary-700 mb-3">费用明细估算</div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>往返机票</span>
                  <span className="num-text">{formatCurrency(formData.estimatedFlightCost * 2)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>酒店住宿 ({days}晚)</span>
                  <span className="num-text">{formatCurrency(formData.estimatedHotelCost * days)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>餐饮补助 ({days}天 × ¥150)</span>
                  <span className="num-text">{formatCurrency(150 * days)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>市内交通 ({days}天 × ¥100)</span>
                  <span className="num-text">{formatCurrency(100 * days)}</span>
                </div>
                <div className="border-t border-primary-200 my-2"></div>
                <div className="flex justify-between font-bold text-lg text-primary-600">
                  <span>预估总费用</span>
                  <span className="num-text">{formatCurrency(totalEstimatedCost)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-neutral-50 rounded-xl">
              <div className="font-medium text-neutral-700 mb-3">审批流程（共{approvalLevels}级）</div>
              <div className="flex items-center gap-2">
                {Array.from({ length: approvalLevels }).map((_, i) => {
                  const roles = ['部门经理', '财务', 'CEO'];
                  return (
                    <div key={i} className="flex items-center">
                      <div className="w-8 h-8 bg-white border-2 border-primary-200 rounded-full flex items-center justify-center text-xs font-medium text-primary-500">
                        {i + 1}
                      </div>
                      <span className="ml-2 text-sm text-neutral-600">{roles[i]}</span>
                      {i < approvalLevels - 1 && <ChevronRight size={16} className="mx-2 text-neutral-300" />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 按钮 */}
        <div className="flex justify-between mt-8 pt-6 border-t border-neutral-100">
          <button
            onClick={handlePrev}
            disabled={step === 1}
            className="btn-secondary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            上一步
          </button>
          
          {step < 3 ? (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              下一步
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!canProceed() || submitting}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? '提交中...' : '提交申请'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
