import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Search,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye,
  ClipboardList,
  X,
} from 'lucide-react';

import { useLanguage } from '@/i18n/LanguageContext';
import { Badge } from '@/components/ui/badge';

interface FormsCenterProps {
  onBack: () => void;
}

type FormStatus = 'pending' | 'submitted' | 'reviewed';

interface FormItem {
  id: number;
  title: string;
  incident: string;
  createdAt: string;
  status: FormStatus;
  description?: string;
}

const FormsCenter = ({ onBack }: FormsCenterProps) => {
  const { lang } = useLanguage();
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const [search, setSearch] = useState('');
  const [selectedForm, setSelectedForm] = useState<FormItem | null>(null);

  const assignedForms: FormItem[] = [
    {
      id: 1,
      title: lang === 'ar' ? 'استمارة توثيق حادثة' : 'Incident Documentation Form',
      incident: '#IR-102',
      createdAt: '2026-05-09',
      status: 'pending',
      description:
        lang === 'ar'
          ? 'استمارة مخصصة لتوثيق تفاصيل الحادثة الأولية وجمع المعلومات الميدانية.'
          : 'A form used to document initial incident details and collect field information.',
    },
    {
      id: 2,
      title: lang === 'ar' ? 'استمارة تحقق ميداني' : 'Field Verification Form',
      incident: '#IR-108',
      createdAt: '2026-05-08',
      status: 'reviewed',
      description:
        lang === 'ar'
          ? 'استمارة للتحقق من صحة البلاغ ومراجعة المعلومات المرتبطة به.'
          : 'A form used to verify the report and review related information.',
    },
  ];

  const submittedForms: FormItem[] = [
    {
      id: 3,
      title: lang === 'ar' ? 'استمارة مقابلة شاهد' : 'Witness Interview Form',
      incident: '#IR-091',
      createdAt: '2026-05-05',
      status: 'submitted',
      description:
        lang === 'ar'
          ? 'استمارة تحتوي على بيانات مقابلة الشاهد والملاحظات المرتبطة بالحادثة.'
          : 'A form containing witness interview details and related notes.',
    },
  ];

  const getStatusBadge = (status: FormStatus) => {
    switch (status) {
      case 'submitted':
        return {
          label: lang === 'ar' ? 'تم الإرسال' : 'Submitted',
          className:
            'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400',
          icon: <Clock size={10} />,
        };

      case 'reviewed':
        return {
          label: lang === 'ar' ? 'تمت المراجعة' : 'Reviewed',
          className:
            'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400',
          icon: <CheckCircle size={10} />,
        };

      default:
        return {
          label: lang === 'ar' ? 'قيد الانتظار' : 'Pending',
          className:
            'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400',
          icon: <AlertCircle size={10} />,
        };
    }
  };

  const filterForms = (forms: FormItem[]) => {
    return forms.filter((form) => {
      const text = `${form.title} ${form.incident}`.toLowerCase();
      return text.includes(search.toLowerCase());
    });
  };

  const filteredAssigned = useMemo(() => {
    return filterForms(assignedForms);
  }, [search, lang]);

  const filteredSubmitted = useMemo(() => {
    return filterForms(submittedForms);
  }, [search, lang]);

  const renderCard = (form: FormItem) => {
    const status = getStatusBadge(form.status);

    return (
      <div
        key={form.id}
        className="rounded-2xl border border-border bg-card p-4 hover:shadow-md hover:border-accent/30 transition-all"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="font-bold text-sm text-foreground">{form.title}</h3>

            <p className="text-xs text-muted-foreground mt-1">
              {lang === 'ar' ? 'الحادثة:' : 'Incident:'} {form.incident}
            </p>
          </div>

          <Badge
            variant="outline"
            className={`text-[10px] px-2 py-1 flex items-center gap-1 ${status.className}`}
          >
            {status.icon}
            {status.label}
          </Badge>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-muted-foreground">{form.createdAt}</span>

          <button
            onClick={() => setSelectedForm(form)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 text-accent text-xs font-semibold hover:bg-accent/20 transition-colors"
          >
            <Eye size={11} />
            {lang === 'ar' ? 'عرض' : 'View'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
          >
            <BackArrow size={16} />
          </button>

          <div>
            <h2 className="text-lg font-black text-foreground">
              {lang === 'ar' ? 'مركز الاستمارات' : 'Forms Center'}
            </h2>

            <p className="text-xs text-muted-foreground mt-1">
              {lang === 'ar' ? 'إدارة ومتابعة الاستمارات' : 'Manage and track forms'}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="relative">
          <Search
            size={15}
            className={`absolute top-1/2 -translate-y-1/2 text-muted-foreground ${
              lang === 'ar' ? 'right-3' : 'left-3'
            }`}
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'بحث عن استمارة...' : 'Search forms...'}
            className={`w-full py-2.5 rounded-xl border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 ${
              lang === 'ar' ? 'pr-10 pl-3' : 'pl-10 pr-3'
            }`}
          />
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardList size={18} className="text-accent" />
          <h3 className="font-black text-foreground">
            {lang === 'ar' ? 'الاستمارات المُسنَدة' : 'Assigned Forms'}
          </h3>
        </div>

        {filteredAssigned.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card py-10 text-center text-muted-foreground">
            <FileText size={34} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">
              {lang === 'ar' ? 'لا توجد استمارات مُسنَدة' : 'No assigned forms'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredAssigned.map(renderCard)}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle size={18} className="text-green-600" />
          <h3 className="font-black text-foreground">
            {lang === 'ar' ? 'الاستمارات المُرسلة' : 'My Submitted Forms'}
          </h3>
        </div>

        {filteredSubmitted.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card py-10 text-center text-muted-foreground">
            <FileText size={34} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">
              {lang === 'ar' ? 'لا توجد استمارات مُرسلة' : 'No submitted forms'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredSubmitted.map(renderCard)}
          </div>
        )}
      </section>

      {selectedForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-xl p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-black text-foreground">{selectedForm.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {lang === 'ar' ? 'تفاصيل الاستمارة' : 'Form Details'}
                </p>
              </div>

              <button
                onClick={() => setSelectedForm(null)}
                className="p-2 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground mb-1">
                  {lang === 'ar' ? 'رقم الحادثة' : 'Incident ID'}
                </p>
                <p className="font-bold text-foreground">{selectedForm.incident}</p>
              </div>

              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground mb-1">
                  {lang === 'ar' ? 'تاريخ الإنشاء' : 'Created At'}
                </p>
                <p className="font-bold text-foreground">{selectedForm.createdAt}</p>
              </div>

              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground mb-1">
                  {lang === 'ar' ? 'الحالة' : 'Status'}
                </p>

                <Badge
                  variant="outline"
                  className={`text-[10px] px-2 py-1 flex items-center gap-1 w-fit ${
                    getStatusBadge(selectedForm.status).className
                  }`}
                >
                  {getStatusBadge(selectedForm.status).icon}
                  {getStatusBadge(selectedForm.status).label}
                </Badge>
              </div>

              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground mb-1">
                  {lang === 'ar' ? 'الوصف' : 'Description'}
                </p>
                <p className="text-sm text-foreground leading-relaxed">
                  {selectedForm.description}
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                {lang === 'ar'
                  ? 'ملاحظة: هذه بيانات مؤقتة للواجهة فقط، وسيتم ربط تفاصيل الاستمارة الحقيقية عند توفر Endpoint من الباك.'
                  : 'Note: This is temporary UI data. Real form details will be connected once the backend endpoint is available.'}
              </div>
            </div>

            <div className="flex justify-end mt-5">
              <button
                onClick={() => setSelectedForm(null)}
                className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-sm font-bold hover:bg-accent/90 transition-colors"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormsCenter;