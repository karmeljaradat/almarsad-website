import { useState, useEffect, useCallback } from 'react';
import useDebounce from '@/hooks/useDebounce';
import {
  Activity, RefreshCw, AlertCircle,
  ChevronLeft, ChevronRight, X, Filter,
  User, FileWarning, Hash,
  Phone, Mail, Building2, Shield, Tag, Calendar,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import AdminLayout from '@/components/AdminLayout';

const BASE_URL = '';
const PAGE_SIZE = 20;

interface ActivityItem {
  id: number;
  description: string;
  creationDate: string;
  type: number;
  madeById?: string;
  incidentId?: number;
}

interface UserDetail {
  id: string;
  firstName: string;
  secondName?: string;
  thirdName?: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  userName?: string;
  role: string;
  cityId?: number;
  birthDate?: string;
  accountStatus?: number | string;
}

//  Extract ids from description text 
const extractIds = (description: string): { userId: string | null; incidentId: string | null } => {
  // Extract user id — first UUID-like or guid pattern after "with id"
  const userMatch = description.match(/User with id\s+'([^']+)'/i)
    ?? description.match(/(?:Researcher|Member|Manager) with id\s+'([^']+)'/i);

  // Extract incident id — covers "incident with id 'X'", "for incident with id 'X'", "incident with id 'X'"
  const incidentMatch = description.match(/incident with id\s+'?(\d+)'?/i)
    ?? description.match(/report with id\s+'?(\d+)'?/i);

  return {
    userId: userMatch?.[1] ?? null,
    incidentId: incidentMatch?.[1] ?? null,
  };
};

//  Translate description 

//  Smart Config — لون ثابت لكل نوع بناءً على الـ type فقط
const TYPE_CONFIG: Record<number, { key: string; labelAr: string; labelEn: string; color: string; bg: string; dot: string }> = {
  1: { key: 'add',        labelAr: 'إضافة',      labelEn: 'Add',            color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700/40',  dot: 'bg-green-500'  },
  2: { key: 'delete',     labelAr: 'حذف',         labelEn: 'Delete',         color: 'text-red-600',   bg: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700/40',          dot: 'bg-red-500'    },
  3: { key: 'update',     labelAr: 'تحديث',       labelEn: 'Update',         color: 'text-blue-600',  bg: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700/40',      dot: 'bg-blue-500'   },
  4: { key: 'req_change', labelAr: 'طلب تعديل',  labelEn: 'Change Request', color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700/40',  dot: 'bg-amber-500'  },
};

const getSmartConfig = (_description: string, type: number, lang: string) => {
  const cfg = TYPE_CONFIG[type];
  if (cfg) return { key: cfg.key, label: lang === 'ar' ? cfg.labelAr : cfg.labelEn, color: cfg.color, bg: cfg.bg, dot: cfg.dot };
  return { key: 'other', label: lang === 'ar' ? 'أخرى' : 'Other', color: 'text-muted-foreground', bg: 'bg-muted/40 border-border', dot: 'bg-muted-foreground' };
};

const formatDateTime = (dateStr: string, lang: string) => {
  try {
    return new Date(dateStr).toLocaleString(lang === 'ar' ? 'ar-PS' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch { return dateStr; }
};

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; } catch { return null; }
};

// User Detail Dialog
const UserDetailDialog = ({ userId, token, lang, onClose, getCityName }: {
  userId: string | null;
  token: string | undefined;
  lang: string;
  onClose: () => void;
  getCityName: (id: number) => string;
}) => {
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    setUser(null);
    fetch(`${BASE_URL}/api/User/Profile/${userId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async res => {
        if (res.status === 404) { setError(lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'); return; }
        if (res.status === 403) { setError(lang === 'ar' ? 'ليس لديك صلاحية لعرض هذا المستخدم' : 'Access denied'); return; }
        if (res.status === 401) { setError(lang === 'ar' ? 'انتهت الجلسة' : 'Session expired'); return; }
        if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }
        const json = await safeJson(res);
        const d = json?.data ?? json;
        if (d?.id) setUser(d);
        else setError(lang === 'ar' ? 'لم يتم العثور على المستخدم' : 'User not found');
      })
      .catch(() => setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error'))
      .finally(() => setLoading(false));
  }, [userId, token, lang]);

  return (
    <Dialog open={!!userId} onOpenChange={onClose}>
      <DialogContent className="max-w-md" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User size={18} className="text-primary" />
            {lang === 'ar' ? 'بيانات المستخدم' : 'User Information'}
          </DialogTitle>
          <DialogDescription className="font-mono text-xs break-all">{userId}</DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-10 gap-2 text-muted-foreground">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</span>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 text-destructive text-sm">
            <AlertCircle size={14} /> {error}
          </div>
        )}
        {user && (
          <div className="space-y-3">
            {/* Name */}
            <div className="glass-card p-4 flex items-start gap-3">
              <User size={16} className="text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}</p>
                <p className="font-bold text-foreground">
                  {[user.firstName, user.secondName, user.thirdName, user.lastName].filter(Boolean).join(' ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Email */}
              <div className="glass-card p-3 flex items-start gap-2">
                <Mail size={13} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'الإيميل' : 'Email'}</p>
                  <p className="text-xs text-foreground break-all">{user.email}</p>
                </div>
              </div>

              {/* Phone */}
              <div className="glass-card p-3 flex items-start gap-2">
                <Phone size={13} className="text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'الهاتف' : 'Phone'}</p>
                  <p className="text-xs text-foreground">{user.phoneNumber ?? '—'}</p>
                </div>
              </div>

              {/* City */}
              <div className="glass-card p-3 flex items-start gap-2">
                <Building2 size={13} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'المدينة' : 'City'}</p>
                  <p className="text-xs text-foreground">{user.cityId ? getCityName(user.cityId) : '—'}</p>
                </div>
              </div>

              {/* Username */}
              {user.userName && (
                <div className="glass-card p-3 flex items-start gap-2">
                  <User size={13} className="text-primary mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'اسم المستخدم' : 'Username'}</p>
                    <p className="text-xs text-foreground break-all">{user.userName}</p>
                  </div>
                </div>
              )}

              {/* Birthdate */}
              {user.birthDate && (
                <div className="glass-card p-3 flex items-start gap-2">
                  <Calendar size={13} className="text-rose-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'تاريخ الميلاد' : 'Birthdate'}</p>
                    <p className="text-xs text-foreground">
                      {new Date(user.birthDate).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              )}

              {/* Account Status */}
              <div className="glass-card p-3 flex items-start gap-2">
                <Shield size={13} className="text-purple-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'حالة الحساب' : 'Account Status'}</p>
                  {(() => {
                    const s = user.accountStatus;
                    const isActive = s === 0 || s === 'Active' || s === 'ACTIVE' || s === 'active';
                    return (
                      <Badge variant="outline" className={`text-xs ${isActive ? 'text-green-600 border-green-300' : 'text-red-600 border-red-300'}`}>
                        {isActive ? (lang === 'ar' ? 'نشط' : 'Active') : (lang === 'ar' ? 'غير نشط' : 'Inactive')}
                      </Badge>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* User ID */}
            <div className="glass-card p-3 flex items-start gap-2">
              <Hash size={13} className="text-muted-foreground mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground mb-0.5">{lang === 'ar' ? 'معرّف المستخدم' : 'User ID'}</p>
                <p className="text-xs font-mono text-foreground break-all">{user.id}</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button variant="outline" size="sm" onClick={onClose}>{lang === 'ar' ? 'إغلاق' : 'Close'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Incident Detail Dialog 
const IncidentDetailDialog = ({ incidentId, lang, onClose }: { incidentId: string | null; lang: string; onClose: () => void }) => {
  return (
    <Dialog open={!!incidentId} onOpenChange={onClose}>
      <DialogContent className="max-w-sm" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileWarning size={18} className="text-amber-500" />
            {lang === 'ar' ? 'تفاصيل الحادثة' : 'Incident Details'}
          </DialogTitle>
          <DialogDescription>
            {lang === 'ar' ? `رقم الحادثة: #${incidentId}` : `Incident ID: #${incidentId}`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-border">
          <Hash size={16} className="text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-bold text-foreground">
              {lang === 'ar' ? `حادثة رقم ${incidentId}` : `Incident #${incidentId}`}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {lang === 'ar'
                ? 'لعرض التفاصيل الكاملة افتح صفحة الموافقة النهائية'
                : 'To view full details, open the Final Approval page'}
            </p>
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <Button variant="outline" size="sm" onClick={onClose}>
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

//  Main Component 
const ActivitiesMonitor = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const token = adminUser?.token;

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 600);

  // Cities cache
  const [cities, setCities] = useState<{ id: number; arabicName: string; englishName: string }[]>([]);

  const getCityName = (cityId: number) => {
    const city = cities.find(c => c.id === cityId);
    if (!city) return String(cityId);
    return lang === 'ar' ? city.arabicName : city.englishName;
  };

  // Dialogs
  const [openUserId, setOpenUserId] = useState<string | null>(null);
  const [openIncidentId, setOpenIncidentId] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    if (debouncedSearch !== '' && !debouncedSearch.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      if (filterType !== 'all') params.set('ActivityType', filterType);
      if (debouncedSearch.trim()) params.set('SearchContent', debouncedSearch.trim());

      const res = await fetch(`${BASE_URL}/api/Activity?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل النشاطات' : 'Failed to load activities'); return; }

      const data = json?.data;
      if (data?.items) {
        setActivities(data.items);
        setTotalCount(data.pagination?.totalItems ?? data.items.length);
      } else if (Array.isArray(data)) {
        setActivities(data);
        setTotalCount(data.length);
      }
    } catch {
      setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setLoading(false); }
  }, [page, filterType, debouncedSearch, token, lang]);

  useEffect(() => { fetchActivities(); }, [fetchActivities]);
  useEffect(() => { setPage(1); }, [filterType]);
  useEffect(() => { setPage(1); }, [debouncedSearch]);

  // نقطة 9: إحصائيات من الـ API مباشرة — مش من الصفحة الحالية
  const [apiStats, setApiStats] = useState<Record<number, number>>({});
  const [statsLoading, setStatsLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Activity/Stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (res.ok && json?.data) {
        const d = json.data;
        setApiStats({
          1: d.incidentCreatedCount  ?? 0,
          2: d.incidentDeletedCount  ?? 0,
          3: d.incidentUpdatedCount  ?? 0,
          4: d.requestChangeCount    ?? 0,
        });
      }
    } finally {
      setStatsLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  // Cities cache
  useEffect(() => {
    fetch('/api/City', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(json => { const items = json?.data ?? []; if (Array.isArray(items)) setCities(items); })
      .catch(() => {});
  }, [token]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const statCards = ([1, 3, 2, 4] as const).map(t => ({
    type: t,
    label: lang === 'ar' ? TYPE_CONFIG[t].labelAr : TYPE_CONFIG[t].labelEn,
    color: TYPE_CONFIG[t].color,
    bg:    TYPE_CONFIG[t].bg,
    dot:   TYPE_CONFIG[t].dot,
  }));

  return (
    <AdminLayout title={lang === 'ar' ? 'مراقبة النشاطات' : 'Activities Monitor'}>

      {/* نقطة 9: Stats Cards — من الـ API مباشرة */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {statCards.map(s => (
          <div key={s.type} className={`glass-card p-4 flex items-center gap-3 border ${s.bg}`}>
            <div className={`w-2 h-2 rounded-full ${s.dot}`} />
            <Activity size={16} className={s.color} />
            <div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={`text-xl font-bold ${s.color}`}>
                {statsLoading ? '...' : (apiStats[s.type] ?? 0)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-muted-foreground" />
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-48" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue /></SelectTrigger>
            <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              <SelectItem value="all">{lang === 'ar' ? 'كل النشاطات' : 'All Activities'}</SelectItem>
              <SelectItem value="1">{lang === 'ar' ? 'إضافة' : 'Add'}</SelectItem>
              <SelectItem value="2">{lang === 'ar' ? 'حذف' : 'Delete'}</SelectItem>
              <SelectItem value="3">{lang === 'ar' ? 'تحديث' : 'Update'}</SelectItem>
              <SelectItem value="4">{lang === 'ar' ? 'طلب تعديل' : 'Change Request'}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-xs">
          <input
            type="text" value={searchInput}
            onChange={e => {
              const val = e.target.value;
              if (val !== '' && val.trimStart() === '') return;
              setSearchInput(val);
            }}
            onKeyDown={e => e.key === 'Enter' && fetchActivities()}
            placeholder={lang === 'ar' ? 'بحث...' : 'Search...'}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right"
          />
          {searchInput && (
            <button onClick={() => { setSearchInput(''); setPage(1); }} className="text-muted-foreground hover:text-foreground">
              <X size={14} />
            </button>
          )}
        </div>

        <Button variant="outline" size="sm" onClick={fetchActivities} className="gap-1">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </Button>

        <span className="text-sm text-muted-foreground ms-auto">
          {lang === 'ar' ? `إجمالي: ${totalCount}` : `Total: ${totalCount}`}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm mb-4">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Activities List */}
      <div className="space-y-2">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass-card p-4 flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-muted animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-muted animate-pulse rounded w-3/4" />
                <div className="h-3 bg-muted animate-pulse rounded w-1/3" />
              </div>
            </div>
          ))
        ) : activities.length === 0 ? (
          <div className="glass-card p-10 text-center text-muted-foreground">
            <Activity size={32} className="mx-auto mb-2 opacity-30" />
            <p>{lang === 'ar' ? 'لا توجد نشاطات' : 'No activities found'}</p>
          </div>
        ) : (
          activities.map(activity => {
            const config = getSmartConfig(activity.description, activity.type, lang);
            const displayText = activity.description;
            const { userId, incidentId } = extractIds(activity.description);
            const effectiveUserId = activity.madeById ?? userId;
            const effectiveIncidentId = activity.incidentId ? String(activity.incidentId) : incidentId;

            return (
              <div key={activity.id} className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${config.bg}`}>
                {/* Dot */}
                <div className="mt-1.5 flex-shrink-0">
                  <div className={`w-2 h-2 rounded-full ${config.dot}`} />
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0 text-right">
                  <p className="text-sm font-medium text-foreground leading-relaxed">{displayText}</p>
                  <div className="flex items-center gap-2 justify-end mt-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">{formatDateTime(activity.creationDate, lang)}</span>
                    <Badge variant="outline" className={`text-xs ${config.color}`}>{config.label}</Badge>

                    {/* User Button */}
                    {effectiveUserId && (
                      <button
                        onClick={() => setOpenUserId(effectiveUserId)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-xs font-medium transition-colors"
                      >
                        <User size={11} />
                        {lang === 'ar' ? 'عرض بيانات المستخدم' : 'View User Details'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || loading}>
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm text-muted-foreground px-2">
            {lang === 'ar' ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || loading}>
            <ChevronRight size={16} />
          </Button>
        </div>
      )}

      {/* Dialogs */}
      <UserDetailDialog
        userId={openUserId}
        token={token}
        lang={lang}
        onClose={() => setOpenUserId(null)}
        getCityName={getCityName}
      />
      <IncidentDetailDialog
        incidentId={openIncidentId}
        lang={lang}
        onClose={() => setOpenIncidentId(null)}
      />

    </AdminLayout>
  );
};

export default ActivitiesMonitor;