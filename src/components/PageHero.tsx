import { LucideIcon } from 'lucide-react';
import heroBg from '@/assets/hero-bg.jpg';

interface PageHeroProps {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  center?: boolean;
  badge?: string;
}

const PageHero = ({ icon: Icon, title, subtitle, center = false, badge }: PageHeroProps) => {
  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0">
        <img src={heroBg} alt="" className="w-full h-full object-cover scale-105" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-background" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(hsl(var(--accent)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--accent)) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* accent glow */}
      <div
        className="absolute top-0 end-1/4 w-96 h-96 rounded-full opacity-10 blur-[100px]"
        style={{ background: 'hsl(var(--accent))' }}
      />

      <div className={`container mx-auto px-4 relative z-10 ${center ? 'text-center' : ''}`}>
        {badge && (
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 backdrop-blur-sm text-white/60 text-xs font-semibold mb-6 tracking-widest uppercase ${center ? 'mx-auto' : ''}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            {badge}
          </div>
        )}

        {Icon && (
          <div className={`w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-center mb-5 ${center ? 'mx-auto' : ''}`}>
            <Icon size={22} style={{ color: 'hsl(var(--accent))' }} />
          </div>
        )}

        <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight tracking-tight">
          {title}
        </h1>

        {subtitle && (
          <p className="text-white/50 text-lg max-w-2xl leading-relaxed font-light" style={center ? { margin: '0 auto' } : {}}>
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
};

export default PageHero;