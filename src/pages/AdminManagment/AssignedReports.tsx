import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  Filter,
  MapPin,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
} from 'lucide-react';

import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import { Badge } from '@/components/ui/badge';

import { API_BASE } from '@/config/api.config';

type ReportStatus = string | number;

interface AssignedReport {
  id: string | number;
  code?: string;
  initialDescription?: string;
  description?: string;
  title?: string;
  locationLat?: string | number;
  locationLng?: string | number;
  cityName?: string;
  cityArabicName?: string;
  cityEnglishName?: string;
  createdAt?: string;
  date?: string;
  status?: ReportStatus;
  statusName?: string;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  error?: {
    message?: string;
  };
  data?:
    | {
        items?: AssignedReport[];
        data?: AssignedReport[];
        reports?: AssignedReport[];
        assignedReports?: AssignedReport[];
      }
    | AssignedReport[];
  items?: AssignedReport[];
  reports?: AssignedReport[];
  assignedReports?: AssignedReport[];
}

interface AssignedReportsProps {
  onBack?: () => void;
  onCountChange?: (count: number) => void;
}

type FilterTab = 'all' | 'pending' | 'under_review' | 'approved';

const getToken = (adminUser: { token?: string } | null | undefined) => {
  return adminUser?.token || localStorage.getItem('token') || localStorage.getItem('adminToken') || '';
};

const getDataArray = (response: ApiResponse): AssignedReport[] => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.reports)) return data.reports;
  if (Array.isArray(data?.assignedReports)) return data.assignedReports;

  return [];
};

const normalizeStatus = (status: ReportStatus | undefined): FilterTab => {
  const value = String(status ?? '').toLowerCase();

  if (value.includes('approve') || value.includes('complete') || value === '2') return 'approved';
  if (value.includes('review') || value.includes('verification') || value === '1') return 'under_review';

  return 'pending';
};

const getStatusConfig = (status: ReportStatus | undefined, lang: string) => {
  const normalized = normalizeStatus(status);

  const configs: Record<FilterTab, { label: string; className: string; icon: React.ReactNode }> = {
    all: {
      label: lang === 'ar' ? 'الكل' : 'All',
      className: 'bg-muted text-muted-foreground border-border',
      icon: <AlertCircle size={10} />,
    },
    approved: {
      label: lang === 'ar' ? 'مكتمل' : 'Completed',
      className:
        'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-700/40',
      icon: <CheckCircle size={10} />,
    },
    under_review: {
      label: lang === 'ar' ? 'قيد التحقق' : 'Under Verification',
      className:
        'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-700/40',
      icon: <Clock size={10} />,
    },
    pending: {
      label: lang === 'ar' ? 'قيد الانتظار' : 'Pending',
      className:
        'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-700/40',
      icon: <AlertCircle size={10} />,
    },
  };

  return configs[normalized];
};

const formatDate = (value?: string) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-GB');
};

const getReportTitle = (report: AssignedReport) => {
  return report.initialDescription || report.description || report.title || 'No description';
};

const getReportLocation = (report: AssignedReport, lang: string) => {
  const city =
    lang === 'ar'
      ? report.cityArabicName || report.cityName || report.cityEnglishName
      : report.cityEnglishName || report.cityName || report.cityArabicName;

  if (city) return city;

  if (report.locationLat && report.locationLng) {
    return `${report.locationLat}, ${report.locationLng}`;
  }

  return lang === 'ar' ? 'غير محدد' : 'Not specified';
};

