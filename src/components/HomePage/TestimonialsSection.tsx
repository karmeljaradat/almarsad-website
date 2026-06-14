import { useEffect, useRef, useState } from 'react';
import { Quote } from 'lucide-react';
import testimonialsBg from '@/assets/testimonials-bg.jpg';

const TestimonialsSection = ({ lang }: { lang: string }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setIsVisible(true);
    }, { threshold: 0.2 });
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const testimonials = [
    {
      quote: lang === 'ar' ? 'التوثيق هو السلاح الأقوى في مواجهة الانتهاكات، وهذه المنصة تجسّد ذلك بأفضل صورة.' : 'Documentation is the strongest weapon against violations, and this platform embodies that in the best way.',
      author: lang === 'ar' ? 'د. أحمد الخطيب' : 'Dr. Ahmad Al-Khatib',
      role: lang === 'ar' ? 'باحث في حقوق الإنسان' : 'Human Rights Researcher',
      initials: 'AK',
    },
    {
      quote: lang === 'ar' ? 'بفضل هذه المنصة تمكنّا من الوصول لمعلومات دقيقة وموثوقة بشكل لم يكن متاحاً من قبل.' : 'Thanks to this platform we were able to access accurate and reliable information in a way that was not previously available.',
      author: lang === 'ar' ? 'سارة المصري' : 'Sarah Al-Masri',
      role: lang === 'ar' ? 'صحفية ميدانية' : 'Field Journalist',
      initials: 'SM',
    },
    {
      quote: lang === 'ar' ? 'الشفافية والدقة اللتان تتميز بهما هذه المنصة تجعلها مرجعاً أساسياً لعملنا.' : 'The transparency and accuracy that distinguish this platform make it an essential reference for our work.',
      author: lang === 'ar' ? 'منظمة العدالة الدولية' : 'International Justice Organization',
      role: lang === 'ar' ? 'منظمة شريكة' : 'Partner Organization',
      initials: 'IJ',
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [testimonials.length]);

  return (
    <section ref={sectionRef} className="relative py-28 overflow-hidden">
      <img src={testimonialsBg} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/88 via-black/80 to-black/88" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <span className={`inline-block text-accent font-bold text-xs uppercase tracking-[0.2em] mb-4 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            {lang === 'ar' ? 'شهادات' : 'Testimonials'}
          </span>
          <h2 className={`text-4xl md:text-5xl font-black text-white transition-all duration-700 delay-100 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            {lang === 'ar' ? 'أصوات من الميدان' : 'Voices from the Field'}
          </h2>
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="relative min-h-[280px]">
            {testimonials.map((t, i) => (
              <div
                key={i}
                className={`absolute inset-0 flex flex-col items-center text-center transition-all duration-700 ${i === activeIndex ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'}`}
              >
                <Quote className="mb-8 opacity-30" size={40} style={{ color: 'hsl(var(--accent))' }} />
                <blockquote className="text-xl md:text-2xl text-white/80 font-light leading-relaxed mb-10 italic">
                  "{t.quote}"
                </blockquote>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-accent/20 border border-accent/30 flex items-center justify-center text-accent font-bold text-sm">
                    {t.initials}
                  </div>
                  <div className="text-start">
                    <p className="text-white font-bold">{t.author}</p>
                    <p className="text-accent text-sm">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Dots */}
          <div className="flex justify-center gap-2.5 mt-10">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveIndex(i)}
                className={`transition-all duration-300 rounded-full ${i === activeIndex ? 'w-8 h-2 bg-accent' : 'w-2 h-2 bg-white/20 hover:bg-white/40'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;