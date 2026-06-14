import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, MapPin, Newspaper, Activity,
  CheckCircle, Scale, FileText, LogOut, Moon, Sun, Globe,
  Menu, Shield, ChevronRight, ChevronLeft, UserCircle,
} from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth, type AdminRole } from '@/auth/AuthContext';
import { useTheme } from '@/hooks/useTheme';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: AdminRole[];
}

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

const AdminLayout = ({ children, title }: AdminLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const { adminUser, adminLogout, hasAdminRole, getAdminFullName } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isManager = hasAdminRole('manager');
  const token = adminUser?.token ?? '';

  const toggleLang = () => setLang(lang === 'ar' ? 'en' : 'ar');

  const handleLogout = async () => {
    await adminLogout();
    navigate('/admin/login', { replace: true });
  };

  const navItems: NavItem[] = [
    { icon: LayoutDashboard, label: lang === 'ar' ? 'لوحة التحكم' : 'Dashboard', path: '/admin/dashboard', roles: ['admin', 'manager', 'legal'] },
    { icon: Users, label: lang === 'ar' ? 'المستخدمون' : 'Users', path: '/admin/users', roles: ['admin'] },
    { icon: MapPin, label: lang === 'ar' ? 'المدن' : 'Cities', path: '/admin/cities', roles: ['admin'] },
    { icon: Newspaper, label: lang === 'ar' ? 'الأخبار' : 'News', path: '/admin/news', roles: ['manager'] },
    { icon: FileText, label: lang === 'ar' ? 'تصفح التقارير' : 'Browse Reports', path: '/admin/reports', roles: ['legal'] },
    { icon: CheckCircle, label: lang === 'ar' ? 'الموافقة النهائية' : 'Final Approval', path: '/admin/final-reports', roles: ['manager'] },
    { icon: Activity, label: lang === 'ar' ? 'مراقبة النشاطات' : 'Activities', path: '/admin/activities', roles: ['manager'] },
    { icon: Scale, label: lang === 'ar' ? 'المراجعة القانونية' : 'Legal Review', path: '/admin/legal-review', roles: ['legal'] },
    { icon: UserCircle, label: lang === 'ar' ? 'الملف الشخصي' : 'Profile', path: '/admin/profile', roles: ['admin', 'manager', 'legal'] },
  ];

  const visibleItems = navItems.filter(item => hasAdminRole(...item.roles));

  const roleColors: Record<string, string> = {
    admin: 'bg-primary/15 text-primary',
    manager: 'bg-green-500/15 text-green-600',
    legal: 'bg-accent/15 text-accent',
    researcher: 'bg-amber-500/15 text-amber-600',
  };

  const roleLabels: Record<string, string> = {
    admin: lang === 'ar' ? 'مدير النظام' : 'Admin',
    manager: lang === 'ar' ? 'مدير' : 'Manager',
    legal: lang === 'ar' ? 'قانوني' : 'Legal',
    researcher: lang === 'ar' ? 'باحث ميداني' : 'Researcher',
  };

  const CollapseIcon = lang === 'ar'
    ? (collapsed ? ChevronLeft : ChevronRight)
    : (collapsed ? ChevronRight : ChevronLeft);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-white/8 shrink-0">
        <div className="w-8 h-8 rounded-xl overflow-hidden border border-white/15 shrink-0">
          <img src="/Logo1.PNG" alt="Logo" className="w-full h-full object-cover" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-bold text-sm leading-tight truncate">{lang === 'ar' ? 'لوحة الإدارة' : 'Admin Panel'}</p>
            <p className="text-white/35 text-[11px] truncate">{lang === 'ar' ? 'المرصد الفلسطيني' : 'Palestinian Observatory'}</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {visibleItems.map(item => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group"
              style={{
                background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                color: active ? '#fff' : 'rgba(255,255,255,0.5)',
              }}
              onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.85)'; } }}
              onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.5)'; } }}
            >
              <item.icon size={18} className="shrink-0" />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
              {active && !collapsed && (
                <span className="ms-auto w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User + controls */}
      <div className="border-t border-white/8 p-3 shrink-0 space-y-2">
        {/* theme + lang */}
        {!collapsed && (
          <div className="flex gap-1.5">
            <button
              onClick={toggleTheme}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs text-white/45 transition-all"
              style={{ background: 'rgba(255,255,255,0.06)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.45)'; }}
            >
              {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
              {theme === 'light' ? (lang === 'ar' ? 'داكن' : 'Dark') : (lang === 'ar' ? 'فاتح' : 'Light')}
            </button>
            <button
              onClick={toggleLang}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-white/45 transition-all"
              style={{ background: 'rgba(255,255,255,0.06)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.45)'; }}
            >
              <Globe size={13} />
              {lang === 'ar' ? 'EN' : 'AR'}
            </button>
          </div>
        )}

        {/* user pill */}
        <div
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-black ${roleColors[adminUser?.role || 'admin']}`}
          >
            <Shield size={13} />
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-white text-xs font-bold truncate">{getAdminFullName()}</p>
              <p className="text-white/35 text-[10px] truncate">{roleLabels[adminUser?.role || 'admin']}</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-white/30 transition-all"
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(248,113,113,0.1)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.3)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              title={lang === 'ar' ? 'تسجيل خروج' : 'Logout'}
            >
              <LogOut size={14} />
            </button>
          )}
        </div>

        {/* public site link */}
        {!collapsed && (
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs text-white/30 hover:text-white/60 transition-colors"
          >
            {lang === 'ar' ? '← الموقع العام' : 'Public Site →'}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">

      {/* ── Desktop Sidebar ── */}
      <aside
        className="hidden md:flex flex-col hero-gradient relative shrink-0 transition-all duration-300"
        style={{ width: collapsed ? 64 : 240 }}
      >
        {sidebarContent}

        {/* collapse toggle */}
        <button
          onClick={() => setCollapsed(v => !v)}
          className="absolute -end-3 top-20 w-6 h-6 rounded-full border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-accent/40 transition-all z-10 shadow-sm"
        >
          <CollapseIcon size={12} />
        </button>
      </aside>

      {/* ── Mobile Sidebar overlay ── */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="flex flex-col w-64 hero-gradient h-full">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top bar */}
        <header className="h-14 flex items-center justify-between px-4 md:px-6 border-b border-border/60 bg-card/50 backdrop-blur-sm shrink-0 relative z-50">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={18} />
            </button>
            {title && (
              <h1 className="text-sm font-bold text-foreground">{title}</h1>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="md:hidden flex items-center gap-1">
            <button onClick={toggleTheme} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted transition-all">
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button onClick={toggleLang} className="h-8 px-2 rounded-lg text-xs font-bold text-muted-foreground hover:bg-muted transition-all flex items-center gap-1">
              <Globe size={13} /> {lang === 'ar' ? 'EN' : 'AR'}
            </button>
            <button onClick={handleLogout} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-all">
              <LogOut size={15} />
            </button>
          </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;