const AssignedReports = ({ onBack, onCountChange }: AssignedReportsProps) => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();

  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const [reports, setReports] = useState<AssignedReport[]>([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAssignedReports = async () => {
  const token = getToken(adminUser);

  try {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();

    if (search.trim()) {
      params.set('Search', search.trim());
    }

    const queryString = params.toString();

    const url = `${API_BASE}/InitialIncidentReport/MyAssigned${
      queryString ? `?${queryString}` : ''
    }`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const text = await response.text();

    let json: ApiResponse;

    try {
      json = JSON.parse(text);
    } catch {
      console.log('Backend returned non-JSON:', text);
      throw new Error(
        lang === 'ar'
          ? 'الطلب لم يصل للباك بشكل صحيح. تأكدي من إعدادات proxy'
          : 'Request did not reach backend correctly. Check proxy config'
      );
    }

    if (!response.ok || json?.success === false) {
      throw new Error(
        json?.error?.message ||
          json?.message ||
          (lang === 'ar'
            ? 'فشل تحميل التقارير المُسنَدة'
            : 'Failed to load assigned reports')
      );
    }

    const items = getDataArray(json);
    setReports(items);
    onCountChange?.(items.length);
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : lang === 'ar'
          ? 'حدث خطأ غير متوقع'
          : 'Unexpected error';

    setError(message);
    setReports([]);
    onCountChange?.(0);
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchAssignedReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    return {
      all: reports.length,
      pending: reports.filter((r) => normalizeStatus(r.status ?? r.statusName) === 'pending').length,
      under_review: reports.filter((r) => normalizeStatus(r.status ?? r.statusName) === 'under_review').length,
      approved: reports.filter((r) => normalizeStatus(r.status ?? r.statusName) === 'approved').length,
    };
  }, [reports]);

  const filterTabs = [
    {
      key: 'all',
      label: lang === 'ar' ? `الكل (${counts.all})` : `All (${counts.all})`,
    },
    {
      key: 'pending',
      label: lang === 'ar' ? `قيد الانتظار (${counts.pending})` : `Pending (${counts.pending})`,
    },
    {
      key: 'under_review',
      label: lang === 'ar' ? `قيد التحقق (${counts.under_review})` : `Under Verification (${counts.under_review})`,
    },
    {
      key: 'approved',
      label: lang === 'ar' ? `مكتمل (${counts.approved})` : `Completed (${counts.approved})`,
    },
  ] satisfies { key: FilterTab; label: string }[];

  const visibleFilterTabs = filterTabs.filter(
    (tab) => tab.key === 'all' || counts[tab.key] > 0 || activeFilter === tab.key
  );

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const text = `${getReportTitle(report)} ${getReportLocation(report, lang)} ${report.id} ${
        report.code ?? ''
      }`.toLowerCase();

      const matchesSearch = !search.trim() || text.includes(search.trim().toLowerCase());
      const matchesFilter =
        activeFilter === 'all' || normalizeStatus(report.status ?? report.statusName) === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [reports, search, activeFilter, lang]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <button onClick={onBack} className="p-2 rounded-xl bg-muted hover:bg-muted/80 transition-colors">
                <BackArrow size={16} />
              </button>
            )}

            <div>
              <h2 className="text-lg font-black text-foreground">
                {lang === 'ar' ? 'التقارير المُسنَدة' : 'Assigned Reports'}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {lang === 'ar'
                  ? 'التقارير المعينة للباحث الحالي'
                  : 'Reports assigned to the current researcher'}
              </p>
            </div>
          </div>

          <button
            onClick={fetchAssignedReports}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-bold hover:bg-accent/90 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 size={14} className="animate-spin" />
                {lang === 'ar' ? 'جاري التحميل' : 'Loading'}
              </span>
            ) : (
              lang === 'ar' ? 'تحديث' : 'Refresh'
            )}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3">
          <div className="relative w-full lg:flex-1">
            <Search
              size={15}
              className={`absolute top-1/2 -translate-y-1/2 text-muted-foreground ${
                lang === 'ar' ? 'right-3' : 'left-3'
              }`}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') fetchAssignedReports();
              }}
              placeholder={lang === 'ar' ? 'بحث بالكود أو الموقع...' : 'Search by ID or location...'}
              className={`w-full py-2.5 rounded-xl border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 transition-shadow ${
                lang === 'ar' ? 'pr-10 pl-3' : 'pl-10 pr-3'
              }`}
            />
          </div>

          <button
            onClick={fetchAssignedReports}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-muted text-muted-foreground hover:text-foreground text-xs font-bold transition-colors"
          >
            <Filter size={14} />
            {lang === 'ar' ? 'بحث' : 'Search'}
          </button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {visibleFilterTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                activeFilter === tab.key
                  ? 'bg-accent text-accent-foreground shadow-sm'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive p-4 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-12 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 size={34} className="animate-spin mb-3" />
          <p className="text-sm">{lang === 'ar' ? 'جاري تحميل التقارير...' : 'Loading reports...'}</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card text-center py-12 text-muted-foreground">
          <Search size={36} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">{lang === 'ar' ? 'لا توجد تقارير مُسنَدة' : 'No assigned reports found'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filteredReports.map((report) => {
            const statusConfig = getStatusConfig(report.status ?? report.statusName, lang);

            return (
              <div
                key={report.id}
                className="rounded-2xl border border-border bg-card p-4 hover:shadow-md hover:border-accent/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-muted-foreground">
                      {report.code || `#${report.id}`}
                    </span>

                    <Badge
                      variant="outline"
                      className={`text-[10px] px-2 py-0.5 flex items-center gap-1 ${statusConfig.className}`}
                    >
                      {statusConfig.icon}
                      {statusConfig.label}
                    </Badge>
                  </div>

                  <span className="text-[11px] text-muted-foreground shrink-0">
                    {formatDate(report.createdAt || report.date)}
                  </span>
                </div>

                <p className="text-sm text-foreground leading-relaxed line-clamp-3 mb-3">
                  {getReportTitle(report)}
                </p>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
                    <MapPin size={12} className="text-accent shrink-0" />
                    <span className="truncate">{getReportLocation(report, lang)}</span>
                  </div>

                  <button
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 text-accent text-xs font-semibold hover:bg-accent/20 transition-colors shrink-0"
                    onClick={() => {}}
                  >
                    <Eye size={11} />
                    {lang === 'ar' ? 'معالجة' : 'Process'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AssignedReports;