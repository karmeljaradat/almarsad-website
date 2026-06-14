import { Link } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { Mail, MapPin, Phone, ArrowLeft, ArrowRight } from 'lucide-react';

const Footer = () => {
  const { t, lang } = useLanguage();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const quickLinks = [
    { path: '/incidents', label: t('nav.incidents') },
    { path: '/map', label: t('footer.interactiveMap') },
    { path: '/analytics', label: t('nav.analytics') },
    { path: '/about', label: t('nav.about') },
    { path: '/contact', label: t('nav.contact') },
  ];

  return (
    <footer className="border-t border-border/50 bg-card">
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">

          {/* Brand */}
          <div>
            <Link to="/" className="flex items-center gap-3 mb-5 group w-fit">
              <div className="w-9 h-9 rounded-xl overflow-hidden ring-1 ring-border group-hover:ring-accent/50 transition-all duration-300">
                <img src="/Logo1.PNG" alt="Logo" className="w-full h-full object-cover" />
              </div>
              <span className="font-bold text-foreground text-base">{t('site.name')}</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('footer.description')}
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-sm font-bold text-foreground mb-5 uppercase tracking-wider">
              {t('footer.quickLinks')}
            </h4>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-accent transition-colors duration-200"
                  >
                    <ArrowIcon size={12} className="opacity-0 group-hover:opacity-100 -ms-4 group-hover:ms-0 transition-all duration-200" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-bold text-foreground mb-5 uppercase tracking-wider">
              {t('footer.contactUs')}
            </h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-sm text-muted-foreground group">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors">
                  <Mail size={13} className="text-accent" />
                </div>
                observatory@gmail.com
              </li>
              <li className="flex items-center gap-3 text-sm text-muted-foreground group">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors">
                  <Phone size={13} className="text-accent" />
                </div>
                +970 5888888
              </li>
              <li className="flex items-center gap-3 text-sm text-muted-foreground group">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors">
                  <MapPin size={13} className="text-accent" />
                </div>
                {lang === 'ar' ? 'فلسطين' : 'Palestine'}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-border/50 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{t('footer.rights')}</p>
          <div className="w-8 h-0.5 rounded-full" style={{ background: 'hsl(var(--accent))' }} />
        </div>
      </div>
    </footer>
  );
};

export default Footer;