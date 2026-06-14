import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Scale, MapPin, RefreshCw, ChevronLeft, ChevronRight,
  AlertCircle, X, CheckCircle,
  Loader2, User, Calendar, File, Image, Video,
  MessageSquare, ChevronDown, ChevronUp, Paperclip,
  Building2, Eye, Lock, Send, Edit3, Save, Unlock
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
  areaClass?: number;
  areaType?: number;
  dateOfOccurrence: string;
  creationDate: string;
  cityId: number;
  locationLat?: number;
  locationLng?: number;
  documentationConsent: boolean;
  publicationConsent: boolean;
  sensitivityScore: number;
  perpetratorDescription?: string;
  aiClassification?: string;
  locationDescription?: string;
  preventModification?: boolean;
  legalTeamMemberId?: string;
  fieldResearcherId?: string;
  questionnaireJSON?: string;
}

interface Victim {
  firstName: string;
  secondName?: string;
  thirdName?: string;
  lastName: string;
  nationalId?: string;
  gender?: number;
  birthdate?: string;
  maritalStatus?: number;
  familySize?: number;
  fmailySize?: number;
  phoneNumber?: string;
}

interface Testimony {
  id: number;
  personalNarrative?: string;
  injuryStatus?: number;
  injuryDescription?: string;
  issueDate: string;
  nationalId?: string;
  victim?: Victim;
}

interface Evidence {
  id: number;
  type: number;
  captureDate: string;
  description?: string;
  // Cloudinary URL — backend may return any of these field names
  fileAddress?: string;
  fileUrl?: string;
  url?: string;
  cloudinaryUrl?: string;
  filePath?: string;
}

interface LegalNote {
  id: number;
  content: string;
  incidentId: number;
  creationDate?: string;
}

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; } catch { return null; }
};

const AREA_CLASS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أ', en: 'A' },
  1: { ar: 'ب', en: 'B' },
  2: { ar: 'ج', en: 'C' },
};

const AREA_TYPE: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أخرى', en: 'Other' },
  1: { ar: 'سكنية', en: 'Residential' },
  2: { ar: 'زراعية', en: 'Agricultural' },
  3: { ar: 'طبية', en: 'Medical' },
  4: { ar: 'تعليمية', en: 'Educational' },
  5: { ar: 'بنية تحتية', en: 'Infrastructure' },
  6: { ar: 'دينية', en: 'Religious' },
};

const GENDER_LABEL: Record<number, { ar: string; en: string }> = {
  0: { ar: 'ذكر', en: 'Male' },
  1: { ar: 'أنثى', en: 'Female' },
};

const MARITAL_STATUS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أعزب', en: 'Single' },
  1: { ar: 'متزوج', en: 'Married' },
  2: { ar: 'مطلق', en: 'Divorced' },
  3: { ar: 'أرمل', en: 'Widowed' },
};

const enumLabel = (
  map: Record<number, { ar: string; en: string }>,
  val: number | undefined,
  lang: string
) => {
  if (val === undefined || val === null) return '—';
  return map[val]?.[lang === 'ar' ? 'ar' : 'en'] ?? String(val);
};

const formatDate = (d: string, lang: string) => {
  try { return new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return d; }
};

const formatDateTime = (d: string, lang: string) => {
  try { return new Date(d).toLocaleString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return d; }
};

const getInjuryLabel = (s: number | undefined, lang: string) => {
  const map: Record<number, [string, string]> = {
    0: ['أخرى', 'Other'], 1: ['قتيل', 'Killed'], 2: ['مصاب', 'Injured'],
    3: ['معتقل', 'Arrested'], 4: ['مُهجَّر', 'Displaced'], 5: ['لا إصابة', 'None'],
  };
  if (s === undefined) return '—';
  return map[s]?.[lang === 'ar' ? 0 : 1] ?? String(s);
};

const EvidenceCard = ({ ev, lang }: { ev: Evidence; lang: string }) => {
  const url = ev.fileAddress || ev.fileUrl || ev.url || ev.cloudinaryUrl || ev.filePath || '';
  return (
  <div className="border border-border rounded-xl overflow-hidden bg-muted/20">
    {url && ev.type === 1 && (
      <img src={url} alt="" className="w-full h-28 object-cover"
        onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
    )}
    {url && ev.type === 2 && <video src={url} controls className="w-full h-28" />}
    {(!url || (ev.type !== 1 && ev.type !== 2)) && (
      <div className="h-16 flex items-center justify-center bg-muted/40">
        {ev.type === 1 ? <Image size={20} className="text-blue-400" />
          : ev.type === 2 ? <Video size={20} className="text-purple-400" />
          : <File size={20} className="text-muted-foreground" />}
      </div>
    )}
    <div className="p-2 space-y-1">
      <div className="flex items-center gap-1">
        {ev.type === 1 ? <Image size={11} className="text-blue-500" />
          : ev.type === 2 ? <Video size={11} className="text-purple-500" />
          : <File size={11} className="text-muted-foreground" />}
        <span className="text-xs font-medium">
          {ev.type === 1 ? (lang === 'ar' ? 'صورة' : 'Image')
            : ev.type === 2 ? (lang === 'ar' ? 'فيديو' : 'Video')
            : (lang === 'ar' ? 'ملف' : 'File')}
        </span>
      </div>
      {ev.description && <p className="text-xs text-muted-foreground truncate">{ev.description}</p>}
      {ev.captureDate && <p className="text-xs text-muted-foreground">{formatDate(ev.captureDate, lang)}</p>}
      {url && (
        <a href={url} target="_blank" rel="noreferrer"
          className="text-xs text-primary hover:underline block">
          {lang === 'ar' ? 'فتح ←' : '→ Open'}
        </a>
      )}
    </div>
  </div>
  );
};

// Main Component 
const LegalReview = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const navigate = useNavigate();
  const token = adminUser?.token;

  // Cities cache (for name lookup)
  const [cities, setCities] = useState<{ id: number; arabicName: string; englishName: string }[]>([]);

  // List
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterConsent, setFilterConsent] = useState<string>('all');
  const [filterPreventMod, setFilterPreventMod] = useState<string>('all');
  const [nationalIdInput, setNationalIdInput] = useState('');
  const [filterNationalId, setFilterNationalId] = useState('');

  // MyStats from /api/Incident/MyStats
  const [myStats, setMyStats] = useState({
    pendingReviewCount: 0,
    underReviewCount: 0,
    reviewedCount: 0,
    sentToManagerCount: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);

  // Detail dialog
  const [selected, setSelected] = useState<Incident | null>(null);

  // Lazy sections — each loads independently when expanded
  const [showTestimonies, setShowTestimonies] = useState(false);
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [loadingTestimonies, setLoadingTestimonies] = useState(false);

  const [showEvidences, setShowEvidences] = useState(false);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [loadingEvidences, setLoadingEvidences] = useState(false);

  const [showNotes, setShowNotes] = useState(false);
  const [legalNotes, setLegalNotes] = useState<LegalNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [existingNote, setExistingNote] = useState<LegalNote | null>(null);

  // Edit
  const [editMode, setEditMode] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editPerpetrator, setEditPerpetrator] = useState('');
  const [editAI, setEditAI] = useState<{ RulesViolated: string; LegalReasoning: string }>({ RulesViolated: '', LegalReasoning: '' });
  const [editTestimonies, setEditTestimonies] = useState<{ id: number; personalNarrative: string }[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // AI Violations analysis
  const [aiViolations, setAiViolations] = useState<{
    RulesViolated: string;
    LegalReasoning: string;
  } | null>(null);
  const [loadingAiViolations, _setLoadingAiViolations] = useState(false); // kept for type safety, unused
  const [aiViolationsError, setAiViolationsError] = useState<string | null>(null);

  // Note
  const [noteMode, setNoteMode] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<number | null>(null);

  // Actions
  const [consentingId, setConsentingId] = useState<number | null>(null);
  const [requestingModId, setRequestingModId] = useState<number | null>(null);
  const [unassigningId, setUnassigningId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchMyStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/MyStats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await safeJson(res);
      const d = json?.data ?? {};
      setMyStats({
        pendingReviewCount: Number(d.pendingReviewCount ?? 0),
        underReviewCount: Number(d.underReviewCount ?? 0),
        reviewedCount: Number(d.reviewedCount ?? 0),
        sentToManagerCount: Number(d.sentToManagerCount ?? 0),
      });
    } catch { /* ignore */ }
    finally { setStatsLoading(false); }
  }, [token]);

  const fetchIncidents = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      if (filterConsent === 'pending') params.set('DocumentationConsent', 'false');
      if (filterConsent === 'sent') params.set('DocumentationConsent', 'true');
      if (filterPreventMod !== 'all') params.set('PreventModification', filterPreventMod);
      if (filterNationalId.trim()) params.set('NationalId', filterNationalId.trim());

      const res = await fetch(`${BASE_URL}/api/Incident/Mine?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);

      if (res.status === 401) { setError(lang === 'ar' ? 'انتهت الجلسة' : 'Session expired'); return; }
      if (res.status === 403) { setError(lang === 'ar' ? 'ليس لديك صلاحية' : 'Access denied'); return; }
      if (res.status === 422) {
        const errFields = json?.error?.fields;
        setError(errFields ? Object.values(errFields).join(' | ') : (lang === 'ar' ? 'خطأ في البيانات' : 'Validation error'));
        return;
      }
      if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }

      const data = json?.data;
      if (data?.items) {
        setIncidents(data.items);
        setTotalCount(data.pagination?.totalItems ?? data.items.length);
      } else if (Array.isArray(data)) {
        setIncidents(data);
        setTotalCount(data.length);
      }
    } catch {
      setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setLoading(false); }
  }, [page, filterConsent, filterPreventMod, filterNationalId, token, lang]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);
  useEffect(() => { fetchMyStats(); }, [fetchMyStats]);
  useEffect(() => { setPage(1); }, [filterConsent, filterPreventMod, filterNationalId]);

  useEffect(() => {
    fetch(`${BASE_URL}/api/City`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        const items = json?.data ?? [];
        if (Array.isArray(items)) setCities(items);
      }).catch(() => {});
  }, [token]);

  const openIncident = (incident: Incident) => {
    setSelected(incident);
    setNoteMode(false);
    setActionError(null); setActionSuccess(null); setEditError(null);
    setEditDesc(incident.detailedDescription ?? '');
    setEditPerpetrator(incident.perpetratorDescription ?? '');
    const parsedAI = parseAiClassification(incident.aiClassification);
    setEditAI(parsedAI ?? { RulesViolated: '', LegalReasoning: '' });
    setShowTestimonies(false); setTestimonies([]); setEditTestimonies([]);
    setShowEvidences(false); setEvidences([]);
    setShowNotes(false); setLegalNotes([]); setExistingNote(null);
    setAiViolationsError(null);
    // Auto-parse aiClassification immediately — always show section, even if empty
    const parsed = parseAiClassification(incident.aiClassification);
    setAiViolations(parsed ?? { RulesViolated: '', LegalReasoning: '' });
  };

  const loadTestimonies = async (incidentId: number) => {
    setLoadingTestimonies(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incidentId}/Testimonies`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const d = json?.data ?? json;
      const list: Testimony[] = Array.isArray(d) ? d : d?.items ?? [];
      setTestimonies(list);
      setEditTestimonies(list.map(t => ({ id: t.id, personalNarrative: t.personalNarrative ?? '' })));
    } catch { /* ignore */ }
    finally { setLoadingTestimonies(false); }
  };

  const toggleTestimonies = () => {
    if (!selected) return;
    const next = !showTestimonies;
    setShowTestimonies(next);
    if (next && testimonies.length === 0) loadTestimonies(selected.id);
  };

  const loadEvidences = async (incidentId: number) => {
    setLoadingEvidences(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incidentId}/Evidences`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const d = json?.data ?? json;
      setEvidences(Array.isArray(d) ? d : d?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingEvidences(false); }
  };

  const toggleEvidences = () => {
    if (!selected) return;
    const next = !showEvidences;
    setShowEvidences(next);
    if (next && evidences.length === 0) loadEvidences(selected.id);
  };

  const loadNotes = async (incidentId: number) => {
    setLoadingNotes(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incidentId}/LegalNote`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const d = json?.data ?? json;
      const list: LegalNote[] = Array.isArray(d) ? d : d?.items ?? (d?.id ? [d] : []);
      setLegalNotes(list);
      if (list.length > 0) setExistingNote(list[list.length - 1]);
    } catch { /* ignore */ }
    finally { setLoadingNotes(false); }
  };

  const toggleNotes = () => {
    if (!selected) return;
    const next = !showNotes;
    setShowNotes(next);
    if (next && legalNotes.length === 0) loadNotes(selected.id);
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    setSavingEdit(true); setEditError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          detailedDescription: editDesc,
          aiClassification: JSON.stringify(editAI),
          perpetratorDescription: editPerpetrator,
          testimonies: editTestimonies,
        }),
      });
      if (!res.ok) {
        const j = await safeJson(res);
        const msg = j?.error?.message || j?.message;
        if (res.status === 409) setEditError(lang === 'ar' ? 'الحادثة مقفلة أو موثقة مسبقاً' : 'Incident is locked or already documented');
        else if (res.status === 403) setEditError(lang === 'ar' ? 'الحادثة غير مسندة إليك' : 'Not assigned to you');
        else if (res.status === 422) setEditError(j?.error?.fields ? Object.values(j.error.fields).join(' | ') : (lang === 'ar' ? 'خطأ في البيانات' : 'Validation error'));
        else setEditError(msg || (lang === 'ar' ? 'فشل الحفظ' : 'Save failed'));
        return;
      }
      setSelected(prev => prev ? { ...prev, detailedDescription: editDesc, perpetratorDescription: editPerpetrator, aiClassification: JSON.stringify(editAI), preventModification: true } : prev);
      setIncidents(prev => prev.map(i => i.id === selected.id ? { ...i, detailedDescription: editDesc, preventModification: true } : i));
      // Update testimonies in state with the edited values
      setTestimonies(prev => prev.map(t => {
        const edited = editTestimonies.find(e => e.id === t.id);
        return edited ? { ...t, personalNarrative: edited.personalNarrative } : t;
      }));
      setEditMode(false);
      setActionSuccess(lang === 'ar' ? 'تم الحفظ — التعديل مقفل حتى إذن المدير' : 'Saved — editing locked until manager approval');
    } catch { setEditError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setSavingEdit(false); }
  };

  const handleSaveNote = async () => {
    if (!selected || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`${BASE_URL}/api/LegalNote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: noteContent, incidentId: selected.id }),
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const saved = json?.data ?? { id: Date.now(), content: noteContent, incidentId: selected.id };
      setLegalNotes(prev => [...prev, saved]);
      setNoteMode(false); setNoteContent('');
    } catch { /* ignore */ }
    finally { setSavingNote(false); }
  };

  const handleDeleteNote = async (noteId: number) => {
    setDeletingNoteId(noteId);
    try {
      const res = await fetch(`${BASE_URL}/api/LegalNote/${noteId}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      setLegalNotes(prev => prev.filter(n => n.id !== noteId));
      if (existingNote?.id === noteId) setExistingNote(null);
    } catch { /* ignore */ }
    finally { setDeletingNoteId(null); }
  };

  const parseAiClassification = (val: string | undefined): { RulesViolated: string; LegalReasoning: string } | null => {
    if (!val) return null;
    try {
      const parsed = JSON.parse(val);
      if (parsed?.RulesViolated || parsed?.LegalReasoning) return parsed;
    } catch { /* not JSON */ }
    return null;
  };

  const analyzeViolations = (incident: Incident) => {
    const parsed = parseAiClassification(incident.aiClassification);
    setAiViolations(parsed ?? { RulesViolated: '', LegalReasoning: '' });
    setAiViolationsError(null);
  };

  const handleConsent = async () => {
    if (!selected) return;
    setConsentingId(selected.id); setActionError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${selected.id}/GiveDocumentationConsent`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = await safeJson(res);
        const msg = j?.error?.message || j?.message;
        if (res.status === 409) setActionError(lang === 'ar' ? 'الحادثة موثقة مسبقاً أو غير مؤهلة' : 'Already documented or not eligible');
        else if (res.status === 403) setActionError(lang === 'ar' ? 'الحادثة غير مسندة إليك' : 'Not assigned to you');
        else setActionError(msg || (lang === 'ar' ? 'فشل الإرسال' : 'Failed'));
        return;
      }
      setSelected(prev => prev ? { ...prev, documentationConsent: true, preventModification: true } : prev);
      setIncidents(prev => prev.map(i => i.id === selected.id ? { ...i, documentationConsent: true, preventModification: true } : i));
      setActionSuccess(lang === 'ar' ? 'تمت الموافقة على التوثيق بنجاح' : 'Documentation consent given successfully');
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setConsentingId(null); }
  };

  const handleRequestMod = async () => {
    if (!selected) return;
    setRequestingModId(selected.id); setActionError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${selected.id}/RequestModification`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = await safeJson(res);
        const msg = j?.error?.message || j?.message;
        if (res.status === 409) setActionError(lang === 'ar' ? 'الحادثة غير مقفلة أو منشورة مسبقاً' : 'Not locked or already published');
        else if (res.status === 403) setActionError(lang === 'ar' ? 'الحادثة غير مسندة إليك' : 'Not assigned to you');
        else setActionError(msg || (lang === 'ar' ? 'فشل الطلب' : 'Failed'));
        return;
      }
      setActionSuccess(lang === 'ar' ? 'تم إرسال طلب التعديل للمدير' : 'Modification request sent');
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setRequestingModId(null); }
  };

  const handleUnassign = async () => {
    if (!selected) return;
    setUnassigningId(selected.id); setActionError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${selected.id}/UnassignToLegalTeamMember`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = await safeJson(res);
        const msg = j?.error?.message || j?.message;
        if (res.status === 409) setActionError(lang === 'ar' ? 'لا يمكن إلغاء الإسناد — الحادثة مقفلة أو موثقة أو منشورة' : 'Cannot unassign — incident is locked, documented, or published');
        else if (res.status === 403) setActionError(lang === 'ar' ? 'الحادثة غير مسندة إليك' : 'Not assigned to you');
        else if (res.status === 404) setActionError(lang === 'ar' ? 'الحادثة غير موجودة' : 'Incident not found');
        else setActionError(msg || (lang === 'ar' ? 'فشل إلغاء الإسناد' : 'Unassign failed'));
        return;
      }
      // Remove from list and close dialog
      setIncidents(prev => prev.filter(i => i.id !== selected.id));
      setTotalCount(prev => Math.max(0, prev - 1));
      setSelected(null);
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setUnassigningId(null); }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const getCityName = (cityId: number) => {
    const city = cities.find(c => c.id === cityId);
    if (!city) return String(cityId);
    return lang === 'ar' ? city.arabicName : city.englishName;
  };

  return (
    <AdminLayout title={lang === 'ar' ? 'المراجعة القانونية' : 'Legal Review'}>

      {/* Stats from /api/Incident/MyStats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: lang === 'ar' ? 'بانتظار المراجعة' : 'Pending Review',  value: myStats.pendingReviewCount,   color: 'text-amber-600' },
          { label: lang === 'ar' ? 'قيد المراجعة'     : 'Under Review',    value: myStats.underReviewCount,     color: 'text-blue-600' },
          { label: lang === 'ar' ? 'تمت المراجعة'     : 'Reviewed',        value: myStats.reviewedCount,        color: 'text-green-600' },
          { label: lang === 'ar' ? 'أُرسل للمدير'    : 'Sent to Manager', value: myStats.sentToManagerCount,   color: 'text-primary' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4">
            <p className={`text-xl font-bold ${s.color}`}>{statsLoading ? '...' : s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative">
          <input type="text"
            value={nationalIdInput}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                setFilterNationalId(nationalIdInput.trim());
                setPage(1);
              }
            }}
            onChange={e => {
              setNationalIdInput(e.target.value);
              if (e.target.value === '') {
                setFilterNationalId('');
                setPage(1);
              }
            }}
            placeholder={lang === 'ar' ? 'رقم الهوية...' : 'National ID...'}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right w-40" />
          {nationalIdInput && (
            <button onClick={() => { setNationalIdInput(''); setFilterNationalId(''); setPage(1); }}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={12} />
            </button>
          )}
        </div>

        <Select value={filterConsent} onValueChange={setFilterConsent}>
          <SelectTrigger className="w-56" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue /></SelectTrigger>
          <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <SelectItem value="all">{lang === 'ar' ? 'كل الحوادث' : 'All Incidents'}</SelectItem>
            <SelectItem value="pending">{lang === 'ar' ? 'غير موثقة' : 'Not Documented'}</SelectItem>
            <SelectItem value="sent">{lang === 'ar' ? 'موثقة' : 'Documented'}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterPreventMod} onValueChange={setFilterPreventMod}>
          <SelectTrigger className="w-48" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue /></SelectTrigger>
          <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <SelectItem value="all">{lang === 'ar' ? 'كل حالات الإقفال' : 'All Lock Status'}</SelectItem>
            <SelectItem value="true">{lang === 'ar' ? 'مقفلة عن التحديث' : 'Locked from Editing'}</SelectItem>
            <SelectItem value="false">{lang === 'ar' ? 'غير مقفل' : 'Not Locked'}</SelectItem>
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" onClick={fetchIncidents} className="gap-1">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </Button>
        <span className="text-sm text-muted-foreground ms-auto">
          {lang === 'ar' ? `إجمالي: ${totalCount}` : `Total: ${totalCount}`}
        </span>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <AlertCircle size={16} /> {error}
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
                <TableHead className="text-right">{lang === 'ar' ? 'التاريخ' : 'Date'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الحساسية' : 'Sensitivity'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الحالة' : 'Status'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'فتح' : 'Open'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : incidents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                    <Scale size={28} className="mx-auto mb-2 opacity-30" />
                    <p>{lang === 'ar' ? 'لا توجد حوادث مسندة إليك' : 'No incidents assigned to you'}</p>
                    <Button size="sm" variant="outline" className="mt-3 gap-1"
                      onClick={() => navigate('/admin/reports')}>
                      {lang === 'ar' ? 'تصفح التقارير' : 'Browse Reports'}
                    </Button>
                  </TableCell>
                </TableRow>
              ) : incidents.map(incident => (
                <TableRow key={incident.id} className="cursor-pointer hover:bg-muted/30"
                  onClick={() => openIncident(incident)}>
                  <TableCell className="text-right font-mono text-sm font-bold text-primary">
                    #{incident.id}
                  </TableCell>
                  <TableCell className="text-right max-w-xs">
                    <p className="truncate text-sm font-medium">{incident.detailedDescription}</p>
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
                    <div className="flex flex-row gap-1 items-center justify-end flex-wrap">
                      <Badge variant="outline" className={`text-xs ${
                        incident.documentationConsent
                          ? 'bg-green-100 text-green-700 border-green-200'
                          : 'bg-amber-100 text-amber-700 border-amber-200'
                      }`}>
                        {incident.documentationConsent
                          ? (lang === 'ar' ? '✓ تمت الموافقة على التوثيق' : '✓ Documentation Approved')
                          : (lang === 'ar' ? 'بانتظار التوثيق' : 'Pending')}
                      </Badge>
                      {incident.preventModification && (
                        <Badge variant="outline" className="text-xs bg-muted text-muted-foreground">
                          <Lock size={9} className="mr-1" />{lang === 'ar' ? 'مقفلة عن التحديث' : 'Locked from Editing'}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <Button size="sm" variant="outline" className="text-xs gap-1 h-7"
                      onClick={() => openIncident(incident)}>
                      <Eye size={13} />{lang === 'ar' ? 'فتح' : 'Open'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mt-6">
        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1 || loading}>
          <ChevronLeft size={16} />
        </Button>
        <span className="text-sm text-muted-foreground px-2">
          {lang === 'ar' ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
        </span>
        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages || loading}>
          <ChevronRight size={16} />
        </Button>
      </div>

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <DialogHeader>
            <DialogTitle className="text-right flex items-center gap-2">
              {selected?.preventModification && <Lock size={14} className="text-amber-500" />}
              {lang === 'ar' ? `حادثة #${selected?.id}` : `Incident #${selected?.id}`}
            </DialogTitle>
            <DialogDescription className="text-right">
              <span className="flex gap-2 flex-wrap mt-1">
                <Badge variant="outline" className={`text-xs ${selected?.documentationConsent ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {selected?.documentationConsent
                    ? (lang === 'ar' ? '✓ تمت الموافقة على التوثيق' : '✓ Documentation Approved')
                    : (lang === 'ar' ? 'بانتظار التوثيق' : 'Pending Documentation')}
                </Badge>
                {selected?.preventModification && (
                  <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700">
                    <Lock size={9} className="mr-1" />{lang === 'ar' ? 'مقفلة عن التحديث' : 'Locked from Editing'}
                  </Badge>
                )}
              </span>
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4 text-right">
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
                    <p className="text-sm font-medium">{selected.areaName}</p>
                  </div>
                </div>
                <div className="glass-card p-3 flex items-start gap-2">
                  <Calendar size={13} className="text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'التاريخ' : 'Date'}</p>
                    <p className="text-sm font-medium">{formatDate(selected.dateOfOccurrence, lang)}</p>
                  </div>
                </div>
                {selected.areaClass !== undefined && (
                  <div className="glass-card p-3 flex items-start gap-2">
                    <Building2 size={13} className="text-purple-500 mt-0.5" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تصنيف المنطقة' : 'Area Class'}</p>
                      <p className="text-sm font-medium">{enumLabel(AREA_CLASS, selected.areaClass, lang)}</p>
                    </div>
                  </div>
                )}
                {selected.areaType !== undefined && (
                  <div className="glass-card p-3 flex items-start gap-2">
                    <Building2 size={13} className="text-amber-500 mt-0.5" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'نوع المنطقة' : 'Area Type'}</p>
                      <p className="text-sm font-medium">{enumLabel(AREA_TYPE, selected.areaType, lang)}</p>
                    </div>
                  </div>
                )}
                <div className="glass-card p-3 flex items-start gap-2">
                  <Building2 size={13} className="text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المدينة' : 'City'}</p>
                    <p className="text-sm font-medium">{getCityName(selected.cityId)}</p>
                  </div>
                </div>
                <div className="glass-card p-3 flex items-start gap-2">
                  <MapPin size={13} className="text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'الحساسية' : 'Sensitivity'}</p>
                    <p className="text-sm font-medium">{selected.sensitivityScore}/10</p>
                  </div>
                </div>
                {selected.locationLat !== undefined && selected.locationLng !== undefined && (
                  <div className="glass-card p-3 col-span-2 flex items-start gap-2">
                    <MapPin size={13} className="text-sky-500 mt-0.5" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'الإحداثيات' : 'Coordinates'}</p>
                      <p className="text-sm font-mono">{selected.locationLat.toFixed(6)}, {selected.locationLng.toFixed(6)}</p>
                    </div>
                  </div>
                )}
                {selected.locationDescription && (
                  <div className="glass-card p-3 col-span-2 flex items-start gap-2">
                    <Building2 size={13} className="text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'وصف الموقع' : 'Location Description'}</p>
                      <p className="text-sm">{selected.locationDescription}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{lang === 'ar' ? 'التفاصيل' : 'Details'}</p>
                  <div className="flex gap-2">
                    {!selected.preventModification && (
                      <Button size="sm" className="gap-1 text-xs h-7"
                        onClick={() => {
                          if (window.confirm(lang === 'ar' ? 'هل أنت متأكد أنك تريد التعديل؟' : 'Are you sure you want to save changes?')) {
                            handleSaveEdit();
                          }
                        }}
                        disabled={savingEdit}>
                        {savingEdit ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                        {lang === 'ar' ? 'تعديل' : 'Save Changes'}
                      </Button>
                    )}
                    {selected.preventModification && (
                      <Button size="sm" variant="outline"
                        className="gap-1 text-xs h-7 text-amber-600"
                        onClick={handleRequestMod}
                        disabled={requestingModId === selected.id}>
                        {requestingModId === selected.id
                          ? <Loader2 size={12} className="animate-spin" />
                          : <Unlock size={12} />}
                        {lang === 'ar' ? 'طلب التعديل' : 'Request Edit'}
                      </Button>
                    )}
                  </div>
                </div>
                {editError && <p className="text-xs text-destructive">{editError}</p>}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'الوصف التفصيلي' : 'Description'}</p>
                  {!selected.preventModification
                    ? <Textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} className="text-sm min-h-[80px] text-right" />
                    : <p className="text-sm bg-muted/30 rounded-lg p-3 leading-relaxed">{selected.detailedDescription}</p>}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'وصف الجاني' : 'Perpetrator'}</p>
                  {!selected.preventModification
                    ? <Textarea value={editPerpetrator} onChange={e => setEditPerpetrator(e.target.value)} className="text-sm min-h-[60px] text-right" />
                    : <p className="text-sm bg-muted/30 rounded-lg p-3">{selected.perpetratorDescription || '—'}</p>}
                </div>
                {!selected.preventModification && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'تصنيف الذكاء الاصطناعي' : 'AI Classification'}</p>
                    <div className="space-y-2">
                      <div className="border border-red-200 dark:border-red-900/40 rounded-xl overflow-hidden">
                        <div className="bg-red-50 dark:bg-red-900/20 px-3 py-2 flex items-center gap-2">
                          <AlertCircle size={12} className="text-red-600" />
                          <span className="text-xs font-bold text-red-700 dark:text-red-400">
                            {lang === 'ar' ? 'المواد القانونية المنتهكة' : 'Violated Legal Articles'}
                          </span>
                        </div>
                        <div className="p-2">
                          <Textarea
                            value={editAI.RulesViolated}
                            onChange={e => setEditAI(prev => ({ ...prev, RulesViolated: e.target.value }))}
                            className="text-sm min-h-[60px] text-right"
                            placeholder={lang === 'ar' ? 'أدخل المواد القانونية المنتهكة...' : 'Enter violated legal articles...'} />
                        </div>
                      </div>
                      <div className="border border-blue-200 dark:border-blue-900/40 rounded-xl overflow-hidden">
                        <div className="bg-blue-50 dark:bg-blue-900/20 px-3 py-2 flex items-center gap-2">
                          <Scale size={12} className="text-blue-600" />
                          <span className="text-xs font-bold text-blue-700 dark:text-blue-400">
                            {lang === 'ar' ? 'التعليل القانوني' : 'Legal Reasoning'}
                          </span>
                        </div>
                        <div className="p-2">
                          <Textarea
                            value={editAI.LegalReasoning}
                            onChange={e => setEditAI(prev => ({ ...prev, LegalReasoning: e.target.value }))}
                            className="text-sm min-h-[80px] text-right"
                            placeholder={lang === 'ar' ? 'أدخل التعليل القانوني...' : 'Enter legal reasoning...'} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* AI Violations Analysis */}
              {(aiViolations || aiViolationsError) && (
              <div className="glass-card overflow-hidden">
                <div className="p-3 border-b border-border bg-muted/20">
                  <span className="text-sm font-bold flex items-center gap-2">
                    <Scale size={14} className="text-primary" />
                    {lang === 'ar' ? 'تحليل الانتهاكات القانونية' : 'Legal Violations Analysis'}
                  </span>
                </div>
                <div className="p-3 space-y-3">
                  {aiViolationsError && (
                    <p className="text-xs text-destructive text-center py-2">{aiViolationsError}</p>
                  )}
                  {aiViolations && (
                    <div className="space-y-3">
                      <div className="border border-red-200 dark:border-red-900/40 rounded-xl overflow-hidden">
                        <div className="bg-red-50 dark:bg-red-900/20 px-3 py-2 flex items-center gap-2">
                          <AlertCircle size={13} className="text-red-600" />
                          <span className="text-xs font-bold text-red-700 dark:text-red-400">
                            {lang === 'ar' ? 'المواد القانونية المنتهكة' : 'Violated Legal Articles'}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="text-sm leading-relaxed">{aiViolations.RulesViolated || '—'}</p>
                        </div>
                      </div>
                      <div className="border border-blue-200 dark:border-blue-900/40 rounded-xl overflow-hidden">
                        <div className="bg-blue-50 dark:bg-blue-900/20 px-3 py-2 flex items-center gap-2">
                          <Scale size={13} className="text-blue-600" />
                          <span className="text-xs font-bold text-blue-700 dark:text-blue-400">
                            {lang === 'ar' ? 'التعليل القانوني' : 'Legal Reasoning'}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="text-sm leading-relaxed">{aiViolations.LegalReasoning || '—'}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              )}

              {selected.questionnaireJSON && (() => {
                let questions: { question: string; answer: string }[] = [];
                try {
                  const parsed = JSON.parse(selected.questionnaireJSON);
                  questions = Array.isArray(parsed) ? parsed : [];
                } catch { /* ignore */ }
                if (questions.length === 0) return null;
                return (
                  <div className="glass-card overflow-hidden">
                    <div className="flex items-center justify-between p-3 border-b border-border bg-muted/20">
                      <span className="text-sm font-bold flex items-center gap-2">
                        <span className="text-primary">📋</span>
                        {lang === 'ar' ? `استمارة الباحث الميداني (${questions.length})` : `Field Researcher Questionnaire (${questions.length})`}
                      </span>
                      <Badge variant="outline" className="text-xs text-muted-foreground">
                        {lang === 'ar' ? 'قراءة فقط' : 'Read Only'}
                      </Badge>
                    </div>
                    <div className="divide-y divide-border">
                      {questions.map((q, i) => (
                        <div key={i} className="p-3 space-y-1">
                          <p className="text-xs font-semibold text-muted-foreground">
                            {i + 1}. {q.question}
                          </p>
                          <p className="text-sm bg-muted/30 rounded-lg px-3 py-2 leading-relaxed">
                            {q.answer || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/*  Testimonies  */}
              <div className="glass-card overflow-hidden">
                <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                  onClick={toggleTestimonies}>
                  <span className="text-sm font-bold flex items-center gap-2">
                    <User size={14} className="text-primary" />
                    {lang === 'ar' ? `الشهادات${testimonies.length > 0 ? ` (${testimonies.length})` : ''}` : `Testimonies${testimonies.length > 0 ? ` (${testimonies.length})` : ''}`}
                    {loadingTestimonies && <Loader2 size={12} className="animate-spin" />}
                  </span>
                  {showTestimonies ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showTestimonies && (
                  <div className="border-t border-border divide-y divide-border">
                    {loadingTestimonies ? (
                      <div className="p-4 flex justify-center"><Loader2 size={16} className="animate-spin text-muted-foreground" /></div>
                    ) : testimonies.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center p-4">{lang === 'ar' ? 'لا توجد شهادات' : 'No testimonies'}</p>
                    ) : testimonies.map((t, i) => (
                      <div key={t.id} className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground font-bold">#{i + 1}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{formatDate(t.issueDate, lang)}</span>
                            <Badge variant="outline" className="text-xs">{getInjuryLabel(t.injuryStatus, lang)}</Badge>
                          </div>
                        </div>

                        {!selected?.preventModification ? (
                          <Textarea
                            value={editTestimonies.find(et => et.id === t.id)?.personalNarrative ?? ''}
                            onChange={e => setEditTestimonies(prev => prev.map(et =>
                              et.id === t.id ? { ...et, personalNarrative: e.target.value } : et
                            ))}
                            className="text-sm min-h-[60px] text-right" />
                        ) : (
                          <p className="text-sm leading-relaxed">{t.personalNarrative || '—'}</p>
                        )}
                        {t.injuryDescription && (
                          <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'وصف الإصابة: ' : 'Injury: '}{t.injuryDescription}</p>
                        )}

                        {t.victim && (
                          <div className="border border-border rounded-lg p-3 bg-background space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground">
                              {lang === 'ar' ? 'بيانات الضحية' : 'Victim Details'}
                            </p>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                              <div>
                                <span className="text-muted-foreground">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}: </span>
                                <span className="font-medium">
                                  {[t.victim.firstName, t.victim.secondName, t.victim.thirdName, t.victim.lastName].filter(Boolean).join(' ')}
                                </span>
                              </div>
                              {t.victim.nationalId && (
                                <div>
                                  <span className="text-muted-foreground">{lang === 'ar' ? 'رقم الهوية' : 'National ID'}: </span>
                                  <span className="font-medium font-mono">{t.victim.nationalId}</span>
                                </div>
                              )}
                              {t.victim.gender !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">{lang === 'ar' ? 'الجنس' : 'Gender'}: </span>
                                  <span className="font-medium">{enumLabel(GENDER_LABEL, t.victim.gender, lang)}</span>
                                </div>
                              )}
                              {t.victim.birthdate && (
                                <div>
                                  <span className="text-muted-foreground">{lang === 'ar' ? 'تاريخ الميلاد' : 'Birthdate'}: </span>
                                  <span className="font-medium">{formatDate(t.victim.birthdate, lang)}</span>
                                </div>
                              )}
                              {t.victim.maritalStatus !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">{lang === 'ar' ? 'الحالة الاجتماعية' : 'Marital Status'}: </span>
                                  <span className="font-medium">{enumLabel(MARITAL_STATUS, t.victim.maritalStatus, lang)}</span>
                                </div>
                              )}
                              {(t.victim.familySize ?? t.victim.fmailySize) !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">{lang === 'ar' ? 'حجم العائلة' : 'Family Size'}: </span>
                                  <span className="font-medium">{t.victim.familySize ?? t.victim.fmailySize}</span>
                                </div>
                              )}
                              {t.victim.phoneNumber && (
                                <div>
                                  <span className="text-muted-foreground">{lang === 'ar' ? 'الهاتف' : 'Phone'}: </span>
                                  <span className="font-medium">{t.victim.phoneNumber}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass-card overflow-hidden">
                <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                  onClick={toggleEvidences}>
                  <span className="text-sm font-bold flex items-center gap-2">
                    <Paperclip size={14} className="text-amber-500" />
                    {lang === 'ar' ? `الأدلة${evidences.length > 0 ? ` (${evidences.length})` : ''}` : `Evidences${evidences.length > 0 ? ` (${evidences.length})` : ''}`}
                    {loadingEvidences && <Loader2 size={12} className="animate-spin" />}
                  </span>
                  {showEvidences ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showEvidences && (
                  <div className="border-t border-border p-3">
                    {loadingEvidences ? (
                      <div className="flex justify-center py-4"><Loader2 size={16} className="animate-spin text-muted-foreground" /></div>
                    ) : evidences.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-2">{lang === 'ar' ? 'لا توجد أدلة' : 'No evidences'}</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {evidences.map(ev => <EvidenceCard key={ev.id} ev={ev} lang={lang} />)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="glass-card overflow-hidden">
                <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                  onClick={toggleNotes}>
                  <span className="text-sm font-bold flex items-center gap-2">
                    <MessageSquare size={14} className="text-purple-500" />
                    {lang === 'ar' ? `الملاحظات${legalNotes.length > 0 ? ` (${legalNotes.length})` : ''}` : `Notes${legalNotes.length > 0 ? ` (${legalNotes.length})` : ''}`}
                    {loadingNotes && <Loader2 size={12} className="animate-spin" />}
                  </span>
                  {showNotes ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showNotes && (
                  <div className="border-t border-border divide-y divide-border">
                    {loadingNotes ? (
                      <div className="p-4 flex justify-center"><Loader2 size={16} className="animate-spin text-muted-foreground" /></div>
                    ) : (
                      <>
                        {legalNotes.map(n => (
                          <div key={n.id} className="p-3 flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm">{n.content}</p>
                              {n.creationDate && (
                                <p className="text-xs text-muted-foreground mt-1">{formatDateTime(n.creationDate, lang)}</p>
                              )}
                            </div>
                            <button
                              onClick={() => handleDeleteNote(n.id)}
                              disabled={deletingNoteId === n.id}
                              className="shrink-0 text-destructive/60 hover:text-destructive transition-colors p-1"
                              title={lang === 'ar' ? 'حذف الملاحظة' : 'Delete note'}>
                              {deletingNoteId === n.id
                                ? <Loader2 size={12} className="animate-spin" />
                                : <X size={12} />}
                            </button>
                          </div>
                        ))}
                        {noteMode ? (
                          <div className="p-3 space-y-2">
                            <Textarea
                              value={noteContent}
                              onChange={e => setNoteContent(e.target.value)}
                              placeholder={lang === 'ar' ? 'اكتب ملاحظتك...' : 'Write your note...'}
                              className="text-sm min-h-[80px] text-right" />
                            <div className="flex gap-2 justify-end">
                              <Button size="sm" variant="outline" className="text-xs h-7"
                                onClick={() => { setNoteMode(false); setNoteContent(''); }}>
                                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              </Button>
                              <Button size="sm" className="text-xs h-7 gap-1"
                                onClick={handleSaveNote}
                                disabled={savingNote || !noteContent.trim()}>
                                {savingNote ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                                {lang === 'ar' ? 'حفظ' : 'Save'}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <button
                            className="w-full p-3 text-xs text-primary hover:bg-muted/30 transition-colors flex items-center gap-1 justify-center"
                            onClick={() => { setNoteContent(''); setNoteMode(true); }}>
                            <MessageSquare size={12} />
                            {lang === 'ar' ? '+ إضافة ملاحظة' : '+ Add Note'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-wrap gap-2 pt-2">
            {selected && !selected.documentationConsent && (
              <Button onClick={handleConsent} disabled={consentingId === selected.id}
                className="gap-1 bg-green-600 hover:bg-green-700">
                {consentingId === selected.id
                  ? <Loader2 size={14} className="animate-spin" />
                  : <Send size={14} />}
                {lang === 'ar' ? 'الموافقة على التوثيق' : 'Documentation Consent'}
              </Button>
            )}
            {selected && !selected.preventModification && !selected.documentationConsent && !selected.publicationConsent && (
              <Button
                variant="outline"
                onClick={handleUnassign}
                disabled={unassigningId === selected.id}
                className="gap-1 text-destructive border-destructive/30 hover:bg-destructive/10">
                {unassigningId === selected.id
                  ? <Loader2 size={14} className="animate-spin" />
                  : <X size={14} />}
                {lang === 'ar' ? 'إلغاء الإسناد' : 'Unassign'}
              </Button>
            )}
            <Button variant="outline" onClick={() => setSelected(null)}>
              {lang === 'ar' ? 'إغلاق' : 'Close'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default LegalReview;