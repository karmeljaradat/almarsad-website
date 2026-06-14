import { Link } from 'react-router-dom';
import { MapPin, ArrowLeft, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { getViolationImage } from '@/data/violationImages';
import type { ApiIncident } from '@/hooks/useHomeData';

interface LatestViolationsSectionProps {
  incidents: ApiIncident[];
  loading?: boolean;
}

const ViolationSkeleton = () => (
  <div className="rounded-2xl border border-border bg-card h-36 animate-pulse" />
);

const LatestViolationsSection = ({ incidents, loading }: LatestViolationsSectionProps) => {
  const { t, lang } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-10">
          <div>
            <span className="text-accent font-bold text-sm uppercase tracking-wider">
              {t('home.latestViolations')}
            </span>
            <h2 className="text-3xl font-black text-foreground mt-2">
              {t('home.latestViolations')}
            </h2>
          </div>
          <Link
            to="/incidents"
            className="hidden md:inline-flex items-center gap-2 text-accent font-semibold hover:underline"
          >
            {t('home.viewAll')}
            <ArrowIcon size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <ViolationSkeleton key={i} />)
          ) : (
            incidents.map((v, i) => (
              <Link
                key={v.id}
                to={`/incidents/${v.id}`}
                className="group overflow-hidden rounded-2xl border border-border bg-card hover:shadow-xl transition-all duration-500 flex flex-col sm:flex-row"
              >
                <div className="relative overflow-hidden sm:w-48 sm:min-h-full aspect-video sm:aspect-auto shrink-0">
                  <img
                    src={v.image || getViolationImage(v.type)}
                    alt={v.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-primary/50 to-transparent" />
                  <span className="absolute bottom-2 start-2 text-xs px-2.5 py-1 rounded-lg bg-accent/90 text-accent-foreground font-bold backdrop-blur-sm">
                    {lang === 'ar' ? v.typeLabel.ar : v.typeLabel.en}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-accent" />
                        {lang === 'ar' ? v.regionLabel.ar : v.regionLabel.en}
                      </span>
                      <span>{v.date}</span>
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-2 group-hover:text-accent transition-colors duration-300 line-clamp-1">
                      {v.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                      {v.summary}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default LatestViolationsSection;