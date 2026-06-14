import {
  FileText, CheckCircle, Clock, XCircle,
  Users, Newspaper, BarChart3, MapPin, Scale,
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth, type AdminRole } from '@/auth/AuthContext';
import AdminLayout from '@/components/AdminLayout';
import { API_BASE } from '@/config/api.config';

type UserCountsResponse = {
  data?: {
    fieldResearchersCount?: number;
    adminsCount?: number;
    legalTeamCount?: number;
    managersCount?: number;
    citizensCount?: number;
  };
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { adminUser, hasAdminRole } = useAuth();

  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [citiesCount, setCitiesCount] = useState(0);
  const [countsLoading, setCountsLoading] = useState(false);

  // Manager stats — from GET /api/Incident/Stats
  const [managerStats, setManagerStats] = useState({
    pendingPublicationCount: 0,
    publishedCount: 0,
    lockedUnpublishedCount: 0,
    totalCount: 0,
  });

  // Legal stats — from GET /api/Incident/MyStats
  const [legalStats, setLegalStats] = useState({
    pendingReviewCount: 0,
    underReviewCount: 0,
    reviewedCount: 0,
    sentToManagerCount: 0,
  });

  const [statsLoading, setStatsLoading] = useState(false);

  const authHeaders = adminUser?.token ? { Authorization: `Bearer ${adminUser.token}` } : {};

  // ── Admin: users count + cities count ────────────────────────────────────────
  const fetchCounts = useCallback(async () => {
    if (!hasAdminRole('admin')) { setCountsLoading(false); return; }
    setCountsLoading(true);
    try {
      const [usersRes, citiesRes] = await Promise.allSettled([
        fetch(`${API_BASE}/User/UserCounts`, { headers: authHeaders }),
        fetch(`${API_BASE}/City/Count`, { headers: authHeaders }),
      ]);

      if (usersRes.status === 'fulfilled' && usersRes.value.ok) {
        const json: UserCountsResponse = await usersRes.value.json();
        const d = json.data;
        setActiveUsersCount(
          (d?.fieldResearchersCount ?? 0) + (d?.adminsCount ?? 0) +
          (d?.legalTeamCount ?? 0) + (d?.managersCount ?? 0) + (d?.citizensCount ?? 0)
        );
      }
      if (citiesRes.status === 'fulfilled' && citiesRes.value.ok) {
        const json = await citiesRes.value.json();
        setCitiesCount(typeof json?.data === 'number' ? json.data : json?.data?.count ?? json?.count ?? 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCountsLoading(false);
    }
  }, [adminUser?.token]);

  // ── Manager: GET /api/Incident/Stats ─────────────────────────────────────────
  // ── Legal:   GET /api/Incident/MyStats ───────────────────────────────────────
  const fetchIncidentStats = useCallback(async () => {
    if (!hasAdminRole('manager') && !hasAdminRole('legal')) return;
    setStatsLoading(true);
    try {
      if (hasAdminRole('manager')) {
        const res = await fetch(`${API_BASE}/Incident/Stats`, { headers: authHeaders });
        if (res.ok) {
          const json = await res.json();
          const d = json?.data ?? {};
          setManagerStats({
            pendingPublicationCount: Number(d.pendingPublicationCount ?? 0),
            publishedCount: Number(d.publishedCount ?? 0),
            lockedUnpublishedCount: Number(d.lockedUnpublishedCount ?? 0),
            totalCount: Number(d.totalCount ?? 0),
          });
        }
      } else {
        const res = await fetch(`${API_BASE}/Incident/MyStats`, { headers: authHeaders });
        if (res.ok) {
          const json = await res.json();
          const d = json?.data ?? {};
          setLegalStats({
            pendingReviewCount: Number(d.pendingReviewCount ?? 0),
            underReviewCount: Number(d.underReviewCount ?? 0),
            reviewedCount: Number(d.reviewedCount ?? 0),
            sentToManagerCount: Number(d.sentToManagerCount ?? 0),
          });
        }
      }
    } catch { /* ignore */ }
    finally { setStatsLoading(false); }
  }, [adminUser?.token]);

  useEffect(() => { fetchCounts(); }, [fetchCounts]);
  useEffect(() => { fetchIncidentStats(); }, [fetchIncidentStats]);

  const val = (v: number) => countsLoading ? '...' : v;
  const sval = (v: number) => statsLoading ? '...' : v;

  const adminStatCards = [
    { icon: Users, label: lang === 'ar' ? 'المستخدمون' : 'Users', value: val(activeUsersCount), color: 'bg-primary/10 text-primary' },
    { icon: MapPin, label: lang === 'ar' ? 'المدن' : 'Cities', value: val(citiesCount), color: 'bg-accent/10 text-accent' },
  ];

  const managerStatCards = [
    { icon: Clock,       label: lang === 'ar' ? 'بانتظار النشر'    : 'Pending Publication', value: sval(managerStats.pendingPublicationCount),  color: 'bg-amber-100 text-amber-700' },
    { icon: CheckCircle, label: lang === 'ar' ? 'منشور'            : 'Published',           value: sval(managerStats.publishedCount),            color: 'bg-green-100 text-green-700' },
    { icon: XCircle,     label: lang === 'ar' ? 'مقفل بدون نشر'   : 'Locked Unpublished',  value: sval(managerStats.lockedUnpublishedCount),    color: 'bg-destructive/10 text-destructive' },
    { icon: FileText,    label: lang === 'ar' ? 'الإجمالي'         : 'Total',               value: sval(managerStats.totalCount),                color: 'bg-primary/10 text-primary' },
  ];

  const legalStatCards = [
    { icon: Clock,       label: lang === 'ar' ? 'بانتظار المراجعة' : 'Pending Review',  value: sval(legalStats.pendingReviewCount),   color: 'bg-amber-100 text-amber-700' },
    { icon: FileText,    label: lang === 'ar' ? 'قيد المراجعة'     : 'Under Review',    value: sval(legalStats.underReviewCount),     color: 'bg-blue-100 text-blue-700' },
    { icon: CheckCircle, label: lang === 'ar' ? 'تمت المراجعة'     : 'Reviewed',        value: sval(legalStats.reviewedCount),        color: 'bg-green-100 text-green-700' },
    { icon: Scale,       label: lang === 'ar' ? 'أُرسل للمدير'    : 'Sent to Manager', value: sval(legalStats.sentToManagerCount),   color: 'bg-primary/10 text-primary' },
  ];

  const stats = hasAdminRole('admin') ? adminStatCards
    : hasAdminRole('manager') ? managerStatCards
    : legalStatCards;

  const allMenuItems = [
    { icon: Users,       label: lang === 'ar' ? 'إدارة المستخدمين'         : 'Users Management',        desc: lang === 'ar' ? 'إضافة وتعديل وحذف المستخدمين'          : 'Add, edit and delete users',           path: '/admin/users',         roles: ['admin'] as AdminRole[] },
    { icon: MapPin,      label: lang === 'ar' ? 'إدارة المدن'              : 'City Management',          desc: lang === 'ar' ? 'إضافة وتعديل المدن'                     : 'Add and update cities',                path: '/admin/cities',        roles: ['admin'] as AdminRole[] },
    { icon: Newspaper,   label: lang === 'ar' ? 'إدارة الأخبار'            : 'News Management',          desc: lang === 'ar' ? 'نشر وتعديل وحذف الأخبار'               : 'Publish, edit and delete news',        path: '/admin/news',          roles: ['manager'] as AdminRole[] },
    { icon: CheckCircle, label: lang === 'ar' ? 'موافقة التقارير النهائية' : 'Final Reports Approval',   desc: lang === 'ar' ? 'مراجعة وموافقة التقارير الميدانية'    : 'Review and approve field reports',     path: '/admin/final-reports', roles: ['manager'] as AdminRole[] },
    { icon: CheckCircle, label: lang === 'ar' ? 'مراقبة النشاطات'          : 'Activities Monitor',       desc: lang === 'ar' ? 'مراقبة شغل الفريق القانوني والباحثين' : 'Monitor legal team and researchers',   path: '/admin/activities',    roles: ['manager'] as AdminRole[] },
    { icon: BarChart3,   label: lang === 'ar' ? 'الإحصائيات'              : 'Analytics',                desc: lang === 'ar' ? 'عرض الإحصائيات والتقارير'              : 'View statistics and charts',           path: '/analytics',           roles: ['manager'] as AdminRole[] },
    { icon: Scale,       label: lang === 'ar' ? 'المراجعة القانونية'       : 'Legal Review',             desc: lang === 'ar' ? 'مراجعة وتدقيق التقارير قانونياً'      : 'Legally review and verify reports',    path: '/admin/legal-review',  roles: ['legal'] as AdminRole[] },
    { icon: FileText,    label: lang === 'ar' ? 'إدارة التقارير'           : 'Reports Management',       desc: lang === 'ar' ? 'عرض وتصفية التقارير'                   : 'View and filter reports',              path: '/admin/reports',       roles: ['legal'] as AdminRole[] },
  ];

  const menuItems = allMenuItems.filter(item => hasAdminRole(...item.roles));

  return (
    <AdminLayout title={lang === 'ar' ? 'لوحة التحكم' : 'Dashboard'}>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5 flex items-center gap-4 hover:shadow-lg transition-all duration-300 group">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
              <s.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick access */}
      <div className="mb-5">
        <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4">
          {lang === 'ar' ? 'الوصول السريع' : 'Quick Access'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {menuItems.map((item) => (
            <div
              key={item.path}
              onClick={() => navigate(item.path)}
              className="group flex items-center gap-4 p-5 rounded-2xl border border-border bg-card cursor-pointer hover:shadow-xl hover:border-accent/30 hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-accent-foreground transition-all duration-300">
                <item.icon size={20} className="text-accent group-hover:text-accent-foreground transition-colors" />
              </div>
              <div>
                <h3 className="font-bold text-foreground group-hover:text-accent transition-colors text-sm">
                  {item.label}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;