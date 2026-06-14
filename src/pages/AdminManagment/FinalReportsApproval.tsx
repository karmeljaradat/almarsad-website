import { useState, useEffect, useCallback } from 'react';
import {
  Eye, CheckCircle, Clock, FileText, MapPin, RefreshCw,
  ChevronLeft, ChevronRight, AlertCircle, Building2,
  Hash, X, Loader2, User, Calendar, File, Image, Video,
  MessageSquare, ChevronDown, ChevronUp, Paperclip, Lock, Unlock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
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
  creationDate?: string;
  cityId: number;
  locationLat?: number;
  locationLng?: number;
  locationDescription?: string;
  documentationConsent: boolean;
  publicationConsent: boolean;
  sensitivityScore: number;
  perpetratorDescription?: string;
  aiClassification?: string;
  preventModification: boolean;
  fieldResearcherId?: string;
}

interface City { id: number; arabicName: string; englishName: string; }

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
  fileAddress?: string;
  fileUrl?: string;
  url?: string;
  cloudinaryUrl?: string;
  filePath?: string;
}

interface LegalNote {
  id: number;
  content: string;
  creationDate?: string;
}

const formatDate = (dateStr: string, lang: string) => {
  try {
    return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return dateStr; }
};

const formatDateTime = (dateStr: string, lang: string) => {
  try {
    return new Date(dateStr).toLocaleString(lang === 'ar' ? 'ar-PS' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch { return dateStr; }
};

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; }
  catch { return null; }
};

// Enum labels 
const AREA_CLASS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أ', en: 'A' }, 1: { ar: 'ب', en: 'B' }, 2: { ar: 'ج', en: 'C' },
};
const AREA_TYPE: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أخرى', en: 'Other' }, 1: { ar: 'سكنية', en: 'Residential' },
  2: { ar: 'زراعية', en: 'Agricultural' }, 3: { ar: 'طبية', en: 'Medical' },
  4: { ar: 'تعليمية', en: 'Educational' }, 5: { ar: 'بنية تحتية', en: 'Infrastructure' },
  6: { ar: 'دينية', en: 'Religious' },
};
const GENDER_LABEL: Record<number, { ar: string; en: string }> = {
  0: { ar: 'ذكر', en: 'Male' }, 1: { ar: 'أنثى', en: 'Female' },
};
const MARITAL_STATUS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أعزب', en: 'Single' }, 1: { ar: 'متزوج', en: 'Married' },
  2: { ar: 'مطلق', en: 'Divorced' }, 3: { ar: 'أرمل', en: 'Widowed' },
};
const enumLabel = (
  map: Record<number, { ar: string; en: string }>,
  val: number | undefined,
  lang: string
) => {
  if (val === undefined || val === null) return '—';
  return map[val]?.[lang === 'ar' ? 'ar' : 'en'] ?? String(val);
};

const getInjuryLabel = (status: number | undefined, lang: string) => {
  const map: Record<number, [string, string]> = {
    0: ['أخرى', 'Other'], 1: ['قتيل', 'Killed'], 2: ['مصاب', 'Injured'],
    3: ['معتقل', 'Arrested'], 4: ['مُهجَّر', 'Displaced'], 5: ['لا إصابة', 'None'],
  };
  if (status === undefined) return '—';
  return map[status]?.[lang === 'ar' ? 0 : 1] ?? String(status);
};

// Evidence Card 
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
        <a href={url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline block">
          {lang === 'ar' ? 'فتح ←' : '→ Open'}
        </a>
      )}
    </div>
  </div>
  );
};

// Detail Dialog 
interface DetailDialogProps {
  incident: Incident | null;
  token: string | undefined;
  lang: string;
  cities: City[];
  onClose: () => void;
  onPublished: (id: number) => void;
  onAllowedModification: (id: number) => void;
}

const DetailDialog = ({ incident, token, lang, cities, onClose, onPublished, onAllowedModification }: DetailDialogProps) => {
  // sections 
  const [showTestimonies, setShowTestimonies] = useState(false);
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [loadingTestimonies, setLoadingTestimonies] = useState(false);

  const [showEvidences, setShowEvidences] = useState(false);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [loadingEvidences, setLoadingEvidences] = useState(false);

  const [showNotes, setShowNotes] = useState(false);
  const [legalNotes, setLegalNotes] = useState<LegalNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);

  // Actions 
  const [publishing, setPublishing] = useState(false);
  const [allowingMod, setAllowingMod] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Reset when incident changes
  useEffect(() => {
    setShowTestimonies(false); setTestimonies([]);
    setShowEvidences(false); setEvidences([]);
    setShowNotes(false); setLegalNotes([]);
    setActionError(null); setActionSuccess(null);
  }, [incident?.id]);

  // Lazy loaders 
  const loadTestimonies = async () => {
    if (!incident) return;
    setLoadingTestimonies(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/Testimonies`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const d = json?.data ?? json;
      setTestimonies(Array.isArray(d) ? d : d?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingTestimonies(false); }
  };

  const loadEvidences = async () => {
    if (!incident) return;
    setLoadingEvidences(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/Evidences`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const d = json?.data ?? json;
      setEvidences(Array.isArray(d) ? d : d?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingEvidences(false); }
  };

  const loadNotes = async () => {
    if (!incident) return;
    setLoadingNotes(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/LegalNote`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) return;
      const d = json?.data ?? json;
      setLegalNotes(Array.isArray(d) ? d : d?.items ?? (d?.id ? [d] : []));
    } catch { /* ignore */ }
    finally { setLoadingNotes(false); }
  };

  const toggleTestimonies = () => {
    const next = !showTestimonies;
    setShowTestimonies(next);
    if (next && testimonies.length === 0) loadTestimonies();
  };
  const toggleEvidences = () => {
    const next = !showEvidences;
    setShowEvidences(next);
    if (next && evidences.length === 0) loadEvidences();
  };
  const toggleNotes = () => {
    const next = !showNotes;
    setShowNotes(next);
    if (next && legalNotes.length === 0) loadNotes();
  };

  // Publication consent — MANAGER only 
  const handlePublish = async () => {
    if (!incident) return;
    setPublishing(true); setActionError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/GivePublicationConsent`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = await safeJson(res);
        const msg = j?.error?.message || j?.message;
        if (res.status === 409) setActionError(lang === 'ar' ? 'الحادثة غير مؤهلة — يجب أن تكون موثقة ومقفلة' : 'Not eligible — must be documented and locked');
        else setActionError(msg || (lang === 'ar' ? 'فشل إعطاء موافقة النشر' : 'Failed'));
        return;
      }
      setActionSuccess(lang === 'ar' ? 'تم إعطاء موافقة النشر بنجاح ✓' : 'Publication consent given ✓');
      onPublished(incident.id);
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setPublishing(false); }
  };

  //Allow modification — MANAGER only 
  const handleAllowModification = async () => {
    if (!incident) return;
    setAllowingMod(true); setActionError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/AllowModification`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = await safeJson(res);
        const msg = j?.error?.message || j?.message;
        if (res.status === 409) setActionError(lang === 'ar' ? 'الحادثة غير مقفلة أو منشورة' : 'Not locked or already published');
        else setActionError(msg || (lang === 'ar' ? 'فشل السماح بالتعديل' : 'Failed'));
        return;
      }
      setActionSuccess(lang === 'ar' ? 'تم السماح للفريق القانوني بالتعديل' : 'Legal team allowed to modify');
      onAllowedModification(incident.id);
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال' : 'Connection error'); }
    finally { setAllowingMod(false); }
  };

  if (!incident) return null;

  const getCityName = (cityId: number) => {
    const city = cities.find(c => c.id === cityId);
    return city ? (lang === 'ar' ? city.arabicName : city.englishName) : String(cityId);
  };

  return (
    <Dialog open={!!incident} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <DialogHeader>
          <DialogTitle className="text-right flex items-center gap-2">
            {lang === 'ar' ? `تفاصيل التقرير #${incident.id}` : `Report #${incident.id} Details`}
          </DialogTitle>
          <div className="flex gap-2 flex-wrap mt-1">
            <Badge variant="outline" className={`text-xs ${
              incident.sensitivityScore >= 8 ? 'bg-red-100 text-red-700 border-red-200'
              : incident.sensitivityScore >= 5 ? 'bg-amber-100 text-amber-700 border-amber-200'
              : 'bg-green-100 text-green-700 border-green-200'
            }`}>{lang === 'ar' ? 'حساسية' : 'Sensitivity'}: {incident.sensitivityScore}/10</Badge>

            <Badge variant="outline" className={`text-xs ${incident.documentationConsent ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {incident.documentationConsent ? (lang === 'ar' ? '✓ تمت الموافقة على التوثيق' : '✓ Documentation Approved') : (lang === 'ar' ? 'بانتظار التوثيق' : 'Pending Documentation')}
            </Badge>

            <Badge variant="outline" className={`text-xs ${incident.publicationConsent ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {incident.publicationConsent ? (lang === 'ar' ? '✓ تمت الموافقة على النشر' : '✓ Publication Approved') : (lang === 'ar' ? 'بانتظار النشر' : 'Pending Publication')}
            </Badge>

            {incident.preventModification && (
              <Badge variant="outline" className="text-xs bg-muted text-muted-foreground flex items-center gap-1">
                <Lock size={9} />{lang === 'ar' ? 'مقفلة عن التحديث' : 'Locked from Editing'}
              </Badge>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-4 text-right">
          {/* Feedback */}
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

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-3 flex items-start gap-2">
              <MapPin size={13} className="text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المنطقة' : 'Area'}</p>
                <p className="text-sm font-medium">{incident.areaName}</p>
              </div>
            </div>
            <div className="glass-card p-3 flex items-start gap-2">
              <Building2 size={13} className="text-blue-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المدينة' : 'City'}</p>
                <p className="text-sm font-medium">{getCityName(incident.cityId)}</p>
              </div>
            </div>
            {incident.areaClass !== undefined && (
              <div className="glass-card p-3 flex items-start gap-2">
                <Building2 size={13} className="text-purple-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تصنيف المنطقة' : 'Area Class'}</p>
                  <p className="text-sm font-medium">{enumLabel(AREA_CLASS, incident.areaClass, lang)}</p>
                </div>
              </div>
            )}
            {incident.areaType !== undefined && (
              <div className="glass-card p-3 flex items-start gap-2">
                <Building2 size={13} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'نوع المنطقة' : 'Area Type'}</p>
                  <p className="text-sm font-medium">{enumLabel(AREA_TYPE, incident.areaType, lang)}</p>
                </div>
              </div>
            )}
            <div className="glass-card p-3 flex items-start gap-2">
              <Calendar size={13} className="text-green-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تاريخ الحادثة' : 'Incident Date'}</p>
                <p className="text-sm font-medium">{formatDate(incident.dateOfOccurrence, lang)}</p>
              </div>
            </div>
            {incident.creationDate && (
              <div className="glass-card p-3 flex items-start gap-2">
                <Calendar size={13} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تاريخ الإضافة' : 'Created'}</p>
                  <p className="text-sm font-medium">{formatDate(incident.creationDate, lang)}</p>
                </div>
              </div>
            )}
            {incident.locationLat !== undefined && incident.locationLng !== undefined && (
              <div className="glass-card p-3 col-span-2 flex items-start gap-2">
                <MapPin size={13} className="text-sky-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'الإحداثيات' : 'Coordinates'}</p>
                  <p className="text-sm font-mono">{incident.locationLat.toFixed(6)}, {incident.locationLng.toFixed(6)}</p>
                </div>
              </div>
            )}
            {incident.locationDescription && (
              <div className="glass-card p-3 col-span-2 flex items-start gap-2">
                <MapPin size={13} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'وصف الموقع' : 'Location'}</p>
                  <p className="text-sm">{incident.locationDescription}</p>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="glass-card p-4">
            <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'الوصف التفصيلي' : 'Description'}</p>
            <p className="text-sm leading-relaxed">{incident.detailedDescription}</p>
          </div>

          {incident.perpetratorDescription && (
            <div className="glass-card p-4">
              <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'وصف الجاني' : 'Perpetrator'}</p>
              <p className="text-sm">{incident.perpetratorDescription}</p>
            </div>
          )}

          {incident.aiClassification && (() => {
            let parsed: { RulesViolated?: string; LegalReasoning?: string } | null = null;
            try { parsed = JSON.parse(incident.aiClassification); } catch { /* not JSON */ }
            if (parsed?.RulesViolated || parsed?.LegalReasoning) {
              return (
                <div className="space-y-2">
                  {parsed.RulesViolated && (
                    <div className="glass-card overflow-hidden">
                      <div className="bg-red-50 dark:bg-red-900/20 px-3 py-2 flex items-center gap-2">
                        <AlertCircle size={12} className="text-red-600" />
                        <span className="text-xs font-bold text-red-700 dark:text-red-400">
                          {lang === 'ar' ? 'المواد القانونية المنتهكة' : 'Violated Legal Articles'}
                        </span>
                      </div>
                      <p className="text-sm p-3 leading-relaxed">{parsed.RulesViolated}</p>
                    </div>
                  )}
                  {parsed.LegalReasoning && (
                    <div className="glass-card overflow-hidden">
                      <div className="bg-blue-50 dark:bg-blue-900/20 px-3 py-2 flex items-center gap-2">
                        <FileText size={12} className="text-blue-600" />
                        <span className="text-xs font-bold text-blue-700 dark:text-blue-400">
                          {lang === 'ar' ? 'التعليل القانوني' : 'Legal Reasoning'}
                        </span>
                      </div>
                      <p className="text-sm p-3 leading-relaxed">{parsed.LegalReasoning}</p>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <div className="glass-card p-4">
                <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'تصنيف الذكاء الاصطناعي' : 'AI Classification'}</p>
                <p className="text-sm">{incident.aiClassification}</p>
              </div>
            );
          })()}

          {/* Testimonies  */}
          <div className="glass-card overflow-hidden">
            <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors" onClick={toggleTestimonies}>
              <span className="text-sm font-bold flex items-center gap-2">
                <User size={14} className="text-primary" />
                {lang === 'ar' ? `الشهادات${testimonies.length > 0 ? ` (${testimonies.length})` : ''}` : `Testimonies${testimonies.length > 0 ? ` (${testimonies.length})` : ''}`}
                {loadingTestimonies && <Loader2 size={12} className="animate-spin" />}
              </span>
              {showTestimonies ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showTestimonies && (
              <div className="border-t border-border divide-y divide-border">
                {loadingTestimonies
                  ? <div className="p-4 flex justify-center"><Loader2 size={16} className="animate-spin text-muted-foreground" /></div>
                  : testimonies.length === 0
                    ? <p className="text-xs text-muted-foreground text-center p-4">{lang === 'ar' ? 'لا توجد شهادات' : 'No testimonies'}</p>
                    : testimonies.map((t, i) => (
                      <div key={t.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground font-bold">#{i + 1}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{formatDate(t.issueDate, lang)}</span>
                            <Badge variant="outline" className="text-xs">{getInjuryLabel(t.injuryStatus, lang)}</Badge>
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed">{t.personalNarrative || '—'}</p>
                        {t.injuryDescription && <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'وصف الإصابة: ' : 'Injury: '}{t.injuryDescription}</p>}
                        {t.victim && (
                          <div className="border border-border rounded-lg p-3 bg-background space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground">{lang === 'ar' ? 'بيانات الضحية' : 'Victim Details'}</p>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                              <div>
                                <span className="text-muted-foreground">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}: </span>
                                <span className="font-medium">{[t.victim.firstName, t.victim.secondName, t.victim.thirdName, t.victim.lastName].filter(Boolean).join(' ')}</span>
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
                    ))
                }
              </div>
            )}
          </div>

          {/* Evidences*/}
          <div className="glass-card overflow-hidden">
            <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors" onClick={toggleEvidences}>
              <span className="text-sm font-bold flex items-center gap-2">
                <Paperclip size={14} className="text-amber-500" />
                {lang === 'ar' ? `الأدلة${evidences.length > 0 ? ` (${evidences.length})` : ''}` : `Evidences${evidences.length > 0 ? ` (${evidences.length})` : ''}`}
                {loadingEvidences && <Loader2 size={12} className="animate-spin" />}
              </span>
              {showEvidences ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showEvidences && (
              <div className="border-t border-border p-3">
                {loadingEvidences
                  ? <div className="flex justify-center py-4"><Loader2 size={16} className="animate-spin text-muted-foreground" /></div>
                  : evidences.length === 0
                    ? <p className="text-xs text-muted-foreground text-center py-2">{lang === 'ar' ? 'لا توجد أدلة' : 'No evidences'}</p>
                    : <div className="grid grid-cols-2 gap-3">{evidences.map(ev => <EvidenceCard key={ev.id} ev={ev} lang={lang} />)}</div>
                }
              </div>
            )}
          </div>

          {/* Legal Notes */}
          <div className="glass-card overflow-hidden">
            <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors" onClick={toggleNotes}>
              <span className="text-sm font-bold flex items-center gap-2">
                <MessageSquare size={14} className="text-purple-500" />
                {lang === 'ar' ? `الملاحظات القانونية${legalNotes.length > 0 ? ` (${legalNotes.length})` : ''}` : `Legal Notes${legalNotes.length > 0 ? ` (${legalNotes.length})` : ''}`}
                {loadingNotes && <Loader2 size={12} className="animate-spin" />}
              </span>
              {showNotes ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showNotes && (
              <div className="border-t border-border divide-y divide-border">
                {loadingNotes
                  ? <div className="p-4 flex justify-center"><Loader2 size={16} className="animate-spin text-muted-foreground" /></div>
                  : legalNotes.length === 0
                    ? <p className="text-xs text-muted-foreground text-center p-4">{lang === 'ar' ? 'لا توجد ملاحظات' : 'No notes'}</p>
                    : legalNotes.map(n => (
                      <div key={n.id} className="p-3">
                        <p className="text-sm">{n.content}</p>
                        {n.creationDate && <p className="text-xs text-muted-foreground mt-1">{formatDateTime(n.creationDate, lang)}</p>}
                      </div>
                    ))
                }
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex flex-wrap gap-2 pt-2">

          {incident.documentationConsent && incident.preventModification && !incident.publicationConsent && (
            <Button
              onClick={handlePublish}
              disabled={publishing}
              className="gap-1 bg-green-600 hover:bg-green-700">
              {publishing ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              {lang === 'ar' ? 'موافقة النشر' : 'Publication Consent'}
            </Button>
          )}

          {incident.preventModification && !incident.publicationConsent && (
            <Button
              variant="outline"
              onClick={handleAllowModification}
              disabled={allowingMod}
              className="gap-1">
              {allowingMod ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />}
              {lang === 'ar' ? 'السماح بالتعديل' : 'Allow Modification'}
            </Button>
          )}

          <Button variant="outline" onClick={onClose}>
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Main Component 
const FinalReportsApproval = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const token = adminUser?.token;

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [idInput, setIdInput] = useState('');
  const [idSearchResult, setIdSearchResult] = useState<Incident | null>(null);
  const [idSearchLoading, setIdSearchLoading] = useState(false);
  const [idSearchError, setIdSearchError] = useState<string | null>(null);
  const [filterPubConsent, setFilterPubConsent] = useState<string>('all');
  const [filterCityId, setFilterCityId] = useState<string>('all');
  const [nationalIdInput, setNationalIdInput] = useState('');
  const [filterNationalId, setFilterNationalId] = useState('');
  const [statTotal, setStatTotal] = useState(0);
  const [statPublished, setStatPublished] = useState(0);
  const [statPending, setStatPending] = useState(0);

  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  useEffect(() => {
    fetch(`${BASE_URL}/api/City`, { headers: { Authorization: `Bearer ${token}` } })
      .then(safeJson).then(json => {
        const data = json?.data;
        if (Array.isArray(data)) setCities(data);
        else if (Array.isArray(data?.items)) setCities(data.items);
      }).catch(() => {});
  }, [token]);

  const fetchIncidents = useCallback(async () => {
    setLoading(true); setListError(null);
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      if (filterPubConsent !== 'all') params.set('PublicationConsent', filterPubConsent);
      if (filterCityId !== 'all') params.set('CityId', filterCityId);
      if (filterNationalId.trim()) params.set('NationalId', filterNationalId.trim());

      const res = await fetch(`${BASE_URL}/api/Incident?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) { setListError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }

      const data = json?.data;
      if (data?.items) {
        setIncidents(data.items);
        setTotalCount(data.pagination?.totalItems ?? data.items.length);
      } else if (Array.isArray(data)) {
        setIncidents(data);
        setTotalCount(data.length);
      } else {
        setIncidents([]); setTotalCount(0);
      }
    } catch { setListError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error'); }
    finally { setLoading(false); }
  }, [page, token, lang, filterPubConsent, filterCityId, filterNationalId]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/Stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await safeJson(res);
      const d = json?.data ?? {};
      setStatTotal(Number(d.totalCount ?? 0));
      setStatPublished(Number(d.publishedCount ?? 0));
      setStatPending(Number(d.pendingPublicationCount ?? 0));
    } catch { /* ignore */ }
  }, [token]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);
  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { setPage(1); }, [filterPubConsent, filterCityId, filterNationalId]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const filtered = incidents;

  const getCityName = (cityId: number) => {
    const city = cities.find(c => c.id === cityId);
    return city ? (lang === 'ar' ? city.arabicName : city.englishName) : String(cityId);
  };

  const handleIdSearch = async () => {
    const val = idInput.trim();
    if (!val || isNaN(Number(val))) return;
    setIdSearchLoading(true);
    setIdSearchError(null);
    setIdSearchResult(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${val}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setIdSearchError(res.status === 404
          ? (lang === 'ar' ? 'لم يتم العثور على الحادثة' : 'Incident not found')
          : (lang === 'ar' ? 'فشل البحث' : 'Search failed'));
        return;
      }
      const json = await safeJson(res);
      const found: Incident | null = json?.data ?? null;
      if (found) {
        setIdSearchResult(found);
      } else {
        setIdSearchError(lang === 'ar' ? 'لم يتم العثور على الحادثة' : 'Incident not found');
      }
    } catch {
      setIdSearchError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally {
      setIdSearchLoading(false);
    }
  };

  return (
    <AdminLayout title={lang === 'ar' ? 'موافقة التقارير النهائية' : 'Final Reports Approval'}>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: lang === 'ar' ? 'إجمالي' : 'Total', value: statTotal, color: 'text-primary', icon: FileText },
          { label: lang === 'ar' ? 'بانتظار النشر' : 'Pending', value: statPending, color: 'text-amber-600', icon: Clock },
          { label: lang === 'ar' ? 'تمت الموافقة على النشر' : 'Published', value: statPublished, color: 'text-green-600', icon: CheckCircle },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 flex items-center gap-3">
            <s.icon size={20} className={s.color} />
            <div>
              <p className={`text-xl font-bold ${s.color}`}>{loading ? '...' : s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card p-4 mb-6 space-y-3">
        <p className="text-sm font-semibold">{lang === 'ar' ? 'البحث عن الحادثة بالرقم' : 'Search Incident by ID'}</p>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Hash size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="number"
              value={idInput}
              onChange={e => {
                setIdInput(e.target.value);
                setIdSearchError(null);
                setIdSearchResult(null);
              }}
              onKeyDown={e => { if (e.key === 'Enter') handleIdSearch(); }}
              placeholder={lang === 'ar' ? 'أدخل رقم الحادثة' : 'Enter incident ID'}
              className="h-10 w-48 rounded-xl border border-input bg-background pr-9 pl-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right"
            />
          </div>
          <Button onClick={handleIdSearch} disabled={!idInput.trim() || idSearchLoading} className="h-10 px-5 gap-1">
            {idSearchLoading ? <Loader2 size={14} className="animate-spin" /> : <Hash size={14} />}
            {lang === 'ar' ? 'بحث' : 'Search'}
          </Button>
          {(idInput || idSearchResult || idSearchError) && (
            <button onClick={() => { setIdInput(''); setIdSearchResult(null); setIdSearchError(null); }}
              className="text-muted-foreground hover:text-foreground transition-colors">
              <X size={14} />
            </button>
          )}
        </div>

        {idSearchError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            <AlertCircle size={14} /> {idSearchError}
          </div>
        )}
        {idSearchResult && (
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground font-mono">#{idSearchResult.id}</p>
              <p className="text-sm font-medium truncate max-w-sm">{idSearchResult.detailedDescription}</p>
              <div className="flex gap-3 text-xs text-muted-foreground">
                <span>{idSearchResult.areaName}</span>
                <span>•</span>
                <span>{getCityName(idSearchResult.cityId)}</span>
                <span>•</span>
                <span>{formatDate(idSearchResult.dateOfOccurrence, lang)}</span>
              </div>
            </div>
            <Button size="sm" variant="outline" className="gap-1 shrink-0 ms-3"
              onClick={() => setSelectedIncident(idSearchResult)}>
              <Eye size={13} />{lang === 'ar' ? 'فتح' : 'Open'}
            </Button>
          </div>
        )}
      </div>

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

        <Select value={filterCityId} onValueChange={setFilterCityId}>
          <SelectTrigger className="w-40" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue placeholder={lang === 'ar' ? 'المدينة' : 'City'} /></SelectTrigger>
          <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <SelectItem value="all">{lang === 'ar' ? 'مدينتي (افتراضي)' : 'My City (Default)'}</SelectItem>
            {cities.map(city => (
              <SelectItem key={city.id} value={String(city.id)}>
                {lang === 'ar' ? city.arabicName : city.englishName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterPubConsent} onValueChange={setFilterPubConsent}>
          <SelectTrigger className="w-44" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue /></SelectTrigger>
          <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <SelectItem value="all">{lang === 'ar' ? 'كل حالات النشر' : 'All Publication'}</SelectItem>
            <SelectItem value="true">{lang === 'ar' ? 'تمت الموافقة على النشر' : 'Approved'}</SelectItem>
            <SelectItem value="false">{lang === 'ar' ? 'بانتظار النشر' : 'Pending'}</SelectItem>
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

      {listError && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <AlertCircle size={16} /> {listError}
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">#</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الوصف' : 'Description'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'المنطقة' : 'Area'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'المدينة' : 'City'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'التاريخ' : 'Date'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الحساسية' : 'Sensitivity'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'النشر' : 'Publication'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'فتح' : 'Open'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-10">
                    {lang === 'ar' ? 'لا يوجد تقارير' : 'No reports found'}
                  </TableCell>
                </TableRow>
              ) : filtered.map(incident => (
                <TableRow key={incident.id} className="cursor-pointer hover:bg-muted/30"
                  onClick={() => setSelectedIncident(incident)}>
                  <TableCell className="text-right text-xs font-mono text-muted-foreground font-bold">#{incident.id}</TableCell>
                  <TableCell className="text-right max-w-xs">
                    <p className="truncate font-medium text-sm">{incident.detailedDescription}</p>
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    <span className="flex items-center gap-1 justify-end">
                      <MapPin size={12} className="text-accent" />{incident.areaName}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    <span className="flex items-center gap-1 justify-end">
                      <Building2 size={12} className="text-muted-foreground" />
                      {getCityName(incident.cityId)}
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
                    <Badge variant="outline" className={`text-xs ${
                      incident.publicationConsent ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'
                    }`}>
                      {incident.publicationConsent ? (lang === 'ar' ? '✓ تمت الموافقة على النشر' : '✓ Approved') : (lang === 'ar' ? 'بانتظار النشر' : 'Pending')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0"
                      onClick={() => setSelectedIncident(incident)}>
                      <Eye size={13} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || loading}>
            {lang === 'ar' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </Button>
          <span className="text-sm text-muted-foreground px-2">
            {lang === 'ar' ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || loading}>
            {lang === 'ar' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </Button>
        </div>
      )}

      <DetailDialog
        incident={selectedIncident}
        token={token}
        lang={lang}
        cities={cities}
        onClose={() => setSelectedIncident(null)}
        onPublished={(id) => {
          setIncidents(prev => prev.map(i => i.id === id ? { ...i, publicationConsent: true } : i));
          setSelectedIncident(prev => prev?.id === id ? { ...prev, publicationConsent: true } : prev);
          fetchStats();
        }}
        onAllowedModification={(id) => {
          setIncidents(prev => prev.map(i => i.id === id ? { ...i, preventModification: false, documentationConsent: false } : i));
          setSelectedIncident(prev => prev?.id === id ? { ...prev, preventModification: false, documentationConsent: false } : prev);
        }}
      />

    </AdminLayout>
  );
};

export default FinalReportsApproval;