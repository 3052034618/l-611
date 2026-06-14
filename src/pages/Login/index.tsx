import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Mail, Lock, User } from 'lucide-react';
import { useAppStore } from '@/store';

export default function Login() {
  const navigate = useNavigate();
  const { login, users } = useAppStore();
  const [email, setEmail] = useState('zhangming@company.com');
  const [role, setRole] = useState('employee');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const quickUsers = [
    { email: 'zhangming@company.com', role: 'employee', label: '普通员工' },
    { email: 'lihua@company.com', role: 'manager', label: '部门经理' },
    { email: 'zhaojing@company.com', role: 'finance', label: '财务' },
    { email: 'sunqiang@company.com', role: 'ceo', label: 'CEO' },
  ];

  const handleQuickSelect = (userEmail: string) => {
    setEmail(userEmail);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    setTimeout(() => {
      const success = login(email);
      if (success) {
        navigate('/dashboard');
      } else {
        setError('用户不存在，请检查邮箱地址');
      }
      setLoading(false);
    }, 800);
  };

  return (
    <div className="min-h-screen flex">
      {/* 左侧装饰区 */}
      <div className="hidden lg:flex lg:w-1/2 gradient-bg relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute top-20 left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
              <Plane size={28} />
            </div>
            <span className="text-2xl font-bold">企业差旅管理系统</span>
          </div>
          
          <h1 className="text-4xl font-bold mb-6 leading-tight">
            智能差旅管理<br />
            <span className="text-white/80">让每一次出行更高效</span>
          </h1>
          
          <ul className="space-y-4 text-white/80">
            <li className="flex items-center gap-3">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-sm">✓</div>
              智能政策匹配，自动控制差旅成本
            </li>
            <li className="flex items-center gap-3">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-sm">✓</div>
              多级智能审批，超时自动升级提醒
            </li>
            <li className="flex items-center gap-3">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-sm">✓</div>
              全流程电子化，报销快捷透明
            </li>
            <li className="flex items-center gap-3">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-sm">✓</div>
              数据驱动决策，预算智能预测
            </li>
          </ul>
        </div>
      </div>

      {/* 右侧登录区 */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center gap-3 mb-10">
            <div className="w-12 h-12 gradient-bg rounded-xl flex items-center justify-center text-white">
              <Plane size={24} />
            </div>
            <span className="text-xl font-bold text-neutral-700">差旅管理系统</span>
          </div>

          <div className="card">
            <h2 className="text-2xl font-bold text-neutral-700 mb-1">欢迎回来</h2>
            <p className="text-neutral-400 mb-8">登录您的账号开始使用</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label-text">邮箱</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-10"
                    placeholder="请输入邮箱地址"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">密码</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="password"
                    value="123456"
                    className="input-field pl-10"
                    placeholder="请输入密码"
                  />
                </div>
              </div>

              {error && (
                <div className="text-danger-500 text-sm">{error}</div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-2.5 gradient-bg disabled:opacity-50"
              >
                {loading ? '登录中...' : '登 录'}
              </button>
            </form>

            <div className="mt-8">
              <p className="text-sm text-neutral-400 mb-3">快速体验：</p>
              <div className="grid grid-cols-2 gap-2">
                {quickUsers.map(user => (
                  <button
                    key={user.email}
                    onClick={() => handleQuickSelect(user.email)}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all ${
                      email === user.email
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
                    }`}
                  >
                    <User size={16} className="text-neutral-400" />
                    <div>
                      <div className="text-xs font-medium text-neutral-600">{user.label}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-neutral-400 mt-6">
            登录即表示同意《用户协议》和《隐私政策》
          </p>
        </div>
      </div>
    </div>
  );
}
