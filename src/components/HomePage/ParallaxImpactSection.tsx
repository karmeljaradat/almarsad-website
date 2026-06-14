import { useEffect, useRef, useState } from 'react';
import { Scale, Heart, Megaphone, LucideIcon } from 'lucide-react';
import sectionBg from '@/assets/section-bg.jpg';

interface ImpactItem {
  icon: LucideIcon;
  num: number;
  suffix: string;
  label: string;
  desc: string;
}

const useCountUp = (target: number, duration = 2000, start = false) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime: number;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, start]);
  return count;
};

const ImpactCard = ({ item, start, index }: { item: ImpactItem; start: boolean; index: number }) => {
  const count = useCountUp(item.num, 2000, start);
  const icons = [Scale, Heart, Megaphone];
  const Icon = icons[index % icons.length];

  return (
    <div className="group text-center">
      <div className="w-16 h-16 rounded-3xl bg-white/10 flex items-center justify-center mx-auto mb-6 group-hover:bg-white/20 transition-all duration-500 border border-white/10">
        <Icon className="text-accent" size={26} />
      </div>
      <p className="text-5xl md:text-6xl font-black text-white mb-2 tracking-tight">
        {count.toLocaleString('en-US')}<span className="text-accent">{item.suffix}</span>
      </p>
      <p className="text-lg font-bold text-white/90 mb-2">{item.label}</p>
      <p className="text-sm text-white/50 leading-relaxed max-w-[200px] mx-auto">{item.desc}</p>
    </div>
  );
};

const ParallaxImpactSection = ({ lang }: { lang: string }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [offsetY, setOffsetY] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const impactItems: ImpactItem[] = [
    { icon: Scale, num: 1200, suffix: '+', label: lang === 'ar' ? 'قضية موثقة' : 'Documented Cases', desc: lang === 'ar' ? 'بأعلى معايير الدقة والشفافية' : 'Documented with highest standards of accuracy' },
    { icon: Heart, num: 50, suffix: '+', label: lang === 'ar' ? 'منظمة شريكة' : 'Partner Organizations', desc: lang === 'ar' ? 'تعمل معنا لتحقيق العدالة' : 'Working with us for justice and accountability' },
    { icon: Megaphone, num: 300, suffix: '+', label: lang === 'ar' ? 'تقرير منشور' : 'Published Reports', desc: lang === 'ar' ? 'نُشرت محلياً ودولياً' : 'Published locally and internationally' },
  ];

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      setOffsetY((-rect.top / window.innerHeight) * 60);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setIsVisible(true);
    }, { threshold: 0.3 });
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="relative py-32 overflow-hidden">
      <img
        src={sectionBg} alt=""
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-75"
        style={{ transform: `translateY(${offsetY}px) scale(1.15)` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/75 to-black/85" />

      {/* Decorative line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-20">
          <span className={`inline-block text-accent font-bold text-xs uppercase tracking-[0.2em] mb-4 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            {lang === 'ar' ? 'أثرنا' : 'Our Impact'}
          </span>
          <h2 className={`text-4xl md:text-5xl font-black text-white transition-all duration-700 delay-100 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            {lang === 'ar' ? 'أرقام تحكي القصة' : 'Numbers Tell the Story'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-16 max-w-4xl mx-auto">
          {impactItems.map((item, i) => (
            <ImpactCard key={i} item={item} start={isVisible} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ParallaxImpactSection;