import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Receipt,
  Upload,
  X,
  Plus,
  Camera,
  FileText,
  CheckCircle,
  AlertTriangle,
  DollarSign,
  Calendar,
  Tag,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, getInvoiceTypeLabel } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';
import { Invoice, InvoiceType } from '@/types';

const invoiceTypes: { type: InvoiceType; label: string; icon: string }[] = [
  { type: 'flight', label: '机票', icon: '✈️' },
  { type: 'hotel', label: '酒店', icon: '🏨' },
  { type: 'train', label: '火车', icon: '🚄' },
  { type: 'taxi', label: '打车', icon: '🚕' },
  { type: 'meal', label: '餐饮', icon: '🍜' },
  { type: 'other', label: '其他', icon: '📄' },
];

export default function ReimburseApply() {
  const navigate = useNavigate();
  const { currentUser, trips, addReimbursement } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [step, setStep] = useState(1);
  const [selectedTrip, setSelectedTrip] = useState('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [recognizing, setRecognizing] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const myTrips = useMemo(() => {
    if (!currentUser) return [];
    return trips.filter(t => t.userId === currentUser.id && t.status === 'completed');
  }, [trips, currentUser]);

  const totalAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + inv.amount, 0);
  }, [invoices]);

  const autoReviewResult = useMemo(() => {
    if (invoices.length === 0) return null;
    
    const allRecognized = invoices.every(i => i.recognized);
    const hasTripMatch = selectedTrip !== '';
    const avgAmount = totalAmount / invoices.length;
    const hasAbnormal = invoices.some(i => i.amount > avgAmount * 2);
    
    if (!allRecognized || hasAbnormal) {
      return {
        pass: false,
        reason: !allRecognized ? '存在未识别发票' : '存在异常金额',
        type: 'warning',
      };
    }
    
    if (!hasTripMatch) {
      return {
        pass: false,
        reason: '未关联出差行程',
        type: 'info',
      };
    }
    
    return {
      pass: true,
      reason: '符合自动审核标准',
      type: 'success',
    };
  }, [invoices, totalAmount, selectedTrip]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file, index) => {
      const tempId = `temp-${Date.now()}-${index}`;
      const fakeInvoice: Invoice = {
        id: tempId,
        reimburseId: '',
        type: 'other',
        typeName: '识别中...',
        amount: 0,
        invoiceNo: '',
        date: new Date().toISOString().split('T')[0],
        recognized: false,
      };
      
      setInvoices(prev => [...prev, fakeInvoice]);
      setRecognizing(tempId);

      setTimeout(() => {
        const types: InvoiceType[] = ['flight', 'hotel', 'taxi', 'meal'];
        const randomType = types[Math.floor(Math.random() * types.length)];
        const amounts: Record<InvoiceType, number> = {
          flight: 800 + Math.random() * 800,
          hotel: 300 + Math.random() * 500,
          train: 200 + Math.random() * 400,
          taxi: 30 + Math.random() * 100,
          meal: 50 + Math.random() * 150,
          other: 100 + Math.random() * 300,
        };
        
        setInvoices(prev => prev.map(inv => 
          inv.id === tempId ? {
            ...inv,
            type: randomType,
            typeName: getInvoiceTypeLabel(randomType),
            amount: Math.round(amounts[randomType]),
            invoiceNo: `INV${Date.now()}`,
            recognized: true,
            merchant: '模拟商户',
          } : inv
        ));
        setRecognizing(null);
      }, 1500 + index * 500);
    });
  };

  const removeInvoice = (id: string) => {
    setInvoices(prev => prev.filter(i => i.id !== id));
  };

  const handleSubmit = () => {
    if (!currentUser || invoices.length === 0) return;
    setSubmitting(true);

    const trip = trips.find(t => t.id === selectedTrip);
    
    setTimeout(() => {
      addReimbursement({
        userId: currentUser.id,
        userName: currentUser.name,
        tripId: selectedTrip || undefined,
        tripDestination: trip?.destination,
        totalAmount,
        status: autoReviewResult?.pass ? 'auto_approved' : 'manual_review',
        invoices: invoices.map((inv, i) => ({
          ...inv,
          id: `inv-${Date.now()}-${i}`,
          reimburseId: '',
        })),
        matchTrip: !!selectedTrip,
        overBudget: false,
        reviewReason: autoReviewResult?.pass ? undefined : autoReviewResult?.reason,
      });
      
      setSubmitting(false);
      navigate('/reimburse/list');
    }, 1000);
  };

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-neutral-700">报销申请</h1>
        <p className="text-sm text-neutral-400 mt-1">上传发票，系统自动识别并生成报销单</p>
      </div>

      {/* 步骤条 */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((s, i) => {
            const titles = ['选择行程', '上传发票', '确认提交'];
            const icons = [FileText, Camera, CheckCircle];
            const Icon = icons[s - 1];
            const isActive = step === s;
            const isCompleted = step > s;
            
            return (
              <div key={s} className="flex items-center flex-1">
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
                    {isCompleted ? <CheckCircle size={16} /> : <Icon size={16} />}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isActive || isCompleted ? 'text-neutral-700' : 'text-neutral-400'
                    }`}
                  >
                    {titles[s - 1]}
                  </span>
                </div>
                {i < 2 && (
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

      {/* 步骤1: 选择行程 */}
      {step === 1 && (
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">关联出差行程（可选）</h3>
          <p className="text-sm text-neutral-500 mb-4">
            关联对应的出差行程可以加速审核，优先自动通过
          </p>
          
          <div className="space-y-3">
            <label
              className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center gap-4 ${
                selectedTrip === '' 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <input
                type="radio"
                name="trip"
                checked={selectedTrip === ''}
                onChange={() => setSelectedTrip('')}
                className="hidden"
              />
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                selectedTrip === '' ? 'border-primary-500' : 'border-neutral-300'
              }`}>
                {selectedTrip === '' && <div className="w-2.5 h-2.5 rounded-full bg-primary-500"></div>}
              </div>
              <div>
                <div className="font-medium text-neutral-700">不关联行程</div>
                <div className="text-xs text-neutral-400">其他费用报销</div>
              </div>
            </label>
            
            {myTrips.map(trip => (
              <label
                key={trip.id}
                className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center gap-4 ${
                  selectedTrip === trip.id 
                    ? 'border-primary-500 bg-primary-50' 
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <input
                  type="radio"
                  name="trip"
                  checked={selectedTrip === trip.id}
                  onChange={() => setSelectedTrip(trip.id)}
                  className="hidden"
                />
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  selectedTrip === trip.id ? 'border-primary-500' : 'border-neutral-300'
                }`}>
                  {selectedTrip === trip.id && <div className="w-2.5 h-2.5 rounded-full bg-primary-500"></div>}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-neutral-700">
                    {trip.origin} → {trip.destination}
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">
                    {trip.startDate} ~ {trip.endDate} · 预估{formatCurrency(trip.estimatedCost)}
                  </div>
                </div>
                <StatusBadge status={trip.status} type="trip" size="sm" />
              </label>
            ))}
          </div>
          
          <div className="flex justify-end mt-6 pt-4 border-t border-neutral-100">
            <button onClick={() => setStep(2)} className="btn-primary">
              下一步
            </button>
          </div>
        </div>
      )}

      {/* 步骤2: 上传发票 */}
      {step === 2 && (
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-4">上传发票</h3>
          
          {/* 上传区域 */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-neutral-200 rounded-xl p-8 text-center cursor-pointer hover:border-primary-400 hover:bg-primary-50/30 transition-all"
          >
            <Upload size={36} className="mx-auto text-neutral-400 mb-3" />
            <p className="text-neutral-600 font-medium">点击或拖拽上传发票</p>
            <p className="text-sm text-neutral-400 mt-1">支持 JPG、PNG、PDF 格式，单张不超过 10MB</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* 发票类型快捷添加 */}
          <div className="mt-6">
            <p className="text-sm text-neutral-500 mb-3">快捷添加：</p>
            <div className="grid grid-cols-6 gap-2">
              {invoiceTypes.map(type => (
                <button
                  key={type.type}
                  className="p-3 border border-neutral-200 rounded-xl hover:border-primary-300 hover:bg-primary-50/30 transition-all text-center"
                  onClick={() => {
                    const newInvoice: Invoice = {
                      id: `manual-${Date.now()}`,
                      reimburseId: '',
                      type: type.type,
                      typeName: type.label,
                      amount: 0,
                      invoiceNo: '',
                      date: new Date().toISOString().split('T')[0],
                      recognized: true,
                    };
                    setInvoices(prev => [...prev, newInvoice]);
                  }}
                >
                  <div className="text-2xl mb-1">{type.icon}</div>
                  <div className="text-xs text-neutral-600">{type.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 发票列表 */}
          {invoices.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-neutral-700">
                  已添加 {invoices.length} 张发票
                </span>
                <span className="text-lg font-bold text-primary-600 num-text">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
              
              <div className="space-y-2">
                {invoices.map(invoice => (
                  <div
                    key={invoice.id}
                    className={`p-4 border rounded-xl flex items-center gap-4 transition-all ${
                      invoice.recognized ? 'border-neutral-100' : 'border-warning-200 bg-warning-50/30'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl ${
                      invoice.recognized ? 'bg-neutral-100' : 'bg-warning-100'
                    }`}>
                      {recognizing === invoice.id ? (
                        <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        invoiceTypes.find(t => t.type === invoice.type)?.icon || '📄'
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-neutral-700">{invoice.typeName}</span>
                        {!invoice.recognized && (
                          <span className="text-xs text-warning-600 bg-warning-50 px-1.5 py-0.5 rounded">
                            识别中...
                          </span>
                        )}
                        {invoice.recognized && (
                          <span className="text-xs text-success-600 bg-success-50 px-1.5 py-0.5 rounded">
                            已识别
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-neutral-500">
                        {invoice.merchant && <span>{invoice.merchant}</span>}
                        {invoice.invoiceNo && <span className="num-text">{invoice.invoiceNo}</span>}
                        {invoice.date && <span>{invoice.date}</span>}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-lg font-bold text-neutral-700 num-text">
                        {invoice.amount > 0 ? formatCurrency(invoice.amount) : '--'}
                      </div>
                    </div>
                    
                    <button
                      onClick={() => removeInvoice(invoice.id)}
                      className="p-1.5 hover:bg-neutral-100 rounded-lg text-neutral-400 hover:text-danger-500 transition-colors"
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="flex justify-between mt-6 pt-4 border-t border-neutral-100">
            <button onClick={() => setStep(1)} className="btn-secondary">
              上一步
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={invoices.length === 0}
              className="btn-primary disabled:opacity-40"
            >
              下一步
            </button>
          </div>
        </div>
      )}

      {/* 步骤3: 确认提交 */}
      {step === 3 && (
        <div className="card">
          <h3 className="font-semibold text-neutral-700 mb-6">确认报销信息</h3>
          
          {/* 关联行程 */}
          {selectedTrip && (
            <div className="mb-6 p-4 bg-primary-50 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Tag size={16} className="text-primary-500" />
                <span className="font-medium text-primary-700">已关联出差行程</span>
              </div>
              <div className="text-sm text-neutral-600">
                {trips.find(t => t.id === selectedTrip)?.origin} → {trips.find(t => t.id === selectedTrip)?.destination}
                <span className="mx-2 text-neutral-300">|</span>
                {trips.find(t => t.id === selectedTrip)?.startDate} ~ {trips.find(t => t.id === selectedTrip)?.endDate}
              </div>
            </div>
          )}

          {/* 费用明细 */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-neutral-700 mb-3">费用明细</h4>
            <div className="space-y-2">
              {invoices.map(invoice => (
                <div key={invoice.id} className="flex items-center justify-between py-2 border-b border-neutral-50">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">
                      {invoiceTypes.find(t => t.type === invoice.type)?.icon || '📄'}
                    </span>
                    <div>
                      <div className="text-sm text-neutral-700">{invoice.typeName}</div>
                      <div className="text-xs text-neutral-400">{invoice.date}</div>
                    </div>
                  </div>
                  <span className="font-medium text-neutral-700 num-text">
                    {formatCurrency(invoice.amount)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-4 mt-2">
              <span className="font-medium text-neutral-700">合计</span>
              <span className="text-2xl font-bold text-primary-600 num-text">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>

          {/* 智能审核结果 */}
          {autoReviewResult && (
            <div className={`p-4 rounded-xl mb-6 ${
              autoReviewResult.type === 'success' 
                ? 'bg-success-50 border border-success-200' 
                : autoReviewResult.type === 'warning'
                ? 'bg-warning-50 border border-warning-200'
                : 'bg-neutral-50 border border-neutral-200'
            }`}>
              <div className="flex items-start gap-3">
                {autoReviewResult.type === 'success' ? (
                  <CheckCircle size={20} className="text-success-500 mt-0.5" />
                ) : (
                  <AlertTriangle size={20} className="text-warning-500 mt-0.5" />
                )}
                <div>
                  <div className={`font-medium ${
                    autoReviewResult.type === 'success' ? 'text-success-700' : 'text-warning-700'
                  }`}>
                    {autoReviewResult.pass ? '智能审核通过' : '需人工审核'}
                  </div>
                  <p className="text-sm text-neutral-600 mt-1">{autoReviewResult.reason}</p>
                  {autoReviewResult.pass && (
                    <p className="text-xs text-success-600 mt-2">
                      预计提交后立即自动审核通过，1-3个工作日到账
                    </p>
                  )}
                  {!autoReviewResult.pass && (
                    <p className="text-xs text-warning-600 mt-2">
                      提交后将进入人工审核队列，预计1-2个工作日完成审核
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <div className="flex justify-between pt-4 border-t border-neutral-100">
            <button onClick={() => setStep(2)} className="btn-secondary">
              上一步
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || invoices.length === 0}
              className="btn-primary disabled:opacity-40"
            >
              {submitting ? '提交中...' : '提交报销'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
