import { useState, useEffect, useCallback } from 'react';
import {
  Brain, ChevronLeft, ChevronRight, AlertCircle,
  Loader2, RefreshCw, Search, X, Code2, FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import AdminLayout from '@/components/AdminLayout';

const BASE_URL = '';
const PAGE_SIZE = 10;

interface Incident {
  id: number;
  detailedDescription: string;
  areaName: string;
  dateOfOccurrence: string;
  cityId: number;
  sensitivityScore: number;
  aiClassification?: string;
  documentationConsent: boolean;
  publicationConsent: boolean;
}

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; }
  catch { return null; }
};

const formatDate = (d: string, lang: string) => {
  try { return new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return d; }
};

const JsonViewer = ({ value, lang }: { value: string; lang: string }) => {
  const [viewRaw, setViewRaw] = useState(false);

  let parsed: unknown = null;
  let isJson = false;
  try { parsed = JSON.parse(value); isJson = true; } catch { /* plain text */ }

  if (!isJson) {
    return (
      <p className="text-sm bg-muted/30 rounded-lg p-3 leading-relaxed whitespace-pre-wrap break-words">
        {value}
      </p>
    );
  }

  const renderValue = (val: unknown, depth = 0): React.ReactNode => {
    if (val === null) return <span className="text-muted-foreground italic">null</span>;
    if (typeof val === 'boolean')
      return <span className={val ? 'text-green-600 font-medium' : 'text-destructive font-medium'}>{String(val)}</span>;
    if (typeof val === 'number')
      return <span className="text-blue-600 dark:text-blue-400 font-mono">{val}</span>;
    if (typeof val === 'string')
      return <span className="text-amber-700 dark:text-amber-400">"{val}"</span>;
    if (Array.isArray(val))
      return (
        <div className={depth > 0 ? 'ms-4 mt-1 space-y-1' : 'space-y-1'}>
          {val.length === 0
            ? <span className="text-muted-foreground">[]</span>
            : val.map((item, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <span className="text-muted-foreground text-xs mt-1 shrink-0 select-none">▸</span>
                <div className="min-w-0 flex-1">{renderValue(item, depth + 1)}</div>
              </div>
            ))}
        </div>
      );
    if (typeof val === 'object')
      return (
        <div className={depth > 0 ? 'ms-4 mt-1 space-y-1.5' : 'space-y-1.5'}>
          {Object.entries(val as Record<string, unknown>).map(([k, v]) => (
            <div key={k} className="flex items-start gap-2">
              <span className="text-primary font-semibold text-xs shrink-0 mt-0.5 min-w-fit">{k}:</span>
              <div className="min-w-0 flex-1 text-xs">{renderValue(v, depth + 1)}</div>
            </div>
          ))}
        </div>
      );
    return <span className="text-xs">{String(val)}</span>;
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Code2 size={11} />
          {lang === 'ar' ? 'تصنيف JSON' : 'JSON Classification'}
        </span>
        <button
          onClick={() => setViewRaw(v => !v)}
          className="text-xs text-primary hover:underline"
        >
          {viewRaw ? (lang === 'ar' ? 'عرض منسَّق' : 'Formatted') : (lang === 'ar' ? 'عرض خام' : 'Raw')}
        </button>
      </div>

      {viewRaw ? (
        <pre className="bg-muted/30 rounded-lg p-3 text-xs font-mono overflow-auto max-h-64 border border-border whitespace-pre-wrap break-all">
          {JSON.stringify(parsed, null, 2)}
        </pre>
      ) : (
        <div className="bg-muted/30 rounded-lg p-3 text-xs overflow-auto max-h-64 border border-border">
          {renderValue(parsed)}
        </div>
      )}
    </div>
  );
};

// Incident Card 
const IncidentCard = ({ incident, lang, expanded, onToggle }: {
  incident: Incident;
  lang: string;
  expanded: boolean;
  onToggle: () => void;
}) => {
  const hasAI = !!incident.aiClassification?.trim();

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <button
        className="w-full flex items-start gap-3 p-4 hover:bg-muted/20 transition-colors text-start"
        onClick={onToggle}
      >
        <div className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${hasAI ? 'bg-accent/15 text-accent' : 'bg-muted text-muted-foreground'}`}>
          <Brain size={15} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-mono text-muted-foreground">#{incident.id}</span>
            <Badge variant="outline" className={`text-xs ${hasAI ? 'bg-accent/10 text-accent border-accent/20' : 'bg-muted text-muted-foreground'}`}>
              {hasAI ? (lang === 'ar' ? '✓ يوجد تصنيف' : '✓ Classified') : (lang === 'ar' ? 'لا يوجد تصنيف' : 'No Classification')}
            </Badge>
            <Badge variant="outline" className={`text-xs ${
              incident.sensitivityScore >= 8 ? 'bg-red-100 text-red-700 border-red-200'
              : incident.sensitivityScore >= 5 ? 'bg-amber-100 text-amber-700 border-amber-200'
              : 'bg-green-100 text-green-700 border-green-200'
            }`}>
              {incident.sensitivityScore}/10
            </Badge>
          </div>
          <p className="text-sm font-medium text-foreground truncate">{incident.detailedDescription}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {incident.areaName} • {formatDate(incident.dateOfOccurrence, lang)}
          </p>
        </div>
        <span className="text-muted-foreground text-xs shrink-0 mt-1">
          {expanded ? '▲' : '▼'}
        </span>
      </button>

      {/* Expanded: AI Classification */}
      {expanded && (
        <div className="border-t border-border p-4">
          {hasAI ? (
            <JsonViewer value={incident.aiClassification!} lang={lang} />
          ) : (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-border text-muted-foreground text-sm">
              <FileText size={14} />
              <span>{lang === 'ar' ? 'لا يوجد تصنيف AI لهذه الحادثة' : 'No AI classification for this incident'}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Main Component 
const AIClassification = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const token = adminUser?.token;

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [filterHasAI, setFilterHasAI] = useState<'all' | 'yes' | 'no'>('all');

  const [statTotal, setStatTotal] = useState(0);
  const [statWithAI, setStatWithAI] = useState(0);

  const fetchIncidents = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      const res = await fetch(`${BASE_URL}/api/Incident?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }
      const data = json?.data;
      if (data?.items) {
        setIncidents(data.items);
        setTotalCount(data.pagination?.totalItems ?? data.items.length);
      } else if (Array.isArray(data)) {
        setIncidents(data);
        setTotalCount(data.length);
      }
    } catch { setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error'); }
    finally { setLoading(false); }
  }, [page, token, lang]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/Incident?Page=1&PageSize=1`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      const total = Number(json?.data?.pagination?.totalItems ?? 0);
      setStatTotal(total);
    } catch { /* ignore */ }
  }, [token]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);
  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { setPage(1); }, [filterHasAI]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const displayed = incidents.filter(i => {
    if (filterHasAI === 'yes') return !!i.aiClassification?.trim();
    if (filterHasAI === 'no') return !i.aiClassification?.trim();
    return true;
  });

  useEffect(() => {
    const withAI = incidents.filter(i => !!i.aiClassification?.trim()).length;
    setStatWithAI(withAI);
  }, [incidents]);

  return (
    <AdminLayout title={lang === 'ar' ? 'تصنيف الذكاء الاصطناعي' : 'AI Classification'}>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="glass-card p-4 flex items-center gap-3">
          <Brain size={20} className="text-accent" />
          <div>
            <p className="text-xl font-bold text-accent">{loading ? '...' : statTotal}</p>
            <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'إجمالي الحوادث' : 'Total Incidents'}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <Brain size={20} className="text-green-600" />
          <div>
            <p className="text-xl font-bold text-green-600">{loading ? '...' : statWithAI}</p>
            <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'مُصنَّفة بالـ AI' : 'AI Classified'}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <Brain size={20} className="text-muted-foreground" />
          <div>
            <p className="text-xl font-bold text-muted-foreground">{loading ? '...' : incidents.length - statWithAI}</p>
            <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'بدون تصنيف' : 'Not Classified'}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        {(['all', 'yes', 'no'] as const).map(f => (
          <button key={f}
            onClick={() => setFilterHasAI(f)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              filterHasAI === f
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
            }`}>
            {f === 'all'
              ? (lang === 'ar' ? 'الكل' : 'All')
              : f === 'yes'
                ? (lang === 'ar' ? 'مُصنَّفة' : 'Classified')
                : (lang === 'ar' ? 'غير مُصنَّفة' : 'Not Classified')}
          </button>
        ))}

        <Button variant="outline" size="sm" onClick={fetchIncidents} className="gap-1 ms-auto">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </Button>
        <span className="text-sm text-muted-foreground">
          {lang === 'ar' ? `إجمالي: ${totalCount}` : `Total: ${totalCount}`}
        </span>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass-card p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-muted animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-muted animate-pulse rounded w-1/4" />
                <div className="h-3 bg-muted animate-pulse rounded w-3/4" />
              </div>
            </div>
          ))
        ) : displayed.length === 0 ? (
          <div className="glass-card p-12 text-center text-muted-foreground">
            <Brain size={32} className="mx-auto mb-2 opacity-30" />
            <p>{lang === 'ar' ? 'لا توجد نتائج' : 'No results found'}</p>
          </div>
        ) : displayed.map(incident => (
          <IncidentCard
            key={incident.id}
            incident={incident}
            lang={lang}
            expanded={expandedId === incident.id}
            onToggle={() => setExpandedId(prev => prev === incident.id ? null : incident.id)}
          />
        ))}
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
    </AdminLayout>
  );
};

export default AIClassification;