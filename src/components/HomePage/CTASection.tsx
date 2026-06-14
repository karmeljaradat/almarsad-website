import { Link } from 'react-router-dom';
import { BarChart3, ArrowRight, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

const CTASection = () => {
  const { lang, t } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 hero-gradient opacity-95" />
      <div className="container mx-auto px-4 relative z-10 text-center">
        <h2 className="text-3xl md:text-4xl font-black text-primary-foreground mb-6">
          {lang === 'ar' ? 'ساهم في توثيق الانتهاكات' : 'Help Document Violations'}
        </h2>
        <p className="text-primary-foreground/70 max-w-xl mx-auto mb-10 text-lg leading-relaxed">
          {lang === 'ar'
            ? 'كن جزءاً من جهود التوثيق والمساءلة. تصفح التقارير وشارك في نشر الحقيقة.'
            : 'Be part of the documentation and accountability efforts. Browse reports and help spread the truth.'}
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/incidents" className="group inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-accent text-accent-foreground font-bold hover:brightness-110 transition-all shadow-lg shadow-accent/25">
            {t('home.hero.browseIncidents')}
            <ArrowIcon size={18} className="group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
          </Link>
          <Link to="/analytics" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border-2 border-primary-foreground/30 text-primary-foreground font-bold hover:bg-primary-foreground/10 transition-all">
            <BarChart3 size={18} />
            {t('nav.analytics')}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CTASection;