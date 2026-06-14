import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus, Pencil, Eye, EyeOff,
  Bold, Italic, Underline,
  AlignRight, AlignCenter, AlignLeft,
  List, ListOrdered, Search,
  CalendarDays, Newspaper, Image as ImageIcon,
  X, Loader2, RefreshCw, AlertCircle,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableHeader, TableBody,
  TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import AdminLayout from '@/components/AdminLayout';

const BASE_URL = '';

//  Types 

interface NewsItem {
  id: number;
  title: string;
  summary: string;
  body: string;
  imageUrl: string;
  writingDate: string;
  publishDate: string | null;
  isPublished: boolean;
  incidentId?: number;
}

interface NewsForm {
  title: string;
  summary: string;
  body: string;
  imageUrl: string;
  incidentId: string;
}

const safeJson = async (res: Response): Promise<unknown> => {
  try {
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } catch { return null; }
};

const getRecord = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};

const getString = (r: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) {
    const v = r[k];
    if (typeof v === 'string') return v;
    if (typeof v === 'number') return String(v);
  }
  return '';
};

const mapNewsItem = (raw: unknown): NewsItem => {
  const r = getRecord(raw);
  return {
    id: Number(r.id ?? r.Id ?? 0),
    title: getString(r, ['title', 'Title']),
    summary: getString(r, ['summary', 'Summary']),
    body: getString(r, ['body', 'Body']),
    imageUrl: getString(r, ['imageUrl', 'ImageUrl', 'image']),
    writingDate: getString(r, ['writingDate', 'WritingDate']),
    publishDate: (r.publishDate as string | null) ?? null,
    isPublished: Boolean(r.isPublished ?? r.IsPublished ?? false),
    incidentId: r.incidentId ? Number(r.incidentId) : undefined,
  };
};

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '').trim();

const RichTextEditor = ({
  value, onChange, lang,
}: { value: string; onChange: (v: string) => void; lang: string }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef(value);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
      lastRef.current = value;
    }
  }, [value]);

  const applyFormat = (cmd: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false);
    onChange(editorRef.current?.innerHTML ?? '');
  };

  const handleInput = () => {
    const html = editorRef.current?.innerHTML ?? '';
    if (html !== lastRef.current) { lastRef.current = html; onChange(html); }
  };

  const tools = [
    { cmd: 'bold', Icon: Bold },
    { cmd: 'italic', Icon: Italic },
    { cmd: 'underline', Icon: Underline },
    { cmd: 'justifyRight', Icon: AlignRight },
    { cmd: 'justifyCenter', Icon: AlignCenter },
    { cmd: 'justifyLeft', Icon: AlignLeft },
    { cmd: 'insertUnorderedList', Icon: List },
    { cmd: 'insertOrderedList', Icon: ListOrdered },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2">
        {tools.map(({ cmd, Icon }) => (
          <Button key={cmd} type="button" size="icon" variant="ghost"
            className="h-8 w-8 rounded-xl hover:bg-background"
            onClick={() => applyFormat(cmd)}>
            <Icon size={15} />
          </Button>
        ))}
      </div>
      <div ref={editorRef} contentEditable suppressContentEditableWarning
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-[190px] bg-background p-4 text-sm leading-7 text-foreground outline-none"
        onInput={handleInput} onBlur={handleInput} />
    </div>
  );
};

//  Main Component 

const NewsManagement = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const isAr = lang === 'ar';

  const token = adminUser?.token ?? '';
  const authHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const bearerHeader = token ? { Authorization: `Bearer ${token}` } : {};

  // State 

  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterPublished, setFilterPublished] = useState<'' | 'true' | 'false'>('');
  const [cities, setCities] = useState<{ id: number; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const PAGE_SIZE = 10;
  const [statTotal, setStatTotal] = useState(0);
  const [statPublished, setStatPublished] = useState(0);
  const [statHidden, setStatHidden] = useState(0);
  const [incidentEvidences, setIncidentEvidences] = useState<{ id: number; fileUrl: string }[]>([]);
  const [loadingEvidences, setLoadingEvidences] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [loadingIncident, setLoadingIncident] = useState(false);
  const [incidentInfo, setIncidentInfo] = useState<{ areaName: string; dateOfOccurrence: string } | null>(null);
  const [incidentError, setIncidentError] = useState<string>('');
  const [editDialog, setEditDialog] = useState<NewsItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState<NewsForm>({
    title: '', summary: '', body: '', imageUrl: '', incidentId: '',
  });

  // Fetch news 

  const fetchNews = useCallback(async () => {
    if (searchTerm !== '' && !searchTerm.trim()) return;

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      if (searchTerm.trim()) params.set('Search', searchTerm.trim());
      if (filterCity) params.set('CityId', filterCity);
      if (filterPublished !== '') params.set('IsPublished', filterPublished);

      const res = await fetch(`${BASE_URL}/api/NewsItem/Management?${params}`, { headers: authHeaders });
      const json = await safeJson(res);
      if (!res.ok) { setError(isAr ? 'فشل تحميل الأخبار' : 'Failed to load news'); return; }

      const data = getRecord(getRecord(json).data);
      const items = Array.isArray(data.items) ? data.items : [];
      setNews(items.map(mapNewsItem));

      const total = Number(getRecord(data.pagination).totalItems ?? 0);
      setTotalPages(Math.max(1, Math.ceil(total / PAGE_SIZE)));
    } catch {
      setError(isAr ? 'تعذر الاتصال بالخادم' : 'Server connection failed');
    } finally {
      setLoading(false);
    }
  }, [token, page, searchTerm, filterCity, filterPublished]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/NewsItem/Stats`, { headers: bearerHeader });
      if (!res.ok) return;
      const json = getRecord(await safeJson(res));
      const d = getRecord(json.data ?? {});
      setStatTotal(Number(d.totalCount ?? 0));
      setStatPublished(Number(d.publishedCount ?? 0));
      setStatHidden(Number(d.hiddenCount ?? 0));
    } catch { /* ignore */ }
  }, [token]);

  useEffect(() => { fetchNews(); }, [fetchNews]);
  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { setPage(1); }, [searchTerm]);

  useEffect(() => {
    fetch(`${BASE_URL}/api/City`, { headers: bearerHeader })
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        const items = json?.data ?? [];
        if (Array.isArray(items)) {
          setCities(items.map((c: Record<string, unknown>) => ({
            id: Number(c.id ?? c.Id ?? 0),
            name: String(isAr
              ? (c.arabicName ?? c.ArabicName ?? c.name ?? '')
              : (c.englishName ?? c.EnglishName ?? c.name ?? '')),
          })));
        }
      })
      .catch(() => {});
  }, [token, isAr]);

  const fetchIncidentInfo = async (incidentId: number) => {
    setLoadingIncident(true);
    setIncidentInfo(null);
    setIncidentError('');
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incidentId}`, {
        headers: bearerHeader,
      });
      if (!res.ok) {
        setIncidentError(res.status === 404
          ? (isAr ? 'الحادثة غير موجودة أو غير مصرح بها' : 'Incident not found or not permitted')
          : (isAr ? 'فشل جلب بيانات الحادثة' : 'Failed to fetch incident'));
        return;
      }
      const json = await safeJson(res);
      const found = getRecord(getRecord(json).data ?? {});
      if (found && Object.keys(found).length > 0) {
        const areaName = getString(found, ['areaName', 'AreaName']);
        const dateOfOccurrence = getString(found, ['dateOfOccurrence', 'DateOfOccurrence']);
        const description = getString(found, ['detailedDescription', 'DetailedDescription']);

        setIncidentInfo({ areaName, dateOfOccurrence });

        setForm(prev => ({
          ...prev,
          title: prev.title.trim() ? prev.title : description.slice(0, 100),
          summary: prev.summary.trim() ? prev.summary : (
            areaName && dateOfOccurrence
              ? `${description.slice(0, 120)} — ${areaName}`
              : description.slice(0, 120)
          ),
        }));
      } else {
        setIncidentError(isAr ? 'الحادثة غير موجودة أو غير مصرح بها' : 'Incident not found or not permitted');
      }
    } catch {
      setIncidentError(isAr ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally {
      setLoadingIncident(false);
    }
  };

  const fetchIncidentEvidences = async (incidentId: number) => {
    if (!incidentId) return;
    setLoadingEvidences(true);
    setIncidentEvidences([]);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incidentId}/Evidences?Type=1`, {
        headers: bearerHeader,
      });
      const json = await safeJson(res);
      if (res.ok) {
        const root = getRecord(json);
        const rawList = Array.isArray(root.data) ? root.data : [];
        setIncidentEvidences(
          rawList
            .map((e: unknown) => {
              const r = getRecord(e);
              return {
                id: Number(r.id ?? 0),
                fileUrl: getString(r, ['cloudinaryUrl', 'fileUrl', 'url', 'FileUrl', 'filePath']),
              };
            })
            .filter(e => e.fileUrl)
        );
      }
    } catch { /* ignore */ }
    finally { setLoadingEvidences(false); }
  };

  //  Open dialogs 

  const resetPickerState = () => {
    setIncidentEvidences([]);
    setShowImagePicker(false);
    setIncidentInfo(null);
    setIncidentError('');
  };

  const openNew = () => {
    setForm({ title: '', summary: '', body: '', imageUrl: '', incidentId: '' });
    setFormError('');
    setIsNew(true);
    resetPickerState();
    setEditDialog({} as NewsItem);
  };

  const openEdit = async (item: NewsItem) => {
    setFormError('');
    setIsNew(false);
    resetPickerState();
    setEditDialog(item);
    try {
      const res = await fetch(`${BASE_URL}/api/NewsItem/Management/${item.id}`, { headers: authHeaders });
      const json = await safeJson(res);
      const root = getRecord(json as Record<string, unknown>);
      const full = res.ok ? getRecord(root.data ?? json) : null;
      const incLoc = getRecord(full?.incidentLocation as unknown ?? {});
      const incId = Number(incLoc.incidentId ?? item.incidentId ?? 0);
      setForm({
        title: full ? getString(full, ['title']) : item.title,
        summary: full ? getString(full, ['summary']) : item.summary,
        body: full ? getString(full, ['body', 'Body']) : '',
        imageUrl: full ? getString(full, ['imageUrl', 'ImageUrl']) : item.imageUrl,
        incidentId: incId ? String(incId) : '',
      });
      if (incId) fetchIncidentEvidences(incId);
    } catch {
      setForm({ title: item.title, summary: item.summary, body: '', imageUrl: item.imageUrl,
        incidentId: item.incidentId ? String(item.incidentId) : '' });
    }
  };

  //  Save 

  const handleSave = async () => {
    if (!form.title.trim()) { setFormError(isAr ? 'العنوان مطلوب' : 'Title is required'); return; }
    if (!form.summary.trim()) { setFormError(isAr ? 'الملخص مطلوب' : 'Summary is required'); return; }
    if (!stripHtml(form.body)) { setFormError(isAr ? 'المحتوى مطلوب' : 'Body is required'); return; }
    if (!form.imageUrl.trim()) { setFormError(isAr ? 'صورة الخبر مطلوبة' : 'Image is required'); return; }
    if (isNew && !form.incidentId.trim()) { setFormError(isAr ? 'رقم الحادثة مطلوب' : 'Incident ID is required'); return; }

    setSaving(true);
    setFormError('');
    try {
      const body = {
        title: form.title,
        summary: form.summary,
        body: form.body,
        imageUrl: form.imageUrl,
        ...(isNew ? { incidentId: Number(form.incidentId) } : {}),
      };
      const url = isNew
        ? `${BASE_URL}/api/NewsItem/Management`
        : `${BASE_URL}/api/NewsItem/Management/${editDialog!.id}`;
      const res = await fetch(url, { method: isNew ? 'POST' : 'PUT', headers: authHeaders, body: JSON.stringify(body) });
      const json = await safeJson(res);
      if (!res.ok) {
        const root = getRecord(json);
        const err = getRecord(root.error);
        setFormError(getString(err, ['message']) || getString(root, ['message']) || (isAr ? 'فشل الحفظ' : 'Save failed'));
        return;
      }
      setEditDialog(null);
      fetchNews();
      fetchStats();
    } catch {
      setFormError(isAr ? 'تعذر الاتصال بالخادم' : 'Server connection failed');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Publish/Unpublish 

  const toggleVisibility = async (item: NewsItem) => {
    if (togglingId) return;
    setTogglingId(item.id);
    const endpoint = item.isPublished ? 'Unpublish' : 'Publish';
    try {
      const res = await fetch(`${BASE_URL}/api/NewsItem/Management/${item.id}/${endpoint}`,
        { method: 'PATCH', headers: bearerHeader });
      if (res.ok) {
        setNews(prev => prev.map(n => n.id === item.id ? { ...n, isPublished: !n.isPublished } : n));
        fetchStats();
      }
    } catch { /* ignore */ }
    finally { setTogglingId(null); }
  };

  return (
    <AdminLayout title={isAr ? 'إدارة الأخبار' : 'News Management'}>
      <div className="space-y-6">

        <div className="grid gap-4 md:grid-cols-3">
          {[
            { label: isAr ? 'إجمالي الأخبار' : 'Total News', value: statTotal, Icon: Newspaper, color: 'bg-primary/10 text-primary' },
            { label: isAr ? 'الأخبار المنشورة' : 'Published', value: statPublished, Icon: Eye, color: 'bg-green-500/10 text-green-600' },
            { label: isAr ? 'الأخبار المخفية' : 'Hidden', value: statHidden, Icon: EyeOff, color: 'bg-muted text-muted-foreground' },
          ].map(({ label, value, Icon, color }) => (
            <div key={label} className="rounded-2xl border border-border bg-background p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-2 text-3xl font-bold text-foreground">
                    {loading ? <Loader2 size={20} className="animate-spin inline" /> : value}
                  </p>
                </div>
                <div className={`rounded-2xl p-3 ${color}`}><Icon size={24} /></div>
              </div>
            </div>
          ))}
        </div>

        {/* Search + Filters + Add */}
        <div className="rounded-2xl border border-border bg-background p-4 shadow-sm space-y-3">
          <div className="flex gap-2 items-center">
            <div className="relative flex-1">
              <Search size={17} className="absolute top-1/2 -translate-y-1/2 text-muted-foreground rtl:right-3 ltr:left-3" />
              <Input value={searchInput}
                onChange={e => {
                  setSearchInput(e.target.value);
                  if (e.target.value === '') { setSearchTerm(''); setPage(1); }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') { setSearchTerm(searchInput.trim()); setPage(1); }
                }}
                placeholder={isAr ? 'ابحث عن خبر...' : 'Search news...'}
                className="h-11 rounded-xl bg-muted/40 rtl:pr-10 ltr:pl-10" />
            </div>
            <Button variant="outline" size="sm" onClick={() => { setPage(1); fetchNews(); }} className="h-11 rounded-xl px-3">
              <RefreshCw size={14} />
            </Button>
            <Button onClick={openNew} className="h-11 gap-2 rounded-xl px-5 ms-auto">
              <Plus size={17} /> {isAr ? 'إضافة خبر' : 'Add News'}
            </Button>
          </div>

          <div className="flex gap-2 flex-wrap items-center">
            <select value={filterPublished}
              onChange={e => { setFilterPublished(e.target.value as '' | 'true' | 'false'); setPage(1); }}
              className="h-10 px-3 rounded-xl border border-input bg-muted/40 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 min-w-[130px]">
              <option value="">{isAr ? 'كل الحالات' : 'All Status'}</option>
              <option value="true">{isAr ? 'منشور' : 'Published'}</option>
              <option value="false">{isAr ? 'مسودة' : 'Draft'}</option>
            </select>
            <select value={filterCity}
              onChange={e => { setFilterCity(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-xl border border-input bg-muted/40 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 min-w-[160px]">
              <option value="">{isAr ? 'كل المدن' : 'All Cities'}</option>
              {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {(filterCity || filterPublished || searchTerm) && (
              <button onClick={() => { setFilterCity(''); setFilterPublished(''); setSearchInput(''); setSearchTerm(''); setPage(1); }}
                className="h-10 px-3 rounded-xl border border-input bg-muted/40 text-sm text-muted-foreground hover:bg-muted transition-colors flex items-center gap-1.5">
                <X size={13} />{isAr ? 'مسح' : 'Clear'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-destructive text-sm">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">{isAr ? 'عنوان الخبر' : 'Title'}</TableHead>
                  <TableHead className="text-right">{isAr ? 'التاريخ' : 'Date'}</TableHead>
                  <TableHead className="text-right">{isAr ? 'الحالة' : 'Status'}</TableHead>
                  <TableHead className="text-right">{isAr ? 'الإجراءات' : 'Actions'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={4} className="py-16 text-center">
                    <Loader2 size={28} className="animate-spin mx-auto text-muted-foreground" />
                  </TableCell></TableRow>
                ) : news.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    {isAr ? 'لا توجد أخبار' : 'No news found'}
                  </TableCell></TableRow>
                ) : news.map(item => (
                  <TableRow key={item.id} className="hover:bg-muted/30">
                    <TableCell className="min-w-[300px] text-right">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-16 overflow-hidden rounded-xl bg-muted shrink-0">
                          {item.imageUrl
                            ? <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                            : <div className="flex h-full w-full items-center justify-center text-muted-foreground"><ImageIcon size={18} /></div>}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{item.title}</p>
                          <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{stripHtml(item.summary)}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      <div className="inline-flex items-center gap-2">
                        <CalendarDays size={14} />
                        {item.publishDate
                          ? new Date(item.publishDate).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')
                          : item.writingDate
                            ? new Date(item.writingDate).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')
                            : '—'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={item.isPublished
                        ? 'border-green-200 bg-green-100 text-green-700'
                        : 'border-border bg-muted text-muted-foreground'}>
                        {item.isPublished ? (isAr ? 'منشور' : 'Published') : (isAr ? 'مخفي' : 'Draft')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl"
                          onClick={() => toggleVisibility(item)} disabled={togglingId === item.id}>
                          {togglingId === item.id
                            ? <Loader2 size={15} className="animate-spin" />
                            : item.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                        </Button>
                        <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl" onClick={() => openEdit(item)}>
                          <Pencil size={15} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>
            {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </Button>
          <span className="text-sm text-muted-foreground">
            {isAr ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
            {isAr ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </Button>
        </div>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={!!editDialog} onOpenChange={v => { if (!v) setEditDialog(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-5xl">
          <DialogHeader className="space-y-2 text-right">
            <DialogTitle className="text-xl font-bold">
              {isNew ? (isAr ? 'إضافة خبر جديد' : 'Add News') : (isAr ? 'تعديل الخبر' : 'Edit News')}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {isNew ? (isAr ? 'أدخل بيانات الخبر الجديد' : 'Enter new news details')
                : (isAr ? 'عدّل بيانات الخبر' : 'Update news details')}
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive p-3 text-sm">
              <AlertCircle size={15} /> {formError}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-4 rounded-2xl border border-border bg-muted/20 p-4">

              {/* Title */}
              <div>
                <label className="mb-2 block text-right text-sm font-medium">{isAr ? 'عنوان الخبر *' : 'Title *'}</label>
                <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  placeholder={isAr ? 'اكتب عنوان الخبر' : 'Write news title'}
                  className="h-11 rounded-xl bg-background text-right" />
              </div>

              {/* Summary */}
              <div>
                <label className="mb-2 block text-right text-sm font-medium">{isAr ? 'الملخص *' : 'Summary *'}</label>
                <Input value={form.summary} onChange={e => setForm(p => ({ ...p, summary: e.target.value }))}
                  placeholder={isAr ? 'ملخص قصير للخبر' : 'Short summary'}
                  className="h-11 rounded-xl bg-background text-right" />
              </div>

              {isNew && (
                <div>
                  <label className="mb-2 block text-right text-sm font-medium">{isAr ? 'رقم الحادثة *' : 'Incident ID *'}</label>
                  <div className="flex gap-2">
                    <Input type="number" value={form.incidentId}
                      onChange={e => {
                        const val = e.target.value;
                        setForm(p => ({ ...p, incidentId: val, imageUrl: '' }));
                        setIncidentEvidences([]);
                        setShowImagePicker(false);
                        setIncidentInfo(null);
                        setIncidentError('');
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && form.incidentId && Number(form.incidentId) > 0) {
                          fetchIncidentInfo(Number(form.incidentId));
                          fetchIncidentEvidences(Number(form.incidentId));
                          setShowImagePicker(true);
                        }
                      }}
                      placeholder={isAr ? 'أدخل رقم الحادثة' : 'Enter incident ID'}
                      className="h-11 rounded-xl bg-background text-right flex-1" />
                    <Button type="button" variant="outline" className="h-11 rounded-xl px-4 shrink-0"
                      disabled={!form.incidentId || Number(form.incidentId) <= 0 || loadingIncident}
                      onClick={() => {
                        const id = Number(form.incidentId);
                        fetchIncidentInfo(id);
                        fetchIncidentEvidences(id);
                        setShowImagePicker(true);
                      }}>
                      {loadingIncident ? <Loader2 size={14} className="animate-spin" /> : (isAr ? 'جلب' : 'Fetch')}
                    </Button>
                  </div>

                  {loadingIncident && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 size={12} className="animate-spin" />
                      {isAr ? 'جاري جلب بيانات الحادثة...' : 'Fetching incident details...'}
                    </div>
                  )}
                  {incidentError && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle size={12} /> {incidentError}
                    </div>
                  )}
                  {incidentInfo && (
                    <div className="mt-2 rounded-xl border border-green-200 bg-green-50 dark:bg-green-900/20 p-3 text-right space-y-1">
                      <p className="text-xs font-semibold text-green-700 dark:text-green-400">
                        {isAr ? `✓ حادثة #${form.incidentId}` : `✓ Incident #${form.incidentId}`}
                      </p>
                      {incidentInfo.areaName && (
                        <p className="text-xs text-muted-foreground">{isAr ? 'المنطقة: ' : 'Area: '}{incidentInfo.areaName}</p>
                      )}
                      {incidentInfo.dateOfOccurrence && (
                        <p className="text-xs text-muted-foreground">
                          {isAr ? 'التاريخ: ' : 'Date: '}
                          {new Date(incidentInfo.dateOfOccurrence).toLocaleDateString(isAr ? 'ar-PS' : 'en-US')}
                        </p>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-1 text-right">
                    {isAr ? 'يجب أن تكون الحادثة موثقة ومصرح بنشرها' : 'Incident must have documentation and publication consent'}
                  </p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-right text-sm font-medium">{isAr ? 'صورة الخبر *' : 'News Image *'}</label>

                {(!isNew || form.incidentId) && (
                  <Button type="button" variant="outline" size="sm" className="mb-2 rounded-xl text-xs"
                    onClick={() => {
                      if (form.incidentId) fetchIncidentEvidences(Number(form.incidentId));
                      setShowImagePicker(v => !v);
                    }}>
                    <ImageIcon size={13} className="me-1" />
                    {isAr ? 'اختر من صور الحادثة' : 'Pick from incident images'}
                  </Button>
                )}

                {showImagePicker && (
                  <div className="mb-3 rounded-xl border border-border bg-muted/30 p-3">
                    {loadingEvidences ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 size={20} className="animate-spin text-muted-foreground" />
                      </div>
                    ) : incidentEvidences.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {incidentEvidences.map(ev => (
                          <button key={ev.id} type="button"
                            onClick={() => { setForm(p => ({ ...p, imageUrl: ev.fileUrl })); setShowImagePicker(false); }}
                            className={`relative overflow-hidden rounded-lg border-2 transition-all ${
                              form.imageUrl === ev.fileUrl ? 'border-primary' : 'border-transparent hover:border-muted-foreground/40'
                            }`}>
                            <img src={ev.fileUrl} alt="" className="h-20 w-full object-cover" />
                            {form.imageUrl === ev.fileUrl && (
                              <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                <div className="rounded-full bg-primary p-1"><Eye size={12} className="text-primary-foreground" /></div>
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-3 text-center">
                        <p className="text-xs text-muted-foreground">
                          {isAr ? 'لا توجد صور لهذه الحادثة' : 'No images for this incident'}
                        </p>
                        <div className="text-right space-y-1">
                          <label className="text-xs font-medium text-muted-foreground block text-right">
                            {isAr ? 'أدخل رابط الصورة مباشرة:' : 'Enter image URL directly:'}
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="url"
                              value={form.imageUrl}
                              onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                              placeholder={isAr ? 'https://...' : 'https://...'}
                              className="flex-1 h-9 rounded-lg border border-input bg-background px-3 text-xs text-right focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            />
                            {form.imageUrl && (
                              <Button type="button" size="sm" variant="outline" className="rounded-lg h-9 px-3 text-xs shrink-0"
                                onClick={() => setShowImagePicker(false)}>
                                {isAr ? 'تأكيد' : 'Confirm'}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {form.imageUrl && (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 p-2">
                    <img src={form.imageUrl} alt="" className="h-12 w-16 rounded-lg object-cover shrink-0" />
                    <p className="flex-1 truncate text-xs text-muted-foreground">{form.imageUrl}</p>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 rounded-lg shrink-0"
                      onClick={() => setForm(p => ({ ...p, imageUrl: '' }))}>
                      <X size={14} />
                    </Button>
                  </div>
                )}
              </div>

              {/* Body */}
              <div>
                <label className="mb-2 block text-right text-sm font-medium">{isAr ? 'محتوى الخبر *' : 'News Body *'}</label>
                <RichTextEditor value={form.body} lang={lang} onChange={v => setForm(p => ({ ...p, body: v }))} />
              </div>
            </div>

            {/* Preview */}
            <div className="rounded-2xl border border-border bg-background p-4 shadow-sm">
              <p className="font-semibold text-sm mb-3">{isAr ? 'معاينة' : 'Preview'}</p>
              <div className="overflow-hidden rounded-2xl border border-border">
                <div className="h-44 bg-muted">
                  {form.imageUrl
                    ? <img src={form.imageUrl} alt={form.title} className="h-full w-full object-cover" />
                    : <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <ImageIcon size={28} />
                        <span className="text-sm">{isAr ? 'لا توجد صورة' : 'No image'}</span>
                      </div>}
                </div>
                <div className="space-y-3 p-4 text-right">
                  <h3 className="line-clamp-2 text-base font-bold text-foreground">
                    {form.title || (isAr ? 'عنوان الخبر' : 'News title')}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{form.summary}</p>
                  <div className="line-clamp-4 text-xs leading-6 text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: form.body || (isAr ? 'المحتوى سيظهر هنا...' : 'Content preview...') }} />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-start">
            <Button onClick={handleSave} disabled={saving} className="rounded-xl px-6">
              {saving && <Loader2 size={14} className="animate-spin mr-1" />}
              {isNew ? (isAr ? 'إضافة' : 'Add') : (isAr ? 'حفظ' : 'Save')}
            </Button>
            <Button variant="outline" className="rounded-xl px-6" onClick={() => setEditDialog(null)} disabled={saving}>
              {isAr ? 'إلغاء' : 'Cancel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default NewsManagement;