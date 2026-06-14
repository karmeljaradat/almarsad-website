import PublicLayout from '@/components/PublicLayout';
import HeroSection from '@/components/HomePage/HeaderSection';
import StatsSection from '@/components/HomePage/StatsSection';
import LatestViolationsSection from '@/components/HomePage/LatestViolationsSection';
import ParallaxImpactSection from '@/components/HomePage/ParallaxImpactSection';
import LatestNewsSection from '@/components/HomePage/LatestNewsSection';
import CTASection from '@/components/HomePage/CTASection';
import AboutUsSection from '@/components/HomePage/AboutUsSection';
import TestimonialsSection from '@/components/HomePage/TestimonialsSection';
import { useLanguage } from '@/i18n/LanguageContext';
import { useHomeData } from '@/hooks/useHomeData';

const Index = () => {
  const { lang } = useLanguage();
  const { data, loading } = useHomeData(
    { violationsLimit: 4, newsLimit: 3 },
    lang as 'ar' | 'en',
    true,
  );

  return (
    <PublicLayout>
      <HeroSection stats={data?.stats ?? null} />
      <StatsSection stats={data?.stats ?? null} loading={loading} />
      <LatestViolationsSection incidents={data?.latestIncidents ?? []} loading={loading} />
      <ParallaxImpactSection lang={lang} />
      <LatestNewsSection news={data?.latestNews ?? []} loading={loading} />
      <CTASection />
      <AboutUsSection />
      <TestimonialsSection lang={lang} />
    </PublicLayout>
  );
};

export default Index;