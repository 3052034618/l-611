import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FilePlus,
  ClipboardList,
  CheckSquare,
  Receipt,
  Wallet,
  BarChart3,
  TrendingUp,
  FileText,
  Settings,
  Bell,
  ChevronDown,
  LogOut,
  User,
} from 'lucide-react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAppStore } from '@/store';
import { getRoleLabel } from '@/utils';

const navItems = [
  { path: '/dashboard', label: '工作台', icon: LayoutDashboard, roles: ['employee', 'manager', 'finance', 'ceo', 'admin'] },
  { path: '/trip/apply', label: '出差申请', icon: FilePlus, roles: ['employee', 'manager'] },
  { path: '/trip/list', label: '我的出差', icon: ClipboardList, roles: ['employee', 'manager'] },
  { path: '/approval', label: '审批中心', icon: CheckSquare, roles: ['manager', 'finance', 'ceo'] },
  { path: '/reimburse/apply', label: '报销申请', icon: Receipt, roles: ['employee', 'manager'] },
  { path: '/reimburse/list', label: '我的报销', icon: Wallet, roles: ['employee', 'manager'] },
  { path: '/admin/dashboard', label: '管理看板', icon: BarChart3, roles: ['finance', 'ceo', 'admin'] },
  { path: '/admin/forecast', label: '预测分析', icon: TrendingUp, roles: ['finance', 'ceo', 'admin'] },
  { path: '/admin/reports', label: '报表中心', icon: FileText, roles: ['finance', 'ceo', 'admin'] },
  { path: '/admin/policy', label: '政策配置', icon: Settings, roles: ['admin', 'ceo'] },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout, getUnreadCount, checkAndEscalateApprovals, markAllNotificationsRead } = useAppStore();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    checkAndEscalateApprovals();
    const interval = setInterval(() => {
      checkAndEscalateApprovals();
    }, 60000);
    return () => clearInterval(interval);
  }, [checkAndEscalateApprovals]);

  if (!currentUser) {
    navigate('/login');
    return null;
  }

  const unreadCount = getUnreadCount(currentUser.id);
  const filteredNav = navItems.filter(item => item.roles.includes(currentUser.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-neutral-50">
      {/* 侧边栏 */}
      <aside className="w-60 bg-white border-r border-neutral-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center text-white font-bold">
              T
            </div>
            <span className="font-bold text-lg text-neutral-700">差旅管理系统</span>
          </div>
        </div>
        
        <nav className="flex-1 py-4 overflow-y-auto">
          {filteredNav.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-6 py-2.5 text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-50 text-primary-500 font-medium border-r-2 border-primary-500'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-700'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-neutral-100">
          <div className="text-xs text-neutral-400">v1.0.0</div>
        </div>
      </aside>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部栏 */}
        <header className="h-16 bg-white border-b border-neutral-200 flex items-center justify-between px-6">
          <div className="text-sm text-neutral-500">
            {new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
          
          <div className="flex items-center gap-4">
            {/* 通知 */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-lg hover:bg-neutral-100 transition-colors relative"
              >
                <Bell size={20} className="text-neutral-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger-400 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-modal border border-neutral-100 z-50 animate-slide-up">
                  <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
                    <span className="font-medium text-neutral-700">消息通知</span>
                    <button 
                      onClick={() => markAllNotificationsRead(currentUser.id)}
                      className="text-xs text-primary-500 hover:text-primary-600"
                    >
                      全部已读
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {useAppStore.getState().getNotifications(currentUser.id).slice(0, 5).map(n => (
                      <div
                        key={n.id}
                        className={`p-3 border-b border-neutral-50 hover:bg-neutral-50 cursor-pointer ${
                          !n.isRead ? 'bg-primary-50/30' : ''
                        }`}
                      >
                        <div className="text-sm text-neutral-700">{n.title}</div>
                        <div className="text-xs text-neutral-400 mt-1 line-clamp-2">{n.content}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            {/* 用户菜单 */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-lg">
                  {currentUser.avatar}
                </div>
                <div className="text-left">
                  <div className="text-sm font-medium text-neutral-700">{currentUser.name}</div>
                  <div className="text-xs text-neutral-400">{getRoleLabel(currentUser.role)}</div>
                </div>
                <ChevronDown size={14} className="text-neutral-400" />
              </button>
              
              {showUserMenu && (
                <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-modal border border-neutral-100 z-50 animate-slide-up py-2">
                  <button className="w-full flex items-center gap-2 px-4 py-2 text-sm text-neutral-600 hover:bg-neutral-50">
                    <User size={16} />
                    个人信息
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger-500 hover:bg-danger-50"
                  >
                    <LogOut size={16} />
                    退出登录
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
