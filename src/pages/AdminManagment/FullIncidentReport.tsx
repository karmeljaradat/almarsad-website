import { useState, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, Upload, X, Plus, ChevronDown, User, Home, FileText, Image, Video, File } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

//Types 
interface UploadedFile {
  id: string;
  name: string;
  type: 'photo' | 'video' | 'document';
  date: string;
}

interface Victim {
  id: string;
  firstName: string;
  lastName: string;
  nationalId: string;
  gender: 'male' | 'female';
  birthDate: string;
  phone: string;
  personalNarrative: string;
  hardestMoment: string;
  internationalDemand: string;
}

interface FormData {
  // Step 1 - Details
  dateOfOccurrence: string;
  detailedDescription: string;
  witnessCount: string;
  areaClassification: string;
  exactAddress: string;
  coordinates: string;
  // Step 2 - Evidence
  uploadedFiles: UploadedFile[];
  // Step 3 - Victims
  victims: Victim[];
  // Step 4 - Residence
  residenceAddress: string;
  housingType: string;
  ownershipStatus: string;
  residenceSince: string;
  hasOwnershipDocuments: boolean;
  // Step 5 - Consent
  consentDocumentation: boolean;
  consentPublication: boolean;
}

interface FullIncidentReportProps {
  onBack: () => void;
  onSubmit?: (data: FormData) => void;
}

const STEPS = ['Details', 'Evidence', 'Victims', 'Residence', 'Review'];

const inputClass = 'w-full px-4 py-3 rounded-xl border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 transition-shadow placeholder:text-muted-foreground/60';
const labelClass = 'block text-sm font-semibold text-foreground mb-1.5';

//Step Indicator
const StepIndicator = ({ current, total }: { current: number; total: number }) => (
  <div className="flex items-center justify-center gap-1.5 mb-6">
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} className="flex items-center gap-1.5">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
          i < current
            ? 'bg-accent text-accent-foreground'
            : i === current
            ? 'bg-accent text-accent-foreground ring-4 ring-accent/20'
            : 'bg-muted text-muted-foreground'
        }`}>
          {i < current ? <Check size={14} /> : i + 1}
        </div>
        {i < total - 1 && (
          <div className={`w-6 h-0.5 rounded-full transition-all ${i < current ? 'bg-accent' : 'bg-muted'}`} />
        )}
      </div>
    ))}
  </div>
);

//Step Labels
const StepLabels = ({ current, lang }: { current: number; lang: string }) => {
  const labels = lang === 'ar'
    ? ['التفاصيل', 'الأدلة', 'الضحايا', 'السكن', 'المراجعة']
    : ['Details', 'Evidence', 'Victims', 'Residence', 'Review'];
  return (
    <div className="flex items-center justify-center gap-1 mb-6 overflow-x-auto">
      {labels.map((label, i) => (
        <span key={i} className={`text-[10px] font-semibold px-2 transition-colors flex-shrink-0 ${
          i === current ? 'text-accent' : i < current ? 'text-accent/60' : 'text-muted-foreground'
        }`}>{label}</span>
      ))}
    </div>
  );
};

//Main Component 
const FullIncidentReport = ({ onBack, onSubmit }: FullIncidentReportProps) => {
  const { lang } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormData>({
    dateOfOccurrence: '',
    detailedDescription: '',
    witnessCount: '',
    areaClassification: '',
    exactAddress: '',
    coordinates: '',
    uploadedFiles: [],
    victims: [],
    residenceAddress: '',
    housingType: '',
    ownershipStatus: '',
    residenceSince: '',
    hasOwnershipDocuments: false,
    consentDocumentation: false,
    consentPublication: false,
  });

  const update = (key: keyof FormData, value: FormData[keyof FormData]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  //Step 1: Details 
  const Step1 = () => (
    <div className="space-y-5">
      <div>
        <label className={labelClass}>
          {lang === 'ar' ? 'تاريخ الوقوع' : 'Date of Occurrence'} *
        </label>
        <input type="date" value={form.dateOfOccurrence}
          onChange={e => update('dateOfOccurrence', e.target.value)}
          className={inputClass} required />
      </div>

      <div>
        <label className={labelClass}>
          {lang === 'ar' ? 'الوصف التفصيلي' : 'Detailed Description'} *
        </label>
        <textarea
          value={form.detailedDescription}
          onChange={e => update('detailedDescription', e.target.value)}
          rows={5}
          placeholder={lang === 'ar' ? 'اكتب وصفاً تفصيلياً للحادثة...' : 'Write a detailed description of the incident...'}
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>{lang === 'ar' ? 'عدد الشهود' : 'Witness Count'}</label>
          <input type="number" min="0" value={form.witnessCount}
            onChange={e => update('witnessCount', e.target.value)}
            placeholder="0" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>{lang === 'ar' ? 'تصنيف المنطقة' : 'Area Classification'}</label>
          <div className="relative">
            <select value={form.areaClassification}
              onChange={e => update('areaClassification', e.target.value)}
              className={`${inputClass} appearance-none pr-8`}>
              <option value="">--</option>
              <option value="area_a">Area A</option>
              <option value="area_b">Area B</option>
              <option value="area_c">Area C</option>
              <option value="jerusalem">Jerusalem</option>
              <option value="gaza">Gaza</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      <div>
        <label className={labelClass}>{lang === 'ar' ? 'تفاصيل الموقع' : 'Location Details'}</label>
        <input type="text" value={form.exactAddress}
          onChange={e => update('exactAddress', e.target.value)}
          placeholder={lang === 'ar' ? 'العنوان التفصيلي' : 'Exact Address'}
          className={`${inputClass} mb-2`} />
        <div className="relative">
          <input type="text" value={form.coordinates}
            onChange={e => update('coordinates', e.target.value)}
            placeholder="31.5295, 35.1035"
            className={`${inputClass} pr-10`} />
          <MapPin size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent" />
        </div>
      </div>
    </div>
  );

  //Step 2: Evidence 
  const addFile = (type: UploadedFile['type']) => {
    const names = {
      photo: `photo_00${form.uploadedFiles.filter(f => f.type === 'photo').length + 1}.jpg`,
      video: `video_00${form.uploadedFiles.filter(f => f.type === 'video').length + 1}.mp4`,
      document: `document_00${form.uploadedFiles.filter(f => f.type === 'document').length + 1}.pdf`,
    };
    const newFile: UploadedFile = {
      id: Date.now().toString(),
      name: names[type],
      type,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    update('uploadedFiles', [...form.uploadedFiles, newFile]);
  };

  const removeFile = (id: string) =>
    update('uploadedFiles', form.uploadedFiles.filter(f => f.id !== id));

  const fileTypeConfig = {
    photo: { label: 'Photos', sublabel: 'JPG, PNG', icon: <Image size={22} className="text-blue-500" />, badge: 'Photo', badgeClass: 'bg-blue-100 text-blue-700' },
    video: { label: 'Videos', sublabel: 'MP4, MOV', icon: <Video size={22} className="text-green-500" />, badge: 'Video', badgeClass: 'bg-green-100 text-green-700' },
    document: { label: 'Documents', sublabel: 'PDF, DOCX', icon: <File size={22} className="text-amber-500" />, badge: 'Doc', badgeClass: 'bg-amber-100 text-amber-700' },
  };

  const Step2 = () => (
    <div className="space-y-4">
      {(['photo', 'video', 'document'] as const).map((type) => {
        const config = fileTypeConfig[type];
        return (
          <button key={type} onClick={() => addFile(type)}
            className="w-full flex items-center justify-between p-4 rounded-2xl border border-border bg-card hover:border-accent/40 hover:bg-accent/5 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                {config.icon}
              </div>
              <div className="text-start">
                <p className="font-bold text-foreground text-sm">{config.label}</p>
                <p className="text-xs text-muted-foreground">{config.sublabel}</p>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full border-2 border-accent flex items-center justify-center text-accent">
              <Plus size={16} />
            </div>
          </button>
        );
      })}

      {form.uploadedFiles.length > 0 && (
        <div>
          <p className="text-sm font-bold text-foreground mb-3">
            {lang === 'ar' ? `الملفات المرفوعة (${form.uploadedFiles.length})` : `Uploaded Files (${form.uploadedFiles.length})`}
          </p>
          <div className="space-y-2">
            {form.uploadedFiles.map((file) => {
              const config = fileTypeConfig[file.type];
              return (
                <div key={file.id} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    {config.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {lang === 'ar' ? 'أُضيف' : 'Added'} {file.date}
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${config.badgeClass}`}>
                    {config.badge}
                  </span>
                  <button onClick={() => removeFile(file.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors ml-1">
                    <X size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  //Step 3: Victims
  const addVictim = () => {
    const newVictim: Victim = {
      id: Date.now().toString(),
      firstName: '', lastName: '', nationalId: '',
      gender: 'male', birthDate: '', phone: '',
      personalNarrative: '', hardestMoment: '', internationalDemand: '',
    };
    update('victims', [...form.victims, newVictim]);
  };

  const updateVictim = (id: string, key: keyof Victim, value: Victim[keyof Victim]) => {
    update('victims', form.victims.map(v => v.id === id ? { ...v, [key]: value } : v));
  };

  const removeVictim = (id: string) =>
    update('victims', form.victims.filter(v => v.id !== id));

  const Step3 = () => (
    <div className="space-y-4">
      <button onClick={addVictim}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-accent/40 text-accent font-semibold text-sm hover:bg-accent/5 transition-colors">
        <Plus size={18} />
        {lang === 'ar' ? 'إضافة ضحية' : 'Add Victim'}
      </button>

      {form.victims.map((victim, idx) => (
        <div key={victim.id} className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-muted/50">
            <p className="font-bold text-foreground text-sm">
              {lang === 'ar' ? `الضحية #${idx + 1}` : `Victim #${idx + 1}`}
            </p>
            <button onClick={() => removeVictim(victim.id)}
              className="text-muted-foreground hover:text-destructive transition-colors">
              <X size={16} />
            </button>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{lang === 'ar' ? 'الاسم الأول' : 'First Name'}</label>
                <input type="text" value={victim.firstName}
                  onChange={e => updateVictim(victim.id, 'firstName', e.target.value)}
                  className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{lang === 'ar' ? 'اسم العائلة' : 'Last Name'}</label>
                <input type="text" value={victim.lastName}
                  onChange={e => updateVictim(victim.id, 'lastName', e.target.value)}
                  className={inputClass} />
              </div>
            </div>
            <div>
              <label className={labelClass}>{lang === 'ar' ? 'رقم الهوية' : 'National ID'}</label>
              <input type="text" value={victim.nationalId}
                onChange={e => updateVictim(victim.id, 'nationalId', e.target.value)}
                className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{lang === 'ar' ? 'الجنس' : 'Gender'}</label>
              <div className="flex gap-4">
                {(['male', 'female'] as const).map(g => (
                  <label key={g} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name={`gender-${victim.id}`}
                      checked={victim.gender === g}
                      onChange={() => updateVictim(victim.id, 'gender', g)}
                      className="accent-accent" />
                    <span className="text-sm text-foreground">
                      {g === 'male' ? (lang === 'ar' ? 'ذكر' : 'Male') : (lang === 'ar' ? 'أنثى' : 'Female')}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{lang === 'ar' ? 'تاريخ الميلاد' : 'Birth Date'}</label>
                <input type="date" value={victim.birthDate}
                  onChange={e => updateVictim(victim.id, 'birthDate', e.target.value)}
                  className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{lang === 'ar' ? 'الهاتف' : 'Phone'}</label>
                <input type="tel" value={victim.phone}
                  onChange={e => updateVictim(victim.id, 'phone', e.target.value)}
                  className={inputClass} />
              </div>
            </div>
            <div className="pt-2 border-t border-border">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                {lang === 'ar' ? 'الشهادة الشخصية' : 'Personal Testimony'}
              </p>
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>{lang === 'ar' ? 'الرواية الشخصية' : 'Personal Narrative'}</label>
                  <textarea value={victim.personalNarrative}
                    onChange={e => updateVictim(victim.id, 'personalNarrative', e.target.value)}
                    rows={3} placeholder={lang === 'ar' ? 'صف التأثير الشخصي لهذه الحادثة...' : 'Describe the personal impact of this incident...'}
                    className={`${inputClass} resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>{lang === 'ar' ? 'أصعب لحظة' : 'Hardest Moment'}</label>
                  <textarea value={victim.hardestMoment}
                    onChange={e => updateVictim(victim.id, 'hardestMoment', e.target.value)}
                    rows={2} placeholder={lang === 'ar' ? 'ما كانت أصعب لحظة؟' : 'What was the most difficult moment?'}
                    className={`${inputClass} resize-none`} />
                </div>
                <div>
                  <label className={labelClass}>
                    {lang === 'ar' ? 'المطلب الدولي' : 'International Demand'}
                    <span className="text-muted-foreground font-normal ml-1">{lang === 'ar' ? '(اختياري)' : '(Optional)'}</span>
                  </label>
                  <textarea value={victim.internationalDemand}
                    onChange={e => updateVictim(victim.id, 'internationalDemand', e.target.value)}
                    rows={2} placeholder={lang === 'ar' ? 'ماذا تطلب من المجتمع الدولي؟' : 'What do you demand from the international community?'}
                    className={`${inputClass} resize-none`} />
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      {form.victims.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <User size={36} className="mx-auto mb-2 opacity-30" />
          <p className="text-sm">{lang === 'ar' ? 'لم يتم إضافة ضحايا بعد' : 'No victims added yet'}</p>
        </div>
      )}
    </div>
  );

  //Step 4: Residence
  const Step4 = () => (
    <div className="space-y-5">
      <div>
        <label className={labelClass}>
          {lang === 'ar' ? 'العنوان الدقيق' : 'Exact Address'} *
        </label>
        <input type="text" value={form.residenceAddress}
          onChange={e => update('residenceAddress', e.target.value)}
          placeholder={lang === 'ar' ? 'العنوان التفصيلي للسكن' : 'Detailed residence address'}
          className={inputClass} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>{lang === 'ar' ? 'نوع السكن' : 'Housing Type'}</label>
          <div className="relative">
            <select value={form.housingType} onChange={e => update('housingType', e.target.value)}
              className={`${inputClass} appearance-none`}>
              <option value="">--</option>
              <option value="house">{lang === 'ar' ? 'منزل' : 'House'}</option>
              <option value="apartment">{lang === 'ar' ? 'شقة' : 'Apartment'}</option>
              <option value="tent">{lang === 'ar' ? 'خيمة' : 'Tent'}</option>
              <option value="other">{lang === 'ar' ? 'أخرى' : 'Other'}</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
        <div>
          <label className={labelClass}>{lang === 'ar' ? 'حالة الملكية' : 'Ownership Status'}</label>
          <div className="relative">
            <select value={form.ownershipStatus} onChange={e => update('ownershipStatus', e.target.value)}
              className={`${inputClass} appearance-none`}>
              <option value="">--</option>
              <option value="owner">{lang === 'ar' ? 'مالك' : 'Owner'}</option>
              <option value="renter">{lang === 'ar' ? 'مستأجر' : 'Renter'}</option>
              <option value="other">{lang === 'ar' ? 'أخرى' : 'Other'}</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      <div>
        <label className={labelClass}>{lang === 'ar' ? 'ساكن منذ' : 'Residence Since'}</label>
        <input type="text" value={form.residenceSince}
          onChange={e => update('residenceSince', e.target.value)}
          placeholder={lang === 'ar' ? 'مثال: مارس 2005' : 'e.g. March 2005'}
          className={inputClass} />
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-foreground text-sm">
              {lang === 'ar' ? 'هل يوجد وثائق ملكية؟' : 'Has Ownership Documents?'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {lang === 'ar' ? 'إثبات قانوني للملكية' : 'Legal proof of ownership'}
            </p>
          </div>
          <button
            onClick={() => update('hasOwnershipDocuments', !form.hasOwnershipDocuments)}
            className={`relative w-12 h-6 rounded-full transition-colors ${form.hasOwnershipDocuments ? 'bg-accent' : 'bg-muted'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${form.hasOwnershipDocuments ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>
        {form.hasOwnershipDocuments && (
          <div className="mt-3 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/40 flex items-start gap-2">
            <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-white text-[9px] font-bold">i</span>
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-400">
              {lang === 'ar'
                ? 'سيتم استخدام وثائق الملكية كدليل داعم في الإجراءات القانونية.'
                : 'Ownership documents will be used as supporting evidence in legal proceedings.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );

  //Step 5: Review
  const Step5 = () => (
    <div className="space-y-5">
      <div>
        <p className="text-base font-black text-foreground mb-1">
          {lang === 'ar' ? 'راجع تقريرك' : 'Review Your Report'}
        </p>
        <p className="text-xs text-muted-foreground">
          {lang === 'ar' ? 'يرجى مراجعة جميع الأقسام قبل الإرسال.' : 'Please review all sections before submitting.'}
        </p>
      </div>

      {[
        {
          icon: <FileText size={18} className="text-accent" />,
          title: lang === 'ar' ? 'تفاصيل الحادثة' : 'Incident Details',
          value: form.dateOfOccurrence
            ? `${form.dateOfOccurrence} · ${form.exactAddress || (lang === 'ar' ? 'لا يوجد عنوان' : 'No address')}`
            : (lang === 'ar' ? 'غير مكتمل' : 'Incomplete'),
          step: 0,
        },
        {
          icon: <Image size={18} className="text-blue-500" />,
          title: lang === 'ar' ? 'الأدلة' : 'Evidence',
          value: form.uploadedFiles.length > 0
            ? `${form.uploadedFiles.length} ${lang === 'ar' ? 'ملف مرفق' : 'file(s) attached'}`
            : (lang === 'ar' ? 'لا توجد ملفات' : 'No files'),
          step: 1,
        },
        {
          icon: <User size={18} className="text-purple-500" />,
          title: lang === 'ar' ? 'الضحايا' : 'Victims',
          value: form.victims.length > 0
            ? `${form.victims.length} ${lang === 'ar' ? 'ضحية موثقة' : 'victim(s) documented'}`
            : (lang === 'ar' ? 'لا توجد ضحايا' : 'No victims'),
          step: 2,
        },
        {
          icon: <Home size={18} className="text-green-500" />,
          title: lang === 'ar' ? 'السكن' : 'Residence',
          value: form.residenceAddress
            ? `${form.housingType || '--'} · ${form.ownershipStatus || '--'} · ${lang === 'ar' ? 'منذ' : 'Since'} ${form.residenceSince || '--'}`
            : (lang === 'ar' ? 'غير مكتمل' : 'Incomplete'),
          step: 3,
        },
      ].map((item) => (
        <div key={item.title} className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-card">
          <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
            {item.icon}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-foreground text-sm">{item.title}</p>
            <p className="text-xs text-muted-foreground truncate">{item.value}</p>
          </div>
          <button onClick={() => setStep(item.step)}
            className="text-accent hover:text-accent/70 transition-colors">
            <ArrowIcon size={16} />
          </button>
        </div>
      ))}

      {/* Consent */}
      <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-4 space-y-3">
        <p className="text-xs font-black text-destructive uppercase tracking-wider">
          {lang === 'ar' ? 'الموافقة المطلوبة' : 'Required Consent'}
        </p>
        {[
          {
            key: 'consentDocumentation' as const,
            label: lang === 'ar'
              ? 'أوافق على توثيق هذه الحادثة في سجلات المرصد.'
              : 'I consent to the documentation of this incident in the observatory\'s records.',
          },
          {
            key: 'consentPublication' as const,
            label: lang === 'ar'
              ? 'أوافق على نشر هذا التقرير بعد موافقة الفريق القانوني.'
              : 'I consent to publication of this report after legal team approval.',
          },
        ].map((item) => (
          <label key={item.key} className="flex items-start gap-3 cursor-pointer">
            <div
              onClick={() => update(item.key, !form[item.key])}
              className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                form[item.key] ? 'bg-accent border-accent' : 'border-border bg-background'
              }`}
            >
              {form[item.key] && <Check size={12} className="text-accent-foreground" />}
            </div>
            <span className="text-sm text-foreground leading-relaxed">{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );

  const steps = [<Step1 />, <Step2 />, <Step3 />, <Step4 />, <Step5 />];
  const stepLabels = lang === 'ar'
    ? ['التفاصيل', 'الأدلة', 'الضحايا', 'السكن', 'المراجعة']
    : ['Details', 'Evidence', 'Victims', 'Residence', 'Review'];

  const canSubmit = form.consentDocumentation && form.consentPublication;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit?.(form);
    setSubmitted(true);
  };

  //Success Screen
  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-6">
          <Check size={36} className="text-green-600" />
        </div>
        <h2 className="text-xl font-black text-foreground mb-2">
          {lang === 'ar' ? 'تم إرسال التقرير!' : 'Report Submitted!'}
        </h2>
        <p className="text-sm text-muted-foreground mb-8 max-w-xs">
          {lang === 'ar'
            ? 'سيتم مراجعة تقريرك من قبل الفريق القانوني قبل النشر.'
            : 'Your report will be reviewed by the legal team before publication.'}
        </p>
        <button onClick={onBack}
          className="px-8 py-3 rounded-xl bg-accent text-accent-foreground font-bold hover:opacity-90 transition-opacity">
          {lang === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-0 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={step === 0 ? onBack : () => setStep(s => s - 1)}
          className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors">
          <BackArrow size={16} />
        </button>
        <h2 className="text-base font-black text-foreground">
          {lang === 'ar' ? 'تقرير ميداني كامل' : 'Full Incident Report'}
        </h2>
      </div>

      {/* Step Indicator */}
      <StepIndicator current={step} total={5} />

      {/* Step Labels */}
      <div className="flex items-center justify-center gap-0 mb-5">
        {stepLabels.map((label, i) => (
          <span key={i} className={`text-[10px] font-semibold px-2 flex-shrink-0 transition-colors ${
            i === step ? 'text-accent' : i < step ? 'text-accent/50' : 'text-muted-foreground/50'
          }`}>{label}</span>
        ))}
      </div>

      {/* Step Content */}
      <div className="mb-6">
        {steps[step]}
      </div>

      {/* Navigation Buttons — right-aligned on desktop */}
      <div className="flex gap-3 pt-2 justify-end">
        {step > 0 && (
          <button onClick={() => setStep(s => s - 1)}
            className="px-6 py-3 rounded-xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-muted transition-colors flex items-center justify-center gap-2">
            <BackArrow size={16} />
            {lang === 'ar' ? 'السابق' : 'Back'}
          </button>
        )}
        {step < 4 ? (
          <button onClick={() => setStep(s => s + 1)}
            className="px-8 py-3 rounded-xl bg-accent text-accent-foreground font-bold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            {lang === 'ar' ? 'التالي' : 'Next'}
            <ArrowIcon size={16} />
          </button>
        ) : (
          <button onClick={handleSubmit} disabled={!canSubmit}
            className="px-8 py-3 rounded-xl bg-accent text-accent-foreground font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed">
            {lang === 'ar' ? 'إرسال التقرير النهائي' : 'Submit Final Report'}
          </button>
        )}
      </div>

      {step === 4 && (
        <p className="text-center text-xs text-muted-foreground mt-3">
          {lang === 'ar'
            ? 'سيتم مراجعة هذا التقرير من قبل الفريق القانوني قبل أي نشر.'
            : 'This report will be reviewed by the legal team before any publication.'}
        </p>
      )}

      {/* Step counter */}
      <p className="text-center text-xs text-muted-foreground mt-2">
        {lang === 'ar' ? `خطوة ${step + 1} من 5` : `Step ${step + 1} of 5`}
      </p>
    </div>
  );
};

export default FullIncidentReport;