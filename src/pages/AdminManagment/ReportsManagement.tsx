import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye, Filter, RefreshCw, ClipboardPlus,
  ChevronLeft, ChevronRight, AlertCircle, MapPin, X,
  CheckCircle, Loader2, User, Calendar, File, Image,
  Video, MessageSquare, ChevronDown, ChevronUp, Paperclip,
  Building2, Hash, AlertTriangle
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
  creationDate: string;
  cityId: number;
  sensitivityScore: number;
  documentationConsent: boolean;
  publicationConsent: boolean;
  perpetratorDescription?: string;
  aiClassification?: string;
  locationDescription?: string;
  legalTeamMemberId?: string;
  preventModification?: boolean;
}

interface City { id: number; arabicName: string; englishName: string; }

interface Victim {
  firstName: string; secondName?: string; thirdName?: string; lastName: string;
  nationalId?: string; gender?: number; birthdate?: string;
  maritalStatus?: number; familySize?: number; phoneNumber?: string;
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
  try { return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return dateStr; }
};

const formatDateTime = (dateStr: string, lang: string) => {
  try { return new Date(dateStr).toLocaleString(lang === 'ar' ? 'ar-PS' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return dateStr; }
};

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; } catch { return null; }
};

const getInjuryLabel = (status: number | undefined, lang: string) => {
  const map: Record<number, [string, string]> = {
    0: ['غير محدد', 'Unknown'], 1: ['لا إصابة', 'No Injury'],
    2: ['خفيفة', 'Minor'], 3: ['خطيرة', 'Serious'],
    4: ['وفاة', 'Death'], 5: ['أخرى', 'Other'],
  };
  if (status === undefined) return '—';
  return map[status]?.[lang === 'ar' ? 0 : 1] ?? String(status);
};

const AREA_CLASS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أ', en: 'A' }, 1: { ar: 'ب', en: 'B' }, 2: { ar: 'ج', en: 'C' },
};
const AREA_TYPE: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أخرى', en: 'Other' }, 1: { ar: 'سكنية', en: 'Residential' },
  2: { ar: 'زراعية', en: 'Agricultural' }, 3: { ar: 'طبية', en: 'Medical' },
  4: { ar: 'تعليمية', en: 'Educational' }, 5: { ar: 'بنية تحتية', en: 'Infrastructure' },
  6: { ar: 'دينية', en: 'Religious' },
};
const GENDER: Record<number, { ar: string; en: string }> = {
  0: { ar: 'ذكر', en: 'Male' }, 1: { ar: 'أنثى', en: 'Female' },
};
const MARITAL: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أعزب', en: 'Single' }, 1: { ar: 'متزوج', en: 'Married' },
  2: { ar: 'مطلق', en: 'Divorced' }, 3: { ar: 'أرمل', en: 'Widowed' },
};
const enumLabel = (map: Record<number, { ar: string; en: string }>, val: number | undefined, lang: string) =>
  val === undefined || val === null ? '—' : (map[val]?.[lang === 'ar' ? 'ar' : 'en'] ?? String(val));

const EvidenceCard = ({ ev, lang }: { ev: Evidence; lang: string }) => {
  const url = ev.fileAddress || ev.fileUrl || ev.url || ev.cloudinaryUrl || ev.filePath || '';
  return (
  <div className="border border-border rounded-xl overflow-hidden bg-muted/20">
    {url && ev.type === 1 && (
      <img src={url} alt={ev.description ?? ''} className="w-full h-28 object-cover"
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

interface DetailDialogProps {
  incident: Incident | null;
  token: string | undefined;
  lang: string;
  cities: City[];
  currentUserId: string | undefined;
  onClose: () => void;
  onAssign: (incident: Incident) => void;
  assigningId: number | null;
  assignSuccess: number | null;
}

const DetailDialog = ({ incident, token, lang, cities, currentUserId, onClose, onAssign, assigningId, assignSuccess }: DetailDialogProps) => {
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [legalNotes, setLegalNotes] = useState<LegalNote[]>([]);
  const [showTestimonies, setShowTestimonies] = useState(true);
  const [showEvidences, setShowEvidences] = useState(true);
  const [showNotes, setShowNotes] = useState(true);
  const [loadingTestimonies, setLoadingTestimonies] = useState(false);
  const [loadingEvidences, setLoadingEvidences] = useState(false);
  const [loadingNotes, setLoadingNotes] = useState(false);

  useEffect(() => {
    if (!incident) return;
    setTestimonies([]); setEvidences([]); setLegalNotes([]);
    setShowTestimonies(false); setShowEvidences(false); setShowNotes(false);
  }, [incident?.id]);

  const loadTestimonies = async () => {
    if (!incident || testimonies.length > 0) return;
    setLoadingTestimonies(true);
    try {
      const json = await fetch(`${BASE_URL}/api/Incident/${incident.id}/Testimonies`, { headers: { Authorization: `Bearer ${token}` } }).then(safeJson);
      const d = json?.data ?? json;
      setTestimonies(Array.isArray(d) ? d : d?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingTestimonies(false); }
  };

  const loadEvidences = async () => {
    if (!incident || evidences.length > 0) return;
    setLoadingEvidences(true);
    try {
      const json = await fetch(`${BASE_URL}/api/Incident/${incident.id}/Evidences`, { headers: { Authorization: `Bearer ${token}` } }).then(safeJson);
      const d = json?.data ?? json;
      setEvidences(Array.isArray(d) ? d : d?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingEvidences(false); }
  };

  const loadNotes = async () => {
    if (!incident || legalNotes.length > 0) return;
    setLoadingNotes(true);
    try {
      const json = await fetch(`${BASE_URL}/api/Incident/${incident.id}/LegalNote`, { headers: { Authorization: `Bearer ${token}` } }).then(safeJson);
      const d = json?.data ?? json;
      setLegalNotes(Array.isArray(d) ? d : d?.items ?? (d?.id ? [d] : []));
    } catch { /* ignore */ }
    finally { setLoadingNotes(false); }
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
            <Hash size={15} className="text-primary" />
            {lang === 'ar' ? `تفاصيل التقرير #${incident.id}` : `Report #${incident.id} Details`}
          </DialogTitle>
          <div className="text-right">
            <span className="flex gap-2 flex-wrap mt-1">
              <Badge variant="outline" className={`text-xs ${
                incident.sensitivityScore >= 8 ? 'bg-red-100 text-red-700 border-red-200'
                : incident.sensitivityScore >= 5 ? 'bg-amber-100 text-amber-700 border-amber-200'
                : 'bg-green-100 text-green-700 border-green-200'
              }`}>{lang === 'ar' ? 'حساسية' : 'Sensitivity'}: {incident.sensitivityScore}/10</Badge>
              <Badge variant="outline" className={`text-xs ${incident.documentationConsent ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>
                {incident.documentationConsent ? (lang === 'ar' ? '✓ تم الموافقة على التوثيق' : '✓ Documentation Approved') : (lang === 'ar' ? 'بانتظار التوثيق' : 'Pending Documentation')}
              </Badge>
              <Badge variant="outline" className={`text-xs ${incident.publicationConsent ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>
                {incident.publicationConsent ? (lang === 'ar' ? '✓ تم الموافقة على النشر' : '✓ Publication Approved') : (lang === 'ar' ? 'بانتظار النشر' : 'Pending Publication')}
              </Badge>
              {incident.legalTeamMemberId && (
                <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700 border-blue-200">
                  {lang === 'ar' ? 'مسند لعضو قانوني' : 'Assigned'}
                </Badge>
              )}
            </span>
          </div>
        </DialogHeader>

        <div className="space-y-4 text-right">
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
            <div className="glass-card p-3 flex items-start gap-2">
              <Calendar size={13} className="text-green-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تاريخ الحادثة' : 'Incident Date'}</p>
                <p className="text-sm font-medium">{formatDate(incident.dateOfOccurrence, lang)}</p>
              </div>
            </div>
            <div className="glass-card p-3 flex items-start gap-2">
              <Calendar size={13} className="text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تاريخ الإضافة' : 'Created'}</p>
                <p className="text-sm font-medium">{formatDate(incident.creationDate, lang)}</p>
              </div>
            </div>
            {incident.areaClass !== undefined && (
              <div className="glass-card p-3">
                <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'تصنيف المنطقة' : 'Area Class'}</p>
                <p className="text-sm font-medium">{enumLabel(AREA_CLASS, incident.areaClass, lang)}</p>
              </div>
            )}
            {incident.areaType !== undefined && (
              <div className="glass-card p-3">
                <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'نوع المنطقة' : 'Area Type'}</p>
                <p className="text-sm font-medium">{enumLabel(AREA_TYPE, incident.areaType, lang)}</p>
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
            <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'الوصف التفصيلي' : 'Detailed Description'}</p>
            <p className="text-sm leading-relaxed">{incident.detailedDescription}</p>
          </div>

          {/* Perpetrator */}
          {incident.perpetratorDescription && (
            <div className="glass-card p-4">
              <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'وصف الجاني' : 'Perpetrator'}</p>
              <p className="text-sm">{incident.perpetratorDescription}</p>
            </div>
          )}

          {/* AI Classification */}
          {incident.aiClassification && (
            <div className="glass-card p-4">
              <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'تصنيف الذكاء الاصطناعي' : 'AI Classification'}</p>
              <p className="text-sm">{incident.aiClassification}</p>
            </div>
          )}

          {/* Testimonies */}
          {(
            <div className="glass-card overflow-hidden">
              <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                onClick={() => { const n = !showTestimonies; setShowTestimonies(n); if (n) loadTestimonies(); }}>
                <span className="text-sm font-bold flex items-center gap-2">
                  <User size={14} className="text-primary" />
                  {lang === 'ar' ? `الشهادات${testimonies.length > 0 ? ` (${testimonies.length})` : ''}` : `Testimonies${testimonies.length > 0 ? ` (${testimonies.length})` : ''}`}
                  {loadingTestimonies && <Loader2 size={12} className="animate-spin" />}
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
                          <span className="text-xs text-muted-foreground font-bold">#{i + 1}</span>
                          <Badge variant="outline" className="text-xs">{getInjuryLabel(t.injuryStatus, lang)}</Badge>
                        </div>
                        {t.personalNarrative && <p className="text-sm leading-relaxed">{t.personalNarrative}</p>}
                        {t.injuryDescription && (
                          <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'الإصابة: ' : 'Injury: '}{t.injuryDescription}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{formatDate(t.issueDate, lang)}</p>
                        {t.victim && (
                          <div className="border border-border rounded-lg p-3 bg-background space-y-1.5">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                              {lang === 'ar' ? 'بيانات الضحية' : 'Victim Details'}
                            </p>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                              <div>
                                <span className="text-muted-foreground">{lang === 'ar' ? 'الاسم: ' : 'Name: '}</span>
                                <span className="font-medium">{[t.victim.firstName, t.victim.secondName, t.victim.thirdName, t.victim.lastName].filter(Boolean).join(' ')}</span>
                              </div>
                              {t.victim.nationalId && <div><span className="text-muted-foreground">{lang === 'ar' ? 'رقم الهوية: ' : 'ID: '}</span><span className="font-medium">{t.victim.nationalId}</span></div>}
                              {t.victim.gender !== undefined && <div><span className="text-muted-foreground">{lang === 'ar' ? 'الجنس: ' : 'Gender: '}</span><span className="font-medium">{enumLabel(GENDER, t.victim.gender, lang)}</span></div>}
                              {t.victim.birthdate && <div><span className="text-muted-foreground">{lang === 'ar' ? 'الميلاد: ' : 'Birthdate: '}</span><span className="font-medium">{formatDate(t.victim.birthdate, lang)}</span></div>}
                              {t.victim.maritalStatus !== undefined && <div><span className="text-muted-foreground">{lang === 'ar' ? 'الحالة: ' : 'Status: '}</span><span className="font-medium">{enumLabel(MARITAL, t.victim.maritalStatus, lang)}</span></div>}
                              {t.victim.familySize !== undefined && <div><span className="text-muted-foreground">{lang === 'ar' ? 'حجم العائلة: ' : 'Family: '}</span><span className="font-medium">{t.victim.familySize}</span></div>}
                              {t.victim.phoneNumber && <div><span className="text-muted-foreground">{lang === 'ar' ? 'الهاتف: ' : 'Phone: '}</span><span className="font-medium">{t.victim.phoneNumber}</span></div>}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  }
                </div>
              )}
            </div>
          )}

          {/* Evidences */}
          {(
            <div className="glass-card overflow-hidden">
              <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                onClick={() => { const n = !showEvidences; setShowEvidences(n); if (n) loadEvidences(); }}>
                <span className="text-sm font-bold flex items-center gap-2">
                  <Paperclip size={14} className="text-amber-500" />
                  {lang === 'ar' ? `الأدلة${evidences.length > 0 ? ` (${evidences.length})` : ''}` : `Evidences${evidences.length > 0 ? ` (${evidences.length})` : ''}`}
                  {loadingEvidences && <Loader2 size={12} className="animate-spin" />}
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
          {(
            <div className="glass-card overflow-hidden">
              <button className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                onClick={() => { const n = !showNotes; setShowNotes(n); if (n) loadNotes(); }}>
                <span className="text-sm font-bold flex items-center gap-2">
                  <MessageSquare size={14} className="text-purple-500" />
                  {lang === 'ar' ? `الملاحظات${legalNotes.length > 0 ? ` (${legalNotes.length})` : ''}` : `Notes${legalNotes.length > 0 ? ` (${legalNotes.length})` : ''}`}
                  {loadingNotes && <Loader2 size={12} className="animate-spin" />}
                </span>
                {showNotes ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              {showNotes && (
                <div className="border-t border-border divide-y divide-border">
                  {legalNotes.length === 0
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
          )}
        </div>

        <DialogFooter className="flex gap-2 pt-2">
          {!incident.legalTeamMemberId ? (
            <Button
              className="gap-2 bg-blue-600 hover:bg-blue-700"
              onClick={() => { onAssign(incident); onClose(); }}
              disabled={assigningId === incident.id || assignSuccess === incident.id}
            >
              {assigningId === incident.id ? <Loader2 size={14} className="animate-spin" />
                : assignSuccess === incident.id ? <CheckCircle size={14} />
                : <ClipboardPlus size={14} />}
              {lang === 'ar' ? 'إضافة للمراجعة' : 'Add for Review'}
            </Button>
          ) : incident.legalTeamMemberId === currentUserId ? (
            <Badge variant="outline" className="text-sm bg-blue-100 text-blue-700 border-blue-200 px-3 py-1.5 flex items-center gap-1">
              <CheckCircle size={13} />{lang === 'ar' ? 'مسندة لي — يمكنني مراجعتها' : 'Assigned to me'}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-sm bg-muted text-muted-foreground px-3 py-1.5 flex items-center">
              {lang === 'ar' ? 'مسندة لعضو قانوني آخر' : 'Assigned to another member'}
            </Badge>
          )}
          <Button variant="outline" onClick={onClose}>{lang === 'ar' ? 'إغلاق' : 'Close'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Main Component 
const ReportsManagement = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const navigate = useNavigate();
  const token = adminUser?.token;

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterCityId, setFilterCityId] = useState<string>('all');
  const [filterDocConsent, setFilterDocConsent] = useState<string>('all');
  const [filterPubConsent, setFilterPubConsent] = useState<string>('all');
  const [filterNationalId, setFilterNationalId] = useState('');
  const [debouncedNationalId, setDebouncedNationalId] = useState('');

  // Selected
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  // Assign
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [assignSuccess, setAssignSuccess] = useState<number | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${BASE_URL}/api/City`, { headers: { Authorization: `Bearer ${token}` } })
      .then(safeJson).then(json => {
        if (json?.data) setCities(Array.isArray(json.data) ? json.data : json.data?.data ?? json.data?.items ?? json.data.items ?? []);
      }).catch(() => {});
  }, [token]);

  const fetchIncidents = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams({ Page: String(page), PageSize: String(PAGE_SIZE) });
      if (filterCityId !== 'all') params.set('CityId', filterCityId);
      if (filterDocConsent !== 'all') params.set('DocumentationConsent', filterDocConsent);
      if (filterPubConsent !== 'all') params.set('PublicationConsent', filterPubConsent);
      if (debouncedNationalId.trim()) params.set('NationalId', debouncedNationalId.trim());

      const res = await fetch(`${BASE_URL}/api/Incident?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (res.status === 401) { setError(lang === 'ar' ? 'انتهت الجلسة' : 'Session expired'); return; }
      if (res.status === 403) { setError(lang === 'ar' ? 'ليس لديك صلاحية' : 'Access denied'); return; }
      if (res.status === 422) {
        const fields = json?.error?.fields;
        setError(fields ? Object.values(fields).join(' | ') : (lang === 'ar' ? 'خطأ في البيانات' : 'Validation error'));
        return;
      }
      if (!res.ok) { setError(lang === 'ar' ? 'فشل تحميل البيانات' : 'Failed to load'); return; }

      const data = json?.data;
      let items: Incident[] = [];
      let total = 0;
      if (data?.items) { items = data.items; total = data.pagination?.totalItems ?? items.length; }
      else if (Array.isArray(data)) { items = data; total = data.length; }

      setIncidents(items);
      setTotalCount(total);
    } catch {
      setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setLoading(false); }
  }, [page, filterCityId, filterDocConsent, filterPubConsent, debouncedNationalId, token, lang]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/BrowseStats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await safeJson(res);
      const d = json?.data ?? {};
      setStatTotal(Number(d.totalCount ?? 0));
      setStatDocumented(Number(d.documentedCount ?? 0));
      setStatPublished(Number(d.publishedCount ?? 0));
    } catch { /* ignore */ }
  }, [token]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);
  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { setPage(1); }, [filterCityId, filterDocConsent, filterPubConsent]);

  const handleAssign = async (incident: Incident) => {
    setAssigningId(incident.id); setAssignError(null); setAssignSuccess(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/AssignToLegalTeamMember`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) {
        const msg = json?.error?.message || json?.message;
        if (res.status === 409) setAssignError(lang === 'ar' ? 'الحادثة مسندة لعضو آخر أو مقفلة أو موثقة مسبقاً' : 'Already assigned, locked, or documented');
        else if (res.status === 403) setAssignError(lang === 'ar' ? 'ليس لديك صلاحية' : 'Access denied');
        else if (res.status === 404) setAssignError(lang === 'ar' ? 'الحادثة غير موجودة' : 'Incident not found');
        else setAssignError(msg || (lang === 'ar' ? 'فشل الإسناد' : 'Assignment failed'));
        return;
      }
      setAssignSuccess(incident.id);
      setIncidents(prev => prev.map(i => i.id === incident.id ? { ...i, legalTeamMemberId: 'me' } : i));
      setTimeout(() => navigate('/admin/legal-review'), 1000);
    } catch {
      setAssignError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setAssigningId(null); }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const getCityName = (cityId: number) => {
    const city = cities.find(c => c.id === cityId);
    return city ? (lang === 'ar' ? city.arabicName : city.englishName) : String(cityId);
  };

  const [idSearchResult, setIdSearchResult] = useState<Incident | null>(null);
  const [idSearchLoading, setIdSearchLoading] = useState(false);
  const [idSearchError, setIdSearchError] = useState<string | null>(null);

  const handleIdSearch = async () => {
    const val = search.trim();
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
      if (found) setIdSearchResult(found);
      else setIdSearchError(lang === 'ar' ? 'لم يتم العثور على الحادثة' : 'Incident not found');
    } catch { setIdSearchError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error'); }
    finally { setIdSearchLoading(false); }
  };

  const handleNationalIdSearch = () => {
    const val = filterNationalId.trim();
    setDebouncedNationalId(val);
    setPage(1);
  };

  const filtered = incidents;

  const [statTotal, setStatTotal] = useState(0);
  const [statDocumented, setStatDocumented] = useState(0);
  const [statPublished, setStatPublished] = useState(0);

  return (
    <AdminLayout title={lang === 'ar' ? 'تصفح التقارير' : 'Browse Reports'}>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: lang === 'ar' ? 'إجمالي الحوادث' : 'Total Incidents', value: statTotal, color: 'text-primary' },
          { label: lang === 'ar' ? 'تمت الموافقة على التوثيق' : 'Documentation Approved', value: statDocumented, color: 'text-green-600' },
          { label: lang === 'ar' ? 'تمت الموافقة على النشر' : 'Publication Approved', value: statPublished, color: 'text-blue-600' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 flex items-center gap-3">
            <div>
              <p className={`text-xl font-bold ${s.color}`}>{loading ? '...' : s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-1">
          <div className="relative">
            <Hash size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input type="number" value={search}
              onChange={e => { setSearch(e.target.value); setIdSearchResult(null); setIdSearchError(null); }}
              onKeyDown={e => { if (e.key === 'Enter') handleIdSearch(); }}
              placeholder={lang === 'ar' ? 'رقم الحادثة...' : 'Incident ID...'}
              className="h-9 rounded-md border border-input bg-background pr-9 pl-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right w-36" />
          </div>
          <Button size="sm" variant="outline" onClick={handleIdSearch}
            disabled={!search.trim() || idSearchLoading} className="h-9 px-3">
            {idSearchLoading ? <Loader2 size={13} className="animate-spin" /> : (lang === 'ar' ? 'بحث' : 'Search')}
          </Button>
          {search && (
            <button onClick={() => { setSearch(''); setIdSearchResult(null); setIdSearchError(null); }}
              className="text-muted-foreground hover:text-foreground"><X size={13} /></button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <div className="relative">
            <input type="text" value={filterNationalId}
              onChange={e => { if (e.target.value !== '' && !e.target.value.trim()) return; setFilterNationalId(e.target.value); }}
              onKeyDown={e => { if (e.key === 'Enter') handleNationalIdSearch(); }}
              placeholder={lang === 'ar' ? 'رقم الهوية...' : 'National ID...'}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-right w-40" />
            {filterNationalId && (
              <button onClick={() => { setFilterNationalId(''); setDebouncedNationalId(''); setPage(1); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X size={12} />
              </button>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={handleNationalIdSearch}
            disabled={!filterNationalId.trim() || loading} className="h-9 px-3">
            {lang === 'ar' ? 'بحث' : 'Search'}
          </Button>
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

        <Select value={filterDocConsent} onValueChange={setFilterDocConsent}>
          <SelectTrigger className="w-48" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue /></SelectTrigger>
          <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <SelectItem value="all">{lang === 'ar' ? 'كل حالات التوثيق' : 'All Documentation'}</SelectItem>
            <SelectItem value="true">{lang === 'ar' ? 'موثّقة — جاهزة للمدير' : 'Documented'}</SelectItem>
            <SelectItem value="false">{lang === 'ar' ? 'غير موثّقة بعد' : 'Not Documented'}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterPubConsent} onValueChange={setFilterPubConsent}>
          <SelectTrigger className="w-44" dir={lang === 'ar' ? 'rtl' : 'ltr'}><SelectValue /></SelectTrigger>
          <SelectContent dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <SelectItem value="all">{lang === 'ar' ? 'كل حالات النشر' : 'All Publication'}</SelectItem>
            <SelectItem value="true">{lang === 'ar' ? 'منشورة للعموم' : 'Published'}</SelectItem>
            <SelectItem value="false">{lang === 'ar' ? 'غير منشورة بعد' : 'Not Published'}</SelectItem>
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" onClick={fetchIncidents} className="gap-1">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </Button>
      </div>

      {(idSearchResult || idSearchError) && (
        <div className={`mb-4 p-3 rounded-xl border ${idSearchError ? 'bg-destructive/10 border-destructive/20' : 'bg-muted/40 border-border'}`}>
          {idSearchError
            ? <div className="flex items-center gap-2 text-destructive text-sm"><AlertCircle size={14} /> {idSearchError}</div>
            : idSearchResult && (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">#{idSearchResult.id} — {formatDate(idSearchResult.dateOfOccurrence, lang)}</p>
                  <p className="text-sm font-medium truncate max-w-md">{idSearchResult.detailedDescription}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setSelectedIncident(idSearchResult)}>
                  <Eye size={13} className="me-1" />{lang === 'ar' ? 'فتح' : 'Open'}
                </Button>
              </div>
            )}
        </div>
      )}

      {/* Feedback */}
      {assignError && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <AlertCircle size={16} /> {assignError}
          <button className="ms-auto" onClick={() => setAssignError(null)}><X size={14} /></button>
        </div>
      )}
      {assignSuccess && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 text-green-700 text-sm">
          <CheckCircle size={16} />
          {lang === 'ar' ? 'تمت الإضافة للمراجعة! جارٍ التوجيه...' : 'Added for review! Redirecting...'}
        </div>
      )}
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
                <TableHead className="text-right w-16">#</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الوصف' : 'Description'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'المنطقة' : 'Area'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'المدينة' : 'City'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'التاريخ' : 'Date'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الحساسية' : 'Sensitivity'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'التوثيق' : 'Doc'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'النشر' : 'Pub'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'حالة الإضافة' : 'Review Status'}</TableHead>
                <TableHead className="text-right">{lang === 'ar' ? 'الإجراءات' : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>{Array.from({ length: 10 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded" /></TableCell>
                  ))}</TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-muted-foreground py-10">
                    {lang === 'ar' ? 'لا توجد نتائج' : 'No results found'}
                  </TableCell>
                </TableRow>
              ) : filtered.map(incident => (
                <TableRow key={incident.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => setSelectedIncident(incident)}>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground font-bold">#{incident.id}</TableCell>
                  <TableCell className="text-right max-w-xs">
                    <p className="truncate font-medium text-sm">{incident.detailedDescription}</p>
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    <span className="flex items-center gap-1 justify-end">
                      <MapPin size={12} className="text-accent" />{incident.areaName}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">{getCityName(incident.cityId)}</TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">{formatDate(incident.dateOfOccurrence, lang)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={`text-xs ${
                      incident.sensitivityScore >= 8 ? 'bg-red-100 text-red-700 border-red-200'
                      : incident.sensitivityScore >= 5 ? 'bg-amber-100 text-amber-700 border-amber-200'
                      : 'bg-green-100 text-green-700 border-green-200'
                    }`}>{incident.sensitivityScore}/10</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={`text-xs ${incident.documentationConsent ? 'bg-green-100 text-green-700 border-green-200' : 'bg-muted text-muted-foreground'}`}>
                      {incident.documentationConsent ? (lang === 'ar' ? '✓ توثيق' : '✓ Doc') : '✗'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={`text-xs ${incident.publicationConsent ? 'bg-green-100 text-green-700 border-green-200' : 'bg-muted text-muted-foreground'}`}>
                      {incident.publicationConsent ? (lang === 'ar' ? '✓ نشر' : '✓ Pub') : '✗'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {incident.legalTeamMemberId ? (
                      <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700 border-purple-200 flex items-center gap-1 w-fit ms-auto">
                        <CheckCircle size={10} />{lang === 'ar' ? 'مضافة' : 'Added'}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground flex items-center gap-1 w-fit ms-auto">
                        <AlertTriangle size={10} />{lang === 'ar' ? 'غير مضافة' : 'Not Added'}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setSelectedIncident(incident)}>
                        <Eye size={13} />
                      </Button>
                      {!incident.legalTeamMemberId ? (
                        <Button size="sm" className="text-xs gap-1 h-7 bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={() => handleAssign(incident)}
                          disabled={assigningId === incident.id || assignSuccess === incident.id}>
                          {assigningId === incident.id ? <Loader2 size={12} className="animate-spin" />
                            : assignSuccess === incident.id ? <CheckCircle size={12} />
                            : <ClipboardPlus size={12} />}
                          {lang === 'ar' ? 'إضافة للمراجعة' : 'Add for Review'}
                        </Button>
                      ) : incident.legalTeamMemberId === adminUser?.id ? (
                        <Button size="sm" className="text-xs gap-1 h-7 bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => navigate('/admin/legal-review')}>
                          <CheckCircle size={12} />{lang === 'ar' ? 'مراجعتها' : 'Review It'}
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-xs bg-muted text-muted-foreground h-7 px-2 flex items-center">
                          {lang === 'ar' ? 'مسندة لعضو آخر' : 'Assigned'}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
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

      {/* Full Detail Dialog */}
      <DetailDialog
        incident={selectedIncident}
        token={token}
        lang={lang}
        cities={cities}
        currentUserId={adminUser?.id}
        onClose={() => setSelectedIncident(null)}
        onAssign={handleAssign}
        assigningId={assigningId}
        assignSuccess={assignSuccess}
      />
    </AdminLayout>
  );
};

export default ReportsManagement;