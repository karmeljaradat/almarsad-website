import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, ArrowLeft, MapPin, Calendar, FileText, Loader2 } from 'lucide-react';
import PublicLayout from '@/components/PublicLayout';
import { useLanguage } from '@/i18n/LanguageContext';

const BASE_URL = '';

const areaClassLabel = (v?: number, ar = true) => {
  const map: Record<number, [string, string]> = { 0: ['A', 'A'], 1: ['B', 'B'], 2: ['C', 'C'] };
  return v !== undefined ? (ar ? `منطقة ${map[v]?.[0] ?? v}` : `Area ${map[v]?.[1] ?? v}`) : null;
};

const areaTypeLabel = (v?: number, ar = true) => {
  const arMap: Record<number, string> = { 0: 'أخرى', 1: 'سكنية', 2: 'زراعية', 3: 'طبية', 4: 'تعليمية', 5: 'بنية تحتية', 6: 'دينية' };
  const enMap: Record<number, string> = { 0: 'Other', 1: 'Residential', 2: 'Agricultural', 3: 'Medical', 4: 'Educational', 5: 'Infrastructure', 6: 'Religious' };
  return v !== undefined ? (ar ? arMap[v] : enMap[v]) ?? null : null;
};

interface NewsDetail {
  id: number;
  title: string;
  summary: string;
  body: string;
  imageUrl: string;
  publishDate: string;
  writingDate: string;
  writtenByName?: string;
  incidentLocation?: {
    incidentId: number;
    areaName: string;
    areaClass?: number;
    areaType?: number;
    locationDescription?: string;
    locationLat: number;
    locationLng: number;
    cityId: number;
    dateOfOccurrence: string;
  };
}

const IncidentDetail = () => {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const [news, setNews] = useState<NewsDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);

    fetch(`${BASE_URL}/api/NewsItem/Website/${id}`)
      .then(async res => {
        if (res.status === 404) { setNotFound(true); return; }
        if (!res.ok) { setNotFound(true); return; }
        const json = await res.json();
        const d = json?.data ?? json;
        if (d?.id) setNews(d);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center py-40">
          <Loader2 size={32} className="animate-spin text-accent" />
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !news) {
    return (
      <PublicLayout>
        <div className="container mx-auto px-4 py-32 text-center">
          <div className="w-16 h-16 rounded-3xl bg-muted flex items-center justify-center mx-auto mb-5">
            <FileText size={24} className="text-muted-foreground opacity-40" />
          </div>
          <p className="text-xl font-bold text-foreground mb-2">{t('detail.notFound')}</p>
          <Link to="/incidents" className="text-sm text-accent hover:underline">
            {t('detail.backLink')}
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      {/* Hero image */}
      <div className="relative h-72 md:h-[480px] overflow-hidden">
        {news.imageUrl ? (
          <img src={news.imageUrl} alt={news.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-muted" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-black/20" />

        <div className="absolute top-5 start-5">
          <span
            className="text-xs px-3 py-1.5 rounded-full font-bold backdrop-blur-sm"
            style={{ background: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}
          >
            {lang === 'ar' ? 'خبر' : 'News'}
          </span>
        </div>
      </div>

      <section className="py-10 -mt-28 relative z-10">
        <div className="container mx-auto px-4 max-w-3xl">

          <Link
            to="/incidents"
            className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white mb-8 transition-colors group"
          >
            <BackArrow size={15} className="group-hover:-translate-x-1 rtl:group-hover:translate-x-1 transition-transform" />
            {t('detail.backToList')}
          </Link>

          <article className="rounded-3xl border border-border bg-card p-8 md:p-10 shadow-2xl">

            {/* Meta */}
            <div className="flex flex-wrap gap-2.5 mb-7">
              {news.incidentLocation && (
                <span className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-accent/10 text-accent font-bold">
                  <MapPin size={12} />
                  {news.incidentLocation.areaName}
                </span>
              )}
              <span className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground font-medium">
                <Calendar size={12} />
                {news.publishDate
                  ? new Date(news.publishDate).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')
                  : news.writingDate
                    ? new Date(news.writingDate).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')
                    : '—'}
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-foreground mb-6 leading-tight">
              {news.title}
            </h1>

            <div className="w-16 h-1 rounded-full mb-7" style={{ background: 'hsl(var(--accent))' }} />

            {/* Summary */}
            <p className="text-foreground/80 leading-loose text-base md:text-lg mb-6 font-medium">
              {news.summary}
            </p>

            {/* Body */}
            {news.body && (
              <div
                className="text-foreground/75 leading-loose text-base prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: news.body }}
              />
            )}

            {/* Incident location info */}
            {news.incidentLocation && (
              <div className="mt-10 pt-6 border-t border-border space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">
                  {t('detail.location')}
                </h3>

                {/* Date of occurrence */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar size={14} className="text-accent shrink-0" />
                  <span className="font-medium">{lang === 'ar' ? 'تاريخ الحادثة:' : 'Incident Date:'}</span>
                  {new Date(news.incidentLocation.dateOfOccurrence).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </div>

                {/* Area name */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin size={14} className="text-accent shrink-0" />
                  <span className="font-medium">{lang === 'ar' ? 'المنطقة:' : 'Area:'}</span>
                  {news.incidentLocation.areaName}
                </div>

                {/* Area class & type */}
                {(news.incidentLocation.areaClass !== undefined || news.incidentLocation.areaType !== undefined) && (
                  <div className="flex flex-wrap gap-2">
                    {news.incidentLocation.areaClass !== undefined && (
                      <span className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground font-medium">
                        {areaClassLabel(news.incidentLocation.areaClass, lang === 'ar')}
                      </span>
                    )}
                    {news.incidentLocation.areaType !== undefined && (
                      <span className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground font-medium">
                        {areaTypeLabel(news.incidentLocation.areaType, lang === 'ar')}
                      </span>
                    )}
                  </div>
                )}

                {/* Location description */}
                {news.incidentLocation.locationDescription && (
                  <p className="text-sm text-muted-foreground">
                    {news.incidentLocation.locationDescription}
                  </p>
                )}

                {/* Coordinates */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin size={14} className="text-accent shrink-0" />
                  {t('detail.lat')}: {news.incidentLocation.locationLat}
                  &nbsp;·&nbsp;
                  {t('detail.lng')}: {news.incidentLocation.locationLng}
                </div>
              </div>
            )}

            {/* Author */}
            {news.writtenByName && (
              <div className="mt-6 pt-6 border-t border-border flex items-center gap-2 text-sm text-muted-foreground">
                <FileText size={14} className="text-accent shrink-0" />
                {lang === 'ar' ? 'كتبه: ' : 'Written by: '}{news.writtenByName}
              </div>
            )}
          </article>
        </div>
      </section>
    </PublicLayout>
  );
};

export default IncidentDetail;