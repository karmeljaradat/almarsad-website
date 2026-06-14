import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle, MapPin, RefreshCw, AlertCircle, X,
  Unlock, Lock, Paperclip, Users, ChevronLeft,
  ChevronUp, ChevronDown, Sparkles, FileDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import AdminLayout from '@/components/AdminLayout';

const BASE_URL = '';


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

const INJURY_STATUS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أخرى', en: 'Other' },
  1: { ar: 'شهيد', en: 'Killed' },
  2: { ar: 'مصاب', en: 'Injured' },
  3: { ar: 'معتقل', en: 'Arrested' },
  4: { ar: 'مهجّر', en: 'Displaced' },
  5: { ar: 'بخير', en: 'None' },
};

const GENDER: Record<number, { ar: string; en: string }> = {
  0: { ar: 'ذكر', en: 'Male' },
  1: { ar: 'أنثى', en: 'Female' },
};

const MARITAL_STATUS: Record<number, { ar: string; en: string }> = {
  0: { ar: 'أعزب', en: 'Single' },
  1: { ar: 'متزوج', en: 'Married' },
  2: { ar: 'مطلق', en: 'Divorced' },
  3: { ar: 'أرمل', en: 'Widowed' },
};

const enumLabel = (map: Record<number, { ar: string; en: string }>, val: number | undefined, lang: string) => {
  if (val === undefined || val === null) return '—';
  return map[val]?.[lang === 'ar' ? 'ar' : 'en'] ?? String(val);
};

//  Types 

interface Incident {
  id: number;
  detailedDescription: string;
  areaName: string;
  areaClass: number;
  areaType: number;
  locationDescription?: string;
  locationLat?: number;
  locationLng?: number;
  dateOfOccurrence: string;
  creationDate?: string;
  cityId: number;
  documentationConsent: boolean;
  publicationConsent: boolean;
  sensitivityScore: number;
  perpetratorDescription?: string;
  aiClassification?: string;
  preventModification?: boolean;
  fieldResearcherId?: string;
}

interface Evidence {
  id: number;
  type: number;
  fileUrl?: string;
  captureDate: string;
  description?: string;
}

interface Victim {
  firstName: string;
  secondName: string;
  thirdName?: string;
  lastName: string;
  nationalId?: string;
  gender?: number;
  birthdate?: string;
  maritalStatus?: number;
  familySize?: number;
  phoneNumber?: string;
}

interface Testimony {
  id: number;
  personalNarrative?: string;
  issueDate: string;
  injuryStatus?: number;
  injuryDescription?: string;
  victim?: Victim;
}

interface LegalNote {
  id: number;
  content: string;
}

const formatDate = (dateStr: string, lang: string) => {
  try {
    return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return dateStr; }
};

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; }
  catch { return null; }
};

const FinalReportDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const navigate = useNavigate();
  const token = adminUser?.token;

  const [incident, setIncident] = useState<Incident | null>(null);
  const [legalNotes, setLegalNotes] = useState<LegalNote[]>([]);
  const [cities, setCities] = useState<{ id: number; arabicName: string; englishName: string }[]>([]);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [aiLegalMaterials, setAiLegalMaterials] = useState<string | null>(null);
  const [aiLegalAmendment, setAiLegalAmendment] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showAi, setShowAi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingEvidences, setLoadingEvidences] = useState(false);
  const [loadingTestimonies, setLoadingTestimonies] = useState(false);
  const [showEvidences, setShowEvidences] = useState(false);
  const [showTestimonies, setShowTestimonies] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState(false);
  const [allowingMod, setAllowingMod] = useState(false);

  //  Fetch Incident 
  useEffect(() => {
    const fetchIncident = async () => {
      setLoading(true);
      try {
        const [incidentRes, noteRes] = await Promise.allSettled([
          fetch(`${BASE_URL}/api/Incident/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${BASE_URL}/api/Incident/${id}/LegalNote`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        if (incidentRes.status === 'fulfilled' && incidentRes.value.ok) {
          const json = await safeJson(incidentRes.value);
          if (json?.data) setIncident(json.data);
        }

        if (noteRes.status === 'fulfilled' && noteRes.value.ok) {
          const noteJson = await safeJson(noteRes.value);
          if (noteJson?.data) {
            const d = noteJson.data;
            setLegalNotes(Array.isArray(d) ? d : d?.items ?? (d?.id ? [d] : []));
          }
        }
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    if (id) fetchIncident();
  }, [id, token]);

  useEffect(() => {
    fetch(`${BASE_URL}/api/City`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        const items = json?.data ?? [];
        if (Array.isArray(items)) setCities(items);
      }).catch(() => {});
  }, [token]);
  const loadEvidences = async () => {
    setLoadingEvidences(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${id}/Evidences`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (res.ok) setEvidences(Array.isArray(json?.data) ? json.data : json?.data?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingEvidences(false); setShowEvidences(true); }
  };

  //  Load Testimonies 
  const loadTestimonies = async () => {
    setLoadingTestimonies(true);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${id}/Testimonies`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (res.ok) setTestimonies(Array.isArray(json?.data) ? json.data : json?.data?.items ?? []);
    } catch { /* ignore */ }
    finally { setLoadingTestimonies(false); setShowTestimonies(true); }
  };

  //  Publication Consent 
  const handlePublish = async () => {
    if (!incident) return;
    setPublishingId(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/GivePublicationConsent`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) {
        const msg = json?.error?.message || json?.message;
        if (res.status === 409) setActionError(lang === 'ar' ? 'الحادثة غير مؤهلة — تأكد من موافقة التوثيق والإقفال' : 'Not eligible — check documentation consent and lock');
        else setActionError(msg || (lang === 'ar' ? 'فشل إعطاء موافقة النشر' : 'Failed'));
        return;
      }
      setIncident(prev => prev ? { ...prev, publicationConsent: true } : prev);
      setActionSuccess(lang === 'ar' ? 'تمت الموافقة على النشر بنجاح' : 'Publication consent given');
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error'); }
    finally { setPublishingId(false); }
  };

  //  Allow Modification 
  const handleAllowModification = async () => {
    if (!incident) return;
    setAllowingMod(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch(`${BASE_URL}/api/Incident/${incident.id}/AllowModification`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await safeJson(res);
      if (!res.ok) { setActionError(json?.message || (lang === 'ar' ? 'فشل السماح بالتعديل' : 'Failed')); return; }
      setIncident(prev => prev ? { ...prev, documentationConsent: false, preventModification: false } : prev);
      setActionSuccess(lang === 'ar' ? 'تم السماح للفريق القانوني بالتعديل' : 'Legal team allowed to modify');
    } catch { setActionError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Connection error'); }
    finally { setAllowingMod(false); }
  };

  const handleAiAnalysis = async () => {
    if (!incident) return;
    setAiLoading(true);
    setAiError(null);
    setShowAi(true);

    const prompt = `أنت مستشار قانوني متخصص في القانون الدولي الإنساني وحقوق الإنسان.
بناءً على وصف الحادثة التالية، أرجع JSON فقط بدون أي نص إضافي بهذا الشكل:
{
  "legalMaterials": [
    { "article": "اسم المادة أو البروتوكول", "description": "شرح مختصر لكيفية انتهاكها" }
  ],
  "legalAmendment": {
    "summary": "ملخص التعديل القانوني المقترح",
    "recommendations": ["توصية 1", "توصية 2", "توصية 3"]
  }
}

وصف الحادثة: ${incident.detailedDescription}
نوع المنطقة: ${AREA_TYPE[incident.areaType]?.[lang === 'ar' ? 'ar' : 'en'] ?? ''}
تصنيف المنطقة: ${AREA_CLASS[incident.areaClass]?.[lang === 'ar' ? 'ar' : 'en'] ?? ''}
${incident.perpetratorDescription ? 'وصف الجاني: ' + incident.perpetratorDescription : ''}`;

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const json = await res.json();
      const raw = json?.content?.[0]?.text ?? '';
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      setAiLegalMaterials(JSON.stringify(parsed.legalMaterials ?? []));
      setAiLegalAmendment(JSON.stringify(parsed.legalAmendment ?? {}));
    } catch {
      setAiError(lang === 'ar' ? 'فشل تحليل الذكاء الاصطناعي' : 'AI analysis failed');
    } finally {
      setAiLoading(false);
    }
  };

  const downloadJson = (data: string, filename: string) => {
    const blob = new Blob([JSON.stringify(JSON.parse(data), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const getCityName = (cityId: number) => {
    const city = cities.find(c => c.id === cityId);
    if (!city) return String(cityId);
    return lang === 'ar' ? city.arabicName : city.englishName;
  };

  const EVIDENCE_TYPE: Record<number, { ar: string; en: string }> = {
    0: { ar: 'أخرى', en: 'Other' },
    1: { ar: 'صورة', en: 'Image' },
    2: { ar: 'فيديو', en: 'Video' },
    3: { ar: 'مستند', en: 'Document' },
  };

  if (loading) {
    return (
      <AdminLayout title={lang === 'ar' ? 'تفاصيل التقرير' : 'Report Details'}>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (!incident) {
    return (
      <AdminLayout title={lang === 'ar' ? 'تفاصيل التقرير' : 'Report Details'}>
        <div className="text-center py-20 text-muted-foreground">
          <p>{lang === 'ar' ? 'لم يتم العثور على الحادثة' : 'Incident not found'}</p>
          <Button variant="outline" className="mt-4 gap-1" onClick={() => navigate('/admin/final-reports')}>
            {lang === 'ar' ? <><ChevronLeft size={14} />{'العودة'}</> : <><ChevronLeft size={14} />{'Back'}</>}
          </Button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={`${lang === 'ar' ? 'تقرير' : 'Report'} #${incident.id}`}>

      {/* Back + Actions */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="outline" size="sm" onClick={() => navigate('/admin/final-reports')} className="gap-1">
          <ChevronLeft size={14} />{lang === 'ar' ? 'العودة للقائمة' : 'Back to List'}
        </Button>
        <div className="flex gap-2">
          {incident.preventModification && (
            <Button variant="outline" onClick={handleAllowModification} disabled={allowingMod} className="gap-1">
              {allowingMod ? <RefreshCw size={14} className="animate-spin" /> : <Unlock size={14} />}
              {lang === 'ar' ? 'السماح بالتعديل' : 'Allow Modification'}
            </Button>
          )}
          {!incident.publicationConsent && (
            <Button onClick={handlePublish} disabled={publishingId} className="gap-1 bg-green-600 hover:bg-green-700">
              {publishingId ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              {lang === 'ar' ? 'الموافقة على النشر' : 'Publication Consent'}
            </Button>
          )}
        </div>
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

      <div className="flex gap-2 flex-wrap justify-end mb-4">
        <Badge variant="outline" className={`text-xs ${incident.documentationConsent ? 'bg-green-100 text-green-700 border-green-200' : 'bg-muted text-muted-foreground'}`}>
          {lang === 'ar' ? (incident.documentationConsent ? 'تمت الموافقة على التوثيق' : 'لم تتم الموافقة على التوثيق') : (incident.documentationConsent ? 'Documentation Approved' : 'Documentation Pending')}
        </Badge>
        <Badge variant="outline" className={`text-xs ${incident.publicationConsent ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
          {lang === 'ar' ? (incident.publicationConsent ? 'تم الموافقة على النشر' : 'لم تتم الموافقة على النشر') : (incident.publicationConsent ? 'Publication Approved' : 'Publication Pending')}
        </Badge>
        {incident.preventModification && (
          <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700 border-amber-200">
            <Lock size={10} className="mr-1" />
            {lang === 'ar' ? 'مقفلة عن التحديث' : 'Locked from Editing'}
          </Badge>
        )}
      </div>

      {/* Description */}
      <div className="bg-muted/40 rounded-xl p-4 border border-border mb-4">
        <p className="text-xs text-muted-foreground mb-1 font-medium">{lang === 'ar' ? 'الوصف التفصيلي' : 'Description'}</p>
        <p className="text-sm leading-relaxed">{incident.detailedDescription}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="glass-card p-3">
          <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'المنطقة' : 'Area'}</p>
          <p className="font-bold flex items-center gap-1 justify-end">
            <MapPin size={12} className="text-accent" />{incident.areaName}
          </p>
        </div>
        <div className="glass-card p-3">
          <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'المدينة' : 'City'}</p>
          <p className="font-bold">{getCityName(incident.cityId)}</p>
        </div>
        <div className="glass-card p-3">
          <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'تصنيف المنطقة' : 'Area Class'}</p>
          <p className="font-bold">{enumLabel(AREA_CLASS, incident.areaClass, lang)}</p>
        </div>
        <div className="glass-card p-3">
          <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'نوع المنطقة' : 'Area Type'}</p>
          <p className="font-bold">{enumLabel(AREA_TYPE, incident.areaType, lang)}</p>
        </div>
        <div className="glass-card p-3">
          <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'التاريخ' : 'Date'}</p>
          <p className="font-bold">{formatDate(incident.dateOfOccurrence, lang)}</p>
        </div>
        <div className="glass-card p-3">
          <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'الحساسية' : 'Sensitivity'}</p>
          <p className="font-bold">{incident.sensitivityScore}/10</p>
        </div>
        {incident.locationLat !== undefined && incident.locationLng !== undefined && (
          <div className="glass-card p-3 col-span-2">
            <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'الإحداثيات' : 'Coordinates'}</p>
            <p className="font-mono text-sm">{incident.locationLat.toFixed(6)}, {incident.locationLng.toFixed(6)}</p>
          </div>
        )}
        {incident.locationDescription && (
          <div className="glass-card p-3 col-span-2">
            <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'وصف الموقع' : 'Location'}</p>
            <p className="text-sm">{incident.locationDescription}</p>
          </div>
        )}
        {incident.perpetratorDescription && (
          <div className="glass-card p-3 col-span-2">
            <p className="text-muted-foreground text-xs mb-1">{lang === 'ar' ? 'وصف الجاني' : 'Perpetrator'}</p>
            <p className="text-sm">{incident.perpetratorDescription}</p>
          </div>
        )}
      </div>

      {/* AI Analysis */}
      <div className="border border-border rounded-xl overflow-hidden mb-4">
        <button
          className="w-full flex items-center justify-between p-3 text-sm font-medium hover:bg-muted/30 transition-colors"
          onClick={() => { if (!showAi || (!aiLegalMaterials && !aiError)) handleAiAnalysis(); else setShowAi(v => !v); }}
        >
          <span className="flex items-center gap-1.5">
            <Sparkles size={14} className="text-accent" />
            {lang === 'ar' ? 'التحليل القانوني بالذكاء الاصطناعي' : 'AI Legal Analysis'}
            {aiLoading && <RefreshCw size={12} className="animate-spin ms-1" />}
          </span>
          {showAi ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showAi && (
          <div className="p-4 border-t border-border space-y-4">
            {aiError && (
              <p className="text-sm text-destructive">{aiError}</p>
            )}
            {aiLoading && (
              <p className="text-sm text-muted-foreground text-center py-4">
                {lang === 'ar' ? 'جاري التحليل...' : 'Analyzing...'}
              </p>
            )}

            {/* Legal Materials */}
            {aiLegalMaterials && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {lang === 'ar' ? 'المواد القانونية المنتهكة' : 'Violated Legal Articles'}
                  </p>
                  <button
                    onClick={() => downloadJson(aiLegalMaterials, `legal-materials-${id}.json`)}
                    className="flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    <FileDown size={12} />
                    {lang === 'ar' ? 'تحميل JSON' : 'Download JSON'}
                  </button>
                </div>
                {(JSON.parse(aiLegalMaterials) as { article: string; description: string }[]).map((item, i) => (
                  <div key={i} className="bg-muted/30 rounded-lg p-3 space-y-1">
                    <p className="text-xs font-bold text-foreground">{item.article}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Legal Amendment */}
            {aiLegalAmendment && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {lang === 'ar' ? 'التعديل القانوني المقترح' : 'Proposed Legal Amendment'}
                  </p>
                  <button
                    onClick={() => downloadJson(aiLegalAmendment, `legal-amendment-${id}.json`)}
                    className="flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    <FileDown size={12} />
                    {lang === 'ar' ? 'تحميل JSON' : 'Download JSON'}
                  </button>
                </div>
                {(() => {
                  const d = JSON.parse(aiLegalAmendment) as { summary: string; recommendations: string[] };
                  return (
                    <div className="bg-muted/30 rounded-lg p-3 space-y-2">
                      <p className="text-xs leading-relaxed">{d.summary}</p>
                      {d.recommendations?.length > 0 && (
                        <ul className="space-y-1 mt-2">
                          {d.recommendations.map((r, i) => (
                            <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <span className="text-accent mt-0.5">•</span> {r}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Legal Notes */}
      {legalNotes.length > 0 && (
        <div className="space-y-2 mb-4">
          <p className="text-xs text-muted-foreground font-medium px-1">
            {lang === 'ar' ? `الملاحظات القانونية (${legalNotes.length})` : `Legal Notes (${legalNotes.length})`}
          </p>
          {legalNotes.map((note, i) => (
            <div key={note.id} className="bg-muted/40 rounded-xl p-4 border border-border">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-muted-foreground">#{i + 1}</span>
              </div>
              <p className="text-sm leading-relaxed">{note.content}</p>
            </div>
          ))}
        </div>
      )}

      {/* Evidences */}
      <div className="border border-border rounded-xl overflow-hidden mb-3">
        <button className="w-full flex items-center justify-between p-3 text-sm font-medium hover:bg-muted/30 transition-colors"
          onClick={() => { if (!showEvidences) loadEvidences(); else setShowEvidences(false); }}>
          <span className="flex items-center gap-1">
            <Paperclip size={14} />{lang === 'ar' ? 'الأدلة' : 'Evidences'}
            {loadingEvidences && <RefreshCw size={12} className="animate-spin ms-1" />}
          </span>
          {showEvidences ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {showEvidences && (
          <div className="p-3 border-t border-border space-y-2">
            {evidences.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-2">{lang === 'ar' ? 'لا يوجد أدلة' : 'No evidences'}</p>
              : evidences.map(ev => (
                <div key={ev.id} className="p-3 bg-muted/30 rounded-lg text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{formatDate(ev.captureDate, lang)}</span>
                    <Badge variant="outline" className="text-xs">
                      {enumLabel(EVIDENCE_TYPE, ev.type, lang)}
                    </Badge>
                  </div>
                  {ev.description && <p className="text-muted-foreground text-xs">{ev.description}</p>}
                  {ev.fileUrl && (
                    <a href={ev.fileUrl} target="_blank" rel="noreferrer"
                      className="text-xs text-primary hover:underline block">
                      {lang === 'ar' ? 'فتح الملف ←' : '→ Open file'}
                    </a>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="border border-border rounded-xl overflow-hidden">
        <button className="w-full flex items-center justify-between p-3 text-sm font-medium hover:bg-muted/30 transition-colors"
          onClick={() => { if (!showTestimonies) loadTestimonies(); else setShowTestimonies(false); }}>
          <span className="flex items-center gap-1">
            <Users size={14} />{lang === 'ar' ? 'الشهادات' : 'Testimonies'}
            {loadingTestimonies && <RefreshCw size={12} className="animate-spin ms-1" />}
          </span>
          {showTestimonies ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {showTestimonies && (
          <div className="p-3 border-t border-border space-y-3">
            {testimonies.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-2">{lang === 'ar' ? 'لا توجد شهادات' : 'No testimonies'}</p>
              : testimonies.map(t => (
                <div key={t.id} className="p-3 bg-muted/30 rounded-lg text-sm space-y-3">

                  {/* بيانات الشهادة */}
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="text-xs text-muted-foreground">{formatDate(t.issueDate, lang)}</span>
                    {t.injuryStatus !== undefined && (
                      <Badge variant="outline" className="text-xs">
                        {enumLabel(INJURY_STATUS, t.injuryStatus, lang)}
                      </Badge>
                    )}
                  </div>

                  {t.personalNarrative && (
                    <p className="text-sm text-right leading-relaxed">{t.personalNarrative}</p>
                  )}

                  {t.injuryDescription && (
                    <p className="text-xs text-muted-foreground text-right">{t.injuryDescription}</p>
                  )}

                  {t.victim && (
                    <div className="border border-border rounded-lg p-3 space-y-2 bg-background">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                        {lang === 'ar' ? 'بيانات الضحية' : 'Victim Details'}
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}: </span>
                          <span className="font-medium">
                            {[t.victim.firstName, t.victim.secondName, t.victim.thirdName, t.victim.lastName].filter(Boolean).join(' ')}
                          </span>
                        </div>
                        {t.victim.nationalId && (
                          <div>
                            <span className="text-muted-foreground">{lang === 'ar' ? 'رقم الهوية' : 'National ID'}: </span>
                            <span className="font-medium">{t.victim.nationalId}</span>
                          </div>
                        )}
                        {t.victim.gender !== undefined && (
                          <div>
                            <span className="text-muted-foreground">{lang === 'ar' ? 'الجنس' : 'Gender'}: </span>
                            <span className="font-medium">{enumLabel(GENDER, t.victim.gender, lang)}</span>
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
                        {t.victim.familySize !== undefined && (
                          <div>
                            <span className="text-muted-foreground">{lang === 'ar' ? 'حجم العائلة' : 'Family Size'}: </span>
                            <span className="font-medium">{t.victim.familySize}</span>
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
    </AdminLayout>
  );
};

export default FinalReportDetail;