import PublicLayout from '@/components/PublicLayout';
import PageHero from '@/components/PageHero';
import { useLanguage } from '@/i18n/LanguageContext';
import { Info, Target, Eye, Users, Shield, ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const About = () => {
  const { t, lang } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const values = [
    { icon: Eye, titleKey: 'about.value1.title', descKey: 'about.value1.desc' },
    { icon: Shield, titleKey: 'about.value2.title', descKey: 'about.value2.desc' },
    { icon: Users, titleKey: 'about.value3.title', descKey: 'about.value3.desc' },
    { icon: Target, titleKey: 'about.value4.title', descKey: 'about.value4.desc' },
  ];

  return (
    <PublicLayout>
      <PageHero
        icon={Info}
        title={t('about.title')}
        subtitle={t('about.subtitle')}
        center
      />

      <section className="py-20">
        <div className="container mx-auto px-4 max-w-4xl">

          {/* Mission */}
          <div className="relative rounded-3xl border border-border bg-card p-8 md:p-12 mb-16 overflow-hidden">
            <div
              className="absolute top-0 end-0 w-48 h-48 rounded-full opacity-5 -me-16 -mt-16"
              style={{ background: 'hsl(var(--accent))' }}
            />
            <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center mb-5">
              <Target size={18} className="text-accent" />
            </div>
            <h2 className="text-2xl font-black text-foreground mb-4">{t('about.mission.title')}</h2>
            <p className="text-muted-foreground leading-relaxed text-base">{t('about.mission.text')}</p>
          </div>

          {/* Values */}
          <div className="text-center mb-12">
            <span className="text-accent font-bold text-xs uppercase tracking-[0.2em] mb-3 block">
              {lang === 'ar' ? 'مبادئنا' : 'Our Principles'}
            </span>
            <h2 className="text-3xl font-black text-foreground">{t('about.values.title')}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {values.map((v, i) => (
              <div
                key={i}
                className="group flex items-start gap-5 p-6 rounded-3xl border border-border bg-card hover:shadow-xl hover:border-accent/20 transition-all duration-500"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-accent-foreground transition-all duration-300">
                  <v.icon size={20} className="text-accent group-hover:text-accent-foreground transition-colors" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground mb-2">{t(v.titleKey)}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t(v.descKey)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 text-accent font-bold text-sm hover:gap-3 transition-all duration-200 group"
            >
              {lang === 'ar' ? 'تواصل معنا' : 'Contact us'}
              <ArrowIcon size={15} className="group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default About;