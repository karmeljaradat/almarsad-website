import { useState, useEffect } from 'react';
import PublicLayout from '@/components/PublicLayout';
import PageHero from '@/components/PageHero';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts';
import {
  BarChart3, PieChart as PieIcon, TrendingUp, FileText,
  Loader2, Calendar, RefreshCw, ChevronLeft, ChevronRight,
  MapPin, Clock,
} from 'lucide-react';

const BASE_URL = '';

const COLORS = [
  '#e74c3c', '#3498db', '#e67e22', '#9b59b6',
  '#f39c12', '#2ecc71', '#1abc9c', '#c0392b',
  '#16a085', '#8e44ad', '#2980b9', '#d35400',
];

interface PublicStats {
  totalIncidents: number;
  regionsAffected: number;
  reportsThisMonth: number;
  pendingReview: number;
}

interface MonthEntry {
  year: number;
  month: number;
  count: number;
}

interface YearEntry {
  year: number;
  count: number;
}

interface CityEntry {
  cityId: number;
  arabicName: string;
  englishName: string;
  count: number;
}

interface AnalyticsData {
  byMonth: MonthEntry[];
  byYear: YearEntry[];
  byCity: CityEntry[];
}

interface ListItem {
  key: string;
  label: string;
  count: number;
  fill?: string;
}

// ─── Browsable Card ───────────────────────────────────────────────────────────

const BrowsableList = ({
  items, title, icon, lang,
}: {
  items: ListItem[];
  title: string;
  icon: React.ReactNode;
  lang: string;
}) => {
  const [idx, setIdx] = useState(0);
  const item = items[idx];
  const max = Math.max(...items.map(i => i.count), 1);
  if (!items.length) return null;

  return (
    <div className="rounded-3xl border border-border bg-card p-6 hover:shadow-xl transition-shadow duration-300 flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center">{icon}</div>
        <h3 className="font-black text-foreground text-sm">{title}</h3>
        <span className="ms-auto text-xs text-muted-foreground">{idx + 1} / {items.length}</span>
      </div>

      {item && (
        <div className="flex flex-col gap-2">
          {idx === 0 && (
            <span className="self-start text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/15 text-accent">
              {lang === 'ar' ? '🏆 الأعلى' : '🏆 Top'}
            </span>
          )}
          <div className="flex items-end justify-between gap-2">
            <span className="text-2xl font-black text-foreground">{item.label}</span>
            <span className="text-3xl font-black" style={{ color: item.fill ?? 'hsl(var(--accent))' }}>
              {item.count}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(item.count / max) * 100}%`,
                background: item.fill ?? 'hsl(var(--accent))',
              }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          onClick={() => setIdx(i => Math.max(0, i - 1))}
          disabled={idx === 0}
          className="w-8 h-8 rounded-xl border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-all"
        >
          {lang === 'ar' ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        <div className="flex items-center gap-1 flex-1 justify-center overflow-hidden">
          {items.slice(0, Math.min(items.length, 7)).map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`rounded-full transition-all duration-200 ${
                i === idx ? 'w-5 h-2 bg-accent' : 'w-2 h-2 bg-muted-foreground/30 hover:bg-muted-foreground/60'
              }`}
            />
          ))}
          {items.length > 7 && <span className="text-xs text-muted-foreground ms-1">…</span>}
        </div>

        <button
          onClick={() => setIdx(i => Math.min(items.length - 1, i + 1))}
          disabled={idx === items.length - 1}
          className="w-8 h-8 rounded-xl border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-all"
        >
          {lang === 'ar' ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────

const Analytics = () => {
  const { t, lang } = useLanguage();
  const { adminUser } = useAuth();
  const isAr = lang === 'ar';

  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const publicRes = await fetch(`${BASE_URL}/api/Stats/Public`);
      if (publicRes.ok) {
        const json = await publicRes.json();
        const d = json?.data ?? {};
        // /api/Stats/Public returns: totalCount, publishedCount, pendingPublicationCount, lockedUnpublishedCount
        setPublicStats({
          totalIncidents:   Number(d.totalCount             ?? d.totalIncidents   ?? 0),
          regionsAffected:  Number(d.regionsAffected        ?? 0),
          reportsThisMonth: Number(d.publishedCount         ?? d.reportsThisMonth ?? 0),
          pendingReview:    Number(d.pendingPublicationCount ?? d.pendingReview    ?? 0),
        });
      }
      if (adminUser?.token && adminUser?.role === 'manager') {
        const analyticsRes = await fetch(`${BASE_URL}/api/Stats/Analytics`, {
          headers: { Authorization: `Bearer ${adminUser.token}` },
        });
        if (analyticsRes.ok) {
          const json = await analyticsRes.json();
          setAnalytics(json?.data ?? null);
        }
      }
    } catch {
      setError(isAr ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [lang, adminUser?.token]);

  // sorted by count desc → for browsable cards
  const monthsSorted: ListItem[] = analytics?.byMonth
    ? [...analytics.byMonth]
        .sort((a, b) => b.count - a.count)
        .map((entry, i) => {
          const date = new Date(entry.year, entry.month - 1);
          return {
            key: `${entry.year}-${entry.month}`,
            label: date.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { month: 'long', year: 'numeric' }),
            count: entry.count,
            fill: COLORS[i % COLORS.length],
          };
        })
    : [];

  const yearsSorted: ListItem[] = analytics?.byYear
    ? [...analytics.byYear]
        .sort((a, b) => b.count - a.count)
        .map((entry, i) => ({
          key: String(entry.year),
          label: String(entry.year),
          count: entry.count,
          fill: COLORS[i % COLORS.length],
        }))
    : [];

  const citiesSorted: ListItem[] = analytics?.byCity
    ? [...analytics.byCity]
        .sort((a, b) => b.count - a.count)
        .map((entry, i) => ({
          key: String(entry.cityId),
          label: isAr ? entry.arabicName : entry.englishName,
          count: entry.count,
          fill: COLORS[i % COLORS.length],
        }))
    : [];

  // chronological → for charts
  const monthChartData = analytics?.byMonth
    ? [...analytics.byMonth]
        .sort((a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month)
        .map(entry => {
          const date = new Date(entry.year, entry.month - 1);
          return {
            key: `${entry.year}-${entry.month}`,
            label: date.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { month: 'short', year: '2-digit' }),
            count: entry.count,
          };
        })
    : [];

  const yearChartData = [...yearsSorted].sort((a, b) => Number(a.key) - Number(b.key));
  const cityChartData = citiesSorted.slice(0, 8);

  const tooltipStyle = {
    borderRadius: 12,
    border: '1px solid hsl(var(--border))',
    fontFamily: 'Cairo, sans-serif',
    background: 'hsl(var(--card))',
    color: 'hsl(var(--foreground))',
    fontSize: 13,
  };

  const tooltipLabelStyle = {
    color: 'hsl(var(--foreground))',
  };

  const tooltipItemStyle = {
    color: 'hsl(var(--foreground))',
  };

  const summaryCards = [
    { icon: FileText, label: isAr ? 'إجمالي الحوادث' : 'Total Incidents', value: publicStats?.totalIncidents ?? 0, color: 'bg-accent/10 text-accent' },
    { icon: MapPin, label: isAr ? 'المناطق المتأثرة' : 'Regions Affected', value: publicStats?.regionsAffected ?? 0, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
    { icon: Calendar, label: isAr ? 'تقارير هذا الشهر' : 'Reports This Month', value: publicStats?.reportsThisMonth ?? 0, color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' },
    { icon: Clock, label: isAr ? 'قيد المراجعة' : 'Pending Review', value: publicStats?.pendingReview ?? 0, color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' },
  ];

  return (
    <PublicLayout>
      <PageHero
        icon={BarChart3}
        title={t('analytics.title')}
        subtitle={t('analytics.subtitle')}
        badge={
          loading
            ? (isAr ? 'جاري التحميل...' : 'Loading...')
            : publicStats
              ? (isAr ? `${publicStats.totalIncidents} حادثة موثقة` : `${publicStats.totalIncidents} documented incidents`)
              : undefined
        }
      />

      <section className="py-12 -mt-10 relative z-10">
        <div className="container mx-auto px-4">

          {loading && (
            <div className="flex items-center justify-center py-32">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <Loader2 size={32} className="animate-spin text-accent" />
                <p className="text-sm">{isAr ? 'جاري تحميل البيانات...' : 'Loading data...'}</p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="text-center py-20">
              <p className="text-destructive mb-4">{error}</p>
              <button onClick={loadData} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm hover:bg-muted transition-colors">
                <RefreshCw size={14} />{isAr ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          )}

          {!loading && !error && (
            <>
              {/* Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {summaryCards.map((card, i) => (
                  <div key={i} className="rounded-3xl border border-border bg-card p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-500">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${card.color}`}>
                      <card.icon size={18} />
                    </div>
                    <p className="text-3xl font-black text-foreground">{card.value}</p>
                    <p className="text-xs text-muted-foreground font-medium mt-1">{card.label}</p>
                  </div>
                ))}
              </div>

              {/* Browsable cards */}
              {analytics && (monthsSorted.length > 0 || yearsSorted.length > 0 || citiesSorted.length > 0) && (
                <>
                  <div className="flex items-center gap-2.5 mb-5">
                    <div className="w-1 h-5 rounded-full bg-accent" />
                    <h2 className="font-black text-foreground">{isAr ? 'استعراض الإحصائيات' : 'Browse Statistics'}</h2>
                    <span className="text-xs text-muted-foreground">{isAr ? 'مرتبة من الأعلى للأدنى' : 'sorted highest first'}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
                    {monthsSorted.length > 0 && (
                      <BrowsableList items={monthsSorted} title={isAr ? 'الأشهر الأكثر نشاطاً' : 'Most Active Months'} icon={<Calendar size={15} className="text-accent" />} lang={lang} />
                    )}
                    {yearsSorted.length > 0 && (
                      <BrowsableList items={yearsSorted} title={isAr ? 'توزيع حسب السنة' : 'Distribution by Year'} icon={<TrendingUp size={15} className="text-accent" />} lang={lang} />
                    )}
                    {citiesSorted.length > 0 && (
                      <BrowsableList items={citiesSorted} title={isAr ? 'المدن الأكثر نشاطاً' : 'Most Active Cities'} icon={<MapPin size={15} className="text-accent" />} lang={lang} />
                    )}
                  </div>
                </>
              )}

              {/* Charts */}
              {analytics && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {monthChartData.length > 0 && (
                    <div className="lg:col-span-2 rounded-3xl border border-border bg-card p-7 hover:shadow-xl transition-shadow">
                      <div className="flex items-center gap-2.5 mb-6">
                        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center"><TrendingUp size={15} className="text-accent" /></div>
                        <h3 className="font-black text-foreground">{t('analytics.byTime')}</h3>
                      </div>
                      <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={monthChartData}>
                          <defs>
                            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                          <Tooltip
                            contentStyle={tooltipStyle}
                            labelStyle={tooltipLabelStyle}
                            itemStyle={tooltipItemStyle}
                          />
                          <Area type="monotone" dataKey="count" name={isAr ? 'عدد الحوادث' : 'Incidents'} stroke="hsl(var(--accent))" strokeWidth={2.5} fill="url(#areaGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {cityChartData.length > 0 && (
                    <div className="rounded-3xl border border-border bg-card p-7 hover:shadow-xl transition-shadow">
                      <div className="flex items-center gap-2.5 mb-6">
                        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center"><PieIcon size={15} className="text-accent" /></div>
                        <h3 className="font-black text-foreground">{isAr ? 'توزيع حسب المدينة' : 'Distribution by City'}</h3>
                      </div>
                      <ResponsiveContainer width="100%" height={260}>
                        <PieChart>
                          <Pie data={cityChartData} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={95} innerRadius={45} paddingAngle={3}>
                            {cityChartData.map((entry, i) => <Cell key={i} fill={entry.fill ?? COLORS[i % COLORS.length]} stroke="none" />)}
                          </Pie>
                          <Tooltip
                            contentStyle={tooltipStyle}
                            labelStyle={tooltipLabelStyle}
                            itemStyle={tooltipItemStyle}
                          />
                          <Legend formatter={v => <span style={{ fontSize: 12, color: 'hsl(var(--foreground))' }}>{v}</span>} iconType="circle" iconSize={10} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {yearChartData.length > 1 && (
                    <div className="rounded-3xl border border-border bg-card p-7 hover:shadow-xl transition-shadow">
                      <div className="flex items-center gap-2.5 mb-6">
                        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center"><BarChart3 size={15} className="text-accent" /></div>
                        <h3 className="font-black text-foreground">{isAr ? 'توزيع حسب السنة' : 'Incidents by Year'}</h3>
                      </div>
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={yearChartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="label" tick={{ fontSize: 13, fill: 'hsl(var(--muted-foreground))' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                          <Tooltip
                            contentStyle={tooltipStyle}
                            labelStyle={tooltipLabelStyle}
                            itemStyle={tooltipItemStyle}
                            formatter={v => [v, isAr ? 'عدد الحوادث' : 'Incidents']}
                          />
                          <Bar dataKey="count" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}

              {!analytics && (
                <div className="rounded-3xl border border-border bg-card p-10 text-center text-muted-foreground mt-4">
                  <BarChart3 size={36} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">{isAr ? 'إحصائيات التحليل المفصّلة متاحة للمديرين فقط' : 'Detailed analytics are available to managers only'}</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};

export default Analytics;