import { Link } from 'react-router-dom';
import { MapPin, ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import heroBg from '@/assets/hero-bg.jpg';
import { useLanguage } from '@/i18n/LanguageContext';
import type { ApiStats } from '@/hooks/useHomeData';

interface HeaderSectionProps {
  stats: ApiStats | null;
}

const HeaderSection = ({ stats }: HeaderSectionProps) => {
  const { t, lang } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="relative min-h-[92vh] flex items-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={heroBg} alt="" className="w-full h-full object-cover scale-105" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        {/* Decorative grid overlay */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: 'linear-gradient(hsl(var(--accent)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--accent)) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />
      </div>

      {/* Decorative accent blob */}
      <div className="absolute top-1/4 end-0 w-[600px] h-[600px] rounded-full opacity-10 blur-[120px]"
        style={{ background: 'hsl(var(--accent))' }} />

      <div className="container mx-auto px-4 relative z-10 py-24">
        <div className="max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-white/15 bg-white/5 backdrop-blur-md text-white/80 text-xs font-semibold mb-10 tracking-widest uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            {stats
              ? `${stats.reportsThisMonth.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} ${t('home.stats.reportsThisMonth')}`
              : t('home.stats.reportsThisMonth')}
          </div>

          {/* Title */}
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white mb-6 leading-[1.05] tracking-tight">
            {t('home.hero.title')}
          </h1>

          {/* Accent underline */}
          <div className="w-24 h-1 rounded-full mb-8" style={{ background: 'hsl(var(--accent))' }} />

          <p className="text-lg md:text-xl text-white/60 max-w-2xl mb-12 leading-relaxed font-light">
            {t('home.hero.subtitle')}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-4">
            <Link
              to="/incidents"
              className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-sm shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-accent/30"
              style={{ background: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}
            >
              {t('home.hero.browseIncidents')}
              <ArrowIcon size={16} className="group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/map"
              className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-sm border border-white/20 bg-white/5 backdrop-blur-md text-white hover:bg-white/10 transition-all duration-300"
            >
              <MapPin size={16} />
              {t('home.hero.interactiveMap')}
            </Link>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/30">
        <span className="text-xs tracking-widest uppercase font-medium">
          {lang === 'ar' ? 'اكتشف' : 'Explore'}
        </span>
        <ChevronDown size={20} className="animate-bounce" />
      </div>
    </section>
  );
};

export default HeaderSection;