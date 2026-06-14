import { Link } from 'react-router-dom';
import { Scale, Heart, Megaphone, ArrowRight, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

const AboutUsSection = () => {
  const { lang } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  return (
    <section className="py-20 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <span className="text-accent font-bold text-sm uppercase tracking-wider">
            {lang === 'ar' ? 'تعرف علينا' : 'About Us'}
          </span>
          <h2 className="text-3xl font-black text-foreground mt-2">
            {lang === 'ar' ? 'من نحن' : 'Who We Are'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="text-center p-6 rounded-2xl border border-border bg-card hover:shadow-lg transition-all duration-500">
            <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-5">
              <Scale className="text-accent" size={26} />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-3">
              {lang === 'ar' ? 'العدالة والمساءلة' : 'Justice & Accountability'}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {lang === 'ar'
                ? 'نعمل على توثيق الانتهاكات بدقة وشفافية لتحقيق العدالة ومحاسبة المسؤولين.'
                : 'We document violations with accuracy and transparency to achieve justice and hold perpetrators accountable.'}
            </p>
          </div>
          <div className="text-center p-6 rounded-2xl border border-border bg-card hover:shadow-lg transition-all duration-500">
            <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-5">
              <Heart className="text-accent" size={26} />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-3">
              {lang === 'ar' ? 'حماية حقوق الإنسان' : 'Human Rights Protection'}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {lang === 'ar'
                ? 'نسعى لحماية حقوق الإنسان من خلال الرصد المستمر والتقارير الميدانية الموثقة.'
                : 'We strive to protect human rights through continuous monitoring and verified field reports.'}
            </p>
          </div>
          <div className="text-center p-6 rounded-2xl border border-border bg-card hover:shadow-lg transition-all duration-500">
            <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-5">
              <Megaphone className="text-accent" size={26} />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-3">
              {lang === 'ar' ? 'إيصال الصوت' : 'Amplifying Voices'}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {lang === 'ar'
                ? 'نمنح الضحايا منصة لإيصال أصواتهم للعالم وكشف الحقيقة أمام المجتمع الدولي.'
                : 'We give victims a platform to make their voices heard globally and reveal the truth to the international community.'}
            </p>
          </div>
        </div>
        <div className="text-center mt-10">
          <Link to="/about" className="inline-flex items-center gap-2 text-accent font-semibold hover:underline">
            {lang === 'ar' ? 'اقرأ المزيد عنا' : 'Learn more about us'}
            <ArrowIcon size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default AboutUsSection;
