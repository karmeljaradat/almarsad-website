import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye, MapPin, RefreshCw, ChevronLeft, ChevronRight, AlertCircle,
  MessageSquare, Edit3, CheckCircle, Paperclip, Lock, Unlock,
  X, Save, UserX, Hash, Filter, Image, Video, File,
  User, Calendar, ChevronDown, ChevronUp, Loader2,
  AlertTriangle, Scale, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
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
  creationDate: string;
  cityId: number;
  documentationConsent: boolean;
  publicationConsent: boolean;
  sensitivityScore: number;
  perpetratorDescription?: string;
  aiClassification?: string;
  preventModification?: boolean;
  locationLat?: number;
  locationLng?: number;
  locationDescription?: string;
}

interface LegalNote {
  id: number;
  content: string;
  incidentId: number;
  creationDate?: string;
}

interface Evidence {
  id: number;
  type: number; // 1=image 2=video 3=doc
  captureDate: string;
  description?: string;
  fileUrl?: string;
}

interface Testimony {
  id: number;
  personalNarrative?: string;
  injuryStatus?: number;
  injuryDescription?: string;
  issueDate: string;
  nationalId?: string;
  victim?: { firstName: string; secondName?: string; lastName: string; nationalId: string };
}

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; } catch { return null; }
};

const formatDate = (dateStr: string, lang: string) => {
  try { return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return dateStr; }
};

const getInjuryLabel = (status: number | undefined, lang: string) => {
  const map: Record<number, [string, string]> = { 1: ['لا إصابة', 'No Injury'], 2: ['إصابة طفيفة', 'Minor'], 3: ['إصابة خطيرة', 'Serious'], 4: ['وفاة', 'Death'] };
  if (!status) return '—';
  return map[status]?.[lang === 'ar' ? 0 : 1] ?? String(status);
};

// ─── Evidence Preview ─────────────────────────────────────────────────────────
const EvidenceCard = ({ ev, lang }: { ev: Evidence; lang: string }) => (
  <div className="border border-border rounded-xl overflow-hidden bg-muted/20">
    {ev.fileUrl && ev.type === 1 && (
      <img src={ev.fileUrl} alt={ev.description ?? ''} className="w-full h-28 object-cover"
        onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
    )}
    {ev.fileUrl && ev.type === 2 && (
      <video src={ev.fileUrl} controls className="w-full h-28" />
    )}
    {(!ev.fileUrl || ev.type === 3) && (
      <div className="h-16 flex items-center justify-center bg-muted/40">
        {ev.type === 1 ? <Image size={20} className="text-blue-400" />
          : ev.type === 2 ? <Video size={20} className="text-purple-400" />
          : <File size={20} className="text-muted-foreground" />}
      </div>
    )}
    <div className="p-2 space-y-1">
      <div className="flex items-center gap-1">
        {ev.type === 1 ? <Image size={11} className="text-blue-500" /> : ev.type === 2 ? <Video size={11} className="text-purple-500" /> : <File size={11} className="text-muted-foreground" />}
        <span className="text-xs font-medium">{ev.type === 1 ? (lang === 'ar' ? 'صورة' : 'Image') : ev.type === 2 ? (lang === 'ar' ? 'فيديو' : 'Video') : (lang === 'ar' ? 'ملف' : 'File')}</span>
      </div>
      {ev.description && <p className="text-xs text-muted-foreground truncate">{ev.description}</p>}
      {ev.captureDate && <p className="text-xs text-muted-foreground">{formatDate(ev.captureDate, lang)}</p>}
      {ev.fileUrl && (
        <a href={ev.fileUrl} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline block">
          {lang === 'ar' ? 'فتح ←' : '→ Open'}
        </a>
      )}
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const LegalAssigned = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const navigate = useNavigate();
  const token = adminUser?.token;

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  // Filters
  const [searchId, setSearchId] = useState('');
  const [filterConsent, setFilterConsent] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Selected incident
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [legalNotes, setLegalNotes] = useState<LegalNote[]>([]);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Section toggles
  const [showEvidences, setShowEvidences] = useState(true);
  const [showTestimonies, setShowTestimonies] = useState(true);
  const [showNotes, setShowNotes] = useState(true);

  // Note
  const [noteMode, setNoteMode] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [existingNote, setExistingNote] = useState<LegalNote | null>(null);

  // Edit
  const [editMode, setEditMode] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editPerpetrator, setEditPerpetrator] = useState('');
  const [editAI, setEditAI] = useState('');
  const [editTestimonies, setEditTestimonies] = useState<{ id: number; personalNarrative: string }[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Actions
  const [consentingId, setConsentingId] = useState<number | null>(null);
  const [requestingModId, setRequestingModId] = useState<number | null>(null);
  const [unassigningId, setUnassigningId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      const res = await fetch(`${BASE_URL}/api/Incident/Mine?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) { setListError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }

      const data = json?.data ?? json;
      let items: Incident[] = [];
      let total = 0;
      if (data?.items) { items = data.items; total = data.pagination?.totalItems ?? data.totalCount ?? items.length; }
      else if (Array.isArray(data)) { items = data; total = data.length; }

      // Sort by dateOfOccurrence based on sortOrder
      items.sort((a, b) => {
        const diff = new Date(a.dateOfOccurrence).getTime() - new Date(b.dateOfOccurrence).getTime();
        return sortOrder === 'desc' ? -diff : diff;
      });

      // Client-side filters
      if (searchId.trim()) { items = items.filter(i => String(i.id).includes(searchId.trim())); total = items.length; }
      if (filterConsent === 'pending') { items = items.filter(i => !i.documentationConsent); total = items.length; }
      if (filterConsent === 'sent') { items = items.filter(i => i.documentationConsent); total = items.length; }
      if (filterConsent === 'editable') { items = items.filter(i => !i.preventModification); total = items.length; }
      if (filterConsent === 'locked') { items = items.filter(i => i.preventModification); total = items.length; }

      setIncidents(items);
      setTotalCount(total);
    } catch {
      setListError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setLoading(false); }
  }, [page, searchId, filterConsent, sortOrder, token, lang]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);
  useEffect(() => { setPage(1); }, [searchId, filterConsent]);

  const openIncident = async (incident: Incident) => {
    setSelectedIncident(incident);
    setEditMode(false); setNoteMode(false);
    setActionError(null); setActionSuccess(null);
    setEditDesc(incident.detailedDescription ?? '');
    setEditPerpetrator(incident.perpetratorDescription ?? '');
    setEditAI(incident.aiClassification ?? '');
    setEvidences([]); setTestimonies([]); setLegalNotes([]);
    setExistingNote(null);
    setLoadingDetail(true);
    try {
      const [tRes, eRes, nRes] = await Promise.all([
        fetch(`${BASE_URL}/api/Incident/${incident.id}/Testimonies`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${BASE_URL}/api/Incident/${incident.id}/Evidences`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${BASE_URL}/api/Incident/${incident.id}/LegalNote`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const [tJson, eJson, nJson] = await Promise.all([safeJson(tRes), safeJson(eRes), safeJson(nRes)]);
      const tData = tJson?.data ?? tJson; const eData = eJson?.data ?? eJson; const nData = nJson?.data ?? nJson;
      const tList: Testimony[] = Array.isArray(tData) ? tData : tData?.items ?? [];
      const eList: Evidence[] = Array.isArray(eData) ? eData : eData?.items ?? [];
      const nList: LegalNote[] = Array.isArray(nData) ? nData : nData?.items ?? (nData?.id ? [nData] : []);
      setTestimonies(tList);
      setEvidences(eList);
      setLegalNotes(nList);
      if (nList.length > 0) setExistingNote(nList[nList.length - 1]);
      setEditTestimonies(tList.map(t => ({ id: t.id, personalNarrative: t.personalNarrative ?? "" })));
    } catch { /* ignore */ }
    finally { setLoadingDetail(false); }
  };

  const handleSaveNote = async () => {
    if (!selectedIncident || !noteContent.trim()) return;
    setSavingNote(true); setNoteError(null);
    try {
      const res = existingNote
        ? await fetch(`${BASE_URL}/api/LegalNote/${existingNote.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ Content: noteContent }),
          })
        : await fetch(`${BASE_URL}/api/LegalNote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ Content: noteContent, IncidentId: selectedIncident.id }),
          });
      const json = await safeJson(res);
      if (!res.ok) { setNoteError(json?.message || (lang === 'ar' ? 'فشل حفظ الملاحظة' : 'Failed to save note')); return; }
      const saved = json?.data ?? { id: existingNote?.id ?? Date.now(), content: noteContent, incidentId: selectedIncident.id };
      setExistingNote(saved);
      setLegalNotes(prev => existingNote ? prev.map(n => n.id === existingNote.id ? saved : n) : [...prev, saved]);
      setNoteMode(false); setNoteContent('');
    } catch { setNoteError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setSavingNote(false); }
  };

  const handleSaveEdit = async () => {
    if (!selectedIncident) return;
    setSavingEdit(true); setEditError(null);
    try {
      const body = {
        detailedDescription: editDesc,
        aiClassification: editAI,
        perpetratorDescription: editPerpetrator,
        testimonies: editTestimonies,
      };
      const res = await fetch(`${BASE_URL}/api/Incident/${selectedIncident.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await safeJson(res);
      if (!res.ok) { setEditError(json?.message || (lang === 'ar' ? 'فشل حفظ التعديلات' : 'Failed to save')); return; }
      setSelectedIncident(prev => prev ? { ...prev, detailedDescription: editDesc, perpetratorDescription: editPerpetrator, aiClassification: editAI, preventModification: true } : prev);
      setIncidents(prev => prev.map(i => i.id === selectedIncident.id ? { ...i, detailedDescription: editDesc, preventModification: true } : i));
      setEditMode(false);
      setActionSuccess(lang === 'ar' ? 'تم حفظ التعديلات — التعديل مقفل الآن حتى إذن المدير' : 'Saved — editing locked until manager approval');
    } catch { setEditError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setSavingEdit(false); }
  };

  const handleConsent = async (incident: Incident) => {
    setConsentingId(incident.id); setActionError(null); setActionSuccess(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/GiveDocumentationConsent`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const json = await safeJson(res); setActionError(json?.message || (lang === 'ar' ? 'فشل إعطاء الموافقة' : 'Failed')); return; }
      setSelectedIncident(prev => prev ? { ...prev, documentationConsent: true } : prev);
      setIncidents(prev => prev.map(i => i.id === incident.id ? { ...i, documentationConsent: true } : i));
      setActionSuccess(lang === 'ar' ? 'تم إرسال الحادثة للمدير بنجاح' : 'Sent to manager successfully');
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setConsentingId(null); }
  };

  const handleRequestModification = async (incident: Incident) => {
    setRequestingModId(incident.id); setActionError(null); setActionSuccess(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/RequestModification`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const json = await safeJson(res); setActionError(json?.message || (lang === 'ar' ? 'فشل إرسال الطلب' : 'Failed')); return; }
      setActionSuccess(lang === 'ar' ? 'تم إرسال طلب التعديل للمدير' : 'Modification request sent to manager');
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setRequestingModId(null); }
  };

  const handleUnassign = async (incident: Incident) => {
    setUnassigningId(incident.id); setActionError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/UnassignToLegalTeamMember`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const json = await safeJson(res); setActionError(json?.message || (lang === 'ar' ? 'فشل إلغاء التعيين' : 'Failed')); return; }
      setIncidents(prev => prev.filter(i => i.id !== incident.id));
      setTotalCount(prev => prev - 1);
      setSelectedIncident(null);
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setUnassigningId(null); }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <AdminLayout title={lang === 'ar' ? 'حوادثي المعيّنة' : 'My Assigned Incidents'}>

      {/* Quick nav */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="outline" size="sm" onClick={() => navigate('/admin/legal-review')} className="gap-1">
          <Search size={14} />
          {lang === 'ar' ? 'تصفح حوادث جديدة' : 'Browse New Incidents'}
        </Button>
        <span className="text-sm text-muted-foreground">
          {lang === 'ar' ? `إجمالي: ${totalCount} حادث` : `Total: ${totalCount} incidents`}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Search by ID */}
        <div className="relative">
          <Hash size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchId}
            onChange={e => setSearchId(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث برقم الحادثة...' : 'Search by ID...'}
            className="h-9 rounded-md border border-input bg-background pr-9 pl-8 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right w-48"
          />
          {searchId && (
            <button onClick={() => setSearchId('')} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={12} />
            </button>
          )}
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-muted-foreground" />
          <Select value={filterConsent} onValueChange={setFilterConsent}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{lang === 'ar' ? 'كل حوادثي المعيّنة' : 'All My Assigned Incidents'}</SelectItem>
              <SelectItem value="pending">{lang === 'ar' ? 'بانتظار إرسالي للمدير' : 'Pending My Approval'}</SelectItem>
              <SelectItem value="sent">{lang === 'ar' ? 'أرسلتها للمدير بالفعل' : 'Already Sent to Manager'}</SelectItem>
              <SelectItem value="editable">{lang === 'ar' ? 'يمكنني تعديلها الآن' : 'Editable Now'}</SelectItem>
              <SelectItem value="locked">{lang === 'ar' ? 'مقفلة — تحتاج إذن مدير' : 'Locked — Needs Manager'}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" size="sm" onClick={fetchIncidents} className="gap-1">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </Button>
      </div>

      {/* Feedback */}
      {actionError && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <AlertCircle size={16} /> {actionError}
          <button className="ms-auto" onClick={() => setActionError(null)}><X size={14} /></button>
        </div>
      )}
      {actionSuccess && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700/40 text-green-700 dark:text-green-400 text-sm">
          <CheckCircle size={16} /> {actionSuccess}
          <button className="ms-auto" onClick={() => setActionSuccess(null)}><X size={14} /></button>
        </div>
      )}
      {listError && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm mb-4">
          <AlertCircle size={16} /> {listError}
        </div>
      )}

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right w-16">{lang === 'ar' ? 'الرقم' : 'ID'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الوصف' : 'Description'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'المنطقة' : 'Area'}</TableHead>
                <TableHead className="text-right">
                  <button
                    className="flex items-center gap-1 justify-end w-full hover:text-foreground transition-colors"
                    onClick={() => setSortOrder(s => s === 'desc' ? 'asc' : 'desc')}
                  >
                    {lang === 'ar' ? 'تاريخ الحدث' : 'Date'}
                    <span className="text-xs">{sortOrder === 'desc' ? '↓' : '↑'}</span>
                  </button>
                </TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الحساسية' : 'Sensitivity'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الحالة' : 'Status'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الإجراءات' : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : incidents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                    <Scale size={28} className="mx-auto mb-2 opacity-30" />
                    <p>{lang === 'ar' ? 'لا توجد حوادث معيّنة عليك' : 'No incidents assigned to you'}</p>
                  </TableCell>
                </TableRow>
              ) : (
                incidents.map(incident => (
                  <TableRow key={incident.id} className="cursor-pointer hover:bg-muted/30" onClick={() => openIncident(incident)}>
                    <TableCell className="text-right font-mono text-sm font-bold text-primary">#{incident.id}</TableCell>
                    <TableCell className="text-right max-w-xs">
                      <p className="truncate font-medium text-sm">{incident.detailedDescription}</p>
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      <span className="flex items-center gap-1 justify-end">
                        <MapPin size={12} className="text-accent" />{incident.areaName}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatDate(incident.dateOfOccurrence, lang)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={`text-xs ${
                        incident.sensitivityScore >= 8 ? 'bg-red-100 text-red-700 border-red-200'
                        : incident.sensitivityScore >= 5 ? 'bg-amber-100 text-amber-700 border-amber-200'
                        : 'bg-green-100 text-green-700 border-green-200'
                      }`}>{incident.sensitivityScore}/10</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col gap-1 items-end">
                        <Badge variant="outline" className={`text-xs ${incident.documentationConsent ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                          {incident.documentationConsent ? (lang === 'ar' ? '✓ أُرسلت للمدير' : '✓ Sent') : (lang === 'ar' ? 'بانتظار مراجعتي' : 'Pending')}
                        </Badge>
                        {incident.preventModification && (
                          <Badge variant="outline" className="text-xs bg-muted text-muted-foreground">
                            <Lock size={9} className="mr-1" />{lang === 'ar' ? 'مقفلة' : 'Locked'}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="outline" className="text-xs gap-1 h-7" onClick={() => openIncident(incident)}>
                          <Eye size={13} />{lang === 'ar' ? 'فتح' : 'Open'}
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive h-7 w-7 p-0"
                          onClick={() => handleUnassign(incident)} disabled={unassigningId === incident.id}
                          title={lang === 'ar' ? 'إلغاء التعيين' : 'Unassign'}>
                          {unassigningId === incident.id ? <RefreshCw size={13} className="animate-spin" /> : <UserX size={13} />}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || loading}><ChevronLeft size={16} /></Button>
          <span className="text-sm text-muted-foreground px-2">
            {lang === 'ar' ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || loading}><ChevronRight size={16} /></Button>
        </div>
      )}

      {/* ─── Detail Dialog ────────────────────────────────────────────────────── */}
      <Dialog open={!!selectedIncident} onOpenChange={() => setSelectedIncident(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <DialogHeader>
            <DialogTitle className="text-right flex items-center gap-2">
              {selectedIncident?.preventModification && <Lock size={14} className="text-amber-500" />}
              {lang === 'ar' ? `تفاصيل الحادثة #${selectedIncident?.id}` : `Incident #${selectedIncident?.id} Details`}
            </DialogTitle>
            <DialogDescription className="text-right">
              <span className="flex gap-2 flex-wrap mt-1">
                <Badge variant="outline" className={`text-xs ${selectedIncident?.documentationConsent ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {selectedIncident?.documentationConsent ? (lang === 'ar' ? '✓ أُرسلت للمدير' : '✓ Sent to Manager') : (lang === 'ar' ? 'بانتظار مراجعتي' : 'Pending My Review')}
                </Badge>
                {selectedIncident?.preventModification && (
                  <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700">
                    <Lock size={9} className="mr-1" />{lang === 'ar' ? 'التعديل مقفل' : 'Locked'}
                  </Badge>
                )}
                <Badge variant="outline" className={`text-xs ${
                  (selectedIncident?.sensitivityScore ?? 0) >= 8 ? 'bg-red-100 text-red-700'
                  : (selectedIncident?.sensitivityScore ?? 0) >= 5 ? 'bg-amber-100 text-amber-700'
                  : 'bg-green-100 text-green-700'
                }`}>
                  {lang === 'ar' ? 'حساسية' : 'Sensitivity'}: {selectedIncident?.sensitivityScore}/10
                </Badge>
              </span>
            </DialogDescription>
          </DialogHeader>

          {selectedIncident && (
            <div className="space-y-4 text-right">

              {/* Action feedback */}
              {actionError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                  <AlertCircle size={14} /> {actionError}
                </div>
              )}
              {actionSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 text-green-700 text-sm">
                  <CheckCircle size={14} /> {actionSuccess}
                </div>
              )}

              {/* Basic info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="glass-card p-3 flex items-start gap-2">
                  <MapPin size={13} className="text-red-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المنطقة' : 'Area'}</p>
                    <p className="text-sm font-medium">{selectedIncident.areaName}</p>
                  </div>
                </div>
                <div className="glass-card p-3 flex items-start gap-2">
                  <Calendar size={13} className="text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'التاريخ' : 'Date'}</p>
                    <p className="text-sm font-medium">{formatDate(selectedIncident.dateOfOccurrence, lang)}</p>
                  </div>
                </div>
                {selectedIncident.locationDescription && (
                  <div className="glass-card p-3 col-span-2 flex items-start gap-2">
                    <MapPin size={13} className="text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'وصف الموقع' : 'Location'}</p>
                      <p className="text-sm">{selectedIncident.locationDescription}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Editable fields */}
              <div className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{lang === 'ar' ? 'التفاصيل القابلة للتعديل' : 'Editable Details'}</p>
                  {!selectedIncident.preventModification && !editMode && (
                    <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => setEditMode(true)}>
                      <Edit3 size={12} />{lang === 'ar' ? 'تعديل' : 'Edit'}
                    </Button>
                  )}
                  {selectedIncident.preventModification && !editMode && (
                    <Button size="sm" variant="outline" className="gap-1 text-xs h-7 text-amber-600"
                      onClick={() => handleRequestModification(selectedIncident)}
                      disabled={requestingModId === selectedIncident.id}>
                      {requestingModId === selectedIncident.id ? <Loader2 size={12} className="animate-spin" /> : <Unlock size={12} />}
                      {lang === 'ar' ? 'طلب إذن تعديل' : 'Request Edit Permission'}
                    </Button>
                  )}
                  {editMode && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setEditMode(false)} disabled={savingEdit}>
                        {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                      </Button>
                      <Button size="sm" className="gap-1 text-xs h-7" onClick={handleSaveEdit} disabled={savingEdit}>
                        {savingEdit ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                        {lang === 'ar' ? 'حفظ' : 'Save'}
                      </Button>
                    </div>
                  )}
                </div>
                {editError && <p className="text-xs text-destructive">{editError}</p>}

                <div>
                  <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'الوصف التفصيلي' : 'Detailed Description'}</p>
                  {editMode
                    ? <Textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} className="text-sm min-h-[80px] text-right" />
                    : <p className="text-sm bg-muted/30 rounded-lg p-3 leading-relaxed">{selectedIncident.detailedDescription}</p>
                  }
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'وصف الجاني' : 'Perpetrator'}</p>
                  {editMode
                    ? <Textarea value={editPerpetrator} onChange={e => setEditPerpetrator(e.target.value)} className="text-sm min-h-[60px] text-right" />
                    : <p className="text-sm bg-muted/30 rounded-lg p-3">{selectedIncident.perpetratorDescription || '—'}</p>
                  }
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'تصنيف الذكاء الاصطناعي' : 'AI Classification'}</p>
                  {editMode
                    ? <Input value={editAI} onChange={e => setEditAI(e.target.value)} className="text-sm text-right" />
                    : <p className="text-sm bg-muted/30 rounded-lg p-3">{selectedIncident.aiClassification || '—'}</p>
                  }
                </div>
              </div>

              {loadingDetail && (
                <div className="flex items-center justify-center py-6 gap-2 text-muted-foreground">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-sm">{lang === 'ar' ? 'جاري تحميل التفاصيل...' : 'Loading details...'}</span>
                </div>
              )}

              {/* Testimonies */}
              {!loadingDetail && (
                <div className="glass-card overflow-hidden">
                  <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                    onClick={() => setShowTestimonies(v => !v)}>
                    <span className="text-sm font-bold flex items-center gap-2">
                      <User size={14} className="text-primary" />
                      {lang === 'ar' ? `الشهادات (${testimonies.length})` : `Testimonies (${testimonies.length})`}
                    </span>
                    {showTestimonies ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {showTestimonies && (
                    <div className="border-t border-border divide-y divide-border">
                      {testimonies.length === 0
                        ? <p className="text-xs text-muted-foreground text-center p-4">{lang === 'ar' ? 'لا توجد شهادات' : 'No testimonies'}</p>
                        : testimonies.map((t, i) => (
                          <div key={t.id} className="p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground font-bold">
                                #{i + 1} {t.victim ? `— ${t.victim.firstName} ${t.victim.lastName}` : t.nationalId ? `— ID: ${t.nationalId}` : ''}
                              </span>
                              <Badge variant="outline" className="text-xs">{getInjuryLabel(t.injuryStatus, lang)}</Badge>
                            </div>
                            {editMode ? (
                              <Textarea
                                value={editTestimonies.find(et => et.id === t.id)?.personalNarrative ?? t.personalNarrative ?? ''}
                                onChange={e => setEditTestimonies(prev => prev.map(et => et.id === t.id ? { ...et, personalNarrative: e.target.value } : et))}
                                className="text-sm min-h-[60px] text-right"
                              />
                            ) : (
                              <p className="text-sm leading-relaxed">{t.personalNarrative || '—'}</p>
                            )}
                            {t.injuryDescription && <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'الإصابة: ' : 'Injury: '}{t.injuryDescription}</p>}
                            <p className="text-xs text-muted-foreground">{formatDate(t.issueDate, lang)}</p>
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
              )}

              {/* Evidences */}
              {!loadingDetail && (
                <div className="glass-card overflow-hidden">
                  <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                    onClick={() => setShowEvidences(v => !v)}>
                    <span className="text-sm font-bold flex items-center gap-2">
                      <Paperclip size={14} className="text-amber-500" />
                      {lang === 'ar' ? `الأدلة (${evidences.length})` : `Evidences (${evidences.length})`}
                    </span>
                    {showEvidences ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {showEvidences && (
                    <div className="border-t border-border p-3">
                      {evidences.length === 0
                        ? <p className="text-xs text-muted-foreground text-center py-2">{lang === 'ar' ? 'لا توجد أدلة' : 'No evidences'}</p>
                        : <div className="grid grid-cols-2 gap-3">
                            {evidences.map(ev => <EvidenceCard key={ev.id} ev={ev} lang={lang} />)}
                          </div>
                      }
                    </div>
                  )}
                </div>
              )}

              {/* Legal Notes */}
              {!loadingDetail && (
                <div className="glass-card overflow-hidden">
                  <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                    onClick={() => setShowNotes(v => !v)}>
                    <span className="text-sm font-bold flex items-center gap-2">
                      <MessageSquare size={14} className="text-purple-500" />
                      {lang === 'ar' ? `الملاحظات القانونية (${legalNotes.length})` : `Legal Notes (${legalNotes.length})`}
                    </span>
                    {showNotes ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {showNotes && (
                    <div className="border-t border-border divide-y divide-border">
                      {legalNotes.map(n => (
                        <div key={n.id} className="p-3">
                          <p className="text-sm">{n.content}</p>
                          {n.creationDate && <p className="text-xs text-muted-foreground mt-1">{formatDate(n.creationDate, lang)}</p>}
                        </div>
                      ))}
                      {noteMode ? (
                        <div className="p-3 space-y-2">
                          <Textarea value={noteContent} onChange={e => setNoteContent(e.target.value)}
                            placeholder={lang === 'ar' ? 'اكتب ملاحظتك القانونية...' : 'Write your legal note...'}
                            className="text-sm min-h-[80px] text-right" />
                          {noteError && <p className="text-xs text-destructive">{noteError}</p>}
                          <div className="flex gap-2 justify-end">
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => { setNoteMode(false); setNoteContent(''); }}>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</Button>
                            <Button size="sm" className="text-xs h-7 gap-1" onClick={handleSaveNote} disabled={savingNote || !noteContent.trim()}>
                              {savingNote ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                              {lang === 'ar' ? 'حفظ' : 'Save'}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <button className="w-full p-3 text-xs text-primary hover:bg-muted/30 transition-colors flex items-center gap-1 justify-center"
                          onClick={() => { setNoteContent(existingNote?.content ?? ''); setNoteMode(true); }}>
                          <MessageSquare size={12} />
                          {existingNote ? (lang === 'ar' ? 'تعديل الملاحظة' : 'Edit Note') : (lang === 'ar' ? '+ إضافة ملاحظة قانونية' : '+ Add Legal Note')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex flex-wrap gap-2 pt-2">
            {selectedIncident && !selectedIncident.documentationConsent && (
              <Button onClick={() => handleConsent(selectedIncident)} disabled={consentingId === selectedIncident.id}
                className="gap-1 bg-green-600 hover:bg-green-700">
                {consentingId === selectedIncident.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                {lang === 'ar' ? 'إرسال للمدير للموافقة' : 'Send to Manager'}
              </Button>
            )}
            <Button variant="outline" onClick={() => setSelectedIncident(null)}>{lang === 'ar' ? 'إغلاق' : 'Close'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default LegalAssigned;