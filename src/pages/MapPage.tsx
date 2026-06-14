import { useEffect, useRef, useState, useCallback } from 'react';
import PublicLayout from '@/components/PublicLayout';
import PageHero from '@/components/PageHero';
import { useLanguage } from '@/i18n/LanguageContext';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Eye, Loader2, RefreshCw } from 'lucide-react';

const BASE_URL = '';

interface MapPoint {
  newsId: number;
  title: string;
  cityId: number;
  publishDate: string;
  locationLat: number;
  locationLng: number;
}

const MapPage = () => {
  const { t, lang } = useLanguage();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);

  const [points, setPoints] = useState<MapPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPoints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch all pages
      let page = 1;
      let all: MapPoint[] = [];
      while (true) {
        const res = await fetch(`${BASE_URL}/api/NewsItem/Website/Map?Page=${page}&PageSize=50`);
        if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل بيانات الخريطة' : 'Failed to load map data'); break; }
        const json = await res.json();
        const items: MapPoint[] = (json?.data?.items ?? []).map((i: Record<string, unknown>) => ({
          newsId: Number(i.newsId ?? i.id ?? 0),
          title: String(i.title ?? ''),
          cityId: Number(i.cityId ?? 0),
          publishDate: String(i.publishDate ?? ''),
          locationLat: Number(i.locationLat ?? 0),
          locationLng: Number(i.locationLng ?? 0),
        }));
        all = [...all, ...items];
        const total = json?.data?.pagination?.totalItems ?? 0;
        if (all.length >= total || items.length === 0) break;
        page++;
        if (page > 20) break;
      }
      // Only filter out points with both 0,0 (invalid coords)
      setPoints(all.filter(p => !(p.locationLat === 0 && p.locationLng === 0)));
    } catch {
      setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => { fetchPoints(); }, [fetchPoints]);

  // Init map
  useEffect(() => {
    if (!mapRef.current) return;
    if (!mapInstance.current) {
      mapInstance.current = L.map(mapRef.current).setView([31.5, 34.8], 8);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(mapInstance.current);
      markersLayer.current = L.layerGroup().addTo(mapInstance.current);
    }
  }, []);

  // Update markers when points change
  useEffect(() => {
    if (!mapInstance.current || !markersLayer.current) return;
    markersLayer.current.clearLayers();

    points.forEach(p => {
      L.circleMarker([p.locationLat, p.locationLng], {
        radius: 10,
        fillColor: 'hsl(var(--accent, #e74c3c))',
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8,
      })
        .addTo(markersLayer.current!)
        .bindPopup(`
          <div style="direction:${lang === 'ar' ? 'rtl' : 'ltr'};font-family:Cairo,sans-serif;text-align:${lang === 'ar' ? 'right' : 'left'};min-width:180px">
            <strong style="font-size:13px">${p.title}</strong><br/>
            <small style="color:#888">${p.publishDate ? new Date(p.publishDate).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US') : ''}</small><br/>
            <a href="/incidents/${p.newsId}" style="color:#e74c3c;font-size:12px;text-decoration:none">
              ${lang === 'ar' ? 'عرض التفاصيل ←' : '→ View details'}
            </a>
          </div>
        `);
    });
  }, [points, lang]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  return (
    <PublicLayout>
      <PageHero
        icon={MapPin}
        title={t('map.title')}
        subtitle={t('map.subtitle')}
        badge={loading
          ? (lang === 'ar' ? 'جاري التحميل...' : 'Loading...')
          : (lang === 'ar' ? `${points.length} حادثة على الخريطة` : `${points.length} incidents on map`)}
      />

      <section className="py-12 -mt-10 relative z-10">
        <div className="container mx-auto px-4">

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            <div className="rounded-3xl border border-border bg-card p-5 text-center shadow-sm">
              <p className="text-2xl font-black text-foreground">
                {loading ? <Loader2 size={20} className="animate-spin mx-auto" /> : points.length}
              </p>
              <p className="text-xs text-muted-foreground font-medium mt-1">
                {lang === 'ar' ? 'حادثة معروضة' : 'Shown incidents'}
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 text-center shadow-sm">
              <p className="text-2xl font-black text-foreground">
                {loading ? '...' : new Set(points.map(p => p.cityId)).size}
              </p>
              <p className="text-xs text-muted-foreground font-medium mt-1">
                {lang === 'ar' ? 'مدينة' : 'Cities'}
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 text-center shadow-sm col-span-2 md:col-span-1 flex items-center justify-center gap-2">
              <button
                onClick={fetchPoints}
                disabled={loading}
                className="flex items-center gap-2 text-sm font-semibold text-accent hover:text-accent/80 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                {lang === 'ar' ? 'تحديث' : 'Refresh'}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive p-4 text-sm mb-6">
              {error}
            </div>
          )}

          {/* Map */}
          <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xl mb-6 relative" style={{ height: 560 }}>
            {loading && (
              <div className="absolute inset-0 bg-card/80 backdrop-blur-sm z-10 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <Loader2 size={32} className="animate-spin text-accent" />
                  <p className="text-sm">{lang === 'ar' ? 'جاري تحميل الخريطة...' : 'Loading map...'}</p>
                </div>
              </div>
            )}
            <div ref={mapRef} className="w-full h-full" />
          </div>

          {/* Legend */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
              <Eye size={14} className="text-accent" />
              {lang === 'ar' ? 'دليل الخريطة' : 'Map Legend'}
            </h3>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                className="w-4 h-4 rounded-full shrink-0 border-2 border-white shadow-sm"
                style={{ backgroundColor: '#e74c3c' }}
              />
              <span className="font-medium">
                {lang === 'ar' ? 'أخبار موثقة — اضغط على الدائرة لعرض التفاصيل' : 'Documented news — click a circle to view details'}
              </span>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default MapPage;