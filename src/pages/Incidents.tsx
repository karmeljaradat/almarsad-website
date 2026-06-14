import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, Filter, Search, ArrowLeft, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import PublicLayout from '@/components/PublicLayout';
import PageHero from '@/components/PageHero';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';

const BASE_URL = '';
const PAGE_SIZE = 12;

interface NewsItem {
  id: number;
  title: string;
  summary: string;
  publishDate: string;
  imageUrl: string;
  cityId: number;
}

const mapItem = (raw: Record<string, unknown>): NewsItem => ({
  id: Number(raw.id ?? 0),
  title: String(raw.title ?? ''),
  summary: String(raw.summary ?? ''),
  publishDate: String(raw.publishDate ?? ''),
  imageUrl: String(raw.imageUrl ?? raw.image ?? ''),
  cityId: Number(raw.cityId ?? 0),
});

const Incidents = () => {
  const { t, lang } = useLanguage();
  const { adminUser } = useAuth();
  const token = adminUser?.token ?? '';
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [cities, setCities] = useState<{ id: number; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchNews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        Page: String(page),
        PageSize: String(PAGE_SIZE),
      });
      if (search.trim()) params.set('Search', search.trim());
      if (selectedCity) params.set('CityId', selectedCity);

      const res = await fetch(`${BASE_URL}/api/NewsItem/Website?${params}`);
      if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }
      const json = await res.json();
      const items = json?.data?.items ?? [];
      const pagination = json?.data?.pagination ?? {};
      setNews(items.map((i: Record<string, unknown>) => mapItem(i)));
      setTotal(Number(pagination.totalItems ?? items.length));
      setTotalPages(Math.max(1, Math.ceil(Number(pagination.totalItems ?? items.length) / PAGE_SIZE)));
    } catch {
      setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedCity, lang]);

  useEffect(() => { fetchNews(); }, [fetchNews]);

  // Fetch cities — use API if logged in, otherwise build from news
  useEffect(() => {
    if (token) {
      fetch(`${BASE_URL}/api/City`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(res => res.ok ? res.json() : null)
        .then(json => {
          const items = json?.data ?? [];
          if (Array.isArray(items)) {
            setCities(items.map((c: Record<string, unknown>) => ({
              id: Number(c.id ?? c.Id ?? 0),
              name: String(
                lang === 'ar'
                  ? (c.arabicName ?? c.ArabicName ?? c.name ?? '')
                  : (c.englishName ?? c.EnglishName ?? c.name ?? '')
              ),
            })));
          }
        })
        .catch(() => {});
    } else if (news.length > 0) {
      // Fallback: build from loaded news
      const unique = Array.from(new Set(news.map(n => n.cityId))).filter(id => id > 0);
      setCities(unique.map(id => ({
        id,
        name: lang === 'ar' ? `مدينة ${id}` : `City ${id}`,
      })));
    }
  }, [token, news, lang]);

  // Reset to page 1 whenever committed search changes
  useEffect(() => { setPage(1); }, [search]);

  const commitSearch = () => {
    setSearch(searchInput.trim());
    setPage(1);
  };

  return (
    <PublicLayout>
      <PageHero
        title={t('incidents.title')}
        subtitle={t('incidents.subtitle')}
        badge={lang === 'ar' ? `${total} خبر موثق` : `${total} documented news`}
      />

      <section className="py-12 -mt-10 relative z-10">
        <div className="container mx-auto px-4">

          {/* Filter bar */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-xl mb-10">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="absolute top-1/2 -translate-y-1/2 start-3.5 text-muted-foreground" size={16} />
                <input
                  type="text"
                  placeholder={t('incidents.search')}
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && commitSearch()}
                  className="w-full ps-10 pe-14 py-2.5 rounded-2xl border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 transition-shadow"
                />
                <button
                  onClick={commitSearch}
                  className="absolute top-1/2 -translate-y-1/2 end-2 px-2.5 py-1 rounded-xl bg-accent text-accent-foreground text-xs font-bold hover:brightness-110 transition-all"
                >
                  {lang === 'ar' ? 'بحث' : 'Go'}
                </button>
              </div>
              {search && (
                <button
                  onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }}
                  className="px-4 py-2.5 rounded-2xl text-sm font-semibold bg-muted text-muted-foreground hover:bg-muted/70 transition-all flex items-center gap-1.5"
                >
                  <RefreshCw size={13} />
                  {lang === 'ar' ? 'مسح' : 'Clear'}
                </button>
              )}
              {/* City filter */}
              {cities.length > 0 && (
                <select
                  value={selectedCity}
                  onChange={e => { setSelectedCity(e.target.value); setPage(1); }}
                  className="px-4 py-2.5 rounded-2xl border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40"
                >
                  <option value="">{lang === 'ar' ? 'كل المدن' : 'All Cities'}</option>
                  {cities.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="text-center py-10 text-destructive text-sm">{error}</div>
          )}

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <div key={i} className="rounded-3xl border border-border bg-card overflow-hidden animate-pulse">
                  <div className="aspect-[16/10] bg-muted" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : news.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {news.map((item, i) => (
                <Link
                  key={item.id}
                  to={`/incidents/${item.id}`}
                  className="group overflow-hidden rounded-3xl border border-border bg-card hover:shadow-2xl hover:-translate-y-1 transition-all duration-500"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="relative overflow-hidden aspect-[16/10]">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-muted flex items-center justify-center">
                        <Filter size={24} className="text-muted-foreground opacity-30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <span
                      className="absolute bottom-3 start-3 text-xs px-3 py-1.5 rounded-full font-bold backdrop-blur-sm"
                      style={{ background: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}
                    >
                      {lang === 'ar' ? 'خبر' : 'News'}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <MapPin size={12} className="text-accent" />
                        {cities.find(c => c.id === item.cityId)?.name ?? (lang === 'ar' ? `مدينة ${item.cityId}` : `City ${item.cityId}`)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {item.publishDate
                          ? new Date(item.publishDate).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')
                          : '—'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-2 group-hover:text-accent transition-colors duration-300 line-clamp-1 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{item.summary}</p>
                    <div className="mt-4 flex items-center gap-1.5 text-accent text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all duration-300">
                      {lang === 'ar' ? 'عرض التفاصيل' : 'View Details'}
                      <ArrowIcon size={13} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-28">
              <div className="w-16 h-16 rounded-3xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Filter size={24} className="text-muted-foreground opacity-50" />
              </div>
              <p className="text-lg font-medium text-muted-foreground">{t('incidents.noResults')}</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && !loading && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-4 py-2 rounded-2xl border border-border bg-card text-sm font-semibold disabled:opacity-40 hover:border-accent/40 transition-all"
              >
                {lang === 'ar' ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              </button>
              <span className="text-sm text-muted-foreground">
                {lang === 'ar' ? `${page} / ${totalPages}` : `${page} / ${totalPages}`}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-4 py-2 rounded-2xl border border-border bg-card text-sm font-semibold disabled:opacity-40 hover:border-accent/40 transition-all"
              >
                {lang === 'ar' ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
              </button>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};

export default Incidents;