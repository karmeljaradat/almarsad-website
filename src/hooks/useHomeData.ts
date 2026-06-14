import { useState, useEffect } from 'react';

const BASE_URL = '';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiStats {
  totalIncidents: number;
  regionsAffected: number;
  reportsThisMonth: number;
  pendingReview: number;
  approvedIncidents?: number;
  rejectedReports?: number;
}

export interface ApiIncident {
  id: number;
  title: string;
  summary: string;
  type: string;
  typeLabel: { ar: string; en: string };
  region: string;
  regionLabel: { ar: string; en: string };
  locationLat: number;
  locationLng: number;
  date: string;
  status: string;
  image?: string;
  cityId?: number;
  publishDate?: string;
  incidentCode?: string;
  createdAt?: string;
}

export interface ApiNewsItem {
  id: number;
  title: string;
  summary: string;
  publishDate: string;
  image: string | null;
  imageUrl?: string;
  cityId?: number;
  isPublished?: boolean;
}

export interface HomeData {
  stats: ApiStats | null;
  latestIncidents: ApiIncident[];
  latestNews: ApiNewsItem[];
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

const mapNewsToIncident = (item: Record<string, unknown>): ApiIncident => {
  const cityAr = String(item.cityArabicName ?? item.cityName ?? item.cityId ?? '');
  const cityEn = String(item.cityEnglishName ?? item.cityName ?? item.cityId ?? '');
  return {
    id: Number(item.id ?? 0),
    title: String(item.title ?? ''),
    summary: String(item.summary ?? ''),
    type: 'News',
    typeLabel: { ar: 'خبر', en: 'News' },
    region: String(item.cityId ?? ''),
    regionLabel: { ar: cityAr, en: cityEn },
    locationLat: 0,
    locationLng: 0,
    date: String(item.publishDate ?? ''),
    status: 'approved',
    image: String(item.imageUrl ?? item.image ?? ''),
    cityId: item.cityId ? Number(item.cityId) : undefined,
    publishDate: String(item.publishDate ?? ''),
  };
};

const mapNewsItem = (item: Record<string, unknown>): ApiNewsItem => ({
  id: Number(item.id ?? 0),
  title: String(item.title ?? ''),
  summary: String(item.summary ?? ''),
  publishDate: String(item.publishDate ?? ''),
  image: String(item.imageUrl ?? item.image ?? ''),
  imageUrl: String(item.imageUrl ?? ''),
  cityId: item.cityId ? Number(item.cityId) : undefined,
  isPublished: true,
});

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface UseHomeDataOptions {
  violationsLimit?: number;
  newsLimit?: number;
}

export const useHomeData = (
  options: UseHomeDataOptions = {},
  _lang: 'ar' | 'en' = 'ar',
  enabled = true,
) => {
  const { violationsLimit = 4, newsLimit = 3 } = options;

  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const maxLimit = Math.max(violationsLimit, newsLimit);

        const [statsRes, newsRes] = await Promise.allSettled([
          fetch(`${BASE_URL}/api/Stats/Public`),
          fetch(`${BASE_URL}/api/NewsItem/Website?Page=1&PageSize=${maxLimit}`),
        ]);

        // ── Stats from /api/Stats/Public ───────────────────────────────────────
        let stats: ApiStats = {
          totalIncidents: 0,
          regionsAffected: 0,
          reportsThisMonth: 0,
          pendingReview: 0,
        };
        if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
          const json = await statsRes.value.json();
          const d = json?.data ?? {};
          stats = {
            // /api/Stats/Public returns: totalCount, publishedCount, pendingPublicationCount, lockedUnpublishedCount
            totalIncidents:   Number(d.totalCount             ?? d.totalIncidents   ?? 0),
            regionsAffected:  Number(d.regionsAffected        ?? 0),
            reportsThisMonth: Number(d.publishedCount         ?? d.reportsThisMonth ?? 0),
            pendingReview:    Number(d.pendingPublicationCount ?? d.pendingReview    ?? 0),
          };
        }

        // ── News items — single fetch, sliced for each section ─────────────────
        let allItems: Record<string, unknown>[] = [];
        if (newsRes.status === 'fulfilled' && newsRes.value.ok) {
          const json = await newsRes.value.json();
          allItems = json?.data?.items ?? [];
        }

        const latestNews: ApiNewsItem[] = allItems
          .slice(0, newsLimit)
          .map((i) => mapNewsItem(i));

        const latestIncidents: ApiIncident[] = allItems
          .slice(0, violationsLimit)
          .map((i) => mapNewsToIncident(i));

        setData({ stats, latestIncidents, latestNews });
      } catch {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [enabled, violationsLimit, newsLimit]);

  return { data, loading, error };
};