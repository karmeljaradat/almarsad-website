import { LucideIcon, BarChart3, MapPin, FileText, TrendingUp } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { ApiStats } from '@/hooks/useHomeData';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  index: number;
}

const StatCard = ({ icon: Icon, label, value, index }: StatCardProps) => {
  const { lang } = useLanguage();
  const colors = [
    { bg: 'bg-accent/10', text: 'text-accent', border: 'border-accent/20' },
    { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/20' },
    { bg: 'bg-accent/10', text: 'text-accent', border: 'border-accent/20' },
    { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/20' },
  ];
  const c = colors[index % colors.length];

  return (
    <div className={`relative overflow-hidden rounded-3xl border ${c.border} bg-card p-7 hover:shadow-xl transition-all duration-500 hover:-translate-y-1 group`}>
      <div className={`absolute top-0 end-0 w-24 h-24 rounded-full ${c.bg} -me-8 -mt-8 group-hover:scale-125 transition-transform duration-700`} />
      <div className={`w-11 h-11 rounded-2xl ${c.bg} flex items-center justify-center mb-5 relative`}>
        <Icon className={c.text} size={20} />
      </div>
      <p className="text-3xl font-black text-foreground tracking-tight mb-1">
        {value.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
      </p>
      <p className="text-sm text-muted-foreground font-medium">{label}</p>
    </div>
  );
};

interface StatsSectionProps {
  stats: ApiStats | null;
  loading?: boolean;
}

const StatsSkeleton = () => (
  <div className="h-40 rounded-3xl border border-border bg-card animate-pulse" />
);

const StatsSection = ({ stats, loading }: StatsSectionProps) => {
  const { t } = useLanguage();

  return (
    <section className="py-20 -mt-20 relative z-10">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {loading || !stats ? (
            Array.from({ length: 4 }).map((_, i) => <StatsSkeleton key={i} />)
          ) : (
            <>
              <StatCard icon={FileText} label={t('home.stats.totalViolations')} value={stats.totalIncidents} index={0} />
              <StatCard icon={MapPin} label={t('home.stats.regionsAffected')} value={stats.regionsAffected} index={1} />
              <StatCard icon={TrendingUp} label={t('home.stats.reportsThisMonth')} value={stats.reportsThisMonth} index={2} />
              <StatCard icon={BarChart3} label={t('home.stats.pendingReview')} value={stats.pendingReview} index={3} />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;