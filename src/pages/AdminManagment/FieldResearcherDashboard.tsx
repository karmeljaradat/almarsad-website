import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FileText,
  ClipboardList,
  Plus,
  Map,
  Inbox,
  LogOut,
  CheckCircle,
  Shield,
  User,
} from 'lucide-react';

import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import { Badge } from '@/components/ui/badge';
import AdminHeaderActions from '@/components/AdminHeaderActions';

import AssignedReports from './AssignedReports';
import FormsCenter from './FormsCenter';
import InitialReports from './InitialReports';
import ProfileTab from './ProfileTab';

type TabType = 'home' | 'assigned' | 'initial' | 'forms' | 'profile';

interface ActionCardProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  badge?: number;
  onClick: () => void;
  accent?: boolean;
}

const ActionCard = ({ icon, label, description, badge, onClick, accent }: ActionCardProps) => (
  <button
    onClick={onClick}
    className={`relative flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg text-center w-full group ${
      accent
        ? 'bg-accent/10 border-accent/30 hover:bg-accent/20'
        : 'bg-card border-border hover:border-accent/40'
    }`}
  >
    {badge !== undefined && badge > 0 && (
      <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center shadow-md">
        {badge > 99 ? '99+' : badge}
      </span>
    )}

    <div
      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
        accent
          ? 'bg-accent/20 text-accent'
          : 'bg-muted text-muted-foreground group-hover:text-accent group-hover:bg-accent/10'
      }`}
    >
      {icon}
    </div>

    <div>
      <p className="font-bold text-foreground text-sm">{label}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
    </div>
  </button>
);

const FieldResearcherDashboard = () => {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { adminUser, adminLogout, getAdminFullName } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>('home');

  const [stats, setStats] = useState({
    assigned: 0,
    initial: 0,
    completed: 0,
  });

  const handleLogout = async () => {
    try {
      await adminLogout();
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  const fullName = getAdminFullName();
  const firstName = fullName?.split(' ')?.[0] || (lang === 'ar' ? 'باحث' : 'Researcher');

  const initials =
    fullName
      ?.split(' ')
      ?.slice(0, 2)
      ?.map((n) => n.charAt(0))
      ?.join('') || 'FR';

  const roleLabel = lang === 'ar' ? 'باحث ميداني' : 'Field Researcher';

  const navItems = [
    {
      tab: 'home' as TabType,
      icon: <User size={16} />,
      label: lang === 'ar' ? 'الرئيسية' : 'Home',
    },
    {
      tab: 'assigned' as TabType,
      icon: <ClipboardList size={16} />,
      label: lang === 'ar' ? 'التقارير المُسنَدة' : 'Assigned Reports',
      badge: stats.assigned,
    },
    {
      tab: 'initial' as TabType,
      icon: <Inbox size={16} />,
      label: lang === 'ar' ? 'البلاغات الأولية' : 'Initial Reports',
      badge: stats.initial,
    },
    {
      tab: 'forms' as TabType,
      icon: <FileText size={16} />,
      label: lang === 'ar' ? 'مركز الاستمارات' : 'Forms Center',
    },
    {
      tab: 'profile' as TabType,
      icon: <User size={16} />,
      label: lang === 'ar' ? 'الملف الشخصي' : 'Profile',
    },
  ];

  const Header = () => (
    <header className="hero-gradient border-b border-border/20">
      <div className="container mx-auto px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-accent flex items-center justify-center overflow-hidden shrink-0">
            <img src="/Logo.PNG" alt="Logo" className="w-full h-full object-cover" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <h1 className="text-primary-foreground font-bold text-sm sm:text-base">
                {lang === 'ar' ? 'لوحة الباحث الميداني' : 'Field Researcher Dashboard'}
              </h1>

              <Badge
                variant="outline"
                className="text-xs bg-amber-100 text-amber-700 border-amber-200"
              >
                <Shield size={10} className="mr-1" />
                {roleLabel}
              </Badge>
            </div>

            <p className="text-primary-foreground/50 text-xs hidden sm:block truncate">
              {fullName} — {adminUser?.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/"
            className="hidden sm:block text-primary-foreground/70 hover:text-primary-foreground text-sm transition-colors"
          >
            {t('dashboard.publicSite') || (lang === 'ar' ? 'الموقع العام' : 'Public Site')}
          </Link>

          <AdminHeaderActions />

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-primary-foreground/70 hover:text-primary-foreground text-sm transition-colors"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">
              {t('dashboard.logout') || (lang === 'ar' ? 'تسجيل الخروج' : 'Logout')}
            </span>
          </button>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-3">
        <div className="flex gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab)}
              className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === item.tab
                  ? 'bg-primary-foreground/15 text-primary-foreground'
                  : 'text-primary-foreground/60 hover:text-primary-foreground hover:bg-primary-foreground/10'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>

              {item.badge !== undefined && item.badge > 0 && (
                <span className="w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          ))}

          <Link
            to="/"
            className="sm:hidden flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-primary-foreground/60 hover:text-primary-foreground hover:bg-primary-foreground/10 transition-all whitespace-nowrap"
          >
            {lang === 'ar' ? 'الموقع العام' : 'Public Site'}
          </Link>
        </div>
      </div>
    </header>
  );

  const HomeTab = () => (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/90 to-accent/80 p-6 text-primary-foreground relative overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white font-black text-lg backdrop-blur-sm">
              {initials}
            </div>

            <div>
              <p className="text-primary-foreground/70 text-sm">
                {lang === 'ar' ? 'مرحباً،' : 'Welcome,'}
              </p>
              <h2 className="text-xl font-black">{firstName}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30 text-xs px-3 py-1">
              <Shield size={10} className="mr-1" />
              {roleLabel}
            </Badge>

            <Badge className="bg-green-400/30 text-green-100 border-green-400/40 text-xs px-3 py-1">
              <CheckCircle size={10} className="mr-1" />
              {lang === 'ar' ? 'موثّق' : 'Verified'}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            label: lang === 'ar' ? 'تقارير مُسنَدة' : 'Assigned Reports',
            value: stats.assigned,
            color: 'text-primary',
            bg: 'bg-primary/10',
          },
          {
            label: lang === 'ar' ? 'بلاغات أولية' : 'Initial Reports',
            value: stats.initial,
            color: 'text-amber-600',
            bg: 'bg-amber-50 dark:bg-amber-900/20',
          },
          {
            label: lang === 'ar' ? 'مُنجَزة' : 'Completed',
            value: stats.completed,
            color: 'text-green-600',
            bg: 'bg-green-50 dark:bg-green-900/20',
          },
        ].map((stat) => (
          <div key={stat.label} className={`rounded-2xl ${stat.bg} border border-border p-4 text-center`}>
            <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-1 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
          {lang === 'ar' ? 'الإجراءات' : 'Actions'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <ActionCard
            icon={<ClipboardList size={22} />}
            label={lang === 'ar' ? 'التقارير المُسنَدة' : 'Assigned Reports'}
            description={lang === 'ar' ? 'عرض ومعالجة التقارير' : 'View and process reports'}
            badge={stats.assigned}
            onClick={() => setActiveTab('assigned')}
          />

          <ActionCard
            icon={<Inbox size={22} />}
            label={lang === 'ar' ? 'البلاغات الأولية' : 'Initial Reports'}
            description={lang === 'ar' ? 'عرض البلاغات الأولية' : 'View initial reports'}
            badge={stats.initial}
            onClick={() => setActiveTab('initial')}
          />

          <ActionCard
            icon={<FileText size={22} />}
            label={lang === 'ar' ? 'الاستمارات' : 'Forms'}
            description={lang === 'ar' ? 'مركز النماذج' : 'Forms center'}
            onClick={() => setActiveTab('forms')}
          />

          <ActionCard
            icon={<Plus size={22} />}
            label={lang === 'ar' ? 'تقرير جديد' : 'New Report'}
            description={lang === 'ar' ? 'غير متاح حاليًا' : 'Not available yet'}
            accent
            onClick={() => setActiveTab('forms')}
          />

          <div className="sm:col-span-2 lg:col-span-4">
            <ActionCard
              icon={<Map size={22} />}
              label={lang === 'ar' ? 'خريطة الميدان' : 'Field Map'}
              description={lang === 'ar' ? 'عرض مواقع الحوادث' : 'View incident locations'}
              onClick={() => navigate('/map')}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderTab = () => {
    switch (activeTab) {
      case 'assigned':
        return (
          <AssignedReports
            onBack={() => setActiveTab('home')}
            onCountChange={(count) => setStats((prev) => ({ ...prev, assigned: count }))}
          />
        );

      case 'initial':
        return (
          <InitialReports
            onBack={() => setActiveTab('home')}
            onCountChange={(count) => setStats((prev) => ({ ...prev, initial: count }))}
          />
        );

      case 'forms':
        return <FormsCenter onBack={() => setActiveTab('home')} />;

      case 'profile':
        return (
          <ProfileTab
            fullName={fullName}
            firstName={firstName}
            initials={initials}
            handleLogout={handleLogout}
          />
        );

      default:
        return <HomeTab />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 py-6 max-w-6xl">
        {renderTab()}
      </main>
    </div>
  );
};

export default FieldResearcherDashboard